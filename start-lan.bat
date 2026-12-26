@echo off
chcp 65001 >nul
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found in PATH. Please install Node.js first.
  pause
  exit /b 1
)
echo Starting Word Strike LAN server, keep this window open...
node "%~dp0tools\serve.js" %*
pause
