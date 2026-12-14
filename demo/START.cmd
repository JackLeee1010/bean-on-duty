@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22 or later to start the shared demo.
  pause
  exit /b 1
)
set "BEAN_DEMO_DATA=%~dp0data"
node "%~dp0server.cjs"
pause
