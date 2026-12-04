CaterFlow — System Architecture
Version: 0.3
Status: Implementation-aligned architecture; backend and tenant-facing application implemented, production deployment pending
Architecture Style: Modular Monolith
Deployment Model: Cloud SaaS (target architecture)
Initial Market: Spain
Last updated: December 4, 2026

## 1. Architecture Overview
CaterFlow uses a modular monolith as its target and current backend architecture. The backend is a single FastAPI application organized into business modules and shared infrastructure. The application uses PostgreSQL through SQLAlchemy and exposes versioned REST endpoints.

The current product architecture consists of:
- A web frontend built with Next.js, React and TypeScript.
- A centralized backend API built with FastAPI.
- A Next.js Backend-for-Frontend (BFF) layer using Route Handlers.
- A shared PostgreSQL database and schema for all tenants.
- Application-level tenant isolation enforced through tenant-aware sessions, authorization and database constraints.
- Alembic-managed database migrations.
- A modular backend organized around business domains and shared infrastructure.
- A storage abstraction planned for file-based features.

The backend foundation and core business modules are implemented, including identity and access management, tenants, clients, catalog, menus, quotations, events, workforce, payments, expenses and financial capabilities.

The tenant-facing application provides interfaces for the implemented business modules. Formal quotation approval and conversion, complete financial reconciliation, unified audit coverage, document generation, production infrastructure and end-to-end release validation remain incomplete.

The architecture prioritizes:
- Maintainability and clear module boundaries.
- Tenant data isolation.
- Server-side security and authorization.
- Consistent business rules.
- Exact financial calculations.
- Testability and controlled schema evolution.
- Operational reliability without premature infrastructure complexity.
Microservices are not required for the MVP.

## 2. Technology Stack
### 2.1 Frontend

Status: Frontend foundation, Platform Admin application and core tenant-facing application implemented.

Technology | Responsibility | Status
---|---|---
Next.js 16 | Web application framework | Implemented
React | User interface | Implemented
TypeScript | Static typing | Implemented
Tailwind CSS v4 | Styling | Implemented
shadcn/ui | Reusable interface components | Implemented
next-intl | Internationalization and locale routing | Implemented

The frontend uses Next.js Route Handlers as a Backend-for-Frontend (BFF) layer. Browser requests are routed through the frontend before reaching the FastAPI backend.

Authentication tokens are stored in HttpOnly cookies. The browser does not store access or refresh tokens in localStorage.

The Platform Admin application currently supports:
- Platform administrator authentication.
- Protected platform routes.
- Platform dashboard.
- Tenant listing, creation, editing, suspension and activation.
- Global user listing, creation, editing, activation and deactivation.
- Platform administrator privilege management.
- Assignment and removal of user memberships across tenants.

The tenant-facing application provides interfaces for the current customer, catalog, menu, quotation, event, workforce and financial management modules. Additional workflows and production validation remain under development.

The tenant-facing application currently supports:
- Customer management.
- Product, service and category management.
- Menu and menu-item management.
- Quotation creation, listing, detail, draft editing, duplication and status management.
- Event management and status transitions.
- Workforce records and event assignments.
- Payment and installment management.
- Event expense management.
- Event financial summaries and financial overview capabilities.

The frontend must communicate with the backend through the documented API and must never access PostgreSQL directly.

### 2.2 Backend
Technology	Responsibility	Status
Python 3.12	Backend language/runtime	Implemented
FastAPI	REST API framework	Implemented
Pydantic v2	Request validation and response serialization	Implemented
SQLAlchemy 2.x	ORM and database access	Implemented
Alembic	Database schema migrations	Implemented
Pytest	Automated backend tests	Implemented
Ruff	Python linting and formatting checks	Configured and used in development
uv	Python environment and dependency management	Used in development


The backend is responsible for:
- Authentication and authorization.
- Tenant context resolution and tenant-scoped data access.
- Business rule enforcement.
- Request validation and response serialization.
- Financial calculations using decimal arithmetic.
- Database transactions and persistence.
- Customer, catalog, menu, quotation and event workflows.
- Workforce management and event assignments.
- Payment, installment and expense management.
- Financial summaries, reporting capabilities and controlled financial adjustments.
- Permission enforcement and tenant-scoped data access.

Document generation, production file storage, complete centralized audit coverage and external service integrations remain planned or incomplete capabilities.

### 2.3 Database
PostgreSQL is the primary relational database. The current development environment uses PostgreSQL 17, with the database run through Docker.

The architecture uses:
- One database.
- One shared schema.
- Multiple tenants.
- A tenant_id ownership column on tenant-scoped records.
- Relational constraints, including composite foreign keys where tenant boundaries must be preserved.
- Alembic migrations for schema evolution.
Separate databases or PostgreSQL schemas per tenant are outside the current MVP architecture.

### 2.4 File Storage
A storage abstraction is part of the target architecture, but a production storage adapter is not yet implemented. The current expense and financial modules do not imply that receipt attachments or a production object-storage integration are available. File storage must be implemented independently and integrated through the storage abstraction.

Future file categories may include:
- Company logos.
- Generated quotation PDFs.
- Event attachments.
- Expense receipts.

Local storage may be used during development when file features are introduced. Production storage should use a managed object storage provider behind an application-level interface. Business modules must not depend directly on a specific provider.

### 2.5 Infrastructure
Current development infrastructure includes a local Python environment, Docker-based PostgreSQL and a separate test database.

The production target must support:
- HTTPS.
- Secure environment configuration and secrets.
- Persistent PostgreSQL storage.
- Application logging and monitoring.
- Database backups and tested restoration procedures.
- File storage when required by released features.
- Health checks.
- Controlled Alembic migration execution during deployment.
Cloud providers, production topology and CI/CD provider remain to be selected and validated in the deployment phase. Production deployment is not yet complete.

## 3. High-Level System Components
### 3.1 Web Application

Status: Frontend foundation, Platform Admin application and core tenant-facing application implemented.

The frontend is responsible for:
- Rendering application pages and navigation.
- Collecting user input.
- Performing client-side validation for usability.
- Calling backend API endpoints through the BFF layer.
- Displaying API responses and errors.
- Managing authentication state.
- Applying language and locale preferences.
- Providing separate application areas for Platform Admin and tenant users.

The tenant-facing application provides interfaces for the implemented business modules. Additional workflows, complete end-to-end testing and production release validation remain under development.

### 3.2 REST API
Status: Implemented for the current backend modules.

FastAPI exposes versioned REST endpoints under /api/v1.

The API layer is responsible for:
- Receiving and validating HTTP requests.
- Resolving authenticated user and tenant context through dependencies.
- Applying permission requirements.
- Calling the relevant service operation.
- Translating business exceptions into appropriate HTTP responses.
- Serializing responses through Pydantic schemas.

Current business endpoint groups include authentication, tenant and platform administration, clients, events, products, product categories, menus, quotations, workforce, payments, expenses and financial operations. The exact route inventory is defined by the routers and endpoint modules in the codebase.

### 3.3 Application and Business Logic
Status: Implemented through service modules for the current business domains.

Business rules are kept out of HTTP endpoint functions. Service modules coordinate validation, repositories, domain models and transaction boundaries.

The current codebase does not implement a separate, formal domain-model package. SQLAlchemy models represent persisted entities, while service functions implement use cases and business rules. This is the actual architecture and should not be described as a fully separate domain layer.

### 3.4 Persistence Layer
Status: Implemented.

SQLAlchemy models define persisted entities, relationships, constraints and indexes. Repository modules provide controlled database operations for business services.

The current separation is:
- API: HTTP routing, dependency injection and HTTP error mapping.
- Schemas: Pydantic request and response contracts.
- Services: business rules, orchestration and transaction handling.
- Repositories: database queries and persistence operations.
- Models: SQLAlchemy mappings and relational constraints.
- Database infrastructure: engine/session configuration and tenant-aware sessions.
Repositories generally flush changes but do not commit. Services own the transaction boundary for their use cases and commit or roll back as appropriate.

## 4. Modular Backend Architecture
The backend is organized as a modular monolith under backend/app/, with shared modules for API, core configuration/security, database infrastructure, models, schemas, repositories and services.

### 4.1 Identity and Access Module

Status: Implemented backend foundation, including tenant authentication, platform authentication and global user administration.

Current responsibilities and capabilities include:
- Global user records and password hashing.
- Tenant authentication and access-token handling.
- Separate Platform Admin authentication.
- Refresh-token persistence and lifecycle management.
- Tenant memberships.
- Tenant-scoped roles and global permission definitions.
- Membership-role and role-permission assignments.
- Backend permission dependencies.
- Global user activation and deactivation.
- Platform administrator privilege management.
- Platform-level user and membership administration.

A User has one global identity and password and may belong to multiple tenants through Membership records.

Platform administrator privileges are represented separately from tenant memberships. Platform administrator status does not automatically grant access to tenant business data.

Password recovery, email verification and invitation workflows remain future capabilities.

### 4.2 Tenants Module

Status: Tenant management and membership foundation implemented; company configuration remains pending. The tenant-facing login flow supports tenant selection when a user has multiple authorized memberships. A complete tenant-switching and company-onboarding experience remains pending.

Implemented responsibilities include:
- Tenant records.
- Tenant activation and suspension.
- Tenant membership associations.
- Tenant context resolution.
- Tenant-scoped database access.
- Platform-level tenant administration.
- Platform-level assignment and removal of user memberships.

Suspended tenants cannot use the tenant application through the normal authentication and session flows.

Company profile settings, branding, tenant-level currency/language/timezone configuration and invitation workflows remain future capabilities.

### 4.3 Clients Module
Status: Backend and tenant-facing application implemented.

The codebase uses the domain term Client and the database table clients. The module supports tenant-scoped customer records, creation, retrieval, listing, searching, updating, logical archiving and restoration, with contact/address information and validation.

### 4.4 Events Module
Status: Backend and tenant-facing application implemented; formal quotation conversion and complete financial closure pending.

The Event model is associated with a Client through a tenant-scoped relationship. Implemented capabilities include event creation, listing, retrieval, updating, cancellation and status validation.

Current event statuses are:
- draft
- confirmed
- in_progress
- completed
- cancelled

The tenant-facing event detail interface provides access to client information, associated quotation information where applicable, workforce assignments, financial summaries, payments and expenses.

Creating an event through formal conversion of an approved quotation, advanced operational planning and complete financial closure remain incomplete.

### 4.5 Products and Services Catalog Module
Status: Backend and tenant-facing application implemented.

The catalog uses one Product model for both physical products and services, differentiated by the type field. It includes:
- Product/service categories with optional parent-child hierarchy.
- Optional category assignment to products.
- Product names and descriptions.
- Static, code-defined units for the current MVP.
- Optional SKU with tenant-scoped uniqueness.
- Sale and cost prices represented using numeric decimal columns.
- Active/inactive state and logical archiving.
- Tenant-scoped queries and authorization permissions.

The tenant-facing application supports catalog and category management.

Menu management is implemented separately. Ingredient-level recipes, ingredient costing and inventory are not implemented.

### 4.6 Quotations Module
Status: Backend and tenant-facing application implemented; approval, versioning, conversion and document generation pending.

The current Quote and QuoteItem models support:
- Tenant-scoped quote creation and retrieval.
- Client association and optional Event association.
- Per-tenant sequential quote numbers.
- Draft updates and quote sending.
- Quote duplication into an independent draft.
- Item quantities, prices and calculated totals.
- Discounts and tax amounts.
- Optional catalog product/service association through QuoteItem.product_id.
- Snapshot preservation of item name, description, unit and negotiated unit price.

When a catalog item is selected, the service resolves the current catalog data and stores a snapshot in the quote item. A manually supplied unit price can override the catalog sale price. Historical quote item values are not recalculated when the catalog later changes.

The tenant-facing application provides quotation listing, creation, detail, draft editing, duplication and status management.

The current quote status set includes draft, sent, accepted, rejected, expired and cancelled. The existence of a status value does not mean that its complete workflow exists. In particular, immutable quotation versioning, formal approval recording, customer approval evidence, conversion into events and PDF generation remain pending.

### 4.7 Workforce Module
Status: Backend and tenant-facing administrative application implemented; employee self-service pending.

The workforce module supports fixed employee and freelancer records, compensation information and event assignments.

Implemented capabilities include:
- Workforce registration and management.
- Fixed employee and freelancer types.
- Compensation defaults.
- Hourly and fixed-per-event compensation information.
- Event workforce assignments.
- Assignment-level compensation overrides.

Dedicated employee and freelancer login experiences, employee self-service, advanced scheduling and complete working-hour approval workflows remain incomplete.

### 4.8 Payments Module
Status: Backend and tenant-facing application implemented; advanced financial workflows pending.

The financial module supports payment installments, payment registration and payment tracking associated with event financial management.

The tenant-facing application provides payment and installment management capabilities.

Integrated payment processing, refunds, advanced reversals and complete financial reconciliation remain incomplete.

### 4.9 Expenses Module
Status: Backend and tenant-facing application implemented; receipt storage and advanced correction workflows pending.

The expense module supports event-related expense records, expense categories and financial information associated with events.

The tenant-facing application provides expense management capabilities.

Receipt attachments, production document storage and complete historical correction workflows remain incomplete.

### 4.10 Reporting Module

Status: Partially implemented.

Financial overview and event financial summary capabilities are available in the backend and tenant-facing application.

Current capabilities provide access to financial information based on available payments, expenses and event data.

Additional operational indicators, advanced financial reporting and a dedicated indicator for quotations approaching expiration remain planned.

### 4.11 Audit Module

Status: Partially implemented.

Financial audit records and controlled financial adjustment capabilities are implemented for applicable operations.

A unified audit system covering all relevant commercial, operational, administrative and financial actions remains incomplete.

### 4.12 Storage and Document Module
Status: Planned.

Future responsibilities include file upload/retrieval, storage provider abstraction, quotation PDF generation and secure tenant-scoped document access.

## 5. Request Processing Flow
A typical protected request follows this sequence:
1. The client sends a request to the FastAPI application.
2. Authentication dependencies validate the access token and resolve the user.
3. The active tenant context is resolved and validated.
4. Permission dependencies verify that the user has the required permission code in that tenant context.
5. Pydantic validates the request payload and query parameters.
6. The endpoint calls the relevant service function.
7. The service applies business rules and calls repositories as needed.
8. Tenant-aware SQLAlchemy sessions scope ORM access to the active tenant.
9. The service commits the transaction or rolls it back on failure.
10. The endpoint returns a schema-validated response or maps a known service exception to an HTTP error.

A tenant identifier supplied in an untrusted request payload must never be used as proof of authorization or record ownership. Tenant ownership is derived from the validated authenticated context.

## 6. Multi-Tenant Architecture
Status: Application-level tenant isolation implemented; PostgreSQL RLS deferred.

CaterFlow uses a shared PostgreSQL database and schema. Tenant-owned models use the TenantScoped mixin, which provides a UUID tenant_id foreign key to the tenant table.

The current isolation approach uses:
- TenantSession for tenant-scoped ORM database access.
- ORM execution criteria to restrict tenant-scoped queries to the active tenant.
- Flush-time validation to ensure tenant ownership on inserts, updates and deletes.
- Restrictions on unsafe Core/text/bulk insert paths in tenant sessions.
- Composite foreign keys for relationships where both records must belong to the same tenant.
- Service-level authorization and validation.
- Automated tenant isolation tests.

Composite tenant-aware relationships are used where appropriate, including relationships between Events and Clients, Products and Product Categories, Quotes and Clients/Events, and Quote Items and their parent Quote or associated Product.

PostgreSQL Row-Level Security (RLS) is explicitly postponed. It must not be described as enabled or relied upon by the current application. The current security boundary is implemented by backend application logic, tenant-aware sessions and database constraints.

Detailed rules are documented in MULTI_TENANCY.md.

### 7. Authentication and Authorization

Status: Backend authentication, authorization and platform administration implemented.

The architecture distinguishes:
- Authentication: identifying the global user.
- Authorization: determining which actions the user may perform.
- Tenant membership: determining which tenant contexts the user may access.
- Platform administration: determining whether the user may access platform-level management operations.

A global User may belong to multiple tenants through Membership records and uses one global password.

Tenant authentication and Platform Admin authentication use separate authentication contexts and protected route groups.

Platform administrator privileges are independent of tenant memberships. A Platform Admin does not automatically gain access to tenant business data; an explicit membership is required.

The RBAC design uses permission codes rather than role names as the authorization contract. Roles are tenant-scoped, permission definitions are global, and membership-role assignments preserve tenant ownership.

Protected endpoints use backend permission dependencies. JWT contents are not treated as the source of current permissions; authorization is evaluated by the backend using the active tenant context.

Global user deactivation blocks authentication and revokes refresh tokens. Platform administrator and tenant ownership safeguards are enforced by the platform user-management services.

The detailed token lifecycle is documented in AUTHENTICATION.md, multi-tenant access rules in MULTI_TENANCY.md, and security controls in SECURITY.md.

Implemented resource groups include:
- Authentication and platform authentication.
- Platform tenant administration.
- Platform user administration.
- Platform membership administration.
- Clients.
- Events.
- Products and product categories.
- Menus.
- Quotations.
- Workforce.
- Payments and installments.
- Expenses.
- Financial overview and related financial operations.

The exact route inventory is defined by the routers and endpoint modules in the codebase.

Other resource groups in the initial product concept, such as expenses, reporting and company settings, must be treated according to their actual implementation status and not assumed to be available merely because they appear in the product roadmap.

### 9. Frontend Architecture

Status: Frontend foundation, Platform Admin application and core tenant-facing application implemented.

The frontend is built with Next.js, React and TypeScript.

The application uses a Backend-for-Frontend architecture through Next.js Route Handlers. Authentication tokens are stored in HttpOnly cookies, and backend requests are proxied through the frontend.

The application separates:
- Platform Admin routes and authentication.
- Tenant application routes and authentication.
- Shared UI components and utilities.
- API client and server-side authentication utilities.

The tenant-facing application provides interfaces for the current customer, catalog, menu, quotation, event, workforce and financial management modules. Remaining work includes advanced business workflows, complete tenant-switching UX, end-to-end browser validation and production release preparation.

The frontend must not connect directly to PostgreSQL or reproduce backend authorization as its only security control.

## 10. Internationalization
Status: Initial frontend internationalization infrastructure implemented; complete localization pending.

The product scope identifies Portuguese, Spanish and English as target languages. Internationalization must eventually cover interface messages, validation messages, dates, times, numbers, monetary values and generated documents.

The frontend uses next-intl with Portuguese, Spanish and English locale routing and translation infrastructure. Complete translation coverage, consistent locale-aware formatting across all screens and multilingual document generation remain incomplete.

The initial market is Spain. EUR is the initial business currency and Europe/Madrid is the initial event presentation timezone. Tenant-specific currency, language and timezone configuration is part of the planned company settings capability and must not be represented as fully implemented.

## 11. Financial Architecture
Status: Monetary foundations, workforce, payment, expense and financial overview capabilities implemented; complete reconciliation pending.

The current quotation implementation uses Python Decimal and PostgreSQL NUMERIC columns for monetary values. Quote item totals and quote totals are calculated in the backend, with explicit two-decimal rounding.

Catalog sale and cost prices also use numeric decimal columns. A quotation item stores its own item description, unit and unit price, preserving a commercial snapshot independent of later catalog changes.

The financial architecture must preserve:
- Quotation item commercial snapshots.
- Workforce assignment and compensation information.
- Payment and installment records.
- Expense records associated with events.
- Financial adjustment justifications and audit information where required.
- The distinction between operational completion and financial settlement.

The current application provides payment, expense and event financial summary capabilities. Complete reconciliation, advanced payment correction and refund workflows, financial closure and comprehensive historical audit coverage remain incomplete.

The architecture must distinguish commercial value, cash received, outstanding balance, recorded expenses and estimated or actual financial results. These values must not be presented as certified accounting or tax results.

## 12. Document Generation
Status: Planned.

Quotation PDF generation is not currently implemented. When introduced, the backend document workflow must:
- Retrieve the relevant quotation data/version.
- Use company branding.
- Apply the selected document language.
- Format dates and monetary values appropriately.
- Preserve the commercial information represented by the document.
- Store generated files through the storage abstraction.
- Enforce tenant-scoped access to generated documents.

Document generation must not modify the underlying quotation or its historical item snapshots.

## 13. Transaction Management
Critical business operations use database transactions. Current services generally perform their writes through repositories, flush changes and commit at the service boundary; exceptions trigger rollback.

Implemented transactional use cases include:
- Client creation, updates, archiving and restoration.
- Event creation, updates and status transitions.
- Product and category management.
- Menu and menu-item management.
- Quotation creation, draft updates, duplication and sending.
- Workforce management and event assignments.
- Payment and installment operations.
- Expense registration and management.
- Applicable financial adjustment operations.

Future multi-record workflows will also require transactional handling, including:
- Recording formal quotation approval and its approved snapshot.
- Converting an approved quotation into an event.
- Implementing complete financial reconciliation and controlled financial closure.
- Registering payments and updating derived balances.
- Recording expenses.
- Replacing employee assignments while preserving history.

Operations involving external services will require explicit retry, idempotency and failure-handling strategies when those integrations are introduced.

## 14. Error Handling and Observability
The current API maps known authentication, authorization, not-found and business-validation failures to appropriate HTTP responses. Unexpected errors must not expose secrets or unnecessary internal details to clients.

The target production architecture should include:
- Structured application logs.
- Correlation/request identifiers where appropriate.
- Health checks.
- Error monitoring.
- Operational metrics.
- Alerts for critical failures.

A complete production observability stack is not yet deployed.

## 15. Testing Strategy
Status: Backend automated tests implemented across current business modules.

The backend test suite includes tests for:
- Authentication and security behavior.
- Tenant authentication and tenant-scoped sessions.
- Permissions and RBAC.
- Platform administration, users and memberships.
- Client repositories, services and API endpoints.
- Event repositories, services and API endpoints.
- Product and category repositories, services and API endpoints.
- Menu and menu-item operations.
- Quote repositories, services and API endpoints.
- Workforce records and event assignments.
- Payment and installment operations.
- Expense management.
- Financial overview, summaries and controlled adjustments.
- Tenant isolation and relevant database constraints.

The current test database is separate from the development database and is guarded by a database-name check. The test fixture currently rebuilds its schema from SQLAlchemy metadata using drop_all() and create_all() after that guard. This is test-only behavior; it is not part of application startup or production deployment.

Production and shared development schema changes must be applied through Alembic migrations. Improving the test fixture to apply Alembic migrations is a future testing-infrastructure improvement, not a reason to run destructive schema operations in application startup.

Frontend linting, TypeScript validation and production builds are part of the current development validation process. Comprehensive frontend component, feature and browser end-to-end test coverage remains incomplete.

Detailed testing standards are documented in TESTING.md.

## 16. Deployment Architecture
Status: Production deployment pending.

The target production architecture includes:
- Web frontend deployment.
- Backend API deployment.
- Managed or reliably hosted PostgreSQL.
- Object storage when file features are released.
- HTTPS and domain configuration.
- Secure environment variables and secrets.
- Controlled Alembic migration execution.
- Automated backups and tested restoration.
- Application monitoring and logging.

The API process must not call Base.metadata.drop_all() or Base.metadata.create_all() as part of application startup. Production schema changes are managed through reviewed Alembic migrations. Test-only fixture code must remain isolated from the production application.

Detailed infrastructure decisions belong in DEPLOYMENT.md.

The current Docker Compose configuration is intended for local development and database services. It must not be treated as a complete production deployment topology.

Production deployment, CI/CD automation, provider selection, production secrets management and operational recovery procedures remain pending.

## 17. Scalability Strategy
The initial system remains a modular monolith. Future scaling options may include:
- Horizontal API scaling.
- Database query and index optimization.
- Connection pooling.
- Caching where justified.
- Background task processing.
- Separate worker processes.
- Dedicated reporting infrastructure.

These capabilities should be introduced only when justified by real workload or product requirements. Microservices, message brokers and distributed infrastructure are not part of the current MVP architecture.

## 18. Architecture Principles
The following principles guide implementation:
1. Business rules belong in backend services, not only in HTTP endpoints or frontend code.
2. Tenant isolation is mandatory and must be enforced server-side.
3. Tenant-scoped relationships must preserve tenant ownership.
4. Financial calculations use decimal arithmetic.
5. Historical commercial snapshots must be preserved.
6. Repositories handle persistence; services own business orchestration and transaction boundaries.
7. Critical operations must be transactional.
8. Authorization uses explicit permission codes and backend checks.
9. Database schema changes are managed through Alembic migrations.
10. Automated tests must cover critical business rules and tenant isolation.
11. External infrastructure must be accessed through abstractions where appropriate.
12. Complexity should only be introduced when justified by product requirements or actual workload.
13. Tenant-facing interfaces must use the backend as the source of truth for business rules and authorization.
14. Operational event completion and financial settlement must remain independent.
15. Financial corrections after event completion must follow permission, justification and audit requirements.
16. Implemented modules must not be confused with complete end-to-end business workflows.

## 19. Open Technical Decisions

The following decisions remain open or require further validation:
1. Production cloud hosting provider and topology.
2. Production PostgreSQL hosting strategy.
3. Object storage provider and file lifecycle policy.
4. Final refresh-token lifecycle, revocation and recovery flows as the authentication product evolves.
5. Whether PostgreSQL Row-Level Security will be introduced; currently deferred.
6. PDF generation library and rendering strategy.
7. Whether background workers are needed for the first release.
8. Email delivery provider.
9. Frontend authentication and token storage strategy.
10. Production monitoring and error-tracking provider.
11. Full tenant company-settings model and configuration interface.
12. Migration-based setup for the automated test database.
13. Unified audit event coverage and retention strategy.
14. Expense receipt storage provider and attachment lifecycle.
15. Frontend component and browser end-to-end testing strategy.
16. Complete tenant-switching and company onboarding experience.
17. Additional financial reconciliation and controlled closure requirements.

Document status: Updated to reflect the backend and tenant-facing application architecture as of December 4, 2026.

CaterFlow currently follows a modular monolith architecture with a shared PostgreSQL schema, application-level tenant isolation, a FastAPI backend and a Next.js frontend using a Backend-for-Frontend layer.

Core customer, catalog, menu, quotation, event, workforce and financial management capabilities are implemented. Formal quotation approval and conversion, complete financial reconciliation, unified audit coverage, document generation and production deployment remain incomplete.

The architecture must continue to reflect the actual implementation rather than treating planned capabilities as delivered functionality.