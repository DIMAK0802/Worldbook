$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$portable = Join-Path $root 'Portable'
$versions = Join-Path $portable 'Versions'
New-Item -ItemType Directory -Force -Path $versions | Out-Null
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler)) {
    $compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
$name = 'Worldbook-' + [guid]::NewGuid().ToString('N') + '.exe'
$candidate = Join-Path $versions $name
$sources = 'Worldbook.cs','Design.cs','Library.cs','Scrolling.cs','Dossier.cs','Panels.cs' | ForEach-Object { Join-Path $root $_ }
& $compiler /nologo /codepage:65001 /target:winexe /optimize+ "/out:$candidate" @sources
if ($LASTEXITCODE -ne 0) { throw 'Worldbook compilation failed.' }
$check = Start-Process -FilePath $candidate -ArgumentList '--verify-update' -WindowStyle Hidden -Wait -PassThru
if ($check.ExitCode -ne 0) { throw 'Worldbook verification failed.' }

$launcher = Join-Path $portable 'Start Worldbook.exe'
if (!(Test-Path -LiteralPath $launcher) -or (Get-Item -LiteralPath (Join-Path $root 'Launcher.cs')).LastWriteTimeUtc -gt (Get-Item -LiteralPath $launcher).LastWriteTimeUtc) {
    & $compiler /nologo /codepage:65001 /target:winexe /optimize+ "/out:$launcher" (Join-Path $root 'Launcher.cs')
    if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed.' }
}
$pointer = Join-Path $versions 'current.txt'
$pending = Join-Path $versions ([guid]::NewGuid().ToString('N') + '.tmp')
[IO.File]::WriteAllText($pending, $name)
if (Test-Path -LiteralPath $pointer) {
    [IO.File]::Replace($pending, $pointer, ($pointer + '.previous'))
} else {
    [IO.File]::Move($pending, $pointer)
}

# The legacy executable may still be running during the first migration.
$legacy = Join-Path $portable 'Worldbook.exe'
try {
    if (!(Test-Path -LiteralPath $legacy) -or (Get-FileHash -LiteralPath $legacy).Hash -ne (Get-FileHash -LiteralPath $launcher).Hash) {
        Copy-Item -LiteralPath $launcher -Destination $legacy -Force -ErrorAction Stop
    }
} catch {
    Write-Host 'The old executable is running. Use Start Worldbook.exe after closing it.'
}
Write-Host "Installed $name"
