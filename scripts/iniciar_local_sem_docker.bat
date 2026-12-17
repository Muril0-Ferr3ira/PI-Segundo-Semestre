@echo off
cd /d "%~dp0.."
echo ============================================================
echo   PONTOAZUL - INICIANDO LOCALMENTE (SEM DOCKER)
echo ============================================================
echo.

echo 1. Iniciando servidor Backend Laravel (Porta 8000)...
start "Pontoazul Backend (Laravel)" cmd /k "cd backend && php artisan serve --port=8000"

echo 2. Iniciando servidor Frontend React Vite (Porta 5173)...
start "Pontoazul Frontend (React)" cmd /k "cd frontend && npm run dev"

echo.
echo ============================================================
echo Servidores iniciados em segundo plano!
echo - Frontend: http://localhost:5173
echo - API:      http://localhost:8000/api/v1
echo ============================================================
pause
