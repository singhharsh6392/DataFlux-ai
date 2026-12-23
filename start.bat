@echo off
cd /d "%~dp0"
title DataFlux AI
if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv || goto problem
)
".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto problem
".venv\Scripts\python.exe" run_platform.py
pause
exit /b
:problem
echo Check your Python installation and Internet connection.
pause
exit /b 1
