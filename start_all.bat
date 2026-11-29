@echo off
title CareGuard IoT - Complete System Launcher
echo ========================================================
echo   Launching Complete Elder Care Monitoring System
echo ========================================================
echo [1/2] Starting FastAPI Backend on http://localhost:8000 ...
start "ElderCare Backend" cmd /c "python backend/run.py"

timeout /t 3 /nobreak >nul

echo [2/2] Starting React Frontend on http://localhost:5173 ...
start "ElderCare Frontend" cmd /c "cd frontend && npm.cmd run dev"

timeout /t 3 /nobreak >nul

echo Opening browser...
start http://localhost:5173

echo ========================================================
echo   System running!
echo   Frontend : http://localhost:5173
echo   Backend  : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo ========================================================
