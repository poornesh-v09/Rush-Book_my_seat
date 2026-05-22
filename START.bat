@echo off
echo ================================================
echo  RUSH PARLOUR BOOKING SYSTEM - Quick Start
echo ================================================
echo.

REM Refresh PATH
set "PATH=%PATH%;C:\Program Files\nodejs"

echo [1/4] Checking Node.js...
node -v
if errorlevel 1 (
    echo ERROR: Node.js not found. Install from https://nodejs.org
    pause
    exit /b 1
)

echo.
echo [2/4] Starting Backend Server...
start "Rush Backend" cmd /k "cd /d %~dp0backend && node src/index.js"

timeout /t 3 >nul

echo.
echo [3/4] Starting Frontend...
start "Rush Frontend" cmd /k "cd /d %~dp0frontend && npm start"

echo.
echo ================================================
echo  Servers starting...
echo  Backend:  http://localhost:5000
echo  Frontend: http://localhost:3000
echo  Admin:    http://localhost:3000/admin
echo  Health:   http://localhost:5000/health
echo ================================================
echo.
echo NOTE: Configure .env with your PostgreSQL URL first!
echo Admin: admin@rushparlour.com / Admin@123
echo.
pause
