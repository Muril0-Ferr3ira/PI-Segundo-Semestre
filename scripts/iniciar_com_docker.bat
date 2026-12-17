@echo off
cd /d "%~dp0.."
echo ============================================================
echo   PONTOAZUL - SISTEMA DE PONTO ELETRONICO (PROJETO INTEGRADOR)
echo   Inicializando ambiente Docker (PostgreSQL + Laravel + React)
echo ============================================================
echo.

echo 1. Subindo os containers Docker...
docker compose up -d --build

echo.
echo 2. Executando migracoes e seeds do banco de dados...
timeout /t 5 /nobreak > nul
docker compose exec backend php artisan migrate --seed --force

echo.
echo ============================================================
echo   AMBIENTE INICIALIZADO COM SUCESSO!
echo.
echo   - Frontend React SPA:  http://localhost:5173
echo   - Backend Laravel API: http://localhost:8000/api/v1
echo   - Banco PostgreSQL:    localhost:5432 (controle_ponto)
echo.
echo   Credenciais para apresentacao:
echo   - Funcionario: marina@acme.com.br / 123456
echo   - Gestor RH:   rh@acme.com.br / 123456
echo ============================================================
pause
