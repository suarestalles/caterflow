# CaterFlow

**Multi-tenant SaaS platform for catering and event management.**

CaterFlow is a white-label platform designed to help catering businesses manage their commercial, operational, workforce, and financial workflows in one place.

The project follows a modular monolith architecture, with a FastAPI backend, a Next.js web application, and PostgreSQL persistence. It is designed to support multiple catering companies within a shared application while enforcing tenant-level data isolation and permission-based access control.

> **Project status:** Active development. The core backend modules and tenant-facing application are implemented and undergoing validation. Production deployment and real-world MVP validation remain separate milestones.

---

## Overview

CaterFlow aims to replace fragmented workflows based on spreadsheets, messaging applications, and manual records with a centralized management platform.

The application supports two operational contexts:

- **Platform Administration:** global administration of tenants, users, and platform memberships.
- **Tenant Application:** company-level management of customers, catalog, menus, quotations, events, workforce, and financial operations.

The platform is designed for an international audience, with Portuguese, Spanish, and English localization.

## Key Features

### Platform Administration

- Tenant management and lifecycle operations.
- Global user administration.
- Tenant membership management.
- Separate platform authentication and administration context.

### Company Management

- Tenant-scoped authentication and access.
- User and membership management.
- Role-based access control (RBAC).
- Permission-based authorization.

### Commercial Management

- Customer registration and management.
- Product and service catalog.
- Product categories and subcategories.
- Menu and menu-item management.
- Quotation creation and management.
- Quotation items, pricing, discounts, and totals.
- Commercial data snapshots for historical consistency.

### Event Operations

- Event creation and management.
- Event status tracking.
- Accepted quotation association.
- Staff assignment management.
- Employee and freelancer management.
- Event-level operational and financial information.

### Financial Management

- Payment registration and tracking.
- Payment installments and receivables.
- Expense management and expense payments.
- Employee compensation payments.
- Financial overview and reporting endpoints.
- Financial audit records and controlled corrections.

Feature availability and completion criteria are documented in the product and development documentation. The presence of an API or interface does not, by itself, mean that every end-to-end workflow has completed release validation.

## Technology Stack

| Area | Technology |
|---|---|
| Backend language | Python 3.12+ |
| Backend framework | FastAPI |
| Data validation | Pydantic |
| ORM | SQLAlchemy 2.x |
| Database | PostgreSQL 17 |
| Database migrations | Alembic |
| Backend dependency management | uv |
| Backend testing | Pytest |
| Python linting and formatting | Ruff |
| Frontend framework | Next.js 16 |
| UI library | React 19 |
| Frontend language | TypeScript |
| Styling | Tailwind CSS v4 |
| UI components | Radix UI / shadcn |
| Internationalization | next-intl |
| Icons | Lucide React |
| Local database environment | Docker Compose |

## Architecture

CaterFlow follows a **modular monolith** architecture.

The backend is organized around business modules and separates HTTP handling, application services, data access, and persistence responsibilities.

The frontend uses Next.js Route Handlers as a Backend-for-Frontend (BFF) layer. Browser requests are routed through the frontend before reaching the FastAPI API.

```text
                    Browser
                       |
                       v
              Next.js Application
                 (Frontend / BFF)
                       |
                       v
                FastAPI Backend
                       |
          +------------+------------+
          |            |            |
          v            v            v
       Services    Repositories   Security
          |            |
          +------------+
                       |
                       v
                  PostgreSQL
```

### Architectural Principles

- Modular monolith instead of premature microservices.
- Clear separation between API, service, and repository responsibilities.
- Business rules enforced by the backend.
- Tenant-aware database access.
- Permission-based authorization.
- Database schema evolution managed through Alembic migrations.
- Monetary calculations using decimal arithmetic.
- Historical commercial and financial data preservation.

### Multi-Tenancy

CaterFlow uses a shared PostgreSQL database and schema for multiple tenants.

Tenant isolation is enforced at the application level through tenant-aware SQLAlchemy sessions, ORM query criteria, service-level ownership checks, and database constraints where applicable.

Platform administration uses a separate access context from regular tenant operations.

**PostgreSQL Row-Level Security (RLS) is deferred and is not part of the current enforcement model.**

## Internationalization

The frontend localization foundation supports:

- English (`en`)
- Spanish (`es`)
- Portuguese (`pt`)

The default locale is Spanish. Locale-specific routes are handled through next-intl.

Date, time, and currency formatting should follow the applicable tenant and locale configuration.

## Repository Structure

```text
caterflow/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   └── services/
│   ├── migrations/
│   ├── tests/
│   ├── pyproject.toml
│   ├── uv.lock
│   └── alembic.ini
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── i18n/
│   │   └── lib/
│   ├── messages/
│   └── package.json
│
├── docs/
│   ├── product/
│   ├── architecture/
│   ├── development/
│   └── adr/
│
├── .env.example
├── docker-compose.yml
└── README.md
```

## Getting Started

### Prerequisites

Install the following tools:

- Python 3.12 or newer.
- [uv](https://docs.astral.sh/uv/)
- Node.js and npm.
- Docker Desktop with Docker Compose.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/suarestalles/caterflow.git
cd caterflow
```

### 2. Configure the environment

Create the root environment file:

**PowerShell:**

```powershell
Copy-Item .env.example .env
```

Set a local PostgreSQL password in `.env`.

Create the backend environment file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Configure the database connection and a strong random JWT secret in `backend/.env`.

The example environment files are intended for local development. Do not reuse example credentials or development secrets in production.

### 3. Start PostgreSQL

From the repository root:

```bash
docker compose up -d db
```

The Compose configuration starts PostgreSQL 17 and persists database data in a Docker volume.

### 4. Set up the backend

```powershell
cd backend
uv sync
```

Apply database migrations:

```powershell
uv run alembic upgrade head
```

Start the API:

```powershell
uv run uvicorn app.main:app --reload
```

The FastAPI application will be available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 5. Set up the frontend

Open another terminal from the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

The Next.js development server will be available at:

```text
http://localhost:3000
```

The frontend uses Next.js Route Handlers to communicate with the backend. Configure the local backend connection according to the application's environment configuration before using the application.

## Testing and Code Quality

### Backend

Run the automated test suite:

```powershell
cd backend
uv run pytest
```

Run Ruff checks:

```powershell
uv run ruff check .
```

Check formatting:

```powershell
uv run ruff format --check .
```

Backend integration tests use a dedicated PostgreSQL test database configured through `TEST_DATABASE_URL`.

**Important:** configure the test database separately from the development database. Test setup may perform destructive schema operations against the configured test database.

### Frontend

Run linting:

```powershell
cd frontend
npm run lint
```

Run TypeScript checks:

```powershell
npx tsc --noEmit
```

Validate the production build:

```powershell
npm run build
```

Frontend automated test scripts are not currently configured in `package.json`.

## Documentation

The `docs/` directory contains the product, architecture, development, and architectural decision documentation.

| Area | Document |
|---|---|
| Documentation index | [docs/README.md](docs/README.md) |
| Product requirements | [PRD.md](docs/product/PRD.md) |
| MVP scope | [MVP_SCOPE.md](docs/product/MVP_SCOPE.md) |
| User workflows | [USER_FLOWS.md](docs/product/USER_FLOWS.md) |
| Business rules | [BUSINESS_RULES.md](docs/product/BUSINESS_RULES.md) |
| System architecture | [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) |
| Multi-tenancy | [MULTI_TENANCY.md](docs/architecture/MULTI_TENANCY.md) |
| Authentication | [AUTHENTICATION.md](docs/architecture/AUTHENTICATION.md) |
| Database design | [DATABASE.md](docs/architecture/DATABASE.md) |
| Security | [SECURITY.md](docs/architecture/SECURITY.md) |
| Development roadmap | [ROADMAP.md](docs/development/ROADMAP.md) |
| Development guidelines | [DEVELOPMENT_GUIDELINES.md](docs/development/DEVELOPMENT_GUIDELINES.md) |
| Testing strategy | [TESTING.md](docs/development/TESTING.md) |
| Deployment strategy | [DEPLOYMENT.md](docs/development/DEPLOYMENT.md) |
| Architecture Decision Records | [docs/adr/README.md](docs/adr/README.md) |

## Current Project Status

CaterFlow is under active development.

The repository currently contains:

- A FastAPI backend with tenant-aware business modules.
- Platform and tenant authentication contexts.
- Tenant membership and permission-based RBAC.
- Platform administration interfaces.
- Tenant-facing application interfaces.
- Commercial, operational, workforce, and financial API modules.
- PostgreSQL persistence and Alembic migrations.
- Automated backend tests.
- A localized Next.js frontend.

The next milestones focus on consolidating end-to-end workflows, validating the MVP with the initial business user, completing production security and infrastructure preparation, and deploying the application.

The project should not be considered production-ready solely because its core modules and automated tests are available.

## License

No open-source license has been declared yet. All rights are reserved unless a license is added to this repository.