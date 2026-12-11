@echo off
setlocal
pushd "%~dp0" || exit /b 1
call build.cmd
if errorlevel 1 (
  pause
  exit /b 1
)
start "" "Portable\Start Worldbook.exe"
popd
