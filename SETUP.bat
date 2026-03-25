@echo off
title ParlayIQ - First Time Setup
color 0B

echo.
echo  ================================================
echo   PARLAYIQ - First Time Setup
echo  ================================================
echo.

:: Check Node.js
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo  ERROR: Node.js is not installed!
    echo.
    echo  1. Go to https://nodejs.org
    echo  2. Download the LTS version
    echo  3. Install it with all defaults
    echo  4. Run this setup file again
    echo.
    pause
    exit
)

echo  Node.js found. Installing dependencies...
echo  This will take 1-2 minutes...
echo.

npm install

if %errorlevel% neq 0 (
    echo.
    echo  ERROR: Installation failed.
    echo  Make sure you are running this from inside the parlayiq2 folder.
    pause
    exit
)

echo.
echo  ================================================
echo   Setup complete! 
echo   Double-click START_PARLAYIQ.bat to launch.
echo  ================================================
echo.
pause
