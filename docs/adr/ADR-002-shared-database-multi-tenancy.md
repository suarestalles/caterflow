# ADR-002: Shared Database and Shared Schema Multi-Tenancy

- **Status:** Accepted
- **Date:** 2026-12-04
- **Decision Owners:** Project maintainers

## 1. Context

CaterFlow is a multi-tenant SaaS platform designed to serve multiple catering companies through a centralized application.

Each company must manage its own clients, products, menus, quotations, events, workforce and financial information without accessing data owned by another tenant.

The architecture must provide reliable data isolation while keeping database administration, schema evolution and operational costs manageable.

The platform also requires centralized maintenance and consistent database migrations across tenants.

The current implementation uses PostgreSQL with a shared database and shared schema. Tenant ownership is represented through `tenant_id` on tenant-scoped records, and access is restricted through backend application infrastructure.

## 2. Decision Drivers

The main factors behind this decision are:

- Strong logical isolation between tenants.
- Centralized database administration.
- Simple and consistent schema migrations.
- Lower infrastructure and operational costs.
- Support for tenant-specific business data and relationships.
- Compatibility with SQLAlchemy and PostgreSQL.
- Reliable transaction management.
- Automated verification of tenant isolation.
- Ability to support multiple tenants without separate application deployments.

## 3. Considered Options

### Option A — Shared Database and Shared Schema

All tenants use the same PostgreSQL database and the same set of tables.

Tenant-owned records contain a `tenant_id` column identifying their owner.

Advantages:

- Centralized database administration.
- One migration path for the application.
- Lower infrastructure complexity.
- Easier platform-wide maintenance.
- Shared application models and business logic.
- Straightforward integration with the current SQLAlchemy architecture.

Disadvantages:

- Tenant isolation depends on correctly enforced application and database constraints.
- Large tenants may create uneven workloads.
- Tenant-specific database customization is limited.
- Database queries must consistently preserve tenant ownership.

### Option B — Separate Schema per Tenant

Each tenant has a separate PostgreSQL schema within the same database instance.

Advantages:

- Stronger structural separation between tenant datasets.
- Some tenant-specific database customization.
- Potentially simpler isolation at the schema level.

Disadvantages:

- More complex migration management.
- Increased database object management.
- More complicated connection and schema resolution.
- Greater operational complexity as tenant count grows.

### Option C — Separate Database per Tenant

Each tenant has an independent database.

Advantages:

- Stronger infrastructure-level data separation.
- Independent backup and restoration strategies.
- More flexibility for dedicated enterprise environments.
- Reduced impact of certain tenant-specific database operations.

Disadvantages:

- Higher infrastructure and maintenance costs.
- More complex connection management.
- Database migrations must be coordinated across tenant databases.
- Increased operational complexity.
- More difficult centralized reporting and administration.

## 4. Decision

CaterFlow adopts a **shared database and shared schema architecture** using PostgreSQL.

All tenants share the same database instance and relational schema.

Tenant-owned records must be associated with a valid tenant through a non-null `tenant_id` ownership field.

The backend is responsible for establishing and validating the active tenant context before accessing tenant-owned resources.

The implementation uses the following mechanisms:

1. `TenantScoped` mixin to identify tenant-owned SQLAlchemy models.
2. `TenantSession` to provide tenant-aware database access.
3. SQLAlchemy ORM execution criteria to restrict tenant-scoped queries.
4. Flush-time validation to enforce tenant ownership during inserts, updates and deletes.
5. Tenant-aware relational constraints, including composite foreign keys where appropriate.
6. Service-level authorization and ownership validation.
7. Automated tests covering tenant isolation.

Platform-level database operations use a separate access context. Platform administrative access must not be interpreted as automatic authorization to access tenant business data.

Separate databases or schemas per tenant are not part of the current MVP architecture.

## 5. Consequences

### Positive Consequences

- All tenants share one consistent database schema.
- Database migrations are centralized through Alembic.
- Infrastructure requirements remain manageable during MVP development.
- Tenant-specific records can be queried through a common application architecture.
- Shared business logic avoids unnecessary duplication.
- The approach supports the current SaaS business model.

### Negative Consequences

- Tenant isolation must be enforced consistently across all database operations.
- A missing ownership check can expose cross-tenant data if not caught by other protections.
- Large tenants may affect shared database performance.
- Individual tenant backup and restoration require additional procedures.
- Database-level customization for individual tenants is limited.

### Technical Trade-offs

The architecture prioritizes centralized management and logical tenant isolation rather than physical database separation.

Security depends on multiple complementary controls:

- Validated tenant context.
- Tenant-aware ORM sessions.
- Ownership validation.
- Relational constraints.
- Backend authorization.
- Automated isolation tests.

No single application-level mechanism should be treated as sufficient protection on its own.

### Future Limitations

Dedicated schemas or databases may be evaluated for enterprise customers, regulatory requirements, contractual isolation requirements or operational reasons.

Any transition must include an explicit migration strategy for tenant data, relationships, authentication and operational processes.

## 6. Implementation Notes

### 6.1 Tenant Ownership

Tenant-scoped models must inherit from or follow the `TenantScoped` ownership contract.

The tenant identifier must not be accepted as proof of ownership from an untrusted frontend payload.

New tenant-owned records must receive their ownership from the validated tenant context.

Platform operations that create tenant-owned records must explicitly provide the target `tenant_id`.

### 6.2 TenantSession

The current implementation is located at:

`backend/app/db/tenant_session.py`

The `TenantSession` class carries:

- `tenant_id`: active tenant context.
- `platform_access`: identifies platform-level database access.

For normal tenant sessions, the implementation:

- Requires a tenant context.
- Restricts ORM queries through `with_loader_criteria`.
- Prevents bulk ORM inserts.
- Prevents changes to tenant ownership.
- Validates tenant ownership during flush.
- Rejects unauthorized access to tenant registry records.

The session also restricts unsafe Core or textual statement execution through tenant sessions.

Platform access is a separate infrastructure capability and must only be used through appropriately protected platform operations.

### 6.3 Relational Integrity

Tenant-owned relationships should preserve ownership at the database level whenever appropriate.

Composite foreign keys and tenant-aware unique constraints help prevent cross-tenant relationships even when application-level validation is incomplete.

### 6.4 PostgreSQL Row-Level Security

PostgreSQL Row-Level Security (RLS) is **deferred**.

It is not enabled or relied upon by the current application.

RLS may be evaluated as an additional defense-in-depth mechanism in the future.

If adopted, the implementation must account for transaction-local tenant context, connection pooling and prevention of context leakage between requests.

### 6.5 Testing

Automated tests must verify:

- Cross-tenant record access is rejected.
- Tenant ownership cannot be changed through normal tenant operations.
- Cross-tenant relationships are rejected.
- Tenant-scoped queries return only authorized records.
- Platform access remains separate from tenant authorization.
- Tenant context is required for tenant database operations.

Relevant implementation and architectural documentation:

- `backend/app/db/tenant_session.py`
- `backend/app/models/tenant_scoped.py`
- `docs/architecture/MULTI_TENANCY.md`
- `docs/architecture/DATABASE.md`
- `docs/architecture/SECURITY.md`

## 7. References

- [Multi-Tenancy Architecture](MULTI_TENANCY.md)
- [Database Architecture](DATABASE.md)
- [Security Architecture](SECURITY.md)
- [System Architecture](ARCHITECTURE.md)

---

**Decision Summary:** CaterFlow uses one shared PostgreSQL database and schema for all tenants. Tenant ownership is enforced through `tenant_id`, tenant-aware SQLAlchemy sessions, ownership validation, relational constraints and backend authorization. PostgreSQL RLS remains deferred.