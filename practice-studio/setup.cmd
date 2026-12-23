@echo off
rem One-click setup of the development tools from the folder "packages". Needs Node.js 18 or newer.
setlocal
cd /d "%~dp0"
title Practice Studio - setup
where node >nul 2>nul || goto nonode
echo Installing the development tools from the folder "packages".
echo.
set ELECTRON_RUN_AS_NODE=
set "electron_config_cache=%~dp0packages\electron"
rem 32-bit Electron, which runs on every supported Windows
set npm_config_arch=ia32
call npm ci --offline --no-audit --no-fund --cache "%~dp0packages\npm-cache"
if errorlevel 1 goto fail
if not exist "node_modules\electron\dist\electron.exe" call node node_modules\electron\install.js
if not exist "node_modules\electron\dist\electron.exe" goto fail
rem the installer tools (NSIS) for "npm run dist" and "npm run portable"
xcopy "%~dp0packages\electron-builder" "%LOCALAPPDATA%\electron-builder\Cache\" /e /i /y /q >nul
if errorlevel 1 goto fail
echo.
echo Checking the setup...
call npm test
if errorlevel 1 goto fail
echo.
echo ============================================================
echo  Setup finished. Start the program with:   npm start
echo  Installer: npm run dist      Without installation: npm run portable
echo ============================================================
pause
exit /b 0
:nonode
echo Node.js is not installed. Install Node.js 18 or newer, then run setup.cmd again.
pause
exit /b 1
:fail
echo.
echo Setup failed. See the messages above and the chapter "If the setup fails" in the developer manual.
pause
exit /b 1
