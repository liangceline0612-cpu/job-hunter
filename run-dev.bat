@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo ========================================
echo   AI Job Hunter - Starting...
echo ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install from https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

call "%~dp0kill-ports.bat"

echo.
echo [Do NOT close this black window - closing stops the server]
echo.
echo PC browser:  http://127.0.0.1:5174
echo.
echo Phone / other PC - same WiFi, type in browser:
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i /c:"IPv4"') do (
  set "ADDR=%%i"
  set "ADDR=!ADDR: =!"
  if not "!ADDR!"=="" echo   http://!ADDR!:5174
)
echo.
echo Keep this window OPEN. Close it to stop the server.
echo If PHONE cannot open: right-click "允许手机访问.bat" - Run as administrator
echo.

call npm.cmd run dev

echo.
echo Server stopped.
pause
