$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$web = Join-Path $root 'Webbook'
$portable = Join-Path $root 'Portable'
$versions = Join-Path $portable 'Versions'
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
if (!(Get-Command cargo -ErrorAction SilentlyContinue)) { throw 'Rust is missing. Install rustup.' }
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
if (!(Test-Path $vswhere)) { throw 'Install Microsoft C++ Build Tools.' }
$vs = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (!$vs) { throw 'Install Desktop development with C++ (MSVC + Windows SDK) in Visual Studio Installer.' }
$env:CARGO_HOME = Join-Path $web '.cargo-home'
$env:CARGO_TARGET_DIR = Join-Path $web 'target'
& (Join-Path $web 'proofreading/prepare.ps1')
Push-Location $web
try {
    if (!(Test-Path 'node_modules/typescript/bin/tsc') -or !(Test-Path 'node_modules/leaflet/package.json') -or !(Test-Path 'node_modules/lucide-react/package.json') -or !(Test-Path 'node_modules/@floating-ui/react-dom/package.json') -or !(Test-Path 'node_modules/@radix-ui/react-dialog/package.json') -or !(Test-Path 'node_modules/vite/bin/vite.js') -or !(Test-Path 'node_modules/cmdk/package.json') -or !(Test-Path 'node_modules/@xyflow/react/package.json') -or !(Test-Path 'node_modules/@tiptap/react/package.json') -or !(Test-Path 'node_modules/@dnd-kit/core/package.json') -or !(Test-Path 'node_modules/react-grid-layout/package.json') -or !(Test-Path 'node_modules/@tanstack/react-table/package.json') -or !(Test-Path 'node_modules/@tanstack/react-virtual/package.json') -or !(Test-Path 'node_modules/pdfjs-dist/package.json') -or !(Test-Path 'node_modules/@mantine/core/package.json') -or !(Test-Path 'node_modules/@mantine/hooks/package.json') -or !(Test-Path 'node_modules/motion/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/manrope/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/lora/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/comfortaa/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/golos-text/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/jetbrains-mono/package.json') -or !(Test-Path 'node_modules/@fontsource/oswald/package.json') -or !(Test-Path 'node_modules/@fontsource/cormorant-garamond/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/alegreya/package.json') -or !(Test-Path 'node_modules/@fontsource-variable/roboto-condensed/package.json')) {
        & npm.cmd ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
    }
    & node node_modules/typescript/bin/tsc --noEmit
    if ($LASTEXITCODE -ne 0) { throw 'TypeScript verification failed' }
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'Frontend tests failed' }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
    & node licenses.cjs
    if ($LASTEXITCODE -ne 0) { throw 'License notice generation failed' }
    & node --check dist/app.js
    if ($LASTEXITCODE -ne 0) { throw 'Frontend verification failed' }
    $dev = Join-Path $vs 'VC\Auxiliary\Build\vcvars64.bat'
    $cargo = (Get-Command cargo.exe).Source
    $manifest = Join-Path $web 'src-tauri\Cargo.toml'
    & $cargo build --release --features custom-protocol --manifest-path $manifest
    if ($LASTEXITCODE -ne 0) { throw 'Tauri build failed. Existing Worldbook remains unchanged.' }
} finally { Pop-Location }
$exe = Join-Path $web 'target/release/worldbook.exe'
if (!(Test-Path $exe)) { throw 'Compiled executable not found' }
New-Item -ItemType Directory -Force $versions | Out-Null
$name = 'Worldbook-' + [guid]::NewGuid().ToString('N') + '.exe'
$candidate = Join-Path $versions $name
Copy-Item -LiteralPath $exe -Destination $candidate
$verify = Start-Process -FilePath $candidate -ArgumentList '--verify-update' -WindowStyle Hidden -Wait -PassThru
if ($verify.ExitCode -ne 0) { throw 'Native verification failed. Existing Worldbook remains unchanged.' }
$pointer = Join-Path $versions 'current.txt'
$pending = Join-Path $versions ([guid]::NewGuid().ToString('N') + '.tmp')
[IO.File]::WriteAllText($pending, $name)
if (Test-Path $pointer) { [IO.File]::Replace($pending,$pointer,$pointer+'.previous') } else { [IO.File]::Move($pending,$pointer) }
Write-Host "Installed $name"
