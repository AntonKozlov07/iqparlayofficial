@echo off
title ParlayIQ - Push Update
color 0A

echo.
echo  ================================================
echo   PARLAYIQ - Push Update to Live Site
echo  ================================================
echo.

:: Check git is installed
git --version > nul 2>&1
if %errorlevel% neq 0 (
    echo  ERROR: Git is not installed.
    echo  Download from https://git-scm.com/download/win
    pause
    exit
)

:: Get commit message from user
echo  What did you change? (this will be your update note)
echo.
set /p msg="  Update note: "

if "%msg%"=="" set msg=Update

echo.
echo  Pushing update: %msg%
echo.

git add .
git commit -m "%msg%"
git push

if %errorlevel% neq 0 (
    echo.
    echo  ERROR: Push failed. Check your internet connection
    echo  or make sure your GitHub token is still valid.
    pause
    exit
)

echo.
echo  ================================================
echo   Done! Netlify is rebuilding your live site.
echo   Takes about 60-90 seconds to go live.
echo  ================================================
echo.
pause
