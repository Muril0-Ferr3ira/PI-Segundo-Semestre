# Pontoazul — Backend (API Laravel)

API RESTful do sistema **Pontoazul** construída com PHP 8.4, Laravel 13 e Sanctum (`/api/v1`).

## Execução local

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

## Testes

```bash
php artisan test
```

Consulte o [README principal](../README.md) para detalhes sobre Docker, variáveis de ambiente (PostgreSQL/Supabase) e rotas da API.
