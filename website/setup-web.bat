@echo off
cd /d "%~dp0"
rem Find Herd's PHP, Composer and Node even if Windows hasn't refreshed its PATH since Herd was installed.
if exist "%USERPROFILE%\.config\herd\bin" set "PATH=%USERPROFILE%\.config\herd\bin;%PATH%"
if defined NVM_SYMLINK set "PATH=%NVM_SYMLINK%;%PATH%"
if exist "%ProgramFiles%\nodejs" set "PATH=%ProgramFiles%\nodejs;%PATH%"
title IDX Screener website - setup
echo Setting up the IDX Screener website. This takes 3 to 10 minutes the first time.
echo.

where php >nul 2>nul || (echo PHP not found. Open the Herd app once and wait until it finishes setting up PHP, then run this again. If it still fails, restart Windows. & pause & exit /b 1)
where composer >nul 2>nul || (echo Composer not found. Open the Herd app once and wait until it finishes setting up, then run this again. & pause & exit /b 1)
where npm >nul 2>nul || (echo Node.js not found. Open Herd, go to Settings, Node, and install a Node version. Then run this again. & pause & exit /b 1)

echo [1/5] Downloading PHP packages...
rem Skip the starter kit's interactive feature picker; the features are already chosen.
set LARAVEL_INSTALLER_DEFER_HOOKS=1
call composer install --no-interaction || goto :failed

if not exist .env copy .env.example .env >nul
if not exist database\database.sqlite type nul > database\database.sqlite

echo [2/5] Creating the app key...
php artisan key:generate --no-interaction || goto :failed

echo [3/5] Preparing the website database...
php artisan migrate --force --no-interaction || goto :failed

echo [4/5] Downloading JavaScript packages...
call npm install --no-audit --no-fund || goto :failed

echo [5/5] Building the pages...
call npm run build || goto :failed

echo.
echo Done. Double-click start-web.bat to open the website.
pause
exit /b 0

:failed
echo.
echo Setup stopped because of an error. Copy the messages above and paste them to Claude or a developer.
pause
exit /b 1
