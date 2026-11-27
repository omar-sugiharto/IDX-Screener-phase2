@echo off
cd /d "%~dp0"
rem Find Herd's PHP, Composer and Node even if Windows hasn't refreshed its PATH since Herd was installed.
if exist "%USERPROFILE%\.config\herd\bin" set "PATH=%USERPROFILE%\.config\herd\bin;%PATH%"
if defined NVM_SYMLINK set "PATH=%NVM_SYMLINK%;%PATH%"
if exist "%ProgramFiles%\nodejs" set "PATH=%ProgramFiles%\nodejs;%PATH%"
title IDX Screener website
if not exist vendor (echo Run setup-web.bat first. & pause & exit /b 1)

rem Two windows: the Laravel server, and Vite, which reloads the page by itself when the code changes.
start "IDX Screener - Laravel server" cmd /k php artisan serve
start "IDX Screener - live reload (Vite)" cmd /k npm run dev
timeout /t 4 >nul
start "" http://localhost:8000
echo The website is at http://localhost:8000
echo Leave the two black windows open. Close them to stop the website.
timeout /t 8 >nul
