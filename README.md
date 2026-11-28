# Pontoazul — Sistema de Ponto Eletrônico Inteligente

[![CI — Pontoazul](https://github.com/Muril0-Ferr3ira/PI-Segundo-Semestre/actions/workflows/ci.yml/badge.svg)](https://github.com/Muril0-Ferr3ira/PI-Segundo-Semestre/actions/workflows/ci.yml)

### Projeto Integrador (PI) | Arquitetura Corporativa com Docker, PHP Laravel 13, PostgreSQL e React.js

O **Pontoazul** é uma solução completa de controle de jornada de trabalho alinhada às diretrizes da **Portaria MTE 671/2021** (REP-P). O sistema oferece validação biométrica facial com suporte à webcam do navegador, geofencing por distância esférica (**fórmula de Haversine**), emissão de comprovante digital com **NSR** e assinatura criptográfica **HMAC-SHA256**, gestão de banco de horas em tempo real com exportação CSV e portal completo de liderança para homologação e gestão de equipe.

---

## Arquitetura do Projeto

```text
controle_ponto/
├── .github/workflows/ci.yml       # Pipeline CI (PHPUnit + Oxlint + Vite Build)
├── docker-compose.yml             # Orquestração (Postgres 16, PHP-FPM, Nginx, React)
├── docker/
│   ├── php/Dockerfile             # PHP 8.4-FPM com extensões PostgreSQL, GD e BCMath
│   ├── php/local.ini              # Timezone America/Sao_Paulo e limites de upload
│   ├── nginx/default.conf         # Nginx com cabeçalhos de segurança OWASP
│   └── frontend/Dockerfile        # Node 22 Alpine com Vite
├── backend/                       # API RESTful em PHP Laravel 13 + Sanctum
│   ├── app/
│   │   ├── Http/Controllers/Api/  # Auth, Ponto, Justificativa, Ajuste, BancoHoras, Gestor
│   │   ├── Http/Middleware/       # EnsureUserIsGestor (RBAC)
│   │   ├── Models/                # Eloquent Models e relacionamentos
│   │   └── Services/              # GeolocationService, BiometriaService, BancoHorasService, ComprovanteService
│   ├── database/
│   │   ├── migrations/            # Schema relacional + campos NSR/Hash Portaria 671
│   │   └── seeders/               # Dados iniciais de demonstração
│   ├── routes/api.php             # Rotas versionadas (/api/v1/...)
│   └── tests/                     # Testes Unitários e de Feature (PHPUnit)
├── frontend/                      # SPA React 19 + Vite + Lucide React
│   ├── .env.example               # Variável VITE_API_URL
│   └── src/
│       ├── components/            # ResponsiveAppLayout, FacialScannerModal, JustificativaModal, ComprovanteModal
│       ├── pages/                 # LoginView, HomePontoView, HistoricoView, JustificativasView, GestorDashboardView, MinhaContaView
│       └── services/api.js        # Cliente Axios com Bearer Token e tratamento 401
├── database/supabase/             # Referência SQL PostgreSQL/Supabase original
├── iniciar_com_docker.bat         # Inicialização 1-clique via Docker
└── iniciar_local_sem_docker.bat   # Inicialização 1-clique local (PHP + Node)
```

---

## Como Executar

### Opção 1: Via Docker (Recomendado)
Com o **Docker Desktop** em execução:

```bash
# 1. Subir todos os containers
docker compose up -d --build

# 2. Executar migrações e seeds
docker compose exec backend php artisan migrate --seed --force
```

Ou execute `iniciar_com_docker.bat` no Windows.

- **Frontend React**: [http://localhost:5173](http://localhost:5173)
- **Backend Laravel API**: [http://localhost:8000/api/v1](http://localhost:8000/api/v1)
- **Banco PostgreSQL**: `localhost:5432` (database: `controle_ponto`, user: `postgres`, pass: `postgres`)

### Opção 2: Desenvolvimento Local sem Docker (PHP 8.3+/8.4 + Node 22+)

```bash
# 1. Configurar Backend
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000

# 2. Em outro terminal, configurar Frontend
cd frontend
npm install
cp .env.example .env
npm run dev
```

Ou utilize `iniciar_local_sem_docker.bat` após a instalação inicial das dependências.

### Opção 3: Conectar o Backend Laravel ao Supabase (PostgreSQL em nuvem)
O schema Eloquent do Laravel (`usuario`, `empresa`, `funcionario`, `gestor`, `ponto`, `banco_horas`, `justificativa`, `ajuste_ponto`, `biometria_facial`, `personal_access_tokens`) é 100% compatível com o PostgreSQL do Supabase.

No `backend/.env`, configure a conexão `pgsql` (Transaction Pooler porta `6543` ou Direct porta `5432`):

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

> Use `DB_EMULATE_PREPARES=true` quando conectar via Supabase Transaction Pooler (PgBouncer na porta `6543`).

---

## Credenciais de Demonstração

| Perfil | E-mail | Senha | Funcionalidades |
|---|---|---|---|
| **Funcionária** | `marina@acme.com.br` | `123456` | Batida facial (webcam/simulação), GPS real ou simulado, comprovante REP-P (NSR + SHA-256), espelho mensal, exportação CSV, justificativas e ajustes |
| **Gestor / RH** | `rh@acme.com.br` | `123456` | Métricas da equipe, aprovação/rejeição com parecer, CRUD de colaboradores, espelho individual e configuração de geofencing da empresa |
| **Administrador** | `admin@pontoazul.com.br` | `123456` | Acesso administrativo completo ao portal de gestão |

---

## Endpoints da API REST (`/api/v1`)

### Autenticação (Sanctum)
- `POST /api/v1/auth/login` — Autentica usuário e emite Token Bearer.
- `GET /api/v1/auth/me` — Retorna dados do usuário autenticado.
- `POST /api/v1/auth/logout` — Revoga o token atual.

### Registro de Ponto & Comprovante REP-P
- `GET /api/v1/pontos/hoje` — Jornada do dia, próxima etapa e total de horas trabalhadas.
- `POST /api/v1/pontos/registrar` — Registra batida com Haversine, biometria facial, NSR e hash HMAC-SHA256 (`201` válido, `422` fora do raio/biometria inválida, `409` etapa duplicada/jornada completa).
- `GET /api/v1/pontos/historico` — Histórico paginado com filtros `data_inicio` e `data_fim`.
- `GET /api/v1/pontos/{id}/comprovante` — Comprovante digital oficial (Portaria MTE 671/2021).

### Banco de Horas, Justificativas & Ajustes
- `GET /api/v1/banco-horas?mes=YYYY-MM` — Resumo mensal do banco de horas e espelho agrupado por dia.
- `GET /api/v1/banco-horas/exportar?mes=YYYY-MM` — Exportação do espelho mensal em CSV (`UTF-8 BOM`).
- `GET /api/v1/justificativas` e `POST /api/v1/justificativas` — Listagem e envio de justificativas do colaborador.
- `GET /api/v1/ajustes` e `POST /api/v1/ajustes` — Listagem e solicitação de ajuste de horário.

### Portal do Gestor / RH (Protegido por RBAC `gestor`/`admin`)
- `GET /api/v1/gestor/dashboard` — Métricas da equipe e pendências.
- `GET /api/v1/gestor/justificativas?status=...` e `PATCH /api/v1/gestor/justificativas/{id}` — Fila e decisão de justificativas.
- `GET /api/v1/gestor/ajustes?status=...` e `PATCH /api/v1/gestor/ajustes/{id}` — Fila e homologação de ajustes.
- `GET /api/v1/gestor/funcionarios`, `POST /api/v1/gestor/funcionarios`, `PATCH /api/v1/gestor/funcionarios/{id}` — Gestão completa de colaboradores.
- `GET /api/v1/gestor/funcionarios/{id}/espelho?mes=YYYY-MM` — Espelho individual do colaborador.
- `GET /api/v1/gestor/empresa` e `PATCH /api/v1/gestor/empresa` — Consulta e edição de sede e raio de geofencing.

---

## Testes e Qualidade

```bash
# Backend (Unit + Feature)
cd backend && php artisan test

# Frontend (Lint + Build)
cd frontend && npm run lint && npm run build
```
