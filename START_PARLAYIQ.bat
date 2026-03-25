@echo off
title ParlayIQ Launcher
color 0A

echo.
echo  ================================================
echo   PARLAYIQ - Sports Parlay Builder
echo  ================================================
echo.

:: Check if Node.js is installed
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo  ERROR: Node.js is not installed.
    echo  Please download it from https://nodejs.org
    echo  Install the LTS version, then run this file again.
    pause
    exit
)

:: Check if dependencies are installed
if not exist "node_modules" (
    echo  First time setup - installing dependencies...
    echo  This will take about 1-2 minutes, please wait...
    echo.
    npm install
    echo.
    echo  Setup complete!
    echo.
)

:: Start the app
echo  Starting ParlayIQ...
echo  Opening in your browser at http://localhost:3000
echo.
echo  Keep this window open while using the app.
echo  Close this window to stop the app.
echo.

:: Open browser after 3 second delay
start /b cmd /c "timeout /t 3 /nobreak > nul && start http://localhost:3000"

:: Start Next.js
npm run dev

pause
