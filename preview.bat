@echo off
cd /d "%~dp0"
title IDX Screener preview
".venv\Scripts\python.exe" serve.py
