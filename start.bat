@echo off
setlocal

echo Starting Backend and Frontend...

start "Backend" cmd /k "cd /d ""%~dp0backend"" && npm start"
start "Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo 
