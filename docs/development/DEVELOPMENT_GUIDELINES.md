# Development Guidelines

**Project:** CaterFlow  
**Document:** Development Guidelines  
**Version:** 0.2
**Status:** Implementation-aligned development standards
**Last updated:** December 4, 2026

---

## 1. Purpose

This document defines the development standards and conventions for the CaterFlow codebase.

Its objectives are to:

- Maintain consistency across backend and frontend development.
- Encourage readable, maintainable, and testable code.
- Establish clear responsibilities between application layers.
- Reduce unnecessary coupling between modules.
- Prevent security and data-isolation mistakes.
- Make future contributions easier to review and understand.

These guidelines apply to all new features, bug fixes, refactoring, and infrastructure-related code.

## 2. General Development Principles

All development must follow these principles:

### 2.1 Readability First

Code should be easy to understand without requiring excessive comments or external explanations.

Prefer explicit and descriptive names over abbreviations.

### 2.2 Single Responsibility

Each module, class, and function should have a clearly defined responsibility.

### 2.3 Avoid Unnecessary Complexity

Do not introduce abstractions, patterns, or dependencies without a concrete need.

### 2.4 Reuse Without Overengineering

Common behavior should be reused when appropriate, but unrelated business concepts must not be forced into generic abstractions.

### 2.5 Explicit Business Rules

Business rules must be implemented in the backend and covered by tests.

The frontend must never be the only place where a business rule is enforced.

### 2.6 Consistency

Existing project conventions should be followed unless there is a documented reason to change them.

### 2.7 Tenant Isolation by Design

Every feature that accesses tenant-owned data must preserve
the authenticated tenant context.

Tenant isolation must be enforced by backend database access,
ownership validation, and authorization.

Frontend filtering alone is never sufficient.

### 2.8 Consistent Architectural Boundaries

New features must follow the existing project architecture
rather than introducing alternative patterns without
a documented technical reason.

### 2.9 Implementation-Aligned Documentation

Code, tests, and documentation must describe the same
implemented behavior.

Planned capabilities must be clearly distinguished
from implemented functionality.

### 2.10 Incremental Development

Features should be implemented in small, verifiable steps.

Each step should preserve existing functionality and
include appropriate validation.

## 3. Repository Organization

The project will use separate backend and frontend applications.

```text
caterflow/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── migrations/
│   ├── tests/
│   ├── .env.example
│   ├── alembic.ini
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── i18n/
│   │   ├── lib/
│   │   └── ...
│   ├── public/
│   └── package.json
├── docs/
├── .env.example
├── docker-compose.yml
└── README.md
```

The repository separates the backend API, frontend application,
database migrations, automated tests, and project documentation.

The backend follows a modular monolith with explicit API,
service, repository, schema, and model responsibilities.

The frontend uses the Next.js App Router and shared components,
with localized routes managed through next-intl.

The structure may evolve, but new directories and abstractions
must follow established project conventions.

## 4. Backend Development Standards

### 4.1 Technology

The backend currently uses:

- Python 3.12+.
- FastAPI.
- Pydantic and Pydantic Settings.
- SQLAlchemy 2.x.
- Alembic.
- PostgreSQL 17.
- Pytest.
- Ruff.
- Uvicorn.
- uv for Python dependency and environment management.

### 4.2 Modular Monolith

The current business capabilities include:

- Identity and Authentication.
- Platform Administration.
- Tenants and RBAC.
- Clients.
- Products and Categories.
- Menus.
- Quotations.
- Events.
- Workforce.
- Payments and Employee Payments.
- Expenses.
- Financial Management and Reporting.
- Financial Audit capabilities.

Storage and document generation remain planned capabilities.

Modules must not directly manipulate another module's
internal implementation.

Cross-module operations should use explicit service interfaces
or application use cases.

### 4.3 Suggested Module Structure

A module may use the following organization:

```text
backend/
└── app/
    ├── api/
    │   └── v1/
    │       ├── endpoints/
    │       └── router.py
    ├── core/
    ├── db/
    ├── models/
    ├── repositories/
    ├── schemas/
    ├── services/
    └── main.py
```

Not every module needs every directory.

Directories should only be introduced when they provide a meaningful separation of responsibilities.

The current implementation organizes backend responsibilities
through shared architectural layers.

New modules should follow this organization and keep
module-specific responsibilities clear.

Do not introduce a second module organization pattern
without an architectural decision.

### 4.4 Layer Responsibilities

**API layer**

- Defines HTTP endpoints.
- Validates request and response schemas.
- Applies authentication and authorization dependencies.
- Converts application results into HTTP responses.
- Must not contain complex business logic.

**Service / application layer**

- Implements use cases.
- Coordinates domain operations.
- Enforces business rules.
- Controls transaction boundaries where appropriate.
- Coordinates interactions between modules through explicit interfaces.

**Repository layer**

- Encapsulates database access.
- Implements queries and persistence operations.
- Enforces tenant-scoped query requirements.
- Must not contain HTTP-specific logic.

**Model / domain layer**

- Represents business entities and domain behavior.
- Defines domain-level invariants where appropriate.
- Must not depend on FastAPI request or response objects.

**Infrastructure layer**

- Provides technical integrations such as database sessions, storage adapters, email providers, and external services.

The exact implementation may vary by module, but responsibilities must remain clear.

### Architectural Enforcement

The following rules are mandatory:

- API routers must remain thin.
- Business logic must not be implemented inside routers.
- Services coordinate business operations and use cases.
- Repositories encapsulate database persistence and queries.
- Schemas define API input and output contracts.
- Models represent database entities.
- Database session management belongs to the database layer.
- Cross-module operations must preserve transaction boundaries.

Imports must remain at the top of Python files.

Avoid local imports inside functions unless there is
a justified technical reason, such as resolving a circular
dependency or deferring an optional dependency.

### 4.5 Python Conventions

- Follow PEP 8.
- Use type hints for function arguments and return values.
- Prefer descriptive names.
- Use `snake_case` for functions, variables, and modules.
- Use `PascalCase` for classes.
- Use `UPPER_SNAKE_CASE` for constants.
- Avoid functions with excessive responsibilities.
- Avoid deeply nested conditional logic.
- Use explicit exceptions rather than silently ignoring failures.
- Avoid mutable default arguments.
- Use asynchronous functions only where asynchronous I/O is actually required.

Additional project conventions:

- Use Ruff for linting.
- Follow the configured Ruff import sorting rules.
- Keep imports grouped and ordered consistently.
- Use explicit SQLAlchemy 2.x query patterns.
- Prefer dependency injection for database sessions
  and request-scoped dependencies.
- Avoid duplicating business rules across services.
- Keep functions focused on a single operation.

### 4.6 Pydantic Schemas

Pydantic schemas must explicitly define accepted and returned data.

Separate schemas should be used for different operations when their responsibilities differ.

Current project terminology uses Clients rather than
Customers in the business-facing API.

Schema naming should follow the established module
and domain terminology.

Examples:

- `ClientCreate`
- `ClientUpdate`
- `ClientResponse`
- `QuoteCreate`
- `QuoteUpdate`
- `QuoteResponse`

Do not expose SQLAlchemy models directly as API responses.

Sensitive internal fields must never be included in response schemas without an explicit requirement.

### 4.7 SQLAlchemy and Database Access

Use SQLAlchemy 2.x patterns.

Requirements:

- Use explicit database sessions.
- Use transactions for operations that modify related records.
- Avoid unnecessary database queries.
- Prevent N+1 query problems.
- Use eager loading where appropriate.
- Define relationships and constraints explicitly.
- Avoid raw SQL unless there is a justified technical need.
- Use parameterized queries for raw SQL.
- Keep database access inside repositories or clearly defined persistence components.

All tenant-owned queries must enforce the authorized tenant context.

### Tenant-Aware Database Sessions

Tenant-owned data must be accessed through the established
tenant-aware database session mechanism.

The current implementation uses:

`app.db.tenant_session.TenantSession`

The following rules are mandatory:

- Use the authenticated tenant context.
- Never accept a client-provided tenant identifier as
  sufficient authorization.
- Preserve tenant filtering when loading related entities.
- Validate ownership before associating records from
  different modules.
- Avoid raw SQL and bulk operations that bypass
  tenant-scoped protections.
- Use platform-level database access only through
  explicitly authorized platform workflows.

Platform administrator privileges must not implicitly
grant access to tenant business data.

PostgreSQL Row-Level Security is not currently the
primary tenant-isolation mechanism.

### 4.8 Database Migrations

Alembic must manage database schema changes.

Requirements:

- Every schema change must have a migration.
- Migrations must be reviewed before deployment.
- Destructive migrations require additional care.
- Existing production data must be considered.
- Migrations must be tested against representative database states.
- Schema changes must not be performed manually in production.

Migration files must be committed to version control.

The current migration workflow uses Alembic.

Before considering a schema change complete:

- Generate or update the appropriate migration.
- Review generated SQL and migration operations.
- Validate upgrade behavior.
- Verify model and database schema consistency.
- Consider existing tenant data and historical records.
- Preserve migration history.

Never delete or rewrite an already-applied migration
without a controlled recovery procedure.

### 4.9 Financial Calculations

Financial operations require additional care.

Requirements:

- Use `Decimal` for monetary calculations.
- Never use binary floating-point values for financial arithmetic.
- Use database `NUMERIC` columns for monetary values.
- Define rounding rules explicitly.
- Preserve historical financial snapshots.
- Keep estimated and actual amounts separate.
- Avoid duplicate expense recognition.
- Use transactions for operations involving multiple financial records.

Additional financial rules:

- Preserve the distinction between estimated and actual values.
- Keep operational event completion separate from
  financial settlement.
- Avoid recalculating historical quotations using
  subsequently modified catalog data.
- Preserve financial traceability when correcting
  completed operations.
- Require the appropriate permission, reason, and audit
  information for controlled financial corrections.
- Use database transactions when multiple financial
  records must remain consistent.

Financial summaries must not be presented as complete
accounting reconciliation unless that capability has
been implemented and validated.

Financial calculations must be implemented in reusable backend services and covered by dedicated tests.

## 5. Frontend Development Standards

### 5.1 Technology

The frontend currently uses:

- Next.js 16.
- React 19.
- TypeScript.
- Tailwind CSS v4.
- Radix UI and shadcn/ui components.
- Lucide React icons.
- next-intl for internationalization.
- ESLint for linting.

### 5.2 Feature-Based Organization

The frontend should be organized by business feature rather than placing all application logic in a single global directory.

Suggested structure:

```text
frontend/
└── src/
    ├── app/
    │   ├── [locale]/
    │   │   ├── (platform)/
    │   │   └── (tenant)/
    │   └── api/
    ├── components/
    │   ├── layout/
    │   └── ...
    ├── i18n/
    └── lib/
```

The current frontend uses the Next.js App Router,
localized route segments, and route groups to separate
platform and tenant-facing application areas.

Shared UI components belong in the components directory.

API communication and reusable application utilities
belong in the lib directory.

New directories should follow the existing structure
rather than introducing an alternative feature architecture
without a clear benefit.

The final structure may be adjusted as the frontend grows.

### 5.3 React Components

Components should have a clear responsibility.

Requirements:

- Prefer small, reusable components.
- Separate presentation from complex application logic.
- Avoid excessively large page components.
- Use shared components for repeated interface patterns.
- Keep business rules out of purely presentational components.
- Avoid unnecessary state and effects.
- Use React Server Components where appropriate.
- Use Client Components only when browser interaction or client-side state requires them.

Additional conventions:

- Use `"use client"` only when client-side behavior requires it.
- Keep API communication out of presentational components
  whenever practical.
- Use the established shared layout and modal components.
- Prefer the existing navigation and routing abstractions.
- Avoid duplicating API request and error-handling logic.
- Preserve consistent loading, empty, success, and error states.

### 5.4 TypeScript

TypeScript must be used throughout the frontend.

Requirements:

- Avoid `any`.
- Define explicit interfaces or types for API contracts.
- Reuse types when appropriate.
- Handle nullable and optional values explicitly.
- Avoid unsafe type assertions.
- Keep frontend types aligned with backend API contracts.

Additional conventions:

- Keep API response types explicit.
- Avoid duplicating types unnecessarily.
- Use the established API client types and error handling.
- Handle optional fields and nullable values explicitly.
- Do not suppress TypeScript errors merely to make
  a build pass.

### 5.5 API Communication

Frontend API communication must use a centralized service layer.

Requirements:

- Avoid duplicating HTTP configuration across components.
- Centralize API base URL configuration.
- Handle authentication consistently.
- Normalize API errors.
- Handle loading, success, empty, and error states.
- Avoid placing authorization decisions exclusively in frontend code.

### Backend-for-Frontend Communication

The frontend communicates with the backend through
Next.js Route Handlers.

The shared API client uses internal routes under:

`/api/backend/`

Authentication and session handling are coordinated
through server-side routes and HttpOnly cookies.

Requirements:

- Use the shared `apiRequest` client for tenant API calls
  whenever applicable.
- Do not duplicate authentication refresh logic.
- Do not expose access or refresh tokens to browser JavaScript.
- Preserve same-origin credential handling.
- Keep backend authorization as the source of truth.
- Do not bypass the established BFF architecture
  through direct browser-to-backend requests.

The backend remains the source of truth for permissions and business rules.

### 5.6 UI Components and Design Consistency

Tailwind CSS and shadcn/ui will be used to maintain consistent interface patterns.

Requirements:

- Reuse common form, dialog, table, and navigation components.
- Maintain consistent spacing and typography.
- Provide accessible labels and interaction states.
- Support responsive layouts.
- Avoid duplicating large blocks of styling.
- Keep tenant branding configurable rather than hardcoded.

The current interface uses shared design conventions:

- Primary color: `#173d35`.
- Secondary color: `#d6a45d`.
- Background color: `#f5f6f2`.
- Domine as the primary display typography.

New interfaces should reuse the existing design system
and shared components rather than introducing unrelated
visual conventions.

Use Lucide React icons and maintain consistent
interaction, spacing, and responsive behavior.

### 5.7 Internationalization

All user-facing text must support the application's localization strategy.

Requirements:

- Do not hardcode interface text directly into components when it should be translated.
- Use translation keys.
- Support Portuguese, Spanish, and English.
- Format dates, numbers, and currencies according to the selected locale.
- Use the tenant's configured timezone for business dates and times.
- Generate PDFs in the selected language where supported.

The current application supports the following locale routes:

- Portuguese (`pt`).
- Spanish (`es`).
- English (`en`).

The initial application defaults include:

- Currency: EUR.
- Business timezone: Europe/Madrid.

These defaults must not be confused with a complete
tenant-specific localization settings system.

All new user-facing text must use next-intl translation
messages rather than hardcoded strings.

Translation coverage must be maintained across all
supported locales when adding or modifying interface text.

## 6. Naming Conventions

### 6.1 Backend

| Element | Convention | Example |
|---|---|---|
| Modules | snake_case | `quotations` |
| Files | snake_case | `quotation_service.py` |
| Classes | PascalCase | `QuotationService` |
| Functions | snake_case | `create_quotation` |
| Variables | snake_case | `tenant_id` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_CURRENCY` |

### 6.2 Frontend

| Element | Convention | Example |
|---|---|---|
| Components | PascalCase | `QuotationForm.tsx` |
| Hooks | camelCase with `use` | `useCustomers.ts` |
| Functions | camelCase | `createQuotation` |
| Variables | camelCase | `tenantId` |
| Types and interfaces | PascalCase | `QuotationResponse` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_PAGE_SIZE` |

### Additional Naming Rules

Backend:

- Use domain terminology consistently.
- Prefer `client` over `customer` in new client-management
  code and API contracts.
- Use `quote` where it matches the established quotation
  module terminology.

Frontend:

- Use kebab-case for route and directory names where
  consistent with the existing App Router structure.
- Use PascalCase for React component files.
- Use camelCase for hooks, utilities, and functions.
- Keep translation keys consistent with their message
  namespace and feature responsibility.

Naming must communicate intent and business meaning.

## 7. Error Handling

Errors must be handled consistently across the application.

### 7.1 Backend

The backend must distinguish between:

- Validation errors.
- Authentication errors.
- Authorization errors.
- Resource not found errors.
- Business rule violations.
- Conflict errors.
- Unexpected internal errors.

Expected business errors should be raised through
the established application exception patterns.

Routers must translate application outcomes into
appropriate HTTP responses without duplicating
business validation.

Unexpected errors must not expose SQL statements,
stack traces, secrets, or internal infrastructure details.

### 7.2 Frontend

The frontend must:

- Display understandable error messages.
- Avoid exposing stack traces or internal API details.
- Preserve form data when practical.
- Provide clear validation feedback.
- Handle expired sessions consistently.
- Distinguish between network failures and application errors.

The frontend should use the shared `ApiError` abstraction
and centralized API response handling.

Authentication expiration must use the existing session
refresh mechanism.

Do not implement independent refresh-token workflows
inside individual pages or components.

## 8. Security Requirements During Development

Security must be considered in every feature.

Mandatory rules:

- Never trust frontend-provided tenant identifiers without backend validation.
- Never rely on hidden buttons or frontend routes for authorization.
- Never expose secrets in source code.
- Never log passwords, tokens, or credentials.
- Validate all external input.
- Enforce tenant ownership in database queries.
- Verify permissions before sensitive operations.
- Protect file uploads and downloads.
- Use secure password and session handling.
- Add security tests for sensitive operations.

Additional mandatory requirements:

- Keep platform administration separate from tenant access.
- Validate tenant ownership when associating related records.
- Preserve permission checks in backend services and endpoints.
- Do not expose internal database identifiers as a substitute
  for authorization.
- Treat imported, uploaded, and externally supplied data
  as untrusted input.
- Preserve historical quotation snapshots.
- Require controlled authorization and traceability
  for financial corrections.
- Never assume that hiding a UI action enforces a permission.

Security requirements are detailed in `SECURITY.md`.

## 9. Testing Standards

Tests must be created alongside application features.

Backend tests must cover:

- Unit behavior.
- Application services.
- API endpoints.
- Database operations.
- Tenant isolation.
- Authorization.
- Financial calculations.
- Error scenarios.

Frontend tests must cover:

- Component behavior.
- Form validation.
- User interactions.
- Loading and error states.
- Feature-level workflows.

### Current Testing Practices

Backend automated testing uses Pytest with PostgreSQL.

The project has a dedicated test database configuration
through `TEST_DATABASE_URL`.

Backend changes should include tests for:

- Tenant isolation.
- Permission enforcement.
- Ownership validation.
- Transaction behavior.
- Business rule enforcement.
- Error and conflict scenarios.

Frontend validation currently includes:

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

Comprehensive frontend component and end-to-end automation
remain future improvements.

See `TESTING.md` for the current testing strategy
and implementation status.

Critical end-to-end workflows must be tested before production releases.

See `TESTING.md`.

## 10. Code Quality and Tooling

The project should use automated tools to maintain code quality.

### 10.1 Backend

Current tools:

- Ruff for linting and formatting.
- Pytest for automated tests.
- uv for dependency and environment management.
- Alembic for database migrations.

Additional tools such as Mypy and dependency vulnerability
scanning may be evaluated when justified.

The project does not currently enforce a separate
static type-checking pipeline through Mypy.

### 10.2 Frontend

Current tools:

- ESLint for linting.
- TypeScript compiler for type checking.
- Next.js production build for build validation.
- npm for frontend package management.

The following tools are not currently configured
as part of the frontend test pipeline:

- Prettier.
- Vitest.
- React Testing Library.
- Playwright.

They may be introduced when automated frontend
and end-to-end testing becomes a project priority.

### 10.3 Continuous Integration
Automated CI/CD workflows are not currently configured.

The checks described in this section represent the
expected future quality pipeline.

Until CI is implemented, developers must execute
the relevant validation commands locally before
considering a change complete.

CI pipelines should execute:

1. Dependency installation using lockfiles.
2. Formatting and lint checks.
3. Static type checks.
4. Backend tests.
5. Frontend tests.
6. Production build validation.
7. Dependency security checks where configured.

A change should not be merged if mandatory quality checks fail.

## 11. Git and Commit Conventions

Git must be used for all project development.

Commit messages should follow a consistent convention.

Recommended format:

```text
<type>: <short description>
```

Examples:

```text
feat: add customer management
fix: prevent cross-tenant customer access
docs: update authentication guidelines
test: add quotation calculation tests
refactor: simplify payment service
chore: configure backend linting
```

Suggested commit types:

- `feat`: New functionality.
- `fix`: Bug fixes.
- `docs`: Documentation changes.
- `test`: Test-related changes.
- `refactor`: Code restructuring without intended behavior changes.
- `chore`: Maintenance and tooling.
- `security`: Security-related changes.

### Repository Workflow

Changes should be grouped by logical responsibility.

Avoid combining unrelated feature development,
database migrations, refactoring, and documentation
changes in a single commit when they can be reviewed
independently.

Before committing, review:

- Changed files.
- Unintended generated files.
- Environment files and secrets.
- Database migration consistency.
- Test and quality-check results.

Commits should be small enough to review and describe one coherent change.

## 12. Pull Request and Code Review

Before merging a change, review:

- Whether the implementation satisfies the requirement.
- Whether business rules are enforced in the backend.
- Whether tenant isolation is preserved.
- Whether authorization is correct.
- Whether tests cover expected behavior and failure scenarios.
- Whether database migrations are included when needed.
- Whether translations are included.
- Whether documentation needs updating.
- Whether secrets or sensitive data were introduced accidentally.
- Whether existing architectural patterns were preserved.
- Whether API routers remain free of business logic.
- Whether tenant-aware database access is maintained.
- Whether historical financial and quotation data remain consistent.
- Whether all supported locale translations were updated.
- Whether the change introduces unimplemented assumptions into documentation.
- Whether local lint, type-checking, tests, and build validation were executed as applicable.

Security-sensitive changes must receive additional scrutiny.

## 13. Documentation Requirements

Documentation must evolve with the codebase.

When introducing a significant feature, update relevant documentation.

Examples:

- New business rules: update `BUSINESS_RULES.md`.
- New user workflows: update `USER_FLOWS.md`.
- Architectural changes: update architecture documentation and create an ADR when appropriate.
- New environment variables: update deployment documentation and `.env.example`.
- API changes: update the API documentation.
- New test procedures: update `TESTING.md`.

Documentation changes must distinguish between:

- Implemented and validated functionality.
- Implemented functionality with incomplete workflows.
- Planned functionality.
- Deferred technical decisions.

A feature must not be described as production-ready
only because its backend or frontend implementation exists.

Business behavior, API contracts, permissions,
database constraints, and operational requirements
must remain consistent across documentation.

Documentation must describe implemented behavior accurately and must not present planned functionality as already available.

## 14. Development Workflow

The recommended workflow for each feature is:

1. Review the relevant product and architecture requirements.
2. Define the expected behavior and acceptance criteria.
3. Identify affected modules and data entities.
4. Review security and tenant-isolation implications.
5. Implement backend schemas and business logic.
6. Implement persistence and migrations when necessary.
7. Create backend tests.
8. Implement frontend integration and interface.
9. Add frontend tests where appropriate.
10. Run quality checks.
11. Review documentation.
12. Commit the completed change.

### Practical Implementation Rules

Before modifying an existing feature:

1. Inspect the current implementation.
2. Identify existing services, repositories, schemas,
   components, and translation keys.
3. Reuse existing patterns whenever appropriate.
4. Identify affected permissions and tenant boundaries.
5. Check whether a database migration is required.
6. Implement the smallest coherent change.
7. Run focused tests and quality checks.
8. Run broader validation when the change affects
   shared behavior or multiple modules.

Avoid replacing complete files when a targeted modification
is sufficient.

Preserve unrelated existing functionality and avoid
unnecessary refactoring during feature implementation.

Features should be implemented in small, verifiable increments.

## 15. Final Principles
The existing implementation is the primary reference for architectural conventions.

New development must preserve the established separation between API, services, repositories, models, and schemas.

Tenant isolation, backend authorization, financial integrity, historical data consistency, and localization are mandatory considerations for every relevant feature.

The project should evolve incrementally, prioritizing validated business workflows over premature infrastructure or architectural complexity.

The CaterFlow codebase must prioritize clarity, correctness, security, and maintainability.

The architecture should remain a modular monolith unless concrete requirements justify a different approach.

Developers must avoid unnecessary complexity while preserving clear boundaries between business modules.

All critical business rules, financial calculations, permissions, and tenant-isolation requirements must be enforced by the backend and covered by automated tests.

**End of document.**