$ErrorActionPreference = 'Stop'
$project = $PSScriptRoot
$web = Split-Path $project
$portable = Join-Path (Split-Path $web) 'Portable/Tools/LanguageTool'
$cache = Join-Path $web '.languagetool-cache'
$utf8 = [Text.UTF8Encoding]::new($false)
$sources = @(Get-Item "$project/pom.xml","$project/prepare.ps1") + @(Get-ChildItem "$project/src","$project/ruproof" -File -Recurse)
$stamp = ($sources | Sort-Object FullName | ForEach-Object { (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash }) -join ':'
$stampPath = Join-Path $portable 'version.txt'
if ((Test-Path $stampPath) -and ([IO.File]::ReadAllText($stampPath) -eq $stamp) -and
    (Test-Path "$portable/runtime/bin/java.exe") -and (Test-Path "$portable/classes/worldbook/ProofreadingBridge.class") -and
    (Test-Path "$portable/lib/language-ru-6.8.jar")) { return }

New-Item -ItemType Directory -Force $cache,$portable | Out-Null
function Install-Zip($url,$hash,$algorithm,$archive,$destination) {
    $ProgressPreference = 'SilentlyContinue'
    if (!(Test-Path $archive) -or (Get-FileHash -LiteralPath $archive -Algorithm $algorithm).Hash -ne $hash) {
        Invoke-WebRequest $url -UseBasicParsing -OutFile $archive -TimeoutSec 300
    }
    if ((Get-FileHash -LiteralPath $archive -Algorithm $algorithm).Hash -ne $hash) { throw 'Downloaded tool checksum mismatch' }
    Expand-Archive -LiteralPath $archive -DestinationPath $destination -Force
}
$jdk = Get-ChildItem "$cache/jdk" -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path "$($_.FullName)/bin/javac.exe" } | Select-Object -First 1
if (!$jdk) {
    Install-Zip 'https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip' 'eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87' SHA256 "$cache/jdk.zip" "$cache/jdk"
    $jdk = Get-ChildItem "$cache/jdk" -Directory | Select-Object -First 1
}
$maven = Get-ChildItem "$cache/maven" -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path "$($_.FullName)/bin/mvn.cmd" } | Select-Object -First 1
if (!$maven) {
    $url = 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.zip'
    $hash = '03E2D65D4483A3396980629F260E25CAC0D8B6F7F2791E4DC20BC83F9514DB8D0F05B0479E699A5F34679250C49C8E52E961262DED468A20DE0BE254D8207076'
    Install-Zip $url $hash SHA512 "$cache/maven.zip" "$cache/maven"
    $maven = Get-ChildItem "$cache/maven" -Directory | Select-Object -First 1
}
$oldJava = $env:JAVA_HOME
try {
    $env:JAVA_HOME = $jdk.FullName
    & "$($maven.FullName)/bin/mvn.cmd" -B -ntp -f "$project/pom.xml" "-Dmaven.repo.local=$cache/m2" clean compile dependency:copy-dependencies -DincludeScope=runtime
    if ($LASTEXITCODE -ne 0) { throw 'LanguageTool dependency build failed' }
} finally { $env:JAVA_HOME = $oldJava }
$classes = Join-Path $project 'target/classes'
$resources = Join-Path $classes 'org/languagetool/resource/ru'
$hunspell = Join-Path $resources 'hunspell'
New-Item -ItemType Directory -Force $hunspell | Out-Null

# RuProof vocabulary only: no extension, rule XML, filter, or Java patches.
function Read-Words($name) {
    Get-Content -LiteralPath "$project/ruproof/$name" -Encoding UTF8 |
        ForEach-Object { $_.Trim() } | Where-Object { $_ -and !($_.StartsWith('#')) }
}
$spelling = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
$ignored = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
$tags = [Collections.Generic.List[string]]::new()
foreach ($word in (Read-Words 'spelling.txt')) { [void]$spelling.Add($word) }
foreach ($word in (Read-Words 'ignore.txt')) { [void]$ignored.Add($word) }
$ignoreBlock = $false
foreach ($line in (Get-Content "$project/ruproof/tagged.txt" -Encoding UTF8)) {
    if ($line.StartsWith('#')) { $ignoreBlock = $line.TrimEnd().EndsWith('(ignore)'); continue }
    $cols = $line.Split("`t")
    if ($cols.Length -ne 3 -or !$cols[0]) { continue }
    if ($ignoreBlock) { [void]$ignored.Add($cols[0]); continue }
    [void]$spelling.Add($cols[0]); $tags.Add($line)
}
$prohibited = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
$replacements = [Collections.Generic.List[string]]::new()
foreach ($line in (Read-Words 'prohibited.txt')) {
    $columns = $line -split '\s+=\s+',2
    $word = $columns[0].Trim()
    # Exclude contextual capitalisation patterns and multi-word rules.
    if ($word -cnotmatch '^[а-яё]+(?:-[а-яё]+)*$') { continue }
    $capital = $word.Substring(0,1).ToUpperInvariant()+$word.Substring(1)
    foreach ($form in @($word,$capital,$word.ToUpperInvariant())) {
        [void]$prohibited.Add($form); [void]$spelling.Remove($form); [void]$ignored.Remove($form)
    }
    if ($columns.Length -eq 2) {
        $replacement = ($columns[1] -replace '\s*https?://.*$','').Trim()
        if ($replacement -and $replacement -notmatch '[\r\n\t]') { $replacements.Add("$word`t$replacement") }
    }
}
foreach($word in $ignored) { [void]$spelling.Remove($word) }
[IO.File]::WriteAllLines("$hunspell/spelling_custom.txt",@($spelling | Sort-Object),$utf8)
[IO.File]::WriteAllLines("$resources/added_custom.txt",@($tags | Sort-Object -Unique),$utf8)
[IO.File]::WriteAllLines("$hunspell/prohibit_custom.txt",@($prohibited | Sort-Object),$utf8)
[IO.File]::WriteAllLines("$classes/worldbook/replacements.tsv",@($replacements | Sort-Object -Unique),$utf8)
Copy-Item "$project/ruproof/nonstandard.txt","$project/ruproof/replace-style-exclusions.txt" "$classes/worldbook" -Force

# Preserve LanguageTool's original ignore list while adding RuProof's ignored terms.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$jar = [IO.Compression.ZipFile]::OpenRead("$project/target/dependency/language-ru-6.8.jar")
try {
    $entry = $jar.GetEntry('org/languagetool/resource/ru/hunspell/ignore.txt')
    $reader = [IO.StreamReader]::new($entry.Open(),$utf8)
    try { $stock = $reader.ReadToEnd() } finally { $reader.Dispose() }
    [IO.File]::WriteAllText("$hunspell/ignore.txt",$stock.TrimEnd()+"`n"+(($ignored | Sort-Object) -join "`n")+"`n",$utf8)
} finally { $jar.Dispose() }

if (!(Test-Path "$portable/runtime/bin/java.exe")) {
    & "$($jdk.FullName)/bin/jlink.exe" --add-modules java.se,jdk.unsupported,jdk.crypto.ec,jdk.zipfs,jdk.localedata,jdk.charsets,java.net.http --strip-debug --no-header-files --no-man-pages --output "$portable/runtime"
    if ($LASTEXITCODE -ne 0) { throw 'Java runtime build failed' }
}
New-Item -ItemType Directory -Force "$portable/classes","$portable/lib","$portable/dictionary-source" | Out-Null
Copy-Item "$classes/*" "$portable/classes" -Recurse -Force
# Never leave an older dependency on Java's wildcard classpath after an update.
$currentJars = @(Get-ChildItem "$project/target/dependency" -File -Filter '*.jar' | Select-Object -ExpandProperty Name)
$staleJars = @(Get-ChildItem "$portable/lib" -File -Filter '*.jar' | Where-Object { $_.Name -notin $currentJars })
if ($staleJars.Count) {
    $retired = Join-Path $cache ('retired-libraries-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force $retired | Out-Null
    foreach ($jar in $staleJars) { Move-Item -LiteralPath $jar.FullName -Destination $retired }
}
Copy-Item "$project/target/dependency/*.jar" "$portable/lib" -Force
Copy-Item "$project/ruproof/*" "$portable/dictionary-source" -Force
Copy-Item "$project/pom.xml","$project/prepare.ps1","$project/src/main/java/worldbook/*.java" "$portable/dictionary-source" -Force
[IO.File]::WriteAllText("$portable/dictionary-source/LanguageTool.txt","LanguageTool 6.8; LGPL-2.1-or-later. Source: https://github.com/languagetool-org/languagetool/tree/v6.8. The Java jars are unmodified, with separately replaceable dictionary resources. RuProof dictionary notices and license are included here.",$utf8)
[IO.File]::WriteAllText($stampPath,$stamp,$utf8)
Write-Host "LanguageTool 6.8 ready; RuProof: $($spelling.Count) spelling forms, $($tags.Count) morphology rows, $($ignored.Count) ignored words, $($prohibited.Count) prohibited forms."
