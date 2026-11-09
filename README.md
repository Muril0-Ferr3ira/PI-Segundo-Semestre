# ⏰ Pontoazul — Sistema de Ponto Eletrônico Inteligente
### Projeto Integrador (PI) | Arquitetura Corporativa com Docker, PHP Laravel e React.js

O **Pontoazul** é uma solução completa de controle de jornada de trabalho em conformidade com as diretrizes do Ministério do Trabalho (Portaria 671/2021). O sistema conta com validação biométrica facial, geofencing com cálculo de distância esférica (fórmula de Haversine), gestão de banco de horas em tempo real e portal de liderança para homologação de justificativas e ajustes.

---

## 🏛️ Arquitetura do Projeto

O ecossistema foi desacoplado em serviços conteinerizados via **Docker Compose**:

```text
controle_ponto/
├── docker-compose.yml           # Orquestração multi-container (Postgres, PHP-FPM, Nginx, React)
├── docker/
│   ├── php/Dockerfile           # PHP 8.4-FPM com extensões PostgreSQL, GD, BCMath e Composer
│   ├── php/local.ini            # Configurações de timezone e upload de imagens
│   ├── nginx/default.conf       # Servidor web Nginx configurado com headers OWASP
│   └── frontend/Dockerfile      # Node 22 Alpine com Vite em modo host
├── backend/                     # API REST em PHP Laravel 11/13
│   ├── app/
│   │   ├── Http/Controllers/Api # Auth, Ponto, Justificativa, Ajustes, BancoHoras, Gestor
│   │   ├── Models/              # Eloquent Models com relacionamentos estritos
│   │   └── Services/            # GeolocationService (Haversine), BiometriaService, BancoHorasService
│   ├── database/
│   │   ├── migrations/          # Schema relacional completo com índices otimizados
│   │   └── seeders/             # Dados reais prontos para homologação
│   └── routes/api.php           # Rotas RESTful versionadas (/api/v1/...)
├── frontend/                    # Single Page Application (React.js + Vite)
│   ├── src/
│   │   ├── components/          # IPhoneFrame, FacialScannerModal, JustificativaModal
│   │   ├── pages/               # LoginView, HomePontoView, HistoricoView, GestorDashboardView
│   │   └── services/api.js      # Cliente Axios com interceptor Bearer Token
├── database/                    # Especificações e referências SQL originais (Supabase/Postgres)
├── iniciar_com_docker.bat       # Script 1-clique para inicialização via Docker
└── iniciar_local_sem_docker.bat # Script 1-clique para desenvolvimento local direto
```

---

## 🚀 Como Executar

### Opção 1: Via Docker (Recomendado)
Certifique-se de que o **Docker Desktop** esteja aberto:
```bash
# 1. Subir todos os containers
docker compose up -d --build

# 2. Executar migrações e seeds automáticas
docker compose exec backend php artisan migrate --seed --force
```
Ou dê dois cliques no arquivo `iniciar_com_docker.bat`.

- **Frontend React**: [http://localhost:5173](http://localhost:5173)
- **Backend Laravel API**: [http://localhost:8000/api/v1](http://localhost:8000/api/v1)
- **Banco PostgreSQL**: `localhost:5432` (database: `controle_ponto`, user: `postgres`, pass: `postgres`)

---

### Opção 2: Localmente sem Docker
Caso prefira rodar diretamente no host Windows (PHP 8.4 e Node já instalados):
```bash
# Terminal 1 - Backend:
cd backend
php artisan serve --port=8000

# Terminal 2 - Frontend:
cd frontend
npm run dev
```
Ou dê dois cliques no arquivo `iniciar_local_sem_docker.bat`.

---

## 🔑 Credenciais para Teste e Apresentação do PI

| Perfil | E-mail | Senha | Funcionalidades |
|---|---|---|---|
| **Funcionária** | `marina@acme.com.br` | `123456` | Batida facial, simulação no raio / fora do raio, linha do tempo diária, espelho de ponto e solicitação de ajustes |
| **Gestor / RH** | `rh@acme.com.br` | `123456` | Métricas da equipe hoje, aprovação/rejeição de justificativas externas e homologação de ajustes de horários |
| **Administrador** | `admin@pontoazul.com.br` | `123456` | Acesso administrativo irrestrito |

---

## 📡 Principais Endpoints da API REST (`/api/v1`)

### Autenticação (Sanctum)
- `POST /api/v1/auth/login`: Autentica funcionário ou gestor e emite Token Bearer.
- `GET /api/v1/auth/me`: Retorna os dados completos do usuário autenticado.
- `POST /api/v1/auth/logout`: Revoga o token atual.

### Registro de Ponto & Geofencing
- `GET /api/v1/pontos/hoje`: Retorna as batidas do dia, próxima etapa esperada e horas trabalhadas hoje.
- `POST /api/v1/pontos/registrar`: Processa latitude, longitude, foto e biometria com cálculo esférico Haversine. Retorna `valido` (201) ou `fora_do_raio` (422).
- `GET /api/v1/pontos/historico`: Histórico paginado de batidas com filtros por data.

### Justificativas & Ajustes
- `POST /api/v1/justificativas`: Envia justificativa para ponto fora do raio ou esquecimento.
- `GET /api/v1/justificativas`: Lista justificativas do funcionário.
- `POST /api/v1/ajustes`: Solicita ajuste manual de horário em um registro.

### Banco de Horas
- `GET /api/v1/banco-horas`: Espelho mensal com saldo acumulado (+02h 15min), horas extras e débitos.

### Portal do Gestor / RH
- `GET /api/v1/gestor/dashboard`: Métricas da equipe (total, presentes hoje, pendências).
- `GET /api/v1/gestor/justificativas`: Fila de justificativas aguardando análise.
- `PATCH /api/v1/gestor/justificativas/{id}`: Aprovação ou reprovação de justificativa.
- `GET /api/v1/gestor/ajustes`: Fila de ajustes de horários aguardando homologação.
- `PATCH /api/v1/gestor/ajustes/{id}`: Homologação do ajuste.
- `GET /api/v1/gestor/funcionarios`: Listagem da equipe da empresa.
