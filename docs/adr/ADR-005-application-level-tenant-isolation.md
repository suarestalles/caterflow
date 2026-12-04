# ADR-005: Application-Level Tenant Isolation

- **Status:** Accepted
- **Date:** 2026-12-04
- **Decision Owners:** Project maintainers

## 1. Context

CaterFlow is a multi-tenant SaaS platform in which multiple catering companies share the same PostgreSQL database and database schema.

Each tenant must operate independently. Users must only access business records belonging to tenants for which they have valid membership and authorization.

The application uses a shared database architecture, described in ADR-002. This means tenant isolation cannot depend on separate database instances or schemas.

The backend must consistently enforce tenant ownership across:

- Database queries.
- Record creation.
- Record updates.
- Record deletion.
- ORM relationships.
- Business operations.
- Financial records.
- Reports and aggregations.
- Administrative operations.

Manually adding `tenant_id` filters to every repository or endpoint would create a significant risk of accidental cross-tenant access.

A centralized application-level isolation mechanism is therefore required.

## 2. Decision Drivers

The main factors behind this decision are:

- Strict separation of tenant-owned business data.
- Centralized enforcement of tenant context.
- Prevention of accidental cross-tenant queries.
- Prevention of cross-tenant record creation and modification.
- Compatibility with SQLAlchemy 2.
- Integration with the repository and service architecture.
- Clear separation between tenant and platform database access.
- Automated verification through tests.
- Minimal additional infrastructure complexity.
- Ability to evaluate stronger database-level isolation in the future.

## 3. Considered Options

### Option A — Application-Level Tenant Isolation

Tenant isolation is enforced by the backend through a dedicated SQLAlchemy session class.

The session receives the validated tenant context and automatically applies tenant filters to supported ORM operations.

It also validates ownership during ORM flush operations.

Advantages:

- Centralized tenant filtering.
- Reduced dependence on manually written query conditions.
- Ownership validation during record creation and modification.
- Compatibility with the existing SQLAlchemy architecture.
- No additional database infrastructure.
- Straightforward integration with automated tests.

Disadvantages:

- Protection depends on application code consistently using the tenant-aware session.
- Direct database access paths can bypass ORM-level protections.
- Database-level policies do not independently enforce tenant isolation.
- Additional care is required for bulk operations and platform-level access.

### Option B — PostgreSQL Row-Level Security (RLS)

PostgreSQL RLS policies enforce row-level access restrictions inside the database.

Tenant context is established for each transaction, and database policies restrict access to records belonging to that tenant.

Advantages:

- Database-level enforcement.
- Protection against some application query-filtering mistakes.
- Centralized policies across database clients using the protected database role.
- Additional defense in depth.

Disadvantages:

- More complex connection and transaction management.
- Tenant context must be safely established for every transaction.
- Connection pooling requires careful handling.
- Platform administration requires explicitly designed privileged access.
- Additional migration and policy maintenance.
- More complex testing and local development.

### Option C — Manual Tenant Filtering in Repositories

Every repository explicitly adds tenant conditions to its queries.

Advantages:

- Simple initial implementation.
- Direct control over individual queries.
- No custom SQLAlchemy session behavior.

Disadvantages:

- High risk of missing tenant filters.
- Repeated authorization-related query logic.
- Greater maintenance burden.
- Inconsistent protection across modules.
- Increased risk when introducing new features.

### Option D — Separate Database or Schema per Tenant

Each tenant receives an isolated database or schema.

Advantages:

- Stronger infrastructure separation.
- Independent database-level access control.
- Potentially useful for customers requiring dedicated environments.

Disadvantages:

- Higher infrastructure and operational costs.
- More complex database provisioning.
- More complicated migrations and backups.
- Increased operational complexity for a growing tenant base.

This option is not appropriate for the current MVP architecture.

## 4. Decision

CaterFlow adopts **application-level tenant isolation through a centralized SQLAlchemy `TenantSession`**.

The session is responsible for enforcing tenant scope and validating ownership of tenant-scoped ORM records.

The implementation is located at:

`backend/app/db/tenant_session.py`

The ownership mixin is located at:

`backend/app/models/tenant_scoped.py`

The approach combines:

1. Validated tenant context.
2. Automatic ORM query filtering.
3. ORM write ownership validation.
4. Tenant-aware data access.
5. Separate privileged platform database access.
6. Backend authorization checks.

PostgreSQL RLS is not currently implemented. Its adoption remains deferred and must be evaluated separately.

### 4.1 Tenant-Scoped Models

Models representing tenant-owned business data must inherit from the `TenantScoped` mixin.

The mixin defines:

- `tenant_id` as a UUID.
- A non-null ownership column.
- A foreign key referencing `tenants.id`.
- An index on `tenant_id`.

Conceptually:

```python
class TenantScoped:
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
```

Tenant-owned models use this mixin to establish a consistent ownership contract.

Platform-level models must remain separate from tenant-owned business records.

### 4.2 TenantSession

The `TenantSession` class extends SQLAlchemy's `Session`.

It receives two important context attributes:

| Attribute | Purpose |
|---|---|
| `tenant_id` | Identifies the tenant associated with the session |
| `platform_access` | Identifies a privileged platform-level database session |

A normal tenant session requires a valid tenant identifier.

A session without a tenant identifier must not execute normal tenant-scoped ORM operations.

The session is configured through `TenantSessionLocal`.

### 4.3 Automatic ORM Query Filtering

The `do_orm_execute` event listener applies tenant filtering to supported ORM operations.

For normal tenant sessions, the implementation:

- Requires a tenant context.
- Rejects non-ORM statements through the tenant session execution path.
- Rejects bulk INSERT operations.
- Prevents bulk updates from changing `tenant_id`.
- Applies tenant criteria to SELECT operations.
- Applies tenant criteria to ORM UPDATE operations.
- Applies tenant criteria to ORM DELETE operations.
- Includes aliases when applying loader criteria.

The implementation uses SQLAlchemy's `with_loader_criteria()` for:

- `TenantScoped` models, filtering by `tenant_id`.
- The `Tenant` model, filtering by its identifier.

Conceptually:

```python
with_loader_criteria(
    TenantScoped,
    lambda model: model.tenant_id == tenant_id,
    include_aliases=True,
)
```

This reduces the risk of a repository accidentally retrieving or modifying another tenant's records through an ordinary ORM query.

Relationship and column loading operations are handled separately by SQLAlchemy's execution lifecycle.

The application must continue using the tenant-aware session consistently for tenant-owned data access.

### 4.4 ORM Write Ownership Validation

The `before_flush` event listener validates changes before they are persisted.

For new tenant-scoped records:

- If `tenant_id` is missing in a normal tenant session, it is assigned from the session context.
- If the supplied `tenant_id` differs from the active tenant, the operation is rejected.
- Platform sessions must explicitly provide `tenant_id` when creating tenant-owned records.

For modified or deleted tenant-scoped records:

- The record must have a non-null `tenant_id`.
- Normal tenant sessions may only modify or delete records belonging to their active tenant.

This prevents a tenant session from creating, modifying or deleting records owned by another tenant through normal ORM unit-of-work operations.

### 4.5 Tenant Registry Protection

The `before_flush` listener also protects the tenant registry.

Normal tenant sessions cannot:

- Create tenant records.
- Delete tenant records.
- Modify another tenant's registry record.

Tenant lifecycle operations must use the appropriate platform-level administrative context.

### 4.6 Tenant Database Session

Tenant database access is created through:

`get_tenant_db(tenant_id)`

The resulting session receives the validated tenant identifier and operates under tenant isolation rules.

The dependency or service establishing this session must obtain the tenant identifier from an authenticated and authorized context.

A tenant identifier supplied by an untrusted request payload must never be treated as sufficient authorization.

### 4.7 Platform Database Session

Platform-level operations use:

`get_platform_db()`

This creates a `TenantSession` with:

`platform_access=True`

Platform access bypasses the normal tenant ORM filtering and tenant ownership validation.

This is an intentionally privileged database mechanism for platform-level operations.

It must not be interpreted as automatic authorization to access all tenant business data.

Important requirements:

- Only protected platform operations may use this session.
- Platform Administrator authentication and authorization must be validated independently.
- Platform services must explicitly identify the tenant when creating tenant-owned records.
- Platform operations must not expose tenant business data without an authorized use case.
- Tenant-facing services must not receive platform sessions as a substitute for normal tenant sessions.

The distinction between platform database access and tenant business-data authorization is mandatory.

### 4.8 Authorization Remains Independent

Tenant isolation does not replace authentication or authorization.

Before accessing tenant-owned resources, the backend must still validate:

1. User identity.
2. User account status.
3. Tenant status.
4. Membership in the selected tenant.
5. Required permission.
6. Resource ownership and business constraints.

The session enforces database tenant scope. It does not decide whether a user is allowed to perform a particular business operation.

Role-Based Access Control remains enforced through the backend authorization mechanisms.

### 4.9 Bulk Operations and Direct Database Access

The current implementation explicitly rejects bulk INSERT operations through the tenant session ORM execution listener.

Bulk UPDATE operations that attempt to change `tenant_id` are also rejected.

Tenant-owned writes should use the ORM unit of work so that the `before_flush` ownership validation is executed.

Direct engine or connection access, Core statements executed outside the tenant-aware ORM execution path, and other database access mechanisms may bypass these protections.

They must not be used as alternative access paths for normal tenant-scoped business operations without equivalent isolation controls.

Any future bulk processing mechanism must explicitly preserve tenant ownership and receive dedicated security tests.

## 5. Consequences

### Positive Consequences

- Tenant filtering is centralized in the database session layer.
- Ordinary ORM queries receive automatic tenant criteria.
- Tenant ownership is validated during ORM flush operations.
- New tenant-scoped records inherit the active tenant context when appropriate.
- Cross-tenant ownership changes are rejected.
- Platform database access is explicitly separated from tenant sessions.
- Tenant isolation is integrated with the existing modular monolith.
- Additional database infrastructure is not required.
- The approach can be tested independently of individual business modules.

### Negative Consequences

- Tenant isolation depends on consistent use of `TenantSession`.
- Direct database access paths can bypass ORM-level protections.
- Bulk operations require additional care.
- Platform-level operations need strict authorization and service boundaries.
- SQLAlchemy event behavior must remain compatible with ORM and dependency updates.
- The application does not currently have independent PostgreSQL RLS enforcement.

### Security Trade-offs

Application-level isolation reduces the risk of accidental cross-tenant access through ordinary ORM operations.

However, it is not equivalent to database-enforced isolation.

A programming mistake that bypasses the tenant-aware session may create a path around these protections.

For this reason, the architecture requires:

- Controlled session creation.
- Restricted use of direct database access.
- Tenant-aware repository and service patterns.
- Explicit platform authorization.
- Automated cross-tenant tests.
- Database constraints where appropriate.
- Future evaluation of PostgreSQL RLS.

## 6. Implementation Notes

### 6.1 Current Backend Components

| Component | Responsibility |
|---|---|
| `app/db/tenant_session.py` | Tenant-aware SQLAlchemy session, ORM filtering and ownership validation |
| `app/models/tenant_scoped.py` | Shared tenant ownership mixin |
| `app/db/session.py` | Database engine and base session configuration |
| `get_tenant_db()` | Creates a tenant-scoped database session |
| `get_platform_db()` | Creates a privileged platform database session |

### 6.2 Repository and Service Responsibilities

The application must preserve the following responsibilities:

**API layer**
- Authenticate the request.
- Establish the correct authorization context.
- Validate the requested operation.
- Avoid trusting arbitrary tenant identifiers.

**Service layer**
- Execute business workflows.
- Apply business authorization requirements.
- Use the correct tenant or platform database context.
- Preserve tenant ownership during operations.

**Repository layer**
- Perform persistence operations through the appropriate session.
- Avoid bypassing tenant-aware session protections.
- Preserve ownership relationships.

**Database session layer**
- Apply automatic tenant filtering.
- Validate ORM ownership changes.
- Enforce the distinction between tenant and platform access.

Business logic must not be moved into SQLAlchemy session event listeners. These listeners enforce persistence-level ownership safeguards, not business workflows.

### 6.3 Database Integrity

Application-level isolation must be complemented by database integrity constraints.

Where appropriate, tenant-owned relationships should use tenant-aware foreign keys and constraints to prevent records from referencing resources owned by another tenant.

Composite unique constraints should include `tenant_id` when uniqueness is intended to apply within a tenant rather than globally.

The existence of a `TenantScoped` mixin does not automatically guarantee that every cross-tenant relationship is protected by a composite foreign key.

Each model relationship must be reviewed according to its actual database constraints.

### 6.4 Testing Requirements

Automated tests must verify:

- Tenant sessions require a tenant context.
- Tenant ORM queries are automatically filtered.
- Tenant aliases remain scoped.
- Tenant UPDATE operations are scoped.
- Tenant DELETE operations are scoped.
- Tenant records are filtered by their identifier.
- Bulk INSERT operations are rejected.
- Bulk updates cannot change tenant ownership.
- New tenant-scoped records inherit the session tenant.
- Records cannot be created for another tenant.
- Records cannot be modified by another tenant.
- Records cannot be deleted by another tenant.
- Tenant sessions cannot create or delete tenant registry records.
- Tenant sessions cannot modify another tenant's registry record.
- Platform sessions can perform authorized platform-level operations.
- Platform sessions must explicitly provide tenant ownership when creating tenant-scoped records.
- Platform access does not bypass authentication or service-level authorization.
- Tenant A cannot read, update or delete Tenant B business records.
- Cross-tenant relationships are rejected where database constraints are defined.
- Direct or bulk access paths do not silently bypass tenant isolation.

Security tests must use separate tenant fixtures and verify isolation across multiple business modules.

## 7. Limitations and Deferred Decisions

The current implementation does not provide database-level RLS enforcement.

The following capabilities remain outside this decision:

- PostgreSQL Row-Level Security policies.
- Transaction-local database tenant context.
- A database role strategy specifically designed for RLS.
- Dedicated tenant databases.
- Dedicated tenant schemas.
- A universal policy for every direct SQL or Core access path.
- Centralized tenant-aware background job infrastructure.
- Tenant-aware file storage enforcement.

These capabilities must be evaluated and documented separately when their implementation becomes necessary.

In particular, RLS must be evaluated for compatibility with:

- SQLAlchemy connection pooling.
- Transaction boundaries.
- Platform-level administrative operations.
- Database migrations.
- Background jobs.
- Test database setup.

## 8. Security Requirements

The following requirements are mandatory:

1. Every tenant-owned ORM operation must use a validated tenant context.
2. Tenant identifiers must not be trusted solely because they were supplied by the frontend.
3. Tenant-owned records must have a non-null `tenant_id`.
4. Tenant sessions must not create records for another tenant.
5. Tenant sessions must not modify or delete another tenant's records.
6. Platform access must remain restricted to authorized platform operations.
7. Platform database access must not imply tenant business-data authorization.
8. Direct database access must not bypass tenant isolation controls.
9. Tenant relationships must preserve ownership boundaries.
10. Cross-tenant isolation must be covered by automated tests.
11. Authentication and RBAC must remain independent from database tenant filtering.
12. Any new data access mechanism must be reviewed for tenant isolation before adoption.

## 9. Related Documentation

- `docs/architecture/MULTI_TENANCY.md`
- `docs/architecture/SECURITY.md`
- `docs/architecture/DATABASE.md`
- `docs/architecture/ARCHITECTURE.md`
- `docs/adr/ADR-002-shared-database-multi-tenancy.md`

## 10. References

- [SQLAlchemy Documentation — Session Events](https://docs.sqlalchemy.org/en/20/orm/session_events.html)
- [SQLAlchemy Documentation — ORM Query Events](https://docs.sqlalchemy.org/en/20/orm/session_events.html#execute-events)
- [SQLAlchemy Documentation — with_loader_criteria](https://docs.sqlalchemy.org/en/20/orm/queryguide/api.html#sqlalchemy.orm.with_loader_criteria)
- [PostgreSQL Documentation — Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

---

**Decision Summary:** CaterFlow enforces tenant isolation through a centralized SQLAlchemy `TenantSession`. ORM queries are automatically scoped to the active tenant, and ORM writes are validated against tenant ownership. Platform database access uses a separate privileged session and must remain protected by independent platform authorization. PostgreSQL RLS is deferred for future evaluation.