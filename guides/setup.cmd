@echo off
rem One-click setup of the manual tools from the folder "packages". Needs Node.js 18 or newer, and one of the three projects set up (its Electron prints the PDF files).
setlocal
cd /d "%~dp0"
title Manuals - setup
where node >nul 2>nul || (echo Node.js is not installed. Install Node.js 18 or newer, then run setup.cmd again. & pause & exit /b 1)
call npm ci --offline --no-audit --no-fund --cache "%~dp0packages\npm-cache"
if errorlevel 1 (echo. & echo Setup failed. See the messages above. & pause & exit /b 1)
echo.
echo Setup finished. See the chapter "Manuals" in the developer manual.
pause
