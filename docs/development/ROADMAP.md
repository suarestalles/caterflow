Development Roadmap
Project: CaterFlow
Document: Development Roadmap
Version: 0.3
Status: Core backend and tenant-facing modules implemented; MVP integration, validation, and production readiness pending
Last updated: December 4, 2026

## 1. Purpose
This document defines the implementation roadmap for CaterFlow.

It organizes development into milestones with clear objectives, deliverables, dependencies, and completion criteria. It also records the verified implementation status so that the roadmap reflects the actual state of the repository rather than only the initial plan.

The roadmap aims to:
- Establish a predictable development sequence.
- Prioritize foundational architecture before business features.
- Reduce implementation risks.
- Deliver working functionality incrementally.
- Validate critical business workflows early.
- Prepare the platform for production deployment.
- Keep planned functionality distinct from implemented functionality.
A milestone must only be marked as completed after all its applicable acceptance criteria have been implemented and verified. Completing one module within a milestone does not automatically complete the entire milestone.

## 2. Development Strategy
CaterFlow is being developed incrementally using a modular monolith architecture.

The implementation strategy follows these principles:
1. Establish the development environment and project foundation.
2. Implement authentication and tenant isolation.
3. Build shared business foundations and tenant configuration.
4. Implement customer and catalog management.
5. Implement the commercial workflow and quotations.
6. Implement event operations and workforce management.
7. Add payments, expenses, and financial reconciliation.
8. Add operational dashboards and financial reporting.
9. Complete localization, document generation, and storage.
10. Validate security and production readiness.
11. Deploy and validate the MVP with an initial catering company.
The application must remain usable and testable throughout development.

### 2.1 Implementation status legend
Status	Meaning
Completed	The scoped functionality has been implemented and its relevant tests have passed.
Partially completed	Some functionality is implemented, but one or more planned deliverables or acceptance criteria remain pending.
Not started	Implementation has not started.
To be verified	The roadmap does not have enough confirmed implementation evidence to mark the item complete.


The status applies to the milestone as a whole. Individual delivered components may be listed as completed inside a partially completed milestone.

## 3. Current Development Status

### 3.1 Overall status

CaterFlow has a functional backend foundation and implemented commercial, operational, and financial modules.

The backend currently includes:
- Authentication and user identity.
- Tenant membership and RBAC.
- Platform Admin authentication and administration.
- Clients.
- Products, categories, and menus.
- Quotes and quotation item management.
- Events.
- Workforce management.
- Payment installments and payment registration.
- Expenses and expense categories.
- Employee-related payments.
- Financial summaries, reporting, and financial audit capabilities.

The frontend includes the Platform Admin application and tenant-facing interfaces for the core business modules, including clients, catalog, menus, quotations, events, workforce, payments, and expenses.

The application has a substantial automated backend test suite and the frontend build and validation workflows have been exercised.

The remaining work is primarily focused on:
- Completing the formal quotation approval and quotation-to-event conversion workflow.
- Validating the integration between commercial, operational, and financial modules.
- Completing financial reconciliation and reporting.
- Finishing tenant configuration and localization requirements.
- Implementing quotation document generation and persistent file storage.
- Completing security, operational, and production-readiness requirements.
- Conducting end-to-end validation with the initial catering business.

The application is not yet production-deployed. The current implementation should be considered ready for continued MVP validation, not a completed production release.

### 3.2 Implemented components
| Area | Current implementation | Status |
| --- | --- | --- |
| Backend foundation | FastAPI, SQLAlchemy 2.x, Pydantic, Alembic, PostgreSQL and pytest infrastructure | Implemented |
| Authentication | Tenant and platform authentication, JWT, refresh-token rotation and session revocation | Implemented; complete identity lifecycle remains partial |
| Multi-tenancy | Tenant context, TenantSession, ORM filtering and resource ownership validation | Implemented at application level |
| Authorization | RBAC, permission catalog, role assignments and backend permission dependencies | Implemented |
| Clients | Tenant-scoped CRUD, search, validation, archiving and restoration | Implemented |
| Products and services | Product/service catalog, categories, subcategories, filtering, archiving and restoration | Implemented |
| Menus | Menu management, menu items, permissions and tenant-scoped persistence | Implemented |
| Quotes | Quote creation, detail, editing, duplication, item management and status workflows | Implemented; formal approval/versioning and conversion remain partial |
| Events | Event management, lifecycle, client association, staff assignments and financial information | Implemented; formal quote conversion remains pending |
| Workforce | Employees, freelancers, compensation configuration and event assignments | Implemented |
| Payments | Payment installments, registrations, balances and payment status management | Implemented |
| Employee payments | Employee-related payment records and financial integration | Implemented |
| Expenses | Expense registration, categories, event association and financial validation | Implemented |
| Financial management | Financial summaries, event financial information, receivables and financial audit capabilities | Partially implemented; complete reconciliation remains pending |
| Reporting | Financial overview and reporting capabilities | Partially implemented |
| Automated tests | Backend repository, service, API, authorization, tenant-isolation and workflow tests | Implemented; broader frontend and end-to-end coverage remains pending |
| Platform Administration | Platform authentication, tenant management and global user administration | Implemented |
| Tenant Frontend | Tenant-facing business interfaces for core commercial, operational and financial modules | Implemented for the current MVP scope |
| Localization | Portuguese, Spanish and English infrastructure | Partially implemented; complete translation and tenant-specific settings remain pending |
| Storage and documents | Persistent file storage and quotation PDF generation | Not started |

### 3.3 Important architectural decisions
The following decisions are part of the current implementation and must be respected by future work:
- The application follows a modular monolith architecture.
- Tenant isolation is enforced at the application/backend layer using TenantSession, tenant context, ORM filtering, and authorization checks.
- PostgreSQL Row-Level Security (RLS) is deferred. It must not be reintroduced unless explicitly reconsidered.
- RBAC authorization is based on permission codes, not role names.
- A user may have multiple roles within a tenant; effective permissions are the union of the assigned roles' permissions.
- Tenant-owned relationships must preserve tenant integrity. Composite foreign keys are used where cross-tenant references must be prevented at the database level.
- Repositories do not commit transactions; transaction ownership remains in the service layer.
- Monetary values use Decimal and SQL Numeric, avoiding floating-point arithmetic for financial calculations.
- Catalog products and services may be archived logically. Historical quote items retain their commercial snapshots.
- QuoteItem.product_id is optional. Custom quote items remain supported without a catalog reference.
- Changes to a catalog product must not silently change existing quote item names, descriptions, units, or prices.
- Product and quote data must remain tenant-scoped.
- Alembic migrations are the mechanism for evolving development and production database schemas.
- The current test database fixture uses an isolated database named caterflow_test. Any destructive test-database reset must retain the explicit database-name safety check. 
- Menus are managed as a distinct business module and are not equivalent to product categories.
- Quote items preserve commercial snapshots independently of subsequent catalog changes.
- An optional quote-to-event association does not constitute a formal quotation conversion workflow.
- Event operational completion and financial settlement are separate business processes.
- Payment records, employee payments, expenses, and financial adjustments must preserve their historical integrity.
- Financial summaries must be derived from validated source records and must not double-count workforce costs.
- Expense records are implemented, but receipt attachments and persistent file storage remain pending.
- The frontend communicates with the backend through Next.js Route Handlers acting as a Backend-for-Frontend layer.
- Authentication tokens are managed through server-side HttpOnly cookies.
- The initial supported interface locales are Portuguese, Spanish, and English; complete translation coverage and tenant-specific locale configuration remain pending.
Migration-based test database setup remains a future improvement.

### 3.4 Current next development focus

The current development stage is focused on integration, business validation, and completion of the remaining MVP workflows.

Recommended sequence:

1. Complete the formal quotation approval and approved-quotation-to-event conversion workflows, including authorization, snapshot preservation, and idempotency.
2. Validate the complete commercial-to-operational workflow using the existing tenant-facing interfaces.
3. Validate financial integration across payment installments, payment registrations, employee payments, expenses, and event financial summaries.
4. Complete reporting requirements and the dashboard indicators still pending, including quotations approaching expiration.
5. Complete tenant company settings and remaining localization requirements.
6. Implement quotation PDF generation and persistent file storage.
7. Complete production security, deployment, backup, monitoring, and operational requirements.
8. Conduct controlled MVP validation with the initial catering business and prioritize feedback-driven corrections.

The existing modules should be integrated and validated before introducing additional business scope.

The next development decisions should prioritize gaps that prevent a complete and reliable business workflow rather than adding unrelated features.

## 4. Milestone Overview
| Milestone | Name | Priority | Current status |
| --- | --- | --- | --- |
| M0 | Project Foundation | Critical | Partially completed — backend and frontend foundations implemented; full application containerization and CI remain pending |
| M1 | Authentication and Multi-Tenancy | Critical | Partially completed — authentication, tenant isolation, RBAC and tenant selection implemented; remaining identity lifecycle and UX requirements pending |
| M2 | Tenant Configuration and Business Foundations | High | Partially completed — identity, roles and membership foundations implemented; company settings and business configuration pending |
| M3 | Customers and Catalog | High | Implemented for core scope — clients, products, categories and menus available; further business validation may identify additional requirements |
| M4 | Pricing and Quotations | Critical | Partially completed — quote management and status workflows implemented; formal approval, versioning and document generation remain pending |
| M5 | Events and Workforce | Critical | Partially completed — event and workforce modules with tenant-facing interfaces implemented; formal quote conversion remains pending |
| M6 | Payments and Expenses | Critical | Partially completed — payment, employee payment and expense capabilities implemented; complete financial reconciliation remains pending |
| M7 | Dashboard and Financial Reporting | High | Partially completed — financial overview and reporting capabilities exist; complete reporting scope and remaining dashboard indicators pending |
| M8 | Localization and Document Generation | High | Partially completed — localization foundations implemented; complete translations, PDF generation and storage pending |
| M9 | Security, Quality, and Production Readiness | Critical | Partially completed — foundational security controls and backend tests implemented; production security and operational validation pending |
| M10 | Cloud Deployment and Initial Validation | Critical | Not started — production deployment and controlled business validation pending |


The sequence may be adjusted when implementation reveals dependencies or risks that require a different order. Any change must be reflected in this roadmap.

## 5. M0 — Project Foundation
Objective: Establish the technical foundation and development environment.
Current status: Partially completed.
Scope
Backend:
- Initialize Python project.
- Configure FastAPI.
- Configure SQLAlchemy 2.x.
- Configure Alembic.
- Configure Pydantic.
- Configure Pytest.
- Establish application configuration.
- Establish database connection management.
- Configure centralized error handling.
- Establish API versioning.
Frontend:
- Initialize Next.js.
- Configure TypeScript.
- Configure Tailwind CSS.
- Configure shadcn/ui.
- Establish application layout.
- Configure environment variables.
- Establish frontend API communication structure.
Infrastructure:
- Configure Docker Compose for local development.
- Configure PostgreSQL.
- Establish development environment variables.
- Configure Git ignore rules.
- Establish initial CI pipeline.
Documentation:
- Review setup instructions.
- Document development commands.
- Document environment configuration.
Implemented
- Backend project foundation with FastAPI.
- SQLAlchemy 2.x models and database session management.
- Alembic migration setup and schema migrations.
- Pydantic schemas.
- Pytest configuration and isolated PostgreSQL test database.
- Backend configuration and API versioning.
- Next.js frontend with TypeScript and Tailwind CSS.
- Shared frontend application layout and tenant/platform application structure.
- Frontend API communication through Next.js Route Handlers.
- Local PostgreSQL development environment through Docker Compose.
- Development and architecture documentation.
Pending / To be verified
- Full local Docker Compose workflow for the complete application stack.
- Initial CI pipeline and automated CI validation.
- Complete centralized error-handling review against the original acceptance criteria.
- Final review of setup documentation and reproducibility on a clean environment.
Deliverables
- Running FastAPI application.
- Running Next.js application.
- PostgreSQL development database.
- Initial Alembic migration setup.
- Basic frontend/backend communication.
- Initial automated tests.
- Reproducible local development environment.
Acceptance Criteria
- Backend starts successfully.
- Frontend starts successfully.
- Backend connects to PostgreSQL.
- Alembic can apply migrations.
- Frontend can communicate with the backend.
- Automated tests execute successfully.
- CI validates the initial project structure.
Dependencies: None.

## 6. M1 — Authentication and Multi-Tenancy
Objective: Establish secure user identity, tenant membership, and data isolation.
Current status: Partially completed.
Scope
Identity:
- User registration.
- Login.
- Password hashing.
- Access-token generation.
- Refresh-token lifecycle.
- Logout.
- Password recovery.
- Email verification where configured.
Tenant management:
- Tenant creation.
- Tenant information.
- Tenant membership.
- Tenant selection.
- Tenant switching.
- Tenant activation and deactivation.
Authorization:
- Initial RBAC implementation.
- Owner role.
- Administrator role.
- Manager role.
- Staff role.
- Finance role.
- Viewer role.
- Permission checks.
Security:
- Authentication dependencies.
- Tenant context resolution.
- Tenant-scoped database access.
- Session revocation.
- Authentication rate limiting.
Implemented
- User persistence and password hashing.
- Access-token authentication and refresh-token infrastructure.
- Tenant and membership persistence.
- Tenant context resolution for protected API access.
- Tenant-scoped sessions with ORM-level tenant filtering and write validation.
- Tenant-scoped role and membership-role assignments.
- Permission catalog and require_permission authorization dependency.
- Effective permissions based on assigned role permissions.
- Automated tests for authentication, authorization, and tenant isolation.
- Separate tenant and platform authentication contexts.
- Tenant selection flow for users with multiple tenant memberships.
- Short-lived tenant-selection tokens.
- Refresh-token rotation, reuse detection and token-family revocation.
- Server-side HttpOnly authentication cookie management through the frontend BFF.
- Platform administrator authentication and authorization separation.
Pending / To be verified
- Password recovery workflow.
- Email verification workflow, if required for the selected release.
- Authentication rate limiting and brute-force protection.
- Complete in-app tenant switching experience.
- Remaining user invitation and membership lifecycle workflows.
- Additional role and permission-management UX where required.
Deliverables
- Identity module.
- Tenants module.
- User and membership persistence.
- Authentication API.
- Tenant context implementation.
- Permission system.
- Security and tenant-isolation tests.
Acceptance Criteria
- Users can register and authenticate.
- Passwords are stored securely.
- Access and refresh tokens follow the authentication specification.
- Users can access only authorized active tenant memberships.
- Tenant context is resolved securely.
- Permissions are enforced by the backend.
- Cross-tenant access tests pass.
- Revoked sessions cannot be reused.
Dependencies: M0.

## 7. M2 — Tenant Configuration and Business Foundations
Objective: Allow each catering company to configure its business environment.
Current status: Partially completed.
Scope
Company configuration:
- Business name.
- Logo.
- Contact information.
- Address.
- Tax identification information.
- Default currency.
- Default language.
- Timezone.
- Business settings.
Operational configuration:
- Payment terms.
- Default payment conditions.
- Quotation validity period.
- Menu change deadlines.
- Basic event settings.
Users and permissions:
- Invite users.
- Manage memberships.
- Assign roles.
- Activate and deactivate users.
Infrastructure:
- Tenant-specific configuration loading.
- Initial audit logging.
- Tenant-specific branding support.
Implemented
- Tenant records and tenant membership foundations.
- Tenant roles, memberships, and permission assignments are implemented as part of the current identity/RBAC foundation.
- Tenant membership and role foundations.
- Tenant-specific authorization through assigned roles and permissions.
- Initial platform-level tenant administration.
- Initial locale infrastructure for Portuguese, Spanish, and English.
- Initial application defaults for EUR and Europe/Madrid.
Pending
- Tenant company profile and settings model/API.
- Company address and tax identification configuration.
- Logo and tenant branding support.
- Tenant-specific currency, language, and timezone settings.
- Business defaults for quotations and events.
- Payment-term configuration.
- User invitation and complete membership lifecycle workflows.
- Audit logging.
- Company profile and user/membership management interfaces.
- Complete company profile and settings interface.  
Deliverables
- Tenant settings module.
- Company profile interface.
- User and membership management interface.
- Initial audit records.
- Tenant configuration API.
Acceptance Criteria
- Each tenant can configure its company information.
- Configuration is isolated between tenants.
- Tenant settings persist correctly.
- Users can be assigned authorized roles.
- Relevant configuration changes are audited.
- Default currency and timezone are applied consistently.
Dependencies: M1.

## 8. M3 — Customers and Catalog
Objective: Implement the basic commercial data required to prepare catering quotations.
Current status: Partially completed.
Scope
Customers:
- Customer creation.
- Customer listing.
- Customer details.
- Customer editing.
- Customer archiving.
- Customer search and filtering.
Catalog:
- Food items.
- Beverages.
- Menus.
- Menu categories.
- Item descriptions.
- Unit types.
- Base prices.
- Active/inactive status.
Data integrity:
- Tenant ownership.
- Validation.
- Historical reference preservation.
- Basic search and pagination.
Implemented
    Clients module:
        - Tenant-scoped client creation, listing, detail retrieval, updating, and logical archiving.
        - Support for individual and business clients.
        - Client contact validation, including email or phone requirements.
        - Address and notes fields.
        - Search and pagination.
        - Tenant isolation and automated repository, service, and API tests.
    Products and Services catalog:
        - Shared Product model differentiated by type (product or service).
        - Tenant-scoped product/service creation, listing, retrieval, updating, and logical archiving.
        - Product categories and hierarchical subcategories.
        - Optional category association.
        - Tenant-unique SKU when supplied.
        - Sale price and cost price using decimal monetary types.
        - Standardized units represented by an application-level enum for the MVP.
        - Search, filtering, pagination, and active/inactive filtering.
        - RBAC permissions for products and product categories.
        - Tenant isolation and automated repository, service, and API tests.
    Menus module:
        - Tenant-scoped menu creation, listing, retrieval, updating and archiving.
        - Menu item management.
        - Menu-specific permissions and authorization.
        - Database persistence and migration support.
        - Tenant-facing menu management interface.
        - Automated backend tests for implemented menu workflows.
    Tenant-facing interfaces:
        - Client management interface.
        - Product and category management interface.
        - Menu management interface.
Pending
- Complete validation of the relationship between menus, catalog products/services, and quotation workflows.
- Additional menu composition or pricing rules identified during business validation.
- Any additional catalog capabilities required by the initial catering business.
Deliverables
- Customers module.
- Product and service catalog module.
- Category management.
- Customer management interface.
- Catalog management interface.
- Database migrations.
- Automated tests.
Acceptance Criteria
- Tenants can manage their own customers.
- Tenants can manage their own products and services.
- Catalog items can be organized by category and subcategory.
- Archived records remain available for historical references where required.
- Cross-tenant access is prevented.
- Search and pagination work correctly.
- Historical commercial records are not silently changed by catalog updates.
Dependencies: M2.
Implementation note: Core customer and product/service backend modules were implemented before all M2 configuration work was completed. The remaining M2 requirements remain open and are not implicitly considered satisfied by M3.

## 9. M4 — Pricing and Quotations
Objective: Implement the commercial workflow from pricing configuration to quotation approval.
Current status: Partially completed.
Scope
Pricing:
- Base item prices.
- Menu pricing.
- Quantity-based calculations.
- Event-related pricing.
- Optional additional charges.
- Configurable discounts.
Quotations:
- Quotation creation.
- Customer association.
- Event information.
- Guest count.
- Event type.
- Service format.
- Menu selection.
- Employee and service cost estimates.
- Multiple commercial proposals where appropriate.
- Quotation versions.
- Quotation PDF generation.
- Quotation approval.
- Quotation rejection.
- Quotation revision.
Payment conditions:
- Configurable payment terms.
- Percentage-based installments.
- Fixed-amount installments.
- Due date configuration.
- Payment schedule generation upon approval.
Historical integrity:
- Immutable quotation versions.
- Approval snapshot.
- Approved amount preservation.
- Approved payment terms preservation.
Implemented
- Tenant-scoped quote creation, listing, retrieval, and updating.
- Sequential quote numbering per tenant.
- Quote association with a client and optional event.
- Quote items with name, description, quantity, unit price, total price, and position.
- Decimal-based subtotal, discount, tax, and total calculations.
- Validation preventing discounts from exceeding the subtotal.
- Draft and sent workflow actions.
- Quote duplication as an independent draft with a new quote number.
- Optional association between quote items and catalog products/services through product_id.
- Catalog-derived item snapshots for name, description, unit, and initial sale price.
- Manual negotiated unit prices without changing catalog prices.
- Support for custom quote items without a catalog product reference.
- Rejection of nonexistent or cross-tenant products and rejection of archived products for new quote items.
- Preservation of quote item snapshots and product references when duplicating quotes.
- Alembic migration 11f177f93ded adding optional product_id, unit, and the composite tenant/product foreign key to quote_items.
- Automated repository, service, and API tests for the implemented quote workflows and product integration.
- Tenant-facing quotation listing and management interface.
- Quote detail view with item and financial information.
- Draft quotation editing and duplication workflows.
- Quote status management through the implemented status actions.
- Optional event association and retrieval of quotes associated with an existing event.
- Integration between quotation details and event details through the existing quote association.
Pending
- Complete formal quotation approval and authorization rules.
- Explicit immutable approved quotation version/snapshot.
- Formal approved-quotation-to-event conversion workflow.
- Idempotency protection for quotation conversion.
- Complete quotation revision/version semantics.
- Final menu selection and pricing integration.
- Configurable payment conditions and their complete integration with the approved quotation.
- Quotation PDF generation and tenant branding.
- Validation of the complete commercial workflow with the initial business.
Deliverables
- Pricing module.
- Quotations module.
- Quotation versioning.
- Quotation approval workflow.
- Initial PDF generation.
- Payment schedule generation.
- Financial calculation tests.
Acceptance Criteria
- Users can create and revise quotations.
- Pricing calculations are performed by the backend.
- Previous quotation versions remain preserved.
- Approval identifies the exact approved version.
- Payment installments reconcile with the approved amount.
- Approved commercial terms cannot be silently modified.
- Generated PDFs reflect the correct quotation version.
- All critical financial calculations pass automated tests.
Dependencies: M3.

## 10. M5 — Events and Workforce
Objective: Convert approved quotations into operational events and manage the employees responsible for delivery.
Current status: Partially completed.
Scope
Events:
- Event creation from approved quotations.
- Event details.
- Event scheduling.
- Event status management.
- Event updates.
- Event cancellation.
- Event history.
Initial event statuses:
- Scheduled.
- Confirmed.
- In Preparation.
- In Progress.
- Completed.
- Cancelled.
Workforce:
- Employee registration.
- Permanent employee support.
- Freelancer support.
- Employee roles.
- Event assignments.
- Planned hours.
- Actual hours.
- Hourly compensation.
- Fixed compensation per event.
- Historical compensation snapshots.
Operational management:
- Employee assignment changes.
- Assignment history.
- Event staffing overview.
- Operational notes where appropriate.
Implemented:
    Events module:
        - Tenant-scoped event creation, listing, retrieval and updating.
        - Required association with a client.
        - Event date/time validation and start-before-end rule.
        - Positive guest-count validation.
        - Event status management and controlled transitions.
        - Event cancellation workflow.
        - Independent event address, notes and country information.
        - Client/event tenant integrity through composite foreign-key constraints.
        - RBAC permissions and automated repository, service and API tests.
    Workforce module:
        - Workforce management for fixed employees and freelancers.
        - Employee information and relevant compensation configuration.
        - Event workforce assignments.
        - Assignment-related compensation information.
        - Historical compensation preservation according to the implemented model.
        - Tenant-scoped authorization and automated tests.
    Tenant-facing interfaces:
        - Event listing and event detail interfaces.
        - Event lifecycle and status management.
        - Event details with client and associated quotation information.
        - Workforce assignment management.
        - Financial summaries associated with events.
        - Payment and expense information in the event detail workflow.
        - Navigation from an associated accepted quotation to its quotation detail page.
Pending
- Formal event creation/conversion from an approved quotation.
- Idempotency protection for quotation-to-event conversion.
- Preservation of an explicitly approved quotation snapshot in the resulting event.
- Final validation of event and workforce workflows with the initial catering business.
- Dedicated employee and freelancer login and self-service workflows, if required by future scope.
Deliverables
- Events module completion.
- Workforce module.
- Event management interface.
- Employee management interface.
- Assignment management.
- Compensation calculation services.
Acceptance Criteria
- Approved quotations can be converted into events.
- Conversion is idempotent.
- Event information preserves the approved commercial snapshot.
- Employees can be assigned to events.
- Planned and actual hours can be recorded.
- Compensation methods work correctly.
- Historical compensation is preserved.
- Event cancellation does not automatically delete financial records.
Dependencies: M4.
Implementation note: The standalone Events backend module is implemented, but the complete event-from-approved-quote workflow and workforce scope are not.

## 11. M6 — Payments and Expenses
Objective: Implement financial tracking and event cost management.

Current status: Partially completed — payment, employee payment, and expense capabilities implemented; complete financial reconciliation remains pending.
Scope
Payments:
- Payment installment tracking.
- Payment registration.
- Partial payments.
- Full payments.
- Outstanding balances.
- Overdue installments.
- Payment cancellation or reversal.
- Refund records where applicable.
Initial payment statuses:
- Pending.
- Partially Paid.
- Paid.
- Overdue.
- Cancelled.

Implemented:
    Payments:
        - Payment installment persistence and management.
        - Payment registration.
        - Partial payment and outstanding balance tracking.
        - Payment status handling.
        - Tenant-scoped authorization.
        - Tenant-facing payment management interface.
        - Event-level payment information.
    Employee Payments:
        - Employee-related payment records.
        - Financial integration with workforce-related operations.
        - Tenant-scoped authorization and financial validation.
    Expenses:
        - Expense persistence and registration.
        - Expense category management.
        - Event association.
        - Expense amount and date validation.
        - Tenant-scoped authorization.
        - Tenant-facing expense management interface.
        - Event-level expense information.
        - Automated backend tests for implemented expense workflows.
    Financial Integration:
        - Financial overview capabilities.
        - Event financial summaries.
        - Financial receivables and payment-related information.
        - Financial audit records for supported operations.
        - Financial adjustments with permission and audit requirements where implemented.

Pending:
- Complete reconciliation across payment installments, payment registrations, employee payments, and expenses.
- Final validation of estimated versus actual workforce costs.
- Prevention of duplicate workforce cost recognition across financial summaries.
- Complete correction and reversal workflows for all relevant financial records.
- Final validation of event operational closure versus financial settlement.
- Additional financial reports and business validation.

The Expenses module is the next backend implementation target.
- Expense registration.
- Event association.
- Expense categories.
- Expense descriptions.
- Expense dates.
- Expense amounts.
- Expense corrections and reversals.
Initial expense categories:
- Food and ingredients.
- Beverages.
- Workforce.
- Transportation.
- Other.
Financial rules:
- Preserve historical payment records.
- Preserve historical expenses.
- Avoid duplicate workforce cost recognition.
- Separate estimated costs from actual expenses.
- Separate event completion from financial settlement.
Deliverables
- Payments module.
- Expenses module.
- Payment management interface.
- Expense management interface.
- Financial reconciliation services.
- Financial calculation tests.
Acceptance Criteria
- Payments can be registered against installments.
- Partial payments update outstanding balances correctly.
- Overdue installments are identified.
- Expense records can be associated with events.
- Corrections and reversals preserve history.
- Workforce costs are not double-counted.
- Event status and payment status remain independent.
- Financial summaries reconcile with source records.
Dependencies: M5.

## 12. M7 — Dashboard and Financial Reporting
Objective: Provide an overview of business operations and financial performance.
Current status: Partially completed — financial overview and reporting capabilities implemented; complete operational and financial reporting scope remains pending.

Scope
Implemented:
- Financial overview capabilities.
- Event-level financial summary information.
- Payment and receivable-related reporting capabilities.
- Expense-related financial information.
- Backend financial aggregation and reporting services.
- Tenant-facing financial overview capabilities.
Operational dashboard:
- Upcoming events.
- Events in preparation.
- Events in progress.
- Completed events.
- Cancelled events.
- Employee allocation overview.
Financial dashboard:
- Approved quotation value.
- Payments received.
- Outstanding balances.
- Actual expenses.
- Estimated costs.
- Event financial results.
Filtering:
- Date range.
- Event status.
- Customer.
- Event type.
- Relevant financial categories.
Reporting:
- Event-level financial summaries.
- Period-based summaries.
- Payment summaries.
- Expense summaries.
- Basic operational reports.
Pending:
- Complete operational dashboard indicators.
- Complete reporting filters and period-based summaries.
- Additional financial metrics validated against source records.
- Dashboard card showing quotations approaching expiration.
- Final validation of report consistency and permission enforcement.
Deliverables
- Reporting module.
- Dashboard API.
- Dashboard interface.
- Financial aggregation services.
- Reporting tests.
Acceptance Criteria
- Dashboard values match underlying records.
- Financial metrics distinguish received payments from approved revenue.
- Outstanding balances are calculated correctly.
- Event expenses are not duplicated.
- Filters return the correct tenant-scoped results.
- Reporting respects user permissions.
Dependencies: M6.

## 13. M8 — Localization and Document Generation
Objective: Complete the multilingual experience and professional business documents.
Current status: Partially completed — localization foundations implemented; complete translation coverage, document generation, and storage pending.
Scope
Implemented:
- next-intl integration for Portuguese, Spanish, and English.
- Locale-based application routing.
- Initial translation infrastructure.
- Initial currency and timezone formatting defaults.
- Locale-aware event date display using the Europe/Madrid timezone where configured by the current application.
Localization:
- Portuguese interface.
- Spanish interface.
- English interface.
- Language selection.
- Translation management.
- Locale-aware dates.
- Locale-aware numbers.
- Locale-aware currency formatting.
- Timezone-aware event displays.
Documents:
- Quotation PDFs.
- Company branding.
- Logo support.
- Selected document language.
- Customer information.
- Event information.
- Quotation version information.
- Payment conditions.
- Document layout consistency.
Storage:
- Production object storage integration.
- Secure document retrieval.
- Tenant-specific file access.
- Storage lifecycle handling.
Pending:
- Complete translation coverage across all released features.
- Final tenant-specific language, currency, and timezone configuration.
- Complete locale-aware formatting validation across the application.
- Quotation PDF generation.
- Tenant branding and logo integration in generated documents.
- Persistent file storage and provider-independent storage architecture.
- Secure file upload, retrieval, and tenant ownership validation.
- Document and storage-specific automated tests.
Deliverables
- Complete initial localization.
- Multilingual quotation documents.
- Tenant branding in PDFs.
- Production storage adapter.
- Localization and document tests.
Acceptance Criteria
- All supported interface languages work.
- Translation keys are complete for released features.
- Dates and currency values use the selected locale.
- Tenant timezone is respected.
- PDFs use the selected language and correct branding.
- Private documents cannot be accessed by unauthorized tenants.
- Storage works independently of the selected provider.
Dependencies: M7, with localization foundations introduced earlier where necessary.

## 14. M9 — Security, Quality, and Production Readiness
Objective: Validate the complete application before production deployment.
Current status: Partially completed.
Scope
Security:
- Authentication review.
- Authorization review.
- Tenant-isolation review.
- API security review.
- Storage security review.
- Secrets management.
- Security headers.
- CORS configuration.
- Rate limiting.
- Dependency vulnerability checks.
Quality:
- Backend regression tests.
- Frontend regression tests.
- End-to-end tests.
- Financial reconciliation tests.
- Performance testing.
- Error handling review.
Operations:
- Structured logging.
- Monitoring.
- Backup configuration.
- Recovery procedures.
- Incident response documentation.
- Production environment configuration.
Privacy:
- Data retention review.
- Privacy-related requirements review.
- Access and deletion workflows where applicable.
- Legal and privacy review.
Implemented
- Automated backend tests across authentication, permissions, tenant isolation, repositories, services, and APIs.
- Application-level tenant isolation and RBAC enforcement.
- Validation of relevant cross-tenant relationships using composite foreign keys.
- Automated tests for critical quote calculations and catalog integration.
- Argon2id password hashing.
- JWT authentication and token-type validation.
- Refresh-token hashing, rotation, revocation and reuse detection.
- Separate tenant and platform authentication contexts.
- Backend RBAC enforcement.
- Application-level tenant isolation.
- Financial audit capabilities for supported operations.
- Automated backend regression tests across implemented modules.
- Frontend linting, TypeScript validation, and production build validation.
Pending
- Authentication rate limiting and brute-force protection.
- Comprehensive CSRF, CORS, CSP, and security-header validation.
- Centralized security-event auditing.
- Production secrets management.
- Automated dependency vulnerability scanning.
- Comprehensive frontend and end-to-end test coverage.
- Complete financial reconciliation tests.
- Structured production logging and monitoring.
- Backup, restoration, and recovery procedures.
- Incident response documentation.
- Privacy and data-retention review.
- Formal production security review.
- Release checklist and security validation report.
Deliverables
- Security validation report.
- Automated test results.
- Production configuration.
- Backup and recovery procedures.
- Monitoring and logging setup.
- Release checklist.
Acceptance Criteria
- Critical tests pass.
- No known unresolved critical security vulnerabilities remain without an approved mitigation.
- Tenant isolation tests pass.
- Financial calculations are validated.
- Production secrets are configured securely.
- Backups are configured and restoration is tested.
- Monitoring and logging are operational.
- Privacy and legal requirements have received appropriate review.
Dependencies: M8, with security checks performed continuously throughout development.

## 15. M10 — Cloud Deployment and Initial Validation
Objective: Deploy CaterFlow as a cloud-hosted SaaS and validate the MVP with an initial catering company.
Current status: Not started.

The application has been exercised in a local development environment, but production infrastructure, cloud deployment, and controlled business acceptance have not yet been completed.

The initial business validation must be treated as a separate milestone from production deployment. The MVP should first undergo controlled workflow validation before being considered ready for general production use.

Scope
Cloud infrastructure:
- Production backend deployment.
- Production frontend deployment.
- Managed PostgreSQL.
- Production object storage.
- HTTPS.
- Domain configuration.
- Environment configuration.
- Database migrations.
- Backup scheduling.
Release:
- Production build.
- Initial tenant setup.
- Owner account creation.
- Company configuration.
- Initial user onboarding.
Validation:
- Realistic business workflow testing.
- Quotation preparation.
- Quotation approval.
- Event scheduling.
- Employee assignments.
- Payment registration.
- Expense registration.
- Dashboard validation.
Feedback:
- Collect initial user feedback.
- Identify usability problems.
- Identify missing workflows.
- Prioritize corrections.
- Document lessons learned.
Deliverables
- Deployed CaterFlow MVP.
- Production database.
- Production storage.
- Initial tenant configured.
- Initial users onboarded.
- Operational monitoring.
- Initial validation report.
Acceptance Criteria
- Application is accessible through its production domain.
- HTTPS works.
- Authentication and tenant isolation work in production.
- Database migrations complete successfully.
- Files can be uploaded and retrieved securely.
- Critical business workflows work end to end.
- Backups and monitoring are operational.
- Initial catering company can use the application for controlled validation.
Dependencies: M9.

## 16. MVP Release Definition
The MVP is considered functionally complete when the following workflow works end to end:
```mermaid
flowchart TD
    A[Tenant Setup] --> B[Customer Registration]
    B --> C[Product and Service Catalog]
    C --> D[Quotation Creation]
    D --> E[Quotation Approval]
    E --> F[Payment Schedule]
    F --> G[Event Creation]
    G --> H[Employee Assignment]
    H --> I[Event Execution]
    I --> J[Expense Registration]
    J --> K[Payment Tracking]
    K --> L[Financial Overview]
```
The current implementation supports substantial parts of the commercial, operational, and financial workflow.

Available capabilities include:
- Tenant-scoped customer and catalog management.
- Menu management.
- Quotation creation, management, and status workflows.
- Event management and workforce assignments.
- Payment installment and registration management.
- Employee-related payment records.
- Expense registration and event association.
- Financial summaries and reporting capabilities.

The complete end-to-end workflow remains pending because formal quotation approval, approved-quotation-to-event conversion, complete financial reconciliation, and some configuration and document-generation requirements are not yet finished.

The existence of individual modules does not by itself establish that the entire MVP workflow is complete.

The MVP must allow a catering company to manage its basic commercial, operational, and financial workflows without relying exclusively on external spreadsheets or paper records.

The MVP does not require a public marketplace, customer portal, integrated payment gateway, native mobile application, advanced inventory management, or AI functionality.
Current MVP gaps
- Complete tenant/company configuration.
- Formal quotation approval and immutable approved quotation snapshots.
- Idempotent event creation from approved quotations.
- Complete commercial-to-operational workflow validation.
- Complete financial reconciliation across payments, employee payments, and expenses.
- Remaining operational and financial dashboard indicators.
- Complete translation coverage and tenant-specific localization settings.
- Quotation PDF generation and tenant branding.
- Persistent file storage and secure document retrieval.
- Production security, monitoring, backup, and recovery validation.
- Cloud deployment.
- Controlled initial business acceptance and feedback.

## 17. Prioritization Strategy
Features must be prioritized according to:
1. Security and data integrity.
2. Dependencies between modules.
3. Core business value.
4. Operational usability.
5. Implementation complexity.
6. Validation opportunities.
A feature must not be prioritized only because it is visually attractive or easy to implement.

### 17.1 Immediate implementation sequence

Based on the current repository state, the recommended near-term sequence is:

1. Complete formal quotation approval and approved-quotation-to-event conversion, including snapshot preservation and idempotency.
2. Validate the commercial-to-operational workflow using the existing tenant-facing interfaces.
3. Validate financial reconciliation across payments, employee payments, expenses, and event financial summaries.
4. Complete reporting requirements and remaining dashboard indicators.
5. Complete tenant company settings and localization coverage.
6. Implement quotation PDF generation and persistent file storage.
7. Complete production security, monitoring, backup, recovery, and deployment requirements.
8. Conduct controlled MVP validation with the initial catering business.
9. Prioritize corrections based on actual business feedback.

This sequence should be adjusted only when validation reveals concrete dependencies or risks. The roadmap must continue to distinguish implemented modules from completed end-to-end business workflows.


## 18. Milestone Management
Each milestone must have:
- Defined scope.
- Clear dependencies.
- Implementation tasks.
- Automated tests.
- Acceptance criteria.
- Documentation updates.
- Review before completion.
Milestones may be divided into smaller implementation tasks.

A milestone must not be considered complete simply because its main interface exists.

Backend behavior, data integrity, permissions, tests, and relevant documentation must also be complete.

### 18.1 Definition of Done
A feature or milestone is considered complete only after all applicable stages have been verified:
1. Implementation.
2. Automated tests.
3. Validation of relevant relationships, constraints, and tenant boundaries.
4. Documentation update.
5. Code-quality checks.
6. Manual/API verification where applicable.
7. Commit.

A passing test suite is necessary but does not, by itself, prove that unimplemented scope or production acceptance criteria are complete.

For business workflows, completion also requires validation of the complete flow across the relevant modules, not only isolated endpoint or interface tests.

For production-related milestones, local development success must not be treated as proof of deployment readiness, security readiness, or operational acceptance.

### 18.2 Documentation maintenance
After completing a meaningful module or integration:
- Update this roadmap with the actual implementation status.
- Update MVP_SCOPE.md when delivered scope changes.
- Update BUSINESS_RULES.md when business behavior or constraints change.
- Update USER_FLOWS.md when a workflow becomes available or changes.
- Update architecture/database documentation when models, relationships, or infrastructure decisions change.
- Record notable delivered changes in the changelog, if maintained.

## 19. Future Improvements After MVP
The following capabilities are outside the initial MVP and may be evaluated later:
- Customer portal.
- Public catering marketplace.
- Online booking and quote requests.
- Integrated payment gateways.
- WhatsApp integration.
- Advanced inventory management.
- Ingredient-level recipe costing.
- Native mobile applications.
- Advanced analytics.
- AI-assisted quotation preparation.
- Advanced workforce scheduling.
- Multi-currency financial reporting.
- Additional third-party integrations.
Future features must follow the same modular architecture and tenant-isolation requirements.

## 20. Open Decisions
| Decision | Status |
| --- | --- |
| Cloud hosting provider | To be selected |
| Production database provider | To be selected |
| Object storage provider | Not selected |
| Email provider | To be selected |
| PDF generation technology | To be selected |
| CI/CD provider | To be selected |
| Monitoring provider | To be selected |
| Production secrets manager | Not selected |
| Initial production domain | To be defined |
| Initial pilot onboarding process | To be defined |
| MVP release date | To be defined |
| Final tenant configuration fields and defaults | To be validated |
| Formal quotation approval and revision rules | To be finalized and implemented |
| Quotation-to-event conversion behavior | To be implemented and validated |
| Financial reconciliation rules | To be validated |
| Workforce cost recognition rules | To be validated |
| Dashboard metrics and expiration indicators | To be finalized |

## 21. Final Principles
CaterFlow must be developed incrementally, validating each milestone before moving to the next.

The priority is not to build every possible feature as quickly as possible, but to deliver a secure, reliable, and useful product that solves real catering business problems.

The current implementation includes a functional backend foundation and tenant-facing interfaces for the core commercial, operational, and financial modules.

The next major objective is to complete the remaining cross-module business workflows, validate financial consistency, and prepare the platform for controlled MVP acceptance.

The initial production release must focus on a reliable commercial-to-operational-to-financial workflow, supported by appropriate security and operational controls.

The platform must continue to evolve incrementally, with implementation status and acceptance criteria accurately reflected in this roadmap.

Tenant-facing frontend development should proceed alongside backend work whenever the relevant module contracts and API behavior are stable.

The initial production release must focus on the complete commercial-to-operational-to-financial workflow.

End of document.