CaterFlow — MVP Scope
Version: 0.3
Status: In implementation — core backend and tenant-facing application modules implemented; end-to-end validation and production readiness pending
Product: CaterFlow SaaS
Initial Market: Spain
Deployment Model: Cloud SaaS (target)
Supported Languages: Portuguese, Spanish and English (frontend localization foundation implemented; complete translation coverage pending)

Last updated: December 4, 2026

## 1. MVP Objective
The objective of the CaterFlow MVP is to deliver a functional catering management platform that centralizes the essential commercial, operational and financial workflows of small and medium-sized catering companies.

The MVP is intended to provide sufficient functionality for a real catering company to manage its customers, quotations, events, employees, payments and expenses without relying on disconnected spreadsheets and paper-based processes.

The first release will prioritize reliability, usability, data security and operational efficiency.

Current implementation status: The backend foundation and initial customer, event, catalog and quotation workflows are implemented. The complete commercial-to-operational-to-financial workflow is not yet available, and the platform is not ready for pilot validation.

## 2. Target Users
The MVP is intended to support the following user profiles:
| Profile | Current status |
|---|---|
| Platform Administrator | Platform authentication, tenant administration and global user management implemented. |
| Company Owner | Tenant authentication, RBAC, company business modules, workforce and financial capabilities implemented; complete company configuration remains pending. |
| Company Administrator | Tenant-scoped RBAC and core business interfaces implemented; additional membership and company configuration workflows remain pending. |
| Manager | Tenant-facing interfaces and backend capabilities available for clients, catalog, menus, quotations, events, workforce and financial operations. |
| Chef | Dedicated kitchen and employee-facing workflows remain outside the current implementation scope. |
| Fixed Employee | Workforce registration and event assignment capabilities implemented; dedicated employee-facing access remains pending. |
| Freelancer | Freelancer registration and event assignment capabilities implemented; dedicated freelancer-facing access remains pending. |


Permissions are managed through backend role-based access control (RBAC), using permission codes rather than authorization based on role names. The permission system supports tenant-specific roles and multiple roles per membership. The complete set of user-facing workflows for every target profile is still pending.

## 3. Functional Scope
The status labels below distinguish implemented backend behavior from planned functionality. A module is not considered fully complete merely because its initial API or data model exists.

### 3.1 Tenant and Company Management
Priority: P0 — Essential
Implementation status: Partially implemented

Implemented:
- Tenant creation and persistence.
- Tenant memberships and tenant context resolution.
- Tenant-scoped database sessions and application-level data isolation.
- Backend authorization using tenant memberships and permissions.
Pending:
- Complete company profile configuration.
- Company logo, address and contact details.
- Tax identification information and related company settings.
- Default currency, language and timezone configuration.
- User invitations and complete membership management workflows.
- Tenant-specific application settings and company branding interface.
Each company must access only its own data. Application-level tenant isolation is implemented and covered by automated tests. PostgreSQL Row-Level Security (RLS) is deferred; it is not part of the current implementation.

### 3.2 Authentication and Access Control
Priority: P0 — Essential
Implementation status: Partially implemented

Implemented:
- User authentication and login foundations.
- JWT-based access authentication.
- Secure password hashing.
- Refresh-token and authentication-session foundations.
- Active tenant context and tenant-scoped authorization.
- Role-based permissions and backend permission checks.
- Platform and tenant authentication foundations.
- Automated tests for authentication, authorization and tenant isolation.
Pending or requiring completion before release:
- Password recovery workflow.
- Email verification where configured.
- Complete user invitation and account activation workflows.
- Final review of logout, token revocation and session lifecycle against the release requirements.
- Authentication rate limiting and production security hardening.

### 3.3 Customer Management
Priority: P0 — Essential
Implementation status: Backend and tenant-facing interface implemented

Implemented:
- Create, list, retrieve and update customers.
- Archive customers without hard deletion.
- Store customer names and contact information.
- Support the current individual/company customer data model.
- Search and pagination.
- Associate customers with quotations and events.
- Enforce tenant isolation and customer-related permissions.
- Repository, service and API automated tests.
Pending or not yet confirmed as complete:
- Complete billing and tax-information workflows required by the initial market.
- Customer history and a consolidated customer activity view.

### 3.4 Catalog Management
Priority: P0 — Essential
Implementation status: Catalog and menu backend and tenant-facing interfaces implemented

Implemented:
- Unified catalog model for physical products and services, differentiated by type.
- Product and service creation, listing, retrieval and updating.
- Product and service descriptions.
- Product categories and hierarchical subcategories.
- Optional category association.
- SKU uniqueness within each tenant when a SKU is provided.
- Standardized units for the initial release.
- Sale and cost prices using decimal monetary values.
- Active/inactive state through logical archiving.
- Tenant isolation, RBAC permissions, migrations and automated tests.
- Optional association between catalog products/services and quotation items.
- Menu creation, retrieval, updating and item management.
- Menu integration with catalog products and services.
- Menu-related tenant authorization and automated tests.
- Tenant-facing catalog and menu management interfaces.
Pending:
- Recipe and technical information, if confirmed as necessary for the MVP.
The current catalog is intentionally based on one Product model for both products and services. Ingredient-level costing and inventory control remain excluded from the MVP.

### 3.5 Pricing Configuration
Priority: P0 — Essential
Implementation status: Partially implemented

Implemented:
- Sale and cost prices on catalog products/services.
- Decimal monetary storage and calculations.
- Manual negotiated unit prices on quotation items.
- Quotation subtotal, discount, tax and total calculations.
- Preservation of the commercial values stored in quotation items when catalog values change.
Pending:
- Configurable pricing rules per company.
- Different service formats and event types as pricing dimensions.
- Menu-package pricing.
- Quantity-based or tiered pricing rules beyond the current item calculation.
- Optional additional charges and reusable commercial pricing configurations.
- Frontend pricing configuration.
Pricing adjustments made on a quotation do not update the catalog price.

### 3.6 Quotation Management
Priority: P0 — Essential
Implementation status: Backend and tenant-facing quotation management implemented; formal approval/versioning and document workflows remain pending

Implemented:
- Create quotations for registered customers.
- Optional association with an existing event.
- List and retrieve quotations with filtering and pagination.
- Update draft quotations.
- Calculate subtotal, discount, tax and total amounts in the backend.
- Generate sequential quotation numbers within each tenant.
- Store multiple quotation items.
- Create items manually or link them to catalog products/services.
- Use catalog values as initial item data while allowing negotiated prices.
- Preserve item snapshots, including name, description, unit and unit price.
- Prevent products from other tenants or products that are not available for new quotations from being selected.
- Send quotations and duplicate quotations as independent drafts.
- Preserve catalog links and commercial snapshots when duplicating quotations.
- Enforce tenant isolation and quotation permissions.
- Repository, service and API automated tests for current workflows.
- Tenant-facing quotation listing and management interface.
- Quotation detail view with commercial item and total information.
- Quotation status management through the current application workflow.
Pending:
- Dedicated customer approval and rejection workflows.
- Complete quotation versioning and version history. Updating a draft is not equivalent to version management.
- Conversion of an approved quotation into an event.
- Quotation PDF generation and company branding.
- Event type, date, location, guest count and service-format workflows as quotation inputs, where required by the final business flow.
- Staffing requirements and staff-cost estimates in quotations.
- Multiple commercial proposals or alternatives within a quotation workflow.
Historical integrity rule: quotation items store their own commercial snapshots. Changing or archiving a catalog product must not rewrite existing quotation item names, descriptions, units or prices. Catalog association is optional so manually defined items remain supported.

### 3.7 Event Management
Priority: P0 — Essential
Implementation status: Event backend and tenant-facing operational interface implemented; quotation conversion and additional operational workflows remain pending

Implemented:
- Create, list, retrieve and update events.
- Associate events with customers.
- Store event scheduling information, guest count, address and notes.
- Manage event statuses and validated status transitions.
- Cancel events through the application workflow.
- Enforce tenant isolation and event permissions.
- Repository, service and API automated tests.
- Tenant-facing event listing and detail interfaces.
- Event detail view with associated client and quotation information.
- Event workforce assignment visibility.
- Event financial summary and payment/expense information where applicable.
- Address-based map navigation from the event interface.
Current event statuses include draft, confirmed, in progress, completed and cancelled.

Pending:
- Create events from approved quotations.
- Calendar interface and calendar-based event views.
- Planned and actual working hours.
- Complete event history/audit timeline.

### 3.8 Employee and Workforce Management

Priority: P0 — Essential

Implementation status: Backend and tenant-facing workforce management interfaces implemented.

Implemented:
- Workforce data management.
- Support for fixed employees and freelancers.
- Employee-related information and compensation configuration.
- Event workforce assignments.
- Compensation information associated with assignments.
- Preservation of historical compensation information where applicable.
- Tenant-scoped access control and backend permission enforcement.
- Automated backend tests for the implemented workforce functionality.

Pending:
- Dedicated employee and freelancer access workflows.
- Any additional workforce rules identified during operational validation.

Historical event compensation must not be silently changed when default employee compensation settings are updated.

### 3.9 Payment Management

Priority: P0 — Essential

Implementation status: Backend and tenant-facing payment management implemented; complete end-to-end financial validation remains pending.

Implemented:
- Payment-related persistence and business logic.
- Payment installment management.
- Payment registration.
- Tracking of payment amounts and outstanding balances.
- Payment status handling.
- Tenant-scoped access control and backend permission enforcement.
- Automated backend tests for the implemented payment functionality.

Pending:
- Integration with the final quotation approval and event-conversion workflow.
- Financial reconciliation across payments, expenses and event results.
- External payment provider integrations, which remain outside the initial MVP.

Payment records must preserve financial history. Payment status must remain independent from event operational status.

### 3.10 Event Expense Management

Priority: P0 — Essential

Implementation status: Backend and tenant-facing expense management implemented.

Implemented:
- Expense registration and retrieval.
- Expense association with events.
- Expense descriptions, amounts and dates.
- Expense categorization.
- Tenant-scoped access control and permission enforcement.
- Expense-related payment tracking.
- Expense information within event financial summaries.
- Automated backend tests for implemented expense workflows.
- Tenant-facing expense management and event expense interfaces.

Remaining validation:
- Complete financial reconciliation across event expenses, workforce costs and payments.
- Validation of corrections and historical financial records.
- Receipt attachment and production document storage integration.
- Additional operational validation with real catering workflows.

Expense records must preserve financial history. Corrections must follow the applicable authorization and audit requirements.

### 3.11 Dashboard and Basic Reports

Priority: P1 — Important

Implementation status: Financial overview and reporting backend capabilities implemented; additional dashboard indicators and validation remain pending.

Implemented:
- Financial overview capabilities.
- Financial reporting services and API endpoints.
- Event-level financial summaries.
- Tenant-scoped financial data access.
- Financial calculations based on source records.
- Automated tests for implemented financial reporting functionality.

Remaining work:
- Complete validation of operational and financial indicators.
- Additional dashboard cards for upcoming events and business activity.
- A dashboard card showing quotations approaching their expiration dates.
- Further validation of date filters and financial reporting periods.
- Additional reporting improvements based on pilot feedback.

Financial indicators must distinguish estimated values from actual recorded values. Dashboard and report values must be derived from tenant-scoped source records.

### 3.12 Audit History

Priority: P0 — Essential

Implementation status: Partially implemented — financial audit and controlled adjustment capabilities exist; a complete application-wide audit history remains pending.

Implemented:
- Financial audit records for supported financial operations.
- Controlled financial adjustments.
- Permission checks for financial corrections.
- Correction reasons where required by the implemented workflows.
- Preservation of relevant financial history.
- Automated tests for implemented financial audit and adjustment behavior.

Remaining work:
- Unified audit history across all relevant business modules.
- Quotation lifecycle audit records.
- Complete event status and operational history.
- Standardized audit records for relevant user and administrative operations.
- Consolidated audit history interface and filtering.

The presence of created_at and updated_at timestamps does not satisfy the requirements for a complete audit history. Financial corrections must not silently overwrite historical values.

## 4. Internationalization
Priority: P0 — Essential
Implementation status: Frontend localization foundation implemented; complete translation coverage and locale validation remain pending.

The MVP must support:
- Portuguese.
- Spanish.
- English.
Requirements:
- All interface text must use a translation system.
- Language selection must be available to users.
- Company-specific language preferences must be supported where appropriate.
- Dates, numbers and monetary values must follow locale conventions.
- Generated PDFs must support the selected document language.
- Translation keys must be centralized and maintainable.
The initial market is Spain. EUR is the intended initial default currency, with currency configuration designed to support future markets. Current decimal monetary storage does not, by itself, constitute multi-currency support or locale-aware formatting.
The frontend uses next-intl with Portuguese, Spanish and English locale routing. All new interface text must continue to use centralized translation messages. Complete translation coverage and locale-specific formatting must be validated before production release.

## 5. Cloud Deployment
Priority: P0 — Essential
Implementation status: Local development foundation exists; production cloud deployment pending

Implemented foundations:
- PostgreSQL database for development.
- SQLAlchemy data access and Alembic migrations.
- Environment-based application configuration.
- Local development and test configuration.
- Application-level tenant data isolation.
Pending:
- Centralized cloud-hosted application.
- Production backend and frontend deployment.
- Managed production PostgreSQL or equivalent hosted database.
- HTTPS and production domain configuration.
- Automated migration execution as part of the deployment process.
- Production backup and recovery strategy.
- Centralized application logging and monitoring.
- Production file storage abstraction and secure document retrieval.
- Production environment and secrets configuration.
- Responsive web application accessible through modern desktop and mobile browsers.

## 6. MVP Exclusions
The following capabilities are not required for the initial release unless pilot validation changes their priority:
Feature	Reason
Public marketplace	Requires a separate commercial and customer acquisition strategy
Customer self-service portal	Not essential for internal operations
Integrated payment processing	Adds financial and provider integration complexity
WhatsApp integration	Can be considered after core workflows are validated
Native mobile applications	Responsive web interface is sufficient initially
Advanced inventory management	Outside the initial operational scope
Automated fiscal integrations	Requires additional legal and technical validation
Banking integrations	Not essential for the first release
AI recommendations	Future enhancement
Advanced analytics	Basic business indicators are sufficient
Custom code per tenant	The product must remain a shared SaaS platform


Ingredient-level costing and inventory movements remain outside the current MVP scope. The menu/recipe scope must be finalized before implementation; it must not be interpreted as a requirement for advanced inventory management.

## 7. Priority Definitions
- P0 — Essential: Required for the MVP to be considered operational.
- P1 — Important: Strongly recommended for the first commercial release, but can be delivered after core workflows.
- P2 — Future: Not required for the MVP.
Priority indicates business importance, not implementation status. A P0 feature may still be pending.

## 8. MVP Acceptance Criteria
The MVP will be considered ready for pilot validation only when all applicable criteria below have been implemented and verified:
| # | Acceptance criterion | Current status |
|---|---|---|
| 1 | A company can register and configure its tenant. | Partially met: tenant creation, membership and selection foundations exist; complete company configuration remains pending. |
| 2 | Company users can authenticate securely. | Implemented core authentication, tenant selection and RBAC; account lifecycle and production security hardening remain pending. |
| 3 | Tenant data is isolated and tested. | Implemented at the backend application layer and covered by automated tests; RLS is deferred. |
| 4 | Customers can be registered and managed. | Backend and tenant-facing management interface implemented; additional customer history and billing workflows remain pending. |
| 5 | Products, services and menus can be configured. | Catalog and menu management capabilities implemented; additional menu and recipe requirements remain subject to validation. |
| 6 | A manager can create and revise a quotation. | Quotation creation, draft updates, duplication and current status operations implemented; formal version management remains pending. |
| 7 | A quotation PDF can be generated using company branding. | Pending. |
| 8 | An approved quotation can become an event. | Pending formal approval and conversion workflow. |
| 9 | Fixed employees and freelancers can be assigned to events. | Backend and tenant-facing workforce interfaces implemented; complete operational validation remains pending. |
| 10 | Payment installments can be configured and tracked. | Backend and tenant-facing payment capabilities implemented; complete financial reconciliation remains subject to validation. |
| 11 | Actual event expenses can be recorded. | Backend and tenant-facing expense management implemented; financial integration validation remains pending. |
| 12 | Basic financial indicators can be displayed. | Financial overview and reporting capabilities implemented; additional dashboard indicators and validation remain pending. |
| 13 | Important operations are recorded in the audit history. | Partially met: financial audit and controlled adjustments implemented; unified application-wide audit history remains pending. |
| 14 | The interface supports Portuguese, Spanish and English. | Localization foundation implemented; complete translation coverage and locale validation remain pending. |
| 15 | The application can be accessed through its cloud deployment. | Pending production deployment. |
| 16 | Automated tests validate critical business workflows and tenant isolation. | Backend automated test suite implemented and passing in the latest reported validation; complete end-to-end and production acceptance coverage remains pending. |


The MVP must not be declared ready for pilot validation until the remaining P0 acceptance criteria have been completed or explicitly re-scoped and approved.

## 9. Pilot Validation
Implementation status: Not started

The first pilot should involve a real catering company operating in Spain.

The pilot should validate:
- Customer registration.
- Quotation creation and revision.
- PDF proposal generation.
- Customer approval recording.
- Event creation and planning.
- Employee assignment.
- Payment tracking.
- Actual expense recording.
- Financial result visibility.
Feedback from the pilot will determine the next development priorities. Pilot validation should begin only after the critical end-to-end workflows and production safeguards are ready.

## 10. Future Development
After MVP validation, potential improvements include:
- Customer self-service portal.
- Digital quotation approval.
- WhatsApp integration.
- Advanced reports.
- Inventory and purchasing management.
- External payment integrations.
- Public catering marketplace.
- Additional currencies and regional configurations.
- Subscription management and automated SaaS billing.
- Advanced employee scheduling.
Future features must be evaluated against feedback from real catering operations and must not delay completion of the core MVP workflows.

## 11. Current Implementation Snapshot

As of December 4, 2026, the following capabilities have been implemented in the repository:

| Area | Implemented capabilities | Remaining work |
|---|---|---|
| Authentication and authorization | Authentication, tenant selection, session foundations, RBAC and permission enforcement | Account lifecycle completion and production hardening |
| Multi-tenancy | Tenant-scoped sessions, application-level isolation and cross-tenant relationship protection | Final production review; RLS remains deferred |
| Platform administration | Tenant management, global user management and membership administration | Additional administration improvements as required |
| Customers | Customer CRUD, search, pagination, archiving, restoration and tenant-facing interface | Additional customer history and billing workflows |
| Products and services | Unified catalog, categories, hierarchy, SKU, units, prices, archiving and tenant-facing interface | Additional catalog improvements based on validation |
| Menus | Menu management, catalog item association and tenant-facing interface | Additional menu and recipe requirements if validated |
| Quotations | CRUD workflows, calculations, numbering, sending, duplication, item snapshots and tenant-facing interface | Formal versioning, approval evidence, PDF generation and approved-quote conversion |
| Events | Event CRUD, client association, scheduling, status transitions, cancellation and tenant-facing detail interface | Approved-quote conversion, complete operational history and additional workflow validation |
| Workforce | Employee and freelancer management, event assignments, compensation configuration and tenant-facing interfaces | Dedicated employee access and further operational validation |
| Payments | Installments, payment registration, payment status and tenant-facing financial workflows | Complete end-to-end reconciliation and production validation |
| Expenses | Expense management, event association, expense payments and tenant-facing interfaces | Receipt storage integration and financial validation |
| Financial management | Event financial summaries, financial overview, reports, audit records and controlled adjustments | Further reconciliation, unified audit history and reporting validation |
| Frontend | Platform Admin and tenant-facing interfaces for core business workflows | Complete translation coverage, usability review and end-to-end testing |
| Deployment | Local development and test infrastructure | Production hosting, storage, monitoring, backups and release procedures |

The latest reported backend validation on December 3, 2026, completed with 666 passing tests. Ruff checks, frontend linting, TypeScript validation and the production frontend build also passed.

These results represent the latest reported development validation, not a production release or completed pilot acceptance.

The application still requires end-to-end workflow validation, production security review, infrastructure configuration and initial business validation before being considered ready for commercial production use.


The backend has an established automated test suite covering the implemented modules. The full suite must be rerun after subsequent changes, and frontend, end-to-end and production acceptance tests remain future work.

## 12. Pilot Readiness Principles
Before pilot deployment, CaterFlow must demonstrate the complete workflow from customer and catalog setup through quotation, approval, event execution and financial tracking.

The following principles apply:
1. Security and data integrity take precedence over feature breadth.
2. Every tenant-owned resource must remain isolated at the application layer and be covered by tests.
3. Financial calculations must use decimal monetary values and be independently tested.
4. Historical commercial and financial records must preserve the values that applied when they were created or approved.
5. Important operational changes must become auditable before real business use.
6. Production backups must be configured and restoration must be tested.
7. Deployment and restart procedures must not perform destructive schema recreation; production schema changes must be managed through reviewed Alembic migrations.
8. A module is complete only when its backend behavior, permissions, tests, documentation and required user workflow are verified.
Document status: Updated implementation scope. The core backend and tenant-facing application modules are implemented. The complete MVP remains in development while cross-module workflows, business validation and production readiness requirements are completed.