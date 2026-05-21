@echo off
echo =======================================
echo      Stopping RepoMind Services
echo =======================================

echo [1/2] Stopping Backend (uvicorn)...
taskkill /F /FI "WINDOWTITLE eq RepoMind Backend*" /T >nul 2>&1
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr "0.0.0.0:8000"') DO taskkill /F /PID %%T >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Backend stopped.
) else (
    echo [!] Backend may already be stopped.
)

echo [2/2] Stopping Frontend (node)...
taskkill /F /FI "WINDOWTITLE eq RepoMind Frontend*" /T >nul 2>&1
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr "0.0.0.0:3000"') DO taskkill /F /PID %%T >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Frontend stopped.
) else (
    echo [!] Frontend may already be stopped.
)

echo =======================================
echo All RepoMind processes terminated.
echo =======================================
pause
