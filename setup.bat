@echo off
setlocal
cd /d "%~dp0"
title IDX Screener setup

echo.
echo === IDX Screener setup ===
echo.

set "PY="
py -3 --version >nul 2>nul && set "PY=py -3"
if not defined PY python --version >nul 2>nul && set "PY=python"
if not defined PY goto nopython

echo [1/4] Creating a private Python environment...
%PY% -m venv .venv || goto fail

echo [2/4] Installing libraries (takes a minute)...
".venv\Scripts\python.exe" -m pip install --quiet --upgrade pip
".venv\Scripts\python.exe" -m pip install --quiet -r requirements.txt || goto fail

echo [3/4] Scheduling the daily run (weekdays 18:00)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\register_task.ps1"

echo [4/4] First run: downloading the stock list and one year of prices.
echo       This can take 5-10 minutes...
".venv\Scripts\python.exe" run_daily.py
if errorlevel 1 goto runfail

echo.
echo Setup finished. To see the results, set up the website once with
echo website\setup-web.bat, then start it with website\start-web.bat.
pause
exit /b 0

:nopython
echo Python is not installed.
echo Install it from https://www.python.org/downloads/ and tick
echo "Add python.exe to PATH" during installation, then run setup.bat again.
pause
exit /b 1

:runfail
echo.
echo The first run failed. Open the newest file in the "logs" folder
echo and paste its contents to Claude.
pause
exit /b 1

:fail
echo.
echo Setup failed. Copy the messages above and paste them to Claude.
pause
exit /b 1
