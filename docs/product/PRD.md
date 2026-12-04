CaterFlow — Product Requirements Document (PRD)
Project: CaterFlow
Document: Product Requirements Document
Version: 0.3
Status: Product baseline — core modules implemented; MVP validation in progress
Product type: Multi-tenant SaaS
Architecture: Modular Monolith
Initial market: Spain
Last updated: December 4, 2026

## 1. Product Overview
CaterFlow is a cloud-based, multi-tenant SaaS platform designed to help catering companies manage their commercial, operational, and financial activities in one place.

The product aims to replace fragmented workflows based on messaging applications, spreadsheets, paper records, and disconnected tools with a centralized application for managing customers, products and services, quotations, events, workforce, payments, expenses, and business performance.

Each catering company operates in an isolated tenant context and manages its own users, permissions, customer records, catalog, quotations, events, and company settings.

CaterFlow will initially target catering businesses operating in Spain. The product must be designed so that localization and business configuration can support additional markets in the future without making the initial release unnecessarily complex.

### Current Product Baseline

The current implementation includes backend and tenant-facing
application capabilities for:

- Identity, authentication, and tenant access.
- Platform administration and RBAC.
- Customer management.
- Products, categories, and menus.
- Quotations and commercial item snapshots.
- Event management and operational status tracking.
- Workforce records and event assignments.
- Payment and installment tracking.
- Employee payment management.
- Event expense management.
- Financial summaries, reporting, and selected audit capabilities.

The product has progressed beyond its initial customer,
catalog, quotation, and event foundation.

However, complete quotation approval and conversion workflows,
comprehensive financial reconciliation, document generation,
production deployment, and full operational validation
remain outstanding.

## 2. Problem Statement
Catering companies often coordinate commercial and operational work across tools that do not share information. This creates duplicated data, manual calculations, limited traceability, and difficulty understanding the financial outcome of an event.

Common problems include:
- Customer and contact information spread across multiple systems.
- Quotations prepared manually and difficult to revise or track.
- Inconsistent product, service, and price information.
- Event details disconnected from the commercial agreement.
- Limited visibility into employee assignments and operational costs.
- Payment schedules and outstanding balances tracked manually.
- Actual expenses recorded separately from event information.
- Difficulty comparing estimated and actual event performance.
- Lack of clear access control when several employees use the same business system.

CaterFlow addresses these problems by connecting the main business records and workflows while preserving tenant isolation, permission control, and historical commercial information.

## 3. Product Vision
Provide catering businesses with an accessible, reliable, and practical management platform that reduces administrative work, improves operational coordination, and gives owners and managers a clearer view of commercial and financial performance.

The product should prioritize a coherent end-to-end workflow over a large collection of disconnected features.

## 4. Target Market and Users
### 4.1 Initial Market
- Initial country: Spain.
- Initial default currency: EUR.
- Initial default timezone: Europe/Madrid.
- Initial application languages: Spanish, Portuguese, and English.

These are product defaults. Tenant-specific localization settings and supported business requirements must be respected wherever the relevant feature is implemented.

### 4.2 Target Businesses
- Small and medium-sized catering companies.
- Independent catering operators preparing private and corporate events.
- Catering businesses that coordinate menus, staff, suppliers, and event services.

### 4.3 User Profiles
The product is intended for people performing the following activities:

| User profile | Typical responsibilities |
| --- | --- |
| Business owner | Company oversight, configuration, commercial decisions, and financial performance |
| Administrator | User access, company settings, and day-to-day administration |
| Manager | Customer relationships, quotations, events, and operational coordination |
| Commercial staff | Customer records, catalog selection, and quotation preparation |
| Finance staff | Payment tracking, expenses, and financial review |
| Chef or kitchen coordinator | Menu and operational information relevant to assigned events |
| Event staff | Access to the event information and tasks they are authorized to see |
| Chef or kitchen coordinator | Menu information and event coordination |
| Fixed employee | Employee records and assigned event activities |
| Freelancer | External workforce records and event assignments |
| Platform administrator | Platform-level tenant and administrative operations |

These are user profiles, not a mandatory fixed role list. Tenant administrators must be able to assign permissions according to the application's role and permission model. The backend is authoritative for access decisions.

## 5. Product Objectives and Success Criteria
### 5.1 Objectives
1. Centralize customer and business information.
2. Maintain a reusable catalog of products and services.
3. Standardize quotation preparation and tracking.
4. Connect commercial information with event operations.
5. Support workforce planning and event assignments.
6. Track payment obligations, received amounts, and outstanding balances.
7. Record actual event expenses.
8. Provide reliable operational and financial indicators.
9. Support multiple independent catering companies on a shared SaaS platform.
10. Preserve historical records and provide appropriate traceability.
11. Support workforce compensation and event-related financial tracking.
12. Distinguish operational event completion from financial settlement.
13. Preserve traceability for controlled financial corrections.

### 5.2 Product Success Measures
The following measures should be evaluated after real users begin using the product. Baselines and targets must be established from pilot data rather than assumed in advance.
- Time required to prepare and issue a quotation.
- Percentage of quotations created and tracked in CaterFlow.
- Percentage of events managed from customer inquiry through completion.
- Reduction in duplicate customer and event records.
- Percentage of events with payment and expense information recorded.
- Accuracy of outstanding-balance and event-result calculations.
- Weekly active users per tenant.
- Tenant retention and user-reported usability.
- Number and severity of security, data-isolation, and data-integrity incidents.

Additional measures to evaluate during pilot validation:

- Time required to register event expenses.
- Accuracy of employee compensation calculations.
- Percentage of events with workforce assignments.
- Percentage of events with financial information recorded.
- Difference between estimated and recorded actual costs.
- Percentage of quotations approaching expiration
  that receive appropriate follow-up.

### 6. Product Principles
The product must follow these principles:
1. Tenant isolation: one company must never access another company's private records.
2. Permission-based access: users may perform only actions allowed by their effective permissions in the active tenant.
3. Backend authority: critical business rules and security checks must be enforced by the backend, not only by the interface.
4. Commercial traceability: changes to catalog prices or customer information must not silently rewrite historical quotation values.
5. Financial correctness: monetary values and calculations must use decimal arithmetic and explicit rounding rules.
6. Workflow consistency: related records should be connected through validated business operations.
7. Progressive delivery: the MVP should solve the core customer-to-quotation-to-event workflow before adding advanced modules.
8. Usability: common tasks should be understandable and efficient for non-technical business users.
9. Operational and financial separation: completing an event operationally must not automatically mean that its financial obligations are settled.
10. Financial traceability: controlled corrections to completed financial operations must preserve authorization and audit information.
11. Historical consistency: quotation snapshots, payment records, expenses, and workforce compensation must preserve their relevant historical context.

## 7. Functional Requirements
Requirements are grouped by product capability.

Priority identifies the intended product delivery phase:

- MVP: required for the initial usable product release.
- Post-MVP: planned for subsequent product evolution.
- Future: valuable capability without a committed delivery date.

Implementation status describes the current codebase:

- Implemented: the relevant backend capability and supporting persistence are present.
- Implemented with tenant UI: backend capability and corresponding tenant-facing application interface exist.
- Partial: supporting functionality exists, but important workflows or capabilities remain incomplete.
- Planned: functionality has not yet been implemented.

Implementation status does not automatically imply production readiness, complete acceptance testing, or delivery of every requirement in the section.

### 7.1 Identity, Access, and Tenant Management
Priority: MVP
Current status: Core authentication, tenant selection, platform administration, and tenant-scoped RBAC implemented; complete onboarding and tenant settings remain pending.

Requirements:
- Register and authenticate user accounts.
- Create and manage tenant/company accounts through the supported onboarding process.
- Associate users with tenants through explicit memberships.
- Allow an authorized user to select or switch between tenants for which they have an active membership.
- Support tenant-scoped roles and permissions.
- Allow authorized tenant administrators to manage membership and access assignments.
- Enforce permissions on every protected backend operation.
- Validate that the user and tenant are active and that a valid membership exists before granting tenant access.
- Keep platform-level identity data separate from tenant-owned business data.

Implemented capabilities include:

- Email and password authentication.
- Tenant selection when a user belongs to multiple tenants.
- Tenant-scoped permission enforcement.
- Separate platform and tenant authentication contexts.
- Refresh-token rotation and session revocation.

Full tenant onboarding and the complete tenant-switching
user experience remain areas for further development.

The permission model must support users with multiple roles in a tenant. Effective permissions are derived from the user's assigned roles; permissions must not be inferred solely from a role name.

### 7.2 Company Profile and Settings
Priority: MVP
Current status: Planned / partial foundation.

The application uses initial localization defaults, including EUR currency and Europe/Madrid timezone.

A complete tenant-specific company settings experience, including branding and document configuration,
has not yet been implemented.

Requirements:
- Store company name and relevant contact information.
- Store business address and tax identification details where required.
- Support company branding, including a logo, for use in the application and generated documents.
- Configure tenant language, locale, currency, and timezone preferences.
- Keep company settings isolated by tenant.
- Restrict changes to authorized users.

Advanced configuration and market-specific tax or regulatory workflows may be delivered incrementally. The product must not imply tax or legal compliance without a separately validated specification.

### 7.3 Customer Management
Priority: MVP
Current status: Backend CRUD and tenant-facing customer management interface implemented.

Requirements:
- Create, view, and update customer records.
- Support individual and business customers.
- Store relevant contact information, including email and phone.
- Require at least one usable contact method according to the current validation rules.
- Store customer address and internal notes.
- Associate customers with quotations and events.
- List and search customers within the active tenant.
- Archive customers without destroying historical business relationships.
- Prevent a customer from being referenced by records belonging to another tenant.

Implemented capabilities include:

- Customer creation and retrieval.
- Customer updates.
- Listing and search.
- Archiving and restoration.
- Active and inactive filtering.
- Tenant ownership validation.

Advanced customer history and relationship analytics
remain future improvements.

Customer history views and advanced search/filter capabilities may be expanded as the frontend is implemented.

### 7.4 Products and Services Catalog
Priority: MVP
Current status: Backend catalog, category, and menu capabilities implemented; tenant-facing management interfaces are available.

Requirements:
- Create and manage reusable products and services.
- Distinguish products from services.
- Organize catalog entries into tenant-owned categories.
- Support category hierarchy where appropriate.
- Store name, description, unit, sale price, optional cost price, and optional SKU.
- Allow authorized users to activate, update, and archive catalog entries.
- Prevent duplicate non-empty SKUs within a tenant.
- Prevent invalid cross-tenant category relationships.
- Allow quotation items to reference catalog entries while preserving a commercial snapshot of the values used at quotation time.

The current product includes separate menu management capabilities and menu items.

Recipes, ingredient-level costing, allergens, stock control, procurement, and inventory management remain outside the current MVP implementation.

Ingredient-level costing, stock control, procurement, and inventory management are outside the initial MVP scope.

### 7.5 Pricing
Priority: MVP foundation; advanced rules are Post-MVP.
Current status: Basic catalog sale prices and quotation item pricing implemented; configurable pricing engine planned.

Requirements:
- Store default sale prices for products and services.
- Allow quotation items to use catalog defaults.
- Allow authorized users to enter negotiated quotation prices where permitted.
- Calculate item totals and quotation totals on the backend.
- Support discounts within explicitly defined validation rules.
- Preserve the actual item description, unit, quantity, and price used in a quotation independently of later catalog changes.

The current implementation supports basic catalog pricing, quotation item pricing, menu pricing, and backend financial calculations.

A configurable pricing engine with advanced rules, price lists, surcharges, and automated package pricing remains planned.

Future capabilities may include price lists, event-type pricing, guest-count pricing, service packages, surcharges, and configurable pricing rules. These must be specified before implementation.

### 7.6 Quotation Management
Priority: MVP
Current status: Core draft quotation CRUD, item snapshots, sending, duplication, lifecycle actions, and tenant-facing quotation management implemented.

Formal versioning, customer approval workflow, PDF generation, and explicit quotation-to-event conversion remain planned.

Requirements:
- Create quotations for customers belonging to the same tenant.
- Optionally associate a quotation with an existing event where the workflow allows it.
- Add manual quotation items or items selected from the tenant catalog.
- Preserve item-level commercial snapshots, including name, description, unit, quantity, unit price, and total price.
- Calculate subtotal, discount, tax when supported, and total on the backend.
- Store quotation title, description, validity date, notes, and terms where applicable.
- Assign a unique quotation number within each tenant.
- Track the quotation lifecycle using explicitly defined statuses.
- Allow authorized users to update draft quotations and perform supported status actions.
- Duplicate a quotation into a new independent draft with a new quotation number.
- Preserve the historical item snapshot when a quotation is duplicated, even if the source catalog item has subsequently changed or been archived.

Planned requirements:
- Implement formal quotation versions with immutable approved-version history.
- Record approval or rejection, including the relevant user, timestamp, and version.
- Ensure approval applies to a specific version and cannot silently change its commercial values.
- Generate a PDF representing the selected quotation version.
- Convert an approved quotation into an event through an explicit, validated, and idempotent operation.

The optional association between a quotation and an existing event does not constitute a formal quotation-to-event conversion workflow.

A quotation status such as accepted must not be interpreted as proof that immutable approval, customer authorization, or formal conversion has been completed.

A quotation status value such as accepted must not be interpreted as proof that a complete customer approval workflow, immutable version history, or event conversion process already exists.

### 7.7 Event Management
Priority: MVP
Current status: Backend event CRUD, lifecycle management, and tenant-facing event interfaces implemented.

Event details include customer relationships, quotation associations, workforce assignments, payment information, expenses, and financial summaries.

Formal quotation conversion and advanced operational planning remain incomplete.

Requirements:
- Create events for customers belonging to the same tenant.
- Store event name or title, start and end date/time, guest count, location, country, and notes as supported by the event model.
- Validate that the event end is after its start and that guest count is valid.
- Support event statuses for draft, confirmed, in progress, completed, and cancelled.
- Enforce valid status transitions on the backend.
- Allow authorized users to list, retrieve, and update tenant events.
- Preserve event history and customer relationships.
- Prevent cross-tenant customer associations.

Planned requirements:
- Create events from approved quotation versions.
- Preserve relevant approved commercial information during conversion.
- Add operational schedules, tasks, checklists, and event resource planning.
- Support employee assignments and operational details.
- Provide event history and activity views in the frontend.

Further operational capabilities may include:
- Detailed operational schedules.
- Tasks and checklists.
- Resource planning.
- Advanced event activity and history views.
- Additional operational coordination workflows.

### 7.8 Workforce Management
Priority: MVP foundation implemented; advanced workforce management remains Post-MVP.

Current status: Backend workforce management and tenant-facing administrative interfaces implemented.

Requirements:
- Maintain records for permanent employees and freelancers.
- Store relevant contact and employment/engagement information.
- Assign workforce members to events.
- Define assignment roles and planned working hours.
- Record actual working hours where required.
- Support compensation methods such as hourly or fixed event compensation when specified.
- Preserve compensation terms used for historical assignments.
- Validate tenant ownership for employees and event assignments.
- Detect or warn about scheduling conflicts according to rules defined before implementation.

Implemented capabilities include:

- Employee and freelancer records.
- Workforce classification.
- Compensation information.
- Event assignments.
- Assignment-level compensation and actual-value overrides.
- Workforce information associated with event operations.

Remaining improvements may include:

- Dedicated employee and freelancer access.
- Self-service interfaces.
- Advanced scheduling and conflict detection.
- Time approval workflows.
- Comprehensive HR processes.

Payroll and statutory employment processing remain
outside the product scope.

Payroll, statutory employment processing, and comprehensive HR management are not implied by this requirement and require separate product and legal specifications.

### 7.9 Payment Management
Priority: MVP foundation implemented; advanced payment processing remains outside the initial scope.

Current status: Backend payment and installment tracking with tenant-facing management interfaces implemented.

Requirements:
- Define payment terms associated with an approved commercial agreement.
- Support installment schedules with due dates and amounts or percentages, according to validated rules.
- Register payments against the relevant obligation or installment.
- Support partial and multiple payments.
- Calculate paid amounts and outstanding balances accurately.
- Preserve payment transaction history.
- Support explicit cancellation, correction, or reversal records rather than silently deleting financial history.
- Prevent duplicate payment registration where an idempotency or duplicate-detection mechanism is required.
- Keep payment data tenant-scoped and permission-protected.

Implemented capabilities include:

- Payment schedule management.
- Installment tracking.
- Payment registration.
- Partial payment support.
- Outstanding balance calculations.
- Event-related payment visibility.
- Employee payment management.

Integrated external payment processing, refunds,
and comprehensive financial reconciliation remain
outside the current implementation.

Integrated payment processing through external payment providers is outside the MVP. The initial payment module is intended for recording and tracking payments made through other channels.

### 7.10 Expense Management
Priority: MVP foundation implemented; advanced expense management remains subject to further validation.

Current status: Backend expense management and tenant-facing event expense interfaces implemented.

Requirements:
- Record actual expenses associated with an event.
- Support expense categories such as food and ingredients, beverages, staff, transportation, and other costs.
- Store amount, date, description, responsible user, and relevant supporting information.
- Support corrections or reversals while preserving history.
- Restrict access by tenant and permission.
- Aggregate expenses for event and business reporting.
- Distinguish recorded actual expenses from estimated costs.

Implemented capabilities include:

- Event-related expense registration.
- Expense categorization.
- Expense amount and date tracking.
- Tenant-scoped expense access.
- Financial summaries incorporating recorded expenses.

Receipt attachments, production file storage,
advanced correction workflows, and comprehensive
financial reconciliation remain incomplete.

General company expenses not associated with a specific event may be considered in a later release. Inventory-based ingredient costing is outside the initial MVP.

### 7.11 Dashboard and Reporting
Priority: Post-MVP; basic operational overview may be introduced incrementally.
Current status: Partial implementation.

Financial summaries and reporting capabilities exist, including event-level financial information.

A comprehensive business dashboard with all desired commercial, operational, and financial indicators remains incomplete.

Requirements:
- Provide a tenant-scoped overview of relevant business activity.
- Show event counts and upcoming events.
- Summarize quotation counts and statuses.
- When payment data exists, distinguish approved commercial value, amount received, and outstanding balances.
- When expense data exists, summarize recorded actual expenses.
- Compare estimated and actual performance only when the underlying data is available and definitions are explicit.
- Apply tenant permissions to all report data.
- Allow useful date-range and status filtering where supported.

Additional dashboard requirements:

- Display quotations approaching their expiration dates.
- Provide useful operational summaries for upcoming events.
- Distinguish quotation values, payment receipts, outstanding balances, and actual expenses.
- Present financial indicators only when their underlying definitions and source data are available.

Financial reporting must not treat quotation totals, cash received, outstanding balances, and expenses as interchangeable measures of revenue or profit.

### 7.12 Audit History
Priority: MVP for security-critical and commercially significant actions; expanded audit capabilities may follow.
Current status: Partial implementation.

Financial audit capabilities and controlled financial adjustment traceability exist.

A unified audit history covering all relevant security, commercial, administrative, and operational actions has not yet been completed.

Requirements:
- Record relevant security and business actions.
- Identify the actor, tenant context, timestamp, action, and affected resource where applicable.
- Record sufficient change information to support traceability without unnecessarily duplicating sensitive data.
- Protect audit records from unauthorized modification or deletion.
- Apply retention and access rules defined by the product's security and privacy requirements.

The existence of financial audit records must not be interpreted as a complete centralized audit system.

### 7.13 File Storage and Documents
Priority: Post-MVP for production document workflows.
Current status: Storage abstraction and production file workflows planned; quotation PDF generation not implemented.

Requirements:
- Provide a storage abstraction so business modules do not depend on a specific storage provider.
- Support private company assets and business attachments as specified by each feature.
- Associate file metadata and ownership with the correct tenant and business record.
- Enforce authorization for upload, retrieval, and deletion.
- Validate file size and allowed file types.
- Prevent path traversal and public exposure of private files.
- Use local storage for development where appropriate and a managed object storage adapter in production.
- Generate quotation PDFs on the backend from the appropriate quotation version.
- Apply company branding, language, locale-aware dates, and monetary formatting to generated documents.
- Preserve the commercial content represented by the generated document.

Expense records are implemented, but supporting receipt attachments are not yet available.

The storage abstraction, production object storage, and quotation PDF generation remain planned capabilities.

## 8. Core Product Workflows
The product should progressively support the following end-to-end journeys.

### 8.1 Customer and Catalog Setup
1. An authorized user creates or updates a customer.
2. An authorized user creates products and services in the tenant catalog.
3. Catalog entries are organized into categories and assigned default prices.
4. The information becomes available for quotation preparation.

### 8.2 Quotation Preparation
1. A user selects a customer.
2. The user creates a quotation.
3. The user adds catalog-linked or manual items.
4. The backend validates the data and calculates totals.
5. The quotation is saved with item-level commercial snapshots.
6. The user can update or duplicate the quotation according to permissions and lifecycle rules.

### 8.3 Quotation Approval and Event Creation — Planned
1. A user prepares and sends a quotation.
2. The customer reviews the proposal.
3. An authorized or otherwise validated approval mechanism records acceptance of a specific quotation version.
4. The approved commercial snapshot is preserved.
5. The user converts the approved quotation into an event.
6. The system prevents duplicate conversion and preserves the relationship between the approved quotation and resulting event.

This workflow is a product requirement, not a claim that approval, versioning, PDF generation, or conversion is already implemented.

### 8.4 Event Operations — Partially Implemented
1. A user reviews the event details.
2. The user plans operational requirements and assigns workforce members.
3. The team records relevant operational information and actual working hours.
4. Expenses are recorded as they occur.
5. The event moves through valid lifecycle states.
6. Authorized users review the event history and financial outcome when the required financial modules are available.

Current implementation supports event lifecycle management, workforce assignments, payment information, expense registration, and financial summaries.

Advanced scheduling, task management, checklists, and complete operational history remain planned.

### 8.5 Payment Tracking — Implemented Foundation
1. Payment terms are defined for an approved commercial agreement.
2. Installments and due dates are created.
3. Payments are registered as received.
4. The system recalculates paid and outstanding amounts.
5. Corrections and reversals remain traceable.

Payment schedule management, payment registration, and outstanding balance tracking are available.

Integrated payment processing, advanced reversals, and comprehensive reconciliation remain incomplete.

### 8.6 Expense Management — Implemented Foundation

1. An authorized user opens an event.
2. The user records an expense associated with the event.
3. The expense is assigned to an appropriate category.
4. The system stores the expense information.
5. The event financial summary incorporates recorded expenses.
6. Authorized users review the event's financial information.

Receipt attachments and advanced financial correction workflows remain planned.

## 9. Business and Financial Requirements
### 9.1 Monetary Values
- Monetary values must use decimal arithmetic in the backend.
- Floating-point arithmetic must not be used for financial calculations.
- Currency precision and rounding rules must be explicitly defined.
- The tenant's configured currency must be used where supported.
- The initial default currency is EUR.

### 9.2 Commercial Snapshots
- A quotation must preserve the values used when its items were added or last deliberately updated.
- Changing a catalog entry must not silently change an existing quotation item.
- Duplicating a quotation must preserve its item snapshot while creating a new quotation identity and number.
- Future approval must lock the approved commercial version against silent changes.

### 9.3 Financial Definitions
The product must distinguish at least:
- Quotation value: the commercial amount proposed to the customer.
- Approved commercial value: the amount associated with an approved quotation version, once approval is implemented.
- Amount received: payments actually registered as received.
- Outstanding balance: the unpaid amount of a valid payment obligation.
- Estimated cost: a forecast or planned cost, not an actual expense.
- Actual expenses: expense records actually registered.
- Financial result: a metric calculated from explicitly defined revenue and cost inputs.

The current implementation supports payment tracking, employee payment information, expense records, and financial summaries.

These capabilities do not imply that every financial workflow is fully reconciled or accounting-certified.

Financial reporting must clearly distinguish between available operational summaries and complete financial reconciliation.

A completed event does not imply that all payments have been received. A quotation being accepted does not by itself establish that cash has been received.

### 9.4 Historical Integrity
- Business records must retain their relevant historical relationships.
- Archiving a customer or catalog entry must not rewrite historical quotations or events.
- Financial corrections must be traceable.
- Deletion policies must respect referential integrity and retention requirements.
- Workforce compensation information used for completed assignments must preserve the relevant historical values.
- Payment and expense corrections must preserve the appropriate audit information.
- Operational event completion must remain independent of financial settlement.

## 10. Non-Functional Requirements
### 10.1 Security and Access Control
- Authentication must use the approved JWT-based authentication design.
- Authorization must be enforced by the backend using permission codes in the active tenant context.
- Users may access only tenants for which they have valid active membership.
- Tenant identifiers supplied by clients must never be trusted without server-side validation.
- Sensitive actions must require explicit permissions.
- Passwords, tokens, and secrets must never be written to application logs.
- Private files and business records must not be publicly accessible by default.

The current implementation separates platform administration from tenant-scoped access.

Tenant access requires an active user, an active tenant, and a valid membership.

Effective permissions are derived from assigned roles.

Membership records do not currently use an independent is_active attribute.

Detailed controls are defined in AUTHENTICATION.md, MULTI_TENANCY.md, and SECURITY.md.

### 10.2 Multi-Tenant Data Isolation
- The initial deployment uses a shared PostgreSQL database and shared schema.
- Tenant-owned records must be associated with a tenant identifier.
- Tenant-scoped application database access must be used for tenant-owned data.
- Tenant-aware foreign keys and unique constraints must be applied where appropriate.
- Cross-tenant relationships must be rejected.
- Automated tests must verify isolation for reads, writes, updates, and relationship creation.
- Application-level isolation is the current enforcement strategy. PostgreSQL Row-Level Security (RLS) is deferred and is not a prerequisite for the current implementation unless explicitly reconsidered.

### 10.3 Reliability and Data Integrity
- Related business changes must execute transactionally.
- Failed operations must not leave partially persisted business state.
- Database schema changes must be managed through Alembic migrations.
- Production application startup must not create or drop database schemas automatically.
- Backups and recovery procedures must be defined before production launch.

Financial adjustments and related records must preserve transaction consistency and the required authorization and traceability information.

The existence of financial summaries does not establish complete financial reconciliation.

### 10.4 Performance and Scalability
- Common customer, catalog, quotation, and event operations should remain responsive under the expected initial workload.
- Database queries must be tenant-scoped and supported by appropriate indexes.
- Pagination must be used for potentially large collections.
- The initial architecture remains a modular monolith.
- Caching, background workers, and separate services should be introduced only when justified by measured workload or product requirements.

Specific measurable performance targets and expected concurrent-user volumes must be established before production launch.

### 10.5 Usability and Accessibility
- The web application must support responsive layouts for common desktop, tablet, and mobile screen sizes.
- Forms must provide clear validation feedback.
- Major features must include loading, empty, success, and error states.
- Navigation and actions must reflect the user's effective permissions without relying on the interface as the security boundary.
- Common workflows should minimize duplicate data entry.
- Accessibility requirements should be incorporated into frontend design and testing.

### 10.6 Localization
- The intended application languages are Spanish, Portuguese, and English.
- User-facing messages must be externalized for translation.
- Dates, times, numbers, and monetary values must use locale-aware formatting.
- Timezone-aware event date/time handling is required.
- The initial default timezone is Europe/Madrid.
- Generated documents must use the selected language and appropriate locale formatting when document generation is implemented.

### 10.7 Maintainability and Testability
- The backend must keep HTTP handling separate from business logic and persistence concerns.
- Business rules must be testable independently where practical.
- Automated tests must cover critical business rules, permissions, and tenant isolation.
- Code quality checks and automated tests must run as part of the development workflow.
- Technical decisions that materially affect architecture must be documented.

The current project follows a modular monolith architecture with separate API, service, repository, schema, and model responsibilities.

Backend automated tests cover the implemented business modules.

Frontend linting, TypeScript validation, and production build checks are part of the current validation workflow.
Comprehensive frontend component and end-to-end automation remain future improvements.

## 11. MVP Scope and Priorities
The MVP should establish a reliable foundation for managing customers, catalog entries, quotations, and events for multiple catering companies.

### 11.1 MVP Capabilities
The current MVP foundation includes:

- User authentication and tenant membership.
- Tenant-scoped permission management.
- Platform administration.
- Customer management.
- Product and service catalog with categories.
- Menu management.
- Quotation creation, editing, listing, retrieval,
  duplication, and supported status actions.
- Catalog-linked and manual quotation items
  with commercial snapshots.
- Backend quotation calculations.
- Event creation and lifecycle management.
- Workforce records and event assignments.
- Payment schedules and payment registration.
- Employee payment management.
- Event expense registration.
- Event financial summaries.
- Tenant-facing interfaces for the implemented modules.
- Essential tenant-isolation and database-integrity controls.
- Automated backend tests for implemented capabilities.

### 11.2 MVP Completion Conditions
The MVP is not considered complete merely because backend endpoints exist. At minimum:
- Users can complete the supported workflows through the application interface.
- Authentication, tenant selection, and permissions work end to end.
- Customer, catalog, quotation, and event workflows are usable and validated.
- Tenant isolation has automated coverage and no known critical bypass.
- Database migrations can be applied safely in the target environment.
- Critical error, empty, and loading states are handled.
- Deployment, backup, and operational procedures are sufficiently defined for a controlled pilot.

### Additional Validation Conditions

The following areas require completion or explicit
acceptance before declaring the MVP ready:

- Formal quotation approval and event conversion,
  according to the agreed MVP acceptance boundary.
- Complete business workflow validation with the pilot client.
- Financial reconciliation and reporting validation.
- Complete tenant settings and configuration experience.
- Production deployment and operational readiness.
- Backup and recovery procedures.
- User acceptance testing of critical tenant workflows.

### 11.3 Explicit MVP Exclusions
Unless the scope is formally revised, the following remain outside the initial MVP:

- Integrated payment processing through external providers.
- Full accounting and financial reconciliation.
- Payroll and statutory HR management.
- Inventory, stock control, procurement,
  and ingredient-level costing.
- Advanced recipe and allergen management.
- Advanced configurable pricing engine.
- Automated accounting or tax filing.
- Native mobile applications.
- Microservices architecture.
- Mandatory database Row-Level Security.

Formal quotation version approval, PDF generation, and quotation-to-event conversion remain important product requirements whose release priority must be confirmed against the MVP acceptance plan.

## 12. Out of Scope
The following capabilities are outside the current product baseline unless separately approved:
- General-purpose ERP functionality.
- Full accounting software replacement.
- Payroll processing and employment-law compliance workflows.
- Inventory and warehouse management.
- Supplier procurement and purchase-order management.
- Ingredient-level recipe costing and nutritional analysis.
- Native mobile applications.
- Microservices decomposition.
- Automated tax or regulatory advice.
- Dedicated employee and freelancer self-service applications.
- Integrated payment gateway infrastructure.
- Full statutory payroll and HR compliance.
- Automated tax or accounting certification.

## 13. Constraints and Assumptions
- The product is initially designed for catering companies operating in Spain.
- The application is a multi-tenant SaaS product using a shared database and schema.
- The backend is built with Python and FastAPI, SQLAlchemy 2.x, Pydantic, and Alembic.
- The frontend is implemented using Next.js, React, and TypeScript.
- PostgreSQL is the primary relational database.
- The backend is the authoritative source for business rules, permissions, and financial calculations.
- The initial architecture is a modular monolith.
- The initial development and testing environment uses Docker where appropriate.
- Cloud provider, production object storage provider, email delivery provider, and monitoring services remain deployment decisions.
- Product and legal requirements for taxes, privacy, retention, and employment-related data must be validated before the corresponding capabilities are released.
- The current frontend uses the Next.js App Router and Next.js Route Handlers as a backend-for-frontend layer.
- The initial application supports Portuguese, Spanish, and English locale routes.
- EUR and Europe/Madrid are initial application defaults, not a complete tenant-specific localization system.
- Production hosting, object storage, email delivery, and monitoring providers remain open decisions.

## 14. Dependencies and Related Documentation
This PRD defines product requirements at a high level. Detailed implementation rules are maintained in the following documents:
| Area | Reference |
| --- | --- |
| MVP boundaries and acceptance criteria | MVP_SCOPE.md |
| User journeys and workflow behavior | USER_FLOWS.md |
| Domain constraints and business rules | BUSINESS_RULES.md |
| Overall system structure | ARCHITECTURE.md |
| Tenant isolation | MULTI_TENANCY.md |
| Authentication and permissions | AUTHENTICATION.md |
| Data model and persistence | DATABASE.md |
| File storage | STORAGE.md |
| Security controls | SECURITY.md |
| Development priorities | ROADMAP.md |
| Coding and contribution standards | DEVELOPMENT_GUIDELINES.md |
| Quality and validation strategy | TESTING.md |
| Infrastructure and release operations | DEPLOYMENT.md |
| Significant technical decisions | adr/README.md |
| Development implementation conventions | DEVELOPMENT_GUIDELINES.md |


If a requirement changes, all affected documents must be reviewed to keep the product baseline consistent.

## 15. Open Product Decisions
The following decisions require explicit product review before the corresponding capabilities are finalized:
1. Exact MVP release boundary for quotation versioning, customer approval, PDF generation, and quotation-to-event conversion.
2. Required company profile fields and Spain-specific business/tax information.
3. Supported tax calculation behavior and rounding rules.
4. Whether customer-facing quotation approval will use a public secure link, authenticated customer portal, or an internal approval record.
5. Exact quotation versioning and amendment rules after sending or approval.
6. Payment schedule rules, including percentage and fixed-amount installment validation.
7. Expense correction and reversal behavior.
8. Workforce compensation models and scheduling-conflict rules.
9. Audit event coverage and retention periods.
10. Initial reporting definitions and financial KPIs.
11. Data retention, privacy, and deletion policies applicable to the initial market.
12. Measurable performance targets and expected initial workload.
13. Exact scope of financial reconciliation required for the initial release.
14. Required dashboard indicators and their business definitions.
15. Whether employee and freelancer self-service is required in a subsequent release.
16. Required receipt attachment and document storage workflows.
17. Final MVP acceptance criteria and pilot-client validation.

Open decisions must not be silently treated as approved requirements.

## 16. Product Governance and Acceptance
- Product requirements must be reviewed before implementation begins.
- Each feature must have clear expected behavior and acceptance criteria before it is considered complete.
- Security, tenant isolation, and financial integrity requirements are mandatory constraints, not optional enhancements.
- A feature is implemented only when its required backend behavior, persistence rules, permissions, and relevant tests are complete.
- A backend implementation alone does not mean the complete user-facing product workflow is delivered.
- Material changes to scope or behavior must be reflected in this PRD and the related product, architecture, and development documents.
- Release readiness must follow the quality gates defined in TESTING.md and the operational requirements in DEPLOYMENT.md.
- Implemented backend capabilities must be distinguished from complete user-facing workflows.
- Pilot-client validation must verify real business behavior, not only technical functionality.
- Financial reporting must be validated against explicit business definitions and expected results.
- Production readiness must be evaluated separately from development and testing readiness.

## 17. Current Product Implementation Snapshot

The following table summarizes the product implementation
status at the current documentation baseline.

| Product Capability | Implementation Status |
|---|---|
| Authentication and tenant access | Implemented |
| Platform administration | Implemented |
| Tenant-scoped RBAC | Implemented |
| Customer management | Implemented |
| Products and categories | Implemented |
| Menu management | Implemented |
| Quotations | Implemented with incomplete approval workflows |
| Event management | Implemented |
| Workforce management | Implemented |
| Payment tracking | Implemented |
| Employee payment management | Implemented |
| Expense management | Implemented |
| Financial summaries and reporting | Partial |
| Financial audit capabilities | Partial |
| Company settings and branding | Partial / planned |
| Formal quotation approval and versioning | Planned |
| Quotation PDF generation | Planned |
| Formal quotation-to-event conversion | Planned |
| Receipt attachments and production storage | Planned |
| Comprehensive financial reconciliation | Planned |
| Unified audit history | Partial / planned |
| Complete dashboard indicators | Partial |
| Production deployment | Not implemented |

### Current Validation Status

The latest reported backend validation on December 3, 2026,
included 666 passing automated tests.

Frontend linting, TypeScript validation, and production
build checks were also reported as passing.

These results demonstrate substantial implementation
progress but do not replace pilot-client acceptance,
complete end-to-end validation, or production readiness.

The MVP remains under validation.

## 17. Guiding Principle
CaterFlow should evolve into a maintainable, secure, and commercially useful SaaS platform for catering businesses. The product must deliver dependable core workflows first, preserve business and financial history, and introduce additional operational complexity only when it provides clear value to users.

End of document.