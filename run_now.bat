@echo off
cd /d "%~dp0"
echo Updating IDX Screener (5-10 minutes)...
".venv\Scripts\python.exe" run_daily.py
if errorlevel 1 (
  echo.
  echo The run failed. Open the newest file in the "logs" folder and paste it to Claude.
  pause
  exit /b 1
)
echo Done. Open the website with website\start-web.bat to see the results.
pause
