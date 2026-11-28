# PI-Segundo-Semestre — Pontoazul

[![CI — Pontoazul](https://github.com/Muril0-Ferr3ira/PI-Segundo-Semestre/actions/workflows/ci.yml/badge.svg)](https://github.com/Muril0-Ferr3ira/PI-Segundo-Semestre/actions/workflows/ci.yml)

Projeto Integrador do 2º semestre de **Desenvolvimento de Software Multiplataforma (Fatec)**.

O **Pontoazul** é um sistema de controle de ponto eletrônico web e responsivo alinhado às diretrizes da **Portaria MTE 671/2021** (REP-P), com validação biométrica facial, geofencing por distância esférica (**fórmula de Haversine**), emissão de comprovante digital com **NSR** e hash **HMAC-SHA256**, espelho mensal de marcações com exportação CSV e portal de liderança para homologação de justificativas, ajustes e gestão da equipe.

---

## Integrantes do Grupo

| Foto | Integrante | GitHub |
|---|---|---|
| <img src="https://avatars.githubusercontent.com/u/314473361?v=4" width="64" alt="Murilo de Jesus Ferreira" /> | **Murilo de Jesus Ferreira** | [@Muril0-Ferr3ira](https://github.com/Muril0-Ferr3ira) |
| <img src="https://avatars.githubusercontent.com/u/150678521?v=4" width="64" alt="Maria Clara de Souza" /> | **Maria Clara de Souza** | [@MClara-sz](https://github.com/MClara-sz) |
| <img src="https://avatars.githubusercontent.com/u/323730368?v=4" width="64" alt="Mélani de Souza Gonçalves" /> | **Mélani de Souza Gonçalves** | [@sz157](https://github.com/sz157) |
| <img src="https://avatars.githubusercontent.com/u/321148334?v=4" width="64" alt="Douglas Malta" /> | **Douglas Malta** | [@DouglasMalta](https://github.com/DouglasMalta) |
| <img src="https://avatars.githubusercontent.com/u/321139314?v=4" width="64" alt="Giovana Kiill" /> | **Giovana Kiill** | [@gkiill](https://github.com/gkiill) |
| <img src="https://avatars.githubusercontent.com/u/318371831?v=4" width="64" alt="Júlio Cezar Moreira Ferreira" /> | **Júlio Cezar Moreira Ferreira** | [@juliocezarmoreiraferreira3-alt](https://github.com/juliocezarmoreiraferreira3-alt) |

---

## Stack & Arquitetura

- **Backend:** PHP 8.4 + Laravel 13 + Sanctum (API RESTful `/api/v1`)
- **Frontend:** React 19 + Vite + Lucide React
- **Banco de Dados:** PostgreSQL (Supabase / Docker) ou SQLite para desenvolvimento local
- **Infraestrutura:** Docker Compose (PostgreSQL, PHP-FPM, Nginx, Node) e GitHub Actions CI

```text
├── .github/workflows/ci.yml       # Pipeline CI (PHPUnit + Oxlint + Vite Build)
├── docker-compose.yml             # Orquestração multi-container
├── docker/                        # Dockerfiles (PHP 8.4, Nginx, Node 22)
├── backend/                       # API RESTful Laravel 13 + Sanctum
│   ├── app/
│   │   ├── Http/Controllers/Api/  # Auth, Ponto, Justificativa, Ajuste, Gestor
│   │   ├── Http/Middleware/       # EnsureUserIsGestor (RBAC)
│   │   ├── Models/                # Models alinhados ao schema Supabase
│   │   └── Services/              # GeolocationService, BiometriaService, JornadaService, ComprovanteService
│   ├── database/
│   │   ├── migrations/            # Migrations idempotentes (schema Supabase/SQLite)
│   │   └── seeders/               # Dados iniciais de demonstração
│   ├── routes/api.php             # Rotas versionadas (/api/v1)
│   └── tests/                     # Testes Unitários e de Feature (PHPUnit)
├── frontend/                      # SPA React + Vite
├── database/supabase/             # Schema SQL de referência (PostgreSQL/Supabase)
├── iniciar_com_docker.bat         # Inicialização rápida via Docker
└── iniciar_local_sem_docker.bat   # Inicialização rápida local (PHP + Node)
```

---

## Como Executar

### 1. Via Docker
Com o **Docker Desktop** em execução:

```bash
docker compose up -d --build
docker compose exec backend php artisan migrate --seed --force
```

- **Frontend:** http://localhost:5173
- **API:** http://localhost:8000/api/v1

### 2. Localmente sem Docker (PHP 8.3+/8.4 + Node 22+)

```bash
# Backend
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000

# Frontend (outro terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

### 3. Conectando ao Supabase (PostgreSQL em nuvem)
No `backend/.env`, configure a conexão `pgsql`:

```env
DB_CONNECTION=pgsql
DB_HOST=aws-0-sa-east-1.pooler.supabase.com
DB_PORT=6543
DB_DATABASE=postgres
DB_USERNAME=postgres.<PROJECT_REF>
DB_PASSWORD=<SENHA_DO_BANCO_SUPABASE>
DB_SSLMODE=require
DB_EMULATE_PREPARES=true
SESSION_DRIVER=cookie
CACHE_STORE=file
QUEUE_CONNECTION=sync
```

---

## Credenciais de Teste

| Perfil | E-mail | Senha |
|---|---|---|
| **Funcionária** | `marina@acme.com.br` | `123456` |
| **Gestor / RH** | `rh@acme.com.br` | `123456` |
| **Administrador** | `admin@pontoazul.com.br` | `123456` |

---

## Principais Endpoints (`/api/v1`)

- **Autenticação:** `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- **Ponto & Espelho:** `GET /pontos/hoje`, `POST /pontos/registrar`, `GET /pontos/historico`, `GET /pontos/espelho`, `GET /pontos/exportar`, `GET /pontos/{id}/comprovante`
- **Ocorrências:** `GET/POST /justificativas`, `GET/POST /ajustes`
- **Portal Gestor / RH (RBAC):** `GET /gestor/dashboard`, `GET/PATCH /gestor/justificativas`, `GET/PATCH /gestor/ajustes`, `GET/POST/PATCH /gestor/funcionarios`, `GET /gestor/funcionarios/{id}/espelho`, `GET/PATCH /gestor/empresa`

---

## Testes

```bash
# Backend
cd backend && php artisan test

# Frontend
cd frontend && npm run lint && npm run build
```
