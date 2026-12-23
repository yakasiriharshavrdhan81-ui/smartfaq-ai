@echo off
title SmartFAQ AI Server
echo ===================================================
echo   Starting SmartFAQ AI (FastAPI + NLP + React UI)
echo ===================================================
echo.
cd /d "%~dp0backend"
if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment not found. Please follow README.md setup steps.
    pause
    exit /b 1
)
echo Server running at: http://127.0.0.1:8000
echo API Docs (Swagger): http://127.0.0.1:8000/docs
echo Admin Dashboard:    http://127.0.0.1:8000/admin
echo Default Login:      admin / SmartFAQ@2026
echo.
start "" http://127.0.0.1:8000
".venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8000
pause
