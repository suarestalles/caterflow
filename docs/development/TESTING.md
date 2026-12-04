CaterFlow — Testing Strategy
Project: CaterFlow
Document: Testing Strategy
Version: 0.3
Status: Implementation-aligned testing strategy
Last updated: December 4, 2026

## 1. Purpose
This document defines the testing strategy, quality standards, and validation procedures for CaterFlow. It distinguishes practices already implemented in the backend from requirements that remain planned for later modules and frontend development.

The main objectives are to:
- Ensure application correctness and reliability.
- Prevent regressions as features are introduced.
- Validate business rules and financial calculations.
- Protect tenant data isolation.
- Verify authentication and authorization.
- Validate API contracts, persistence behavior, and database constraints.
- Build confidence in critical workflows before release.

Testing is part of the development lifecycle, not a final activity performed only before deployment.

The current test strategy covers the implemented backend modules, including authentication, authorization, tenant isolation, clients, catalog, menus, quotations, events, workforce, payments, expenses, and financial capabilities.

The frontend application also has established linting, TypeScript validation, and production build checks. However, comprehensive automated component and browser-based end-to-end testing remain pending.

The test strategy must distinguish:
- Automated tests that are implemented and executed.
- Manual validation performed during development.
- Proposed tests for incomplete business workflows.
- Production acceptance tests that have not yet been performed.

## 2. Testing Principles
### 2.1 Test implemented behavior and planned behavior separately
Tests must describe behavior that exists in the application. Planned capabilities must not be represented as implemented merely because they appear in product requirements. As modules are delivered, their acceptance criteria and tests should be added incrementally.

### 2.2 Tenant isolation is mandatory
Every feature that accesses tenant-owned information must be tested for cross-tenant access. A successful request from one tenant must never expose or modify another tenant's data.

### 2.3 Test success and failure paths
Tests should cover successful operations, invalid input, missing resources, insufficient permissions, conflicting operations, boundary conditions, and unexpected failures.

### 2.4 Independent and repeatable tests
Tests must produce predictable results regardless of execution order. They must not depend on manually created data or production services.

### 2.5 Test at the appropriate level
Use focused unit tests for isolated logic, service/repository tests for application behavior and persistence, API tests for HTTP contracts, and end-to-end tests for complete user workflows when the frontend is available.

### 2.6 Cross-module business workflow validation

Testing individual modules is not sufficient to establish that a complete business workflow works correctly.

Workflows involving quotations, events, workforce, payments, expenses, and financial summaries must be validated across their module boundaries.

Tests must verify that:
- Data remains consistent between related modules.
- Historical financial information is preserved.
- Financial values are not duplicated during aggregation.
- Permissions are enforced at every relevant API boundary.
- Tenant ownership is preserved throughout the workflow.

Formal quotation approval, approved-quotation-to-event conversion, and complete financial reconciliation remain important integration-test targets.

## 3. Testing Levels and Current Coverage
The current testing strategy combines backend automated tests with frontend static and build validation.

Backend coverage includes repository, service, API, authorization, tenant-isolation, business-rule, and database integration tests.

Frontend validation currently includes linting, TypeScript checks, and production builds.

Automated frontend component tests and browser-based end-to-end tests have not yet been established as part of the current test suite.

CaterFlow uses a layered testing strategy:
```mermaid
flowchart TD
    A[Code Changes] --> B[Lint and Format Checks]
    B --> C[Focused Unit and Service Tests]
    C --> D[Repository and Database Tests]
    D --> E[API Integration Tests]
    E --> F[Frontend and End-to-End Tests]
    F --> G[Release Validation]
```

The backend currently has automated Pytest coverage across repositories, services, and API endpoints. Frontend component tests and browser-based end-to-end tests remain planned until the frontend implementation is available.

### 3.1 Unit and service tests
These tests validate business rules and use-case behavior without exercising the complete HTTP stack. Depending on the behavior, they may use the isolated test database and real repositories rather than mocks.

Implemented areas include:
- Authentication, token lifecycle, and session management.
- Permission resolution and authorization rules.
- Client validation and lifecycle rules.
- Product and product-category validation and lifecycle rules.
- Menu and menu-item business rules.
- Quote item resolution, totals, catalog defaults, negotiated prices, and duplication snapshots.
- Event date, guest-count, client, and status-transition rules.
- Workforce records, compensation configuration, and event assignments.
- Payment installment and registration rules.
- Expense registration, category, event association, and financial validation.
- Financial calculations, summaries, and supported financial adjustment operations.

Pending or requiring additional integration coverage:
- Formal quotation approval and immutable approved versions.
- Approved-quotation-to-event conversion and idempotency.
- Complete financial reconciliation across all financial sources.
- Advanced workforce cost validation and duplicate cost recognition.
- Complete financial closure and settlement workflows.
- Additional reporting and dashboard business rules.

### 3.2 Repository and database integration tests
Repository tests validate SQLAlchemy persistence behavior, tenant-scoped access, relationships, and database constraints using PostgreSQL.

Implemented coverage includes:
- Client, event, product, product-category, and quote persistence.
- Tenant-aware relationships and composite foreign keys.
- Product SKU uniqueness within a tenant.
- Quote number uniqueness within a tenant.
- Product-category hierarchy constraints.
- Quote item references to catalog products.
- Transaction rollback behavior through the test session setup.
- Menu and menu-item persistence.
- Workforce and event assignment persistence.
- Payment and payment installment persistence.
- Employee-related payment persistence.
- Expense and expense-category persistence.
- Financial records and supported audit operations.
- Tenant-scoped relationships and ownership validation across implemented modules.

PostgreSQL is required for tests that depend on PostgreSQL-specific behavior or database constraints. SQLite should not replace PostgreSQL for those tests.

## 3.3 API tests
API tests exercise the FastAPI application and verify:
- HTTP status codes and response schemas.
- Request validation.
- Authentication and permission requirements.
- Tenant context enforcement.
- Resource-not-found and conflict behavior.
- Business-rule enforcement at the HTTP boundary.

Implemented endpoint coverage includes:
- Authentication and authorization.
- Platform and tenant access contexts.
- Clients.
- Products and product categories.
- Menus.
- Quotes.
- Events.
- Workforce.
- Payments and employee payments.
- Expenses.
- Financial summaries and supported reporting operations.

Coverage varies by module and endpoint. The existence of an API module does not imply that every possible business scenario or integration path is covered.

### 3.4 Frontend tests
The tenant-facing frontend includes interfaces for the core commercial, operational, and financial modules.

Current automated frontend validation includes:
- ESLint checks.
- TypeScript validation.
- Next.js production build.

Comprehensive automated component and feature tests are not yet established.

The following tools remain candidates:
- Vitest for test execution.
- React Testing Library for component behavior.
- Playwright for browser-based end-to-end tests.

The final framework and scripts must be confirmed when frontend testing is configured.

### 3.5 End-to-end tests
Browser-based end-to-end tests are not yet part of the current automated test suite.

The frontend and backend modules are available for manual workflow validation, but manual verification must not be reported as automated end-to-end coverage.

End-to-end tests should be introduced incrementally after the critical business workflows and their expected behavior have been finalized.

## 4. Backend Testing Tools and Conventions
The backend uses:
- Pytest for automated tests.
- FastAPI and its test client / HTTPX-compatible testing facilities for endpoint tests.
- SQLAlchemy 2.x for ORM and database integration tests.
- PostgreSQL for the isolated test database.
- uv for dependency and command execution.

The frontend development workflow also uses:
- ESLint for linting.
- TypeScript for static type validation.
- Next.js production builds for compilation and build-time validation.

Frontend component testing, browser automation, and coverage reporting are not currently established as mandatory automated gates.

Ruff is used by the development workflow for linting and formatting checks. Static type checking and coverage reporting may be added as explicit CI gates when configured; they are not assumed to be active solely because they are listed in this strategy.

## 5. Current Backend Test Organization
The current test suite is organized primarily by module and test type in the backend/tests/ directory. The exact file layout may evolve as the project grows; avoid creating empty directory structures solely to match a proposed diagram.

The current organization includes module-specific test files for repositories, services, and API endpoints, along with shared fixtures in tests/conftest.py.

A future organization may introduce explicit unit/, integration/, api/, and security/ subdirectories when that separation improves discoverability. Moving tests is not required for the current strategy to be valid.

As the backend has expanded, tests also cover menus, workforce, payment operations, employee payments, expenses, and financial capabilities.

The test organization should continue to follow the current repository structure rather than introducing artificial directories solely to match a proposed architecture.

Module-specific tests and shared fixtures should remain easy to discover and maintain.

## 6. Shared Fixtures and Test Data
Shared fixtures are defined in backend/tests/conftest.py. The test setup provides a dedicated database session and application dependencies suitable for isolated tests.

Test data should be created through fixtures or explicit test setup. Use separate tenant records and memberships when validating tenant boundaries. Prefer small, focused datasets over large shared fixtures with hidden dependencies.

The current test setup supports shared fixtures and test data for:
- Users and tenants.
- Tenant memberships and role assignments.
- Clients and events.
- Products, product categories, and menus.
- Quotes and quote items.
- Workforce records and event assignments.
- Payment installments and payment records.
- Employee-related payments.
- Expenses and expense categories.
- Financial records and supported audit operations.

Future fixtures may be introduced for:
- Stored file metadata and storage adapters.
- Formal quotation approval and immutable quotation versions.
- Additional cross-module financial reconciliation scenarios.

Fixtures must not rely on production data or real external services.

## 7. Test Database Isolation
### 7.1 Dedicated PostgreSQL database
Backend integration tests use a dedicated PostgreSQL database configured through TEST_DATABASE_URL. The test configuration validates that the target database has the expected test database name (caterflow_test) before destructive schema setup is performed.

The test fixture currently prepares the schema using SQLAlchemy metadata (drop_all() followed by create_all()) and uses an outer transaction with a session configured for savepoints (join_transaction_mode="create_savepoint"). This provides repeatable test setup and rollback isolation for the current test architecture.

Important: This schema reset is confined to the test fixture and the dedicated test database. It is not an application startup procedure and must never be used against development, staging, or production databases containing data that must be preserved.

### 7.2 Migrations
Production and persistent environments must be changed through Alembic migrations. The current test fixture creates its schema from Base.metadata; it does not yet validate the full Alembic migration chain on every test run.

A separate migration verification step should be added to CI. It should create a clean temporary database, apply migrations from the base revision to head, and verify that the resulting schema is usable. Migration tests must not weaken the test database name safety check.

The repository includes an established Alembic migration workflow, and migration consistency has been checked during development.

However, the current automated test fixture still creates the schema through SQLAlchemy metadata rather than executing the complete Alembic migration chain for every test run.

A dedicated migration verification step remains recommended for CI.

### 7.3 PostgreSQL behavior
Use PostgreSQL for composite foreign keys, transaction behavior, uniqueness constraints, tenant-scoped relationships, and any query behavior that depends on PostgreSQL semantics. Do not treat SQLite results as equivalent for these cases.

## 8. Multi-Tenant Isolation Testing
Tenant isolation is a mandatory release requirement. Tests must use at least two independent tenants and verify that records cannot be read or modified across tenant boundaries.

The current architecture uses application-level tenant isolation through TenantSession, ORM query criteria, tenant-aware service operations, and database constraints. PostgreSQL Row-Level Security (RLS) has been explicitly deferred and is not part of the current enforcement model.

### 8.1 Read protection
Tests should verify that a tenant cannot list or retrieve another tenant's clients, events, products, product categories, quotes, quote items, or other tenant-owned resources as those modules are added.

### 8.2 Write and lifecycle protection
Tests should verify that a tenant cannot create relationships to another tenant's records, update another tenant's records, or archive/cancel resources belonging to another tenant.

### 8.3 Relationship protection
Implemented examples include:
- A quote cannot reference a client from another tenant.
- An event cannot reference a client from another tenant.
- A quote cannot reference an event from another tenant.
- A quote item linked to a catalog product cannot reference a product from another tenant.
- A product cannot reference a category from another tenant.
- Tenant ownership is validated for implemented menu, workforce, payment, and expense operations.

As more modules are implemented, equivalent tests must cover workforce assignments, payments, expenses, and file metadata.

### 8.4 Context manipulation
Tests must verify that:
- A tenant identifier supplied by a client cannot bypass membership validation.
- Knowing another tenant's UUID does not grant access.
- Switching the active tenant requires valid membership.
- Inactive users or tenants cannot access tenant resources.
- A user must have a valid membership in the selected tenant.
- Tenant-scoped sessions do not permit access outside their assigned tenant.
- Background jobs, when introduced, establish an explicit authorized tenant context.

File ownership and background-job tenant-context tests remain future requirements because persistent storage and the corresponding background processing workflows have not been implemented.

### 8.5 Release requirement
Any confirmed cross-tenant data exposure or unauthorized cross-tenant modification is a release blocker.

## 9. Authentication and Authorization Testing
Authentication and authorization tests must reflect the implemented token and permission model documented in AUTHENTICATION.md and SECURITY.md.

Tests should cover, where implemented:
- Valid and invalid login credentials.
- Invalid, malformed, and expired access tokens.
- Refresh-token lifecycle and revocation behavior.
- Inactive user or membership behavior.
- Tenant membership validation.
- Permission checks for protected operations.
- Users with multiple roles and the union of their effective permissions.
- Owner-specific role and permission administration capabilities.
- Denial of operations when a permission is absent.

The current implementation includes tests for refresh-token rotation, reuse detection, session revocation, and token lifecycle behavior.

Password recovery, authentication rate limiting, email verification, and multi-factor authentication must remain future test targets until their corresponding capabilities are implemented.

Authorization must be tested at the backend boundary. Hiding a button or page in the frontend is not an authorization control.

Tenant and platform authentication contexts must be tested independently. Platform administrator privileges must not be treated as implicit authorization to access tenant application data.

## 10. Financial and Commercial Testing
All monetary calculations must use Decimal and be tested with representative values and edge cases.

The current implementation includes quotation calculations, payment operations, employee-related payments, expenses, and financial summary capabilities.

Testing must distinguish between implemented module-level behavior and complete financial integration, which still requires additional validation.

### 10.1 Implemented quotation coverage
Tests should validate:
- Item quantity and unit price calculations.
- Subtotal, discount, tax, and total calculations supported by the current quote model.
- Decimal precision and rounding behavior.
- Manual quote items.
- Quote items linked to catalog products.
- Default item name, description, unit, and sale price from the catalog.
- Negotiated prices that differ from catalog sale prices.
- Rejection of nonexistent, cross-tenant, or archived catalog products.
- Snapshot preservation when a product is later changed or archived.
- Quote duplication with a new quote number and preserved item snapshots.

### 10.2 Future quotation versioning and approval
The current quote workflow does not yet implement persisted quotation versions or a separate approval record. Quote statuses such as accepted must not be interpreted as proof that a complete approval/versioning workflow exists.

When versioning and approval are implemented, tests must cover version immutability, approval identity and timestamp, approved commercial snapshots, and creation of a new version after changes that require it.

The accepted quote status and optional association with an existing event must not be treated as proof of formal approval or an immutable approved version.

### 10.3 Future payments and reconciliation
Payment installment and registration workflows are implemented and have backend test coverage.

Tests should cover:
- Installment creation and retrieval.
- Partial and full payment registration.
- Outstanding balance calculations.
- Payment status transitions.
- Invalid payment amounts.
- Tenant ownership and authorization.
- Relevant cancellation or reversal behavior supported by the implementation.

Complete reconciliation across payment records, employee payments, expenses, and event financial summaries remains an integration-testing requirement.

Additional cases must be added as the final financial rules are validated.

### 10.4 Future workforce and expenses
Workforce and expense capabilities are implemented and have backend test coverage.

Tests should cover:
- Employee and freelancer records.
- Compensation configuration.
- Event workforce assignments.
- Historical compensation preservation.
- Expense registration and event association.
- Expense categories and validation.
- Tenant ownership and permissions.
- Financial aggregation of workforce-related costs and expenses.

Additional integration coverage must validate planned versus actual costs, corrections, reversals, and prevention of duplicate cost recognition.

### 10.5 Future financial summaries
Reporting tests must distinguish approved commercial value, received payments, outstanding balances, estimated costs, actual expenses, and actual financial result. Event completion must not imply that all payments have been received.

Financial summary tests must also validate the relationship between source records and the corresponding event-level and period-based reporting results.

The existence of financial overview endpoints does not establish complete accounting reconciliation or accounting/tax compliance.

## 11. Core Business Module Testing
The current backend supports core CRUD and business operations for Clients, Events, Products, Product Categories, and Quotes. Tests should validate the implemented flows without assuming that unimplemented workflows are already available.

### 11.1 Clients
Test customer creation and updates, PF/PJ validation, required contact information rules, tenant isolation, and soft-archive behavior. Archived clients must not be treated as active choices for new business operations where the service rules require an active client.

### 11.2 Products and product categories
Test product/service creation, updates, activation state, category hierarchy, tenant-scoped SKU uniqueness, category ownership, and archive restrictions. A category must not be archived while it still has products or child categories when the service rule prohibits it.

### 11.3 Quotes
Test quote creation, retrieval, updates, sending, and duplication. Verify tenant-scoped quote numbering, client/event associations, item calculations, catalog item resolution, and historical item snapshots.

### 11.4 Events
Test event creation and retrieval, active client validation, date ordering, positive guest count, tenant-aware client association, and allowed status transitions. Verify that invalid transitions are rejected and that cancellation does not bypass the event lifecycle rules.

### 11.5 Future quote-to-event conversion
A dedicated approved-quote-to-event conversion workflow, including idempotency and preservation of an approved quote version, is not currently implemented. Add integration and end-to-end tests when that workflow is delivered.

### 11.6 Menus

Test:
- Menu creation, retrieval, and updates.
- Menu item creation and management.
- Tenant isolation.
- Permission enforcement.
- Invalid menu and item references.
- Relevant database relationships and constraints.

### 11.7 Workforce

Test:
- Employee and freelancer registration and updates.
- Compensation configuration.
- Event assignment creation and updates.
- Tenant ownership and authorization.
- Historical compensation preservation.

### 11.8 Payments and employee payments

Test:
- Payment installment creation and retrieval.
- Payment registration.
- Partial payment and outstanding balance calculations.
- Payment status handling.
- Employee-related payment records.
- Tenant ownership and authorization.

### 11.9 Expenses

Test:
- Expense creation and retrieval.
- Expense category validation.
- Event association.
- Amount and date validation.
- Tenant isolation.
- Permission enforcement.

### 11.10 Financial operations and reporting

Test:
- Event financial summaries.
- Financial aggregation from supported source records.
- Financial adjustment permissions.
- Audit records for supported financial operations.
- Correct distinction between payments, expenses, and workforce-related costs.

Complete reconciliation across all financial sources remains pending.

## 12. Storage Testing
Persistent file storage, upload and retrieval capabilities, and production object-storage integration have not yet been implemented.

Storage-specific tests are therefore pending.

When implemented, tests should validate:
- Upload and retrieval of valid files.
- File size and type validation.
- Unique internal file identifiers.
- Tenant ownership and authorization.
- Unauthorized download rejection.
- Deletion or retention behavior.
- Missing-file handling.
- Provider failures and retry behavior.
- Path traversal prevention.
- Private-file access controls.

Use a local test adapter or a controlled provider sandbox. Never use production files in automated tests.

## 13. Frontend Testing Strategy
The Next.js tenant-facing application and Platform Admin interfaces are implemented for the current core MVP scope.

Current frontend quality checks include linting, TypeScript validation, and production build validation.

Automated component and feature testing remains to be established.

Candidate tools are:
- Vitest for test execution.
- React Testing Library for component behavior.
- Playwright for browser-based end-to-end tests.

The final tools and versions must match the actual frontend dependencies and scripts.

### 13.1 Component and feature tests
Cover reusable controls and feature behavior such as forms, tables, dialogs, customer management, catalog management, quote creation, event scheduling, and permission-aware navigation as those features become available.

### 13.2 UI states and localization
Major features should cover loading, success, empty, validation-error, API-error, and permission-restricted states. Localization tests should cover Portuguese, Spanish, English, date/time formatting, number formatting, and currency display when those frontend capabilities are implemented.

The existence of localized interfaces does not establish complete translation coverage or automated localization test coverage.

## 14. End-to-End Testing
Browser-based end-to-end tests are not yet part of the current automated test suite.

Initial scenarios should be introduced incrementally:

- Tenant login and tenant selection.
- Client and catalog setup.
- Menu creation and management.
- Quote creation using manual and catalog items.
- Quote editing, sending, and duplication.
- Event creation and status management.
- Workforce assignment.
- Payment installment and payment registration.
- Expense recording.
- Event financial summary validation.
- Cross-tenant access denial.
- Future formal quotation approval and conversion to an event.
- Complete financial reconciliation.

Do not label a scenario as passing until it has been automated and executed in the target environment.

Manual workflow checks are useful during MVP validation, but must be reported separately from automated end-to-end tests.

## 15. Test Data Management
Test data must be predictable, isolated, and reproducible.

Requirements:
- Use fixtures or factories for repeated entities.
- Use separate tenants when testing isolation.
- Include users with different permissions.
- Include representative decimal and monetary values.
- Cover active and archived records.
- Cover valid and invalid event states and date ranges.
- Cover quotes with manual and catalog-linked items.
- Avoid shared mutable state between tests.
- Never copy sensitive production information into tests without an approved anonymization process.
- Include menus and menu items where relevant.
- Include fixed employees and freelancers with different compensation configurations.
- Include payment installments with pending, partial, and paid states.
- Include expenses associated with different events and categories.
- Include financial records that allow aggregation and reconciliation checks.
- Preserve historical snapshots when testing changes to catalog or compensation data.

## 16. Test Environment and External Services
The test environment must remain separate from production and should use:
- The dedicated PostgreSQL test database.
- Test-specific environment configuration.
- Isolated file storage when storage is introduced.
- Test authentication credentials and tokens.
- Mocks or approved sandbox environments for external integrations.

Automated tests must not send real customer emails, process real payments, or modify production files.

## 17. Coverage and Quality Metrics
The repository does not currently enforce these coverage percentages as mandatory quality gates.

Coverage reports and thresholds must be introduced only after the measurement tooling and CI configuration are established.

The overall backend test count must not be interpreted as a coverage percentage or as a measure of security-specific test completeness.

The following are proposed targets for a mature test suite, not verified current coverage levels:
| Area | Proposed target |
| --- | --- |
| Backend overall | 80% |
| Financial calculations | 95% |
| Tenant isolation and authorization | 95% |
| Critical application services | 90% |
| Frontend feature logic | 80% |


A high coverage percentage does not guarantee correctness. Critical security, tenant-isolation, and financial scenarios must be tested explicitly.

Coverage tooling and enforced thresholds should be added to CI only after configuration and baseline measurement.

### 18. Local Test Execution
The current backend test suite is run from the backend directory using uv:
# Run all backend tests
uv run pytest

# Run a specific test file
uv run pytest tests/test_quote_service.py

# Run a specific test by keyword
uv run pytest -k "tenant"
Ruff checks are part of the development workflow and are run separately:
uv run ruff check .
uv run ruff format --check .

Frontend validation is executed from the frontend directory.

The following commands have been used in the development workflow:

# Run frontend linting
npm run lint

# Run TypeScript validation
npx tsc --noEmit

# Run production build
npm run build

## 19. Continuous Integration
CI should eventually execute the checks relevant to each changed component. A proposed pipeline is:
```mermaid
flowchart TD
    A[Pull Request] --> B[Install Locked Dependencies]
    B --> C[Ruff Checks]
    C --> D[Backend Tests]
    D --> E[Migration Verification]
    E --> F[Frontend Tests]
    F --> G[Production Build]
    G --> H[Dependency and Security Checks]
    H --> I[Ready for Review]
```
The current development workflow uses local backend and frontend validation commands.

A repository-wide CI pipeline has not yet been established as a mandatory release gate.

The proposed pipeline represents the target validation process. It must not be interpreted as an already configured automated workflow.

A future CI pipeline should fail when mandatory checks fail. Migration verification should use a disposable database and the actual Alembic migration chain.

## 20. Release Quality Gates
A release must not proceed when any of the following applies:
- Critical backend tests are failing.
- Tenant isolation tests reveal cross-tenant access.
- Authorization tests reveal unauthorized operations.
- Financial calculations produce incorrect results.
- A database migration is invalid or has not been verified.
- The production build fails.
- A critical security vulnerability remains unresolved without an explicitly approved mitigation.
- Critical quotation-to-event integration behavior is validated before relying on the complete commercial workflow.
- Payment, employee payment, expense, and event financial summary integrations have been validated for the affected release scope.
- Frontend linting, TypeScript validation, and production build checks pass.
- Manual MVP acceptance scenarios are documented separately from automated test results.

Release validation must include the test scope affected by the change, relevant integration tests, and migration verification where the database schema changes.

## 21. Open Decisions
| Decision | Current status |
| --- | --- |
| PostgreSQL test database | Implemented with dedicated caterflow_test database |
| Test schema setup | Implemented using metadata reset and transactional session/savepoints |
| Alembic migration-chain verification in CI | Planned |
| Frontend lint and TypeScript validation | Used in development workflow |
| Frontend component testing framework | Not configured; Vitest and React Testing Library are candidates |
| End-to-end framework | Not configured; Playwright is a candidate |
| CI provider and pipeline | To be selected and configured |
| Coverage reporting and thresholds | Proposed; not enforced |
| Security scanning tools | To be selected |
| Test parallelization | To be evaluated against database isolation requirements |
| Production smoke tests | To be defined |
| Cross-module financial reconciliation tests | Additional coverage pending |
| Formal quotation approval and conversion tests | Pending implementation of the workflow |
| Storage tests | Pending storage implementation |


22. Final Principles
Testing is a fundamental part of CaterFlow development. Every implemented critical feature must include automated tests for expected behavior, failure scenarios, permissions, and tenant boundaries.

Tenant isolation, authentication, authorization, financial correctness, and historical data preservation are mandatory quality requirements. Planned capabilities must be tested when implemented, not assumed to exist because they appear in this document.

The latest reported backend test suite contains 666 passing tests as of December 3, 2026. This is the overall backend test count and must not be interpreted as a dedicated security-test count or as proof of complete business workflow coverage.

Frontend linting, TypeScript validation, and production build checks have also been exercised during development.

The current testing foundation provides meaningful regression coverage across implemented modules. However, complete cross-module financial reconciliation, formal quotation approval and conversion, comprehensive frontend automation, end-to-end testing, and production acceptance remain important quality objectives.

Testing status must always reflect executed and verifiable checks rather than planned capabilities or assumptions.

End of document.