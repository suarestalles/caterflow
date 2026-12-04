# Deployment Strategy

**Project:** CaterFlow  
**Document:** Deployment Strategy  
**Version:** 0.2
**Status:** Implementation-aligned deployment strategy
**Last updated:** December 4, 2026

---

## 1. Purpose

This document defines the deployment strategy and operational infrastructure for CaterFlow.

Its objectives are to:

- Establish consistent environments for development, testing, staging, and production.
- Define the expected production deployment architecture.
- Standardize application configuration and secret management.
- Define database migration, backup, and recovery procedures.
- Establish CI/CD expectations.
- Define security and operational requirements.
- Support future growth without introducing unnecessary infrastructure complexity.

This document describes the deployment strategy, not a provider-specific implementation.

The cloud provider and individual infrastructure services will be selected before production deployment.

### Current Deployment Status

CaterFlow currently supports local development with a PostgreSQL 17
database orchestrated through Docker Compose.

The frontend and backend are developed and executed independently.
The current Docker Compose configuration does not build or orchestrate
the application services.

Production infrastructure has not yet been provisioned.

The following capabilities remain pending:

- Production frontend and backend hosting.
- Managed production PostgreSQL.
- Production object storage.
- CI/CD automation.
- Staging environment.
- Centralized monitoring and error tracking.
- Automated production backups and recovery procedures.
- Production domain and HTTPS configuration.

This document distinguishes existing development infrastructure
from the target production architecture.

---

## 2. Deployment Principles

CaterFlow deployment must follow these principles:

1. **Cloud-first:** The production application must be accessible through the internet.
2. **Environment isolation:** Development, testing, staging, and production must remain separated.
3. **Configuration-driven:** Environment-specific settings must not be hardcoded.
4. **Security by default:** Production services must use HTTPS, restricted access, and managed secrets.
5. **Reproducibility:** Deployments must produce predictable and repeatable results.
6. **Database safety:** Database migrations must be controlled and reversible where possible.
7. **Observability:** Application health, errors, and operational metrics must be monitored.
8. **Recoverability:** Production data must be backed up and restoration procedures must be tested.
9. **Scalability:** Infrastructure must support horizontal application scaling when required.
10. **Cost awareness:** Infrastructure must remain appropriate for an early-stage SaaS product.
11. **Incremental deployment:** Infrastructure must be introduced
    progressively, prioritizing the first customer validation
    without compromising production security.
12. **Implementation transparency:** Planned infrastructure must
    not be represented as an existing or operational capability.
13. **Operational simplicity:** The initial production architecture
    should minimize infrastructure components and maintenance
    overhead.

---

## 3. Deployment Environments

CaterFlow will use four logical environments.

| Environment | Purpose | Data |
|---|---|---|
| Local Development | Developer workstation | Synthetic or anonymized data |
| Test / CI | Automated testing | Disposable test data |
| Staging | Pre-production validation | Synthetic or anonymized data |
| Production | Real customer operations | Actual business data |

### 3.1 Environment Availability

The environments have different implementation statuses:

| Environment | Current Status |
|---|---|
| Local Development | Partially implemented |
| Test / CI | Local automated testing implemented; CI infrastructure pending |
| Staging | Not implemented |
| Production | Not implemented |

The current repository provides local PostgreSQL infrastructure
through Docker Compose.

Staging and production remain target environments and must be
provisioned before the first production release.

### 3.2 Local Development

The local environment must allow developers to run the complete application without depending on production infrastructure.

Expected services:

- Next.js frontend.
- FastAPI backend.
- PostgreSQL database.
- Local file storage.
- Mock or local email service when needed.

Docker Compose will be used to simplify local service orchestration.

Local development must not require access to production credentials or production data.

### 3.3 Test / CI

The test environment must support automated execution of:

- Backend unit tests.
- Backend integration tests.
- API tests.
- Database tests.
- Frontend tests.
- End-to-end tests.

The environment must use isolated databases and disposable test data.

Tests must never modify production data.

Backend automated tests currently use a dedicated PostgreSQL
test database configured through TEST_DATABASE_URL.

The test database is separate from the local development database.

Automated CI execution is not yet configured in the repository.
The test workflow currently depends on developer execution.

### 3.4 Staging

Staging must reproduce the production architecture as closely as reasonably possible.

It will be used for:

- Deployment validation.
- Database migration validation.
- Integration testing.
- Manual acceptance testing.
- PDF generation validation.
- Security and configuration checks.
- Release candidate verification.

Staging must not contain real customer information unless an explicitly approved and legally appropriate anonymization process is implemented.

### 3.5 Production

Production is the environment used by actual catering companies.

It must provide:

- Secure internet access.
- HTTPS.
- Managed or securely operated PostgreSQL.
- Persistent object storage.
- Application monitoring.
- Centralized logs.
- Automated backups.
- Controlled deployment procedures.
- Restricted administrative access.

Production configuration must never be reused in development or staging.

---

## 4. Deployment Architecture

### 4.1 Logical Production Architecture

### Architecture Status

The following diagram represents the target production architecture,
not the current deployed infrastructure.

Current implementation:

- Next.js frontend.
- FastAPI backend.
- PostgreSQL 17 local database.
- Next.js Route Handlers acting as the frontend backend-for-frontend
  layer for API communication.

Not yet implemented:

- Production reverse proxy or ingress configuration.
- Managed PostgreSQL hosting.
- Production object storage.
- Production email service.
- Centralized monitoring and logging infrastructure.
- Automated CI/CD deployment pipeline.

The initial production architecture will follow this structure:

```mermaid
flowchart TD
    U[Users] --> DNS[Domain and DNS]
    DNS --> HTTPS[HTTPS / Reverse Proxy]
    HTTPS --> FE[Next.js Frontend]
    HTTPS --> API[FastAPI Backend]

    FE --> API

    API --> DB[(Managed PostgreSQL)]
    API --> OS[Object Storage]
    API --> EMAIL[Email Service]
    API --> OBS[Monitoring and Logging]

    CI[CI/CD Pipeline] --> FE
    CI --> API
```

### 4.2 Frontend Hosting

The Next.js application must be deployed to a hosting environment capable of supporting the selected Next.js deployment mode.

Requirements:

- Production builds must be generated through CI/CD.
- Environment-specific public configuration must be supplied during deployment.
- Server-side secrets must never be exposed to browser code.
- HTTPS must be enforced.
- Static assets should be served efficiently.
- The frontend must communicate with the backend through the configured API URL.

The current frontend is developed as a Next.js application and
uses Next.js Route Handlers for backend API communication.

The browser-facing API client communicates through internal
`/api/backend/` routes rather than directly exposing backend
authentication credentials.

Production hosting and server-side environment configuration
remain open decisions.

The final hosting platform remains an open decision.

### 4.3 Backend Hosting

The FastAPI application must run in a production-capable Python environment.

Requirements:

- Use a production ASGI server configuration.
- Disable development reload functionality.
- Disable debug mode.
- Configure resource limits.
- Expose health and readiness endpoints.
- Support graceful shutdown.
- Use secure database connections.
- Keep application instances stateless whenever possible.

The backend currently uses FastAPI with Uvicorn.

The application configuration is managed through Pydantic Settings.

Current configuration defaults include:

- Environment: development.
- Debug mode: enabled by default.
- API prefix: `/api/v1`.

These development defaults must be explicitly overridden
for production.

A production ASGI server configuration, process management,
resource limits, and deployment health checks remain pending.

The backend must not depend on local container storage for persistent business data.

### 4.4 Database Hosting

PostgreSQL will be the primary production database.

Preferred initial approach:

- Managed PostgreSQL service.
- Private network access whenever supported.
- TLS connections.
- Automated backups.
- Restricted database credentials.
- Monitoring of database resource usage.
- Separate databases or isolated instances for staging and production.

Current local database configuration:

- PostgreSQL image: `postgres:17`.
- Docker container: `caterflow-db`.
- Development database: `caterflow`.
- Persistent Docker volume: `caterflow_postgres_data`.
- Database health check: `pg_isready`.

The current Compose configuration exposes PostgreSQL on
host port 5432.

This configuration is intended for local development and
must not be reused as a public production database configuration.

The database must not be publicly accessible without a strong operational justification and additional security controls.

### 4.5 Object Storage

Production object storage is a planned capability.

The storage abstraction and provider integration have not
yet been implemented.

Expected content includes:

- Tenant logos.
- Generated quotations.
- Event documents.
- Receipts and expense attachments.
- Other supported business documents.

Requirements:

- Private storage by default.
- Tenant-aware access validation.
- Restricted service credentials.
- Encryption in transit and at rest where supported.
- Configurable retention and deletion policies.
- Backup or recovery strategy appropriate to the selected provider.

Temporary signed URLs may be used for controlled file downloads when appropriate.

---

## 5. Local Development Deployment

### 5.1 Docker Compose

The current `docker-compose.yml` defines the following service:

| Service | Image | Responsibility | Status |
|---|---|---|---|
| db | postgres:17 | Local PostgreSQL database | Implemented |

The configuration includes:

- Container name: `caterflow-db`.
- Database name: `caterflow`.
- Persistent volume: `caterflow_postgres_data`.
- PostgreSQL health check using `pg_isready`.
- Host port mapping: `5432:5432`.

The following services are not currently defined in Docker Compose:

- Frontend.
- Backend.
- Object storage.
- Email testing service.

### 5.2 Local Persistence

The current Docker Compose configuration persists PostgreSQL
data through the `caterflow_postgres_data` volume.

Persistent file storage is not currently configured through
Docker Compose.

Local database resets must be performed carefully to avoid
unintended data loss.

### 5.3 Local Configuration

Local configuration must be stored in environment-specific files excluded from Git.

Current repository configuration examples:

- Root `.env.example`: PostgreSQL password.
- `backend/.env.example`: database URLs and JWT secret key.

The backend configuration uses Pydantic Settings and reads
environment variables from `.env`.

The example files contain placeholders and must not be used
with production credentials.

A `.env.example` file must document the required variables without containing real secrets.

---

## 6. Configuration and Environment Variables

Application configuration must be provided through environment variables or an equivalent secure configuration mechanism.

Examples of configuration categories:

### Current Backend Configuration

The backend currently defines the following settings:

| Setting | Purpose |
|---|---|
| APP_NAME | Application name |
| APP_VERSION | Application version |
| ENVIRONMENT | Runtime environment |
| DEBUG | Debug mode |
| API_V1_PREFIX | API version prefix |
| DATABASE_URL | Main database connection |
| TEST_DATABASE_URL | Automated test database connection |
| JWT_SECRET_KEY | JWT signing secret |
| JWT_ALGORITHM | JWT signing algorithm |
| ACCESS_TOKEN_EXPIRE_MINUTES | Access token lifetime |
| REFRESH_TOKEN_EXPIRE_DAYS | Refresh token lifetime |
| TENANT_SELECTION_TOKEN_EXPIRE_MINUTES | Tenant selection token lifetime |

These settings are defined in `backend/app/core/config.py`.

### Additional Production Configuration

The following configuration categories must be introduced
or finalized when their corresponding infrastructure is implemented:

- CORS allowed origins.
- Production frontend and backend URLs.
- Object storage credentials and bucket configuration.
- Email provider credentials.
- Error tracking and monitoring.
- Production logging configuration.

These names are illustrative and may be refined during implementation.

### 6.1 Secret Management

The following values must be treated as secrets:

- Database credentials.
- JWT signing keys.
- Email provider credentials.
- Object storage credentials.
- Third-party API keys.
- Other private integration credentials.

Rules:

1. Never commit secrets to Git.
2. Never include secrets in application logs.
3. Never expose server-side secrets through frontend public variables.
4. Use the hosting provider's secret management mechanism in production.
5. Rotate credentials when compromise is suspected or when operational policy requires it.
6. Maintain different secrets for each environment.

### 6.2 Environment Configuration Files

Current configuration example files:

- `.env.example`
- `backend/.env.example`

Frontend and production-specific configuration examples
must be added when the deployment architecture is defined.

---

## 7. Database Deployment and Migrations

Database schema changes must be managed through Alembic migrations.

### Current Migration Workflow

Database schema management is implemented through Alembic.

The repository maintains migration scripts under
`backend/migrations/versions/`.

The current development workflow supports:

- Applying migrations.
- Inspecting migration heads.
- Checking model and database schema consistency.
- Testing migrations against PostgreSQL.

Automated migration execution as part of a production
deployment pipeline has not yet been implemented.

### 7.1 Migration Rules

- Every database schema change must have a migration.
- Migrations must be committed to Git.
- Migrations must be tested before production deployment.
- Production migrations must be executed through a controlled deployment process.
- Manual production schema changes must be avoided.
- Destructive migrations require additional review and a recovery plan.

### 7.2 Deployment Order

The expected deployment sequence is:

1. Validate the release candidate.
2. Verify database backup availability.
3. Apply compatible database migrations.
4. Deploy the backend.
5. Verify backend health and readiness.
6. Deploy the frontend.
7. Run critical smoke tests.
8. Monitor the application after release.

The exact order may change when a release requires backward-compatible frontend and backend coordination.

### 7.3 Backward Compatibility

Database migrations should follow an expand-and-contract strategy when breaking changes are involved.

Typical sequence:

1. Add new schema elements without removing existing ones.
2. Deploy application code compatible with both schemas.
3. Migrate or backfill existing data.
4. Verify application behavior.
5. Remove obsolete schema elements in a later deployment.

This reduces the risk of downtime during deployments and rollbacks.

### 7.4 Health Endpoints

The backend currently exposes:

- `/api/v1/live`: indicates that the application process
  is responding.

The current endpoint returns a simple liveness status.

The following capabilities remain pending:

- Dedicated readiness endpoint.
- Database connectivity validation through readiness checks.
- Dependency health reporting.

Health endpoints must not expose credentials, internal
configuration, or sensitive infrastructure details.

---

## 8. Frontend Deployment

The frontend deployment process must include:

1. Dependency installation.
2. Static analysis and linting.
3. Type checking.
4. Automated tests.
5. Production build.
6. Deployment to the target hosting environment.
7. Post-deployment smoke tests.

### Current Frontend Validation

The frontend currently provides the following package scripts:

- `npm run lint`
- `npm run build`

TypeScript validation is performed separately through:

`npx tsc --noEmit`

These checks have been executed successfully in the
latest reported local validation.

Automated frontend unit, component, and end-to-end testing
are not yet configured as part of the deployment pipeline.

The frontend must use the correct API URL for each environment.

Public frontend variables must contain only information safe to expose to users.

Private credentials and server-side configuration must remain on the backend or in secure hosting configuration.

---

## 9. CI/CD Pipeline

### Current CI/CD Status

Automated CI/CD is not currently configured.

No active GitHub Actions workflow or automated production
deployment pipeline has been established in the repository.

Backend tests, frontend linting, TypeScript validation,
and production builds are currently executed manually.

The workflows described below represent the target
automation strategy.

The specific provider remains an open decision.

### 9.1 Continuous Integration

Every relevant pull request or branch update should trigger:

- Dependency validation.
- Backend linting.
- Backend type checking where configured.
- Backend automated tests.
- Frontend linting.
- Frontend type checking.
- Frontend automated tests.
- Production build validation.
- Migration validation.

A change must not be considered ready for deployment if required checks fail.

### 9.2 Continuous Deployment

The recommended release workflow is:

```mermaid
flowchart TD
    A[Code Change] --> B[Pull Request]
    B --> C[Automated Checks]
    C --> D{Checks Passed?}
    D -->|No| E[Fix Issues]
    E --> B
    D -->|Yes| F[Merge]
    F --> G[Build Release Artifacts]
    G --> H[Deploy to Staging]
    H --> I[Staging Validation]
    I --> J{Approved?}
    J -->|No| E
    J -->|Yes| K[Production Deployment]
    K --> L[Smoke Tests and Monitoring]
```

### 9.3 Release Requirements

- Production deployments must use validated release artifacts.
- The deployed version must be identifiable.
- Deployment logs must not expose secrets.
- Production deployment should require an explicit approval step.
- Failed deployments must trigger an investigation and recovery procedure.
- Staging and production must use separate credentials.

---

## 10. Domain, HTTPS, and Network Configuration

No production domain, DNS configuration, reverse proxy,
or production TLS certificate has been selected or configured.

All domain and HTTPS requirements in this section are
production prerequisites.

Requirements:

- DNS records must point to the appropriate hosting infrastructure.
- HTTPS must be enabled.
- TLS certificates must be renewed automatically whenever supported.
- HTTP requests should redirect to HTTPS.
- CORS must allow only the required frontend origins.
- Security headers must be configured.
- Administrative and database interfaces must not be unnecessarily exposed to the public internet.

The final domain structure is still to be defined.

A possible future structure is:

- `app.example.com` for the application.
- `api.example.com` for the backend API.

These are illustrative placeholders, not selected domains.

---

## 11. Monitoring and Logging

Production must provide enough observability to detect failures and investigate incidents.

### Current Observability Status

The application currently provides basic application
responses and backend health information.

Centralized logging, error tracking, infrastructure
monitoring, alerting, and production dashboards have
not yet been configured.

The requirements below define the expected production
observability capabilities.

### 11.1 Application Logging

Logs should include:

- Timestamp.
- Log level.
- Service name.
- Application version.
- Request or correlation ID.
- Relevant operation context.
- Error details when applicable.

Logs must not include:

- Passwords.
- Authentication tokens.
- Secret keys.
- Full payment credentials.
- Unnecessary personal information.
- Sensitive customer or employee data.

Tenant identifiers may be included when necessary for operational investigation, provided access to logs is appropriately restricted.

### 11.2 Monitoring

The initial monitoring strategy should cover:

- Application availability.
- API response times.
- HTTP error rates.
- Backend exceptions.
- Database connectivity.
- Database resource consumption.
- Storage failures.
- Deployment failures.

### 11.3 Alerts

Alerts should be configured for critical operational conditions, such as:

- Application downtime.
- Repeated API failures.
- Database connection failures.
- Unusual resource consumption.
- Backup failures.
- Unexpected storage errors.

Monitoring thresholds must be defined based on actual production behavior rather than arbitrary assumptions.

---

## 12. Backup and Disaster Recovery
Automated production backups and restore testing are not configured.

Production business data must be protected against accidental loss, infrastructure failure, and operational mistakes.

### 12.1 Database Backups

The production database must have automated backups.

The selected backup strategy should evaluate:

- Backup frequency.
- Backup retention.
- Point-in-time recovery availability.
- Backup encryption.
- Backup access permissions.
- Recovery procedures.

### 12.2 Object Storage Recovery

The object storage strategy must address:

- Accidental deletion.
- File corruption.
- Unauthorized modification.
- Retention requirements.
- Recovery of business documents.

Versioning or other recovery mechanisms should be evaluated according to provider capabilities and cost.

### 12.3 Restore Testing

Backups must not be considered reliable until restoration has been tested.

Recovery tests should verify:

- Database restoration.
- Application compatibility with restored data.
- File availability.
- Tenant data integrity.
- Critical business workflows.

### 12.4 Recovery Objectives

The following values must be defined before production launch:

- **RPO (Recovery Point Objective):** Maximum acceptable amount of data loss measured in time.
- **RTO (Recovery Time Objective):** Maximum acceptable time to restore service.

These objectives depend on business requirements, infrastructure costs, and operational capacity.

---

## 13. Background Jobs
No dedicated background worker or queue infrastructure has been implemented.

The initial architecture does not require a separate worker service unless asynchronous operations become necessary.

Potential future background jobs include:

- Email delivery.
- PDF generation.
- Scheduled reminders.
- Data exports.
- Periodic cleanup.
- Report generation.

When introduced, background workers must:

- Preserve tenant context.
- Use controlled retries.
- Avoid duplicate processing.
- Record relevant failures.
- Respect transaction and idempotency rules.
- Use appropriate queue and job monitoring.

Background processing must not bypass authorization or tenant isolation rules.

---

## 14. Scaling Strategy
Horizontal application scaling has not been configured or validated.

The initial infrastructure should prioritize simplicity and reliability.

The architecture must nevertheless allow future scaling.

### 14.1 Application Scaling

The frontend and backend should remain independently deployable.

Backend instances should be stateless whenever possible, allowing horizontal scaling.

### 14.2 Database Scaling

Initial database optimization should focus on:

- Appropriate indexes.
- Query optimization.
- Connection pooling.
- Efficient pagination.
- Monitoring slow queries.
- Correct tenant-scoped query patterns.

Read replicas, database sharding, or more complex database architectures should only be considered when justified by measured requirements.

### 14.3 Storage Scaling

Business files must remain outside the application container.

Object storage should handle persistent files independently of backend instance lifecycle.

---

## 15. Security Hardening
Production hardening remains pending and must follow SECURITY.md.

Before production launch, the deployment must satisfy the following requirements:

- Debug mode disabled.
- HTTPS enforced.
- Secure secrets management configured.
- Database access restricted.
- Object storage private by default.
- Production credentials separated from staging.
- CORS restricted to approved origins.
- Rate limiting configured for sensitive endpoints.
- Dependencies checked for known vulnerabilities.
- Administrative access protected.
- Backups enabled.
- Logs reviewed for sensitive information.
- Application and infrastructure access permissions restricted according to least privilege.

Security requirements defined in `SECURITY.md` remain mandatory.

---

## 16. Deployment and Rollback Procedure
No automated production deployment or rollback procedure currently exists.

Every production release must have a documented deployment and recovery procedure.

### 16.1 Before Deployment

- Confirm that automated checks passed.
- Confirm that staging validation succeeded.
- Review migration changes.
- Confirm backup availability.
- Identify the release version.
- Verify required environment variables.
- Prepare a rollback or recovery plan.

### 16.2 During Deployment

- Apply compatible migrations.
- Deploy the backend.
- Verify readiness.
- Deploy the frontend.
- Execute smoke tests.
- Monitor errors and response times.

### 16.3 Rollback

When a release introduces a critical problem:

1. Stop further deployment activity.
2. Identify whether the issue is application code, infrastructure, or database related.
3. Roll back the application to a known working release when safe.
4. Preserve database integrity.
5. Do not automatically reverse migrations that may have destroyed or transformed data.
6. Restore from backup only when necessary and following an approved recovery procedure.
7. Verify critical business workflows.
8. Document the incident and corrective actions.

Database migrations must be designed with rollback implications in mind.

---

## 17. Operational Runbook
Operational procedures must be finalized before production launch.

A production runbook must be maintained with procedures for:

- Application deployment.
- Application rollback.
- Database migration.
- Database backup verification.
- Database restoration.
- Object storage recovery.
- Secret rotation.
- Service restart.
- Incident investigation.
- Access revocation.
- Production environment configuration.

Operational documentation must be updated whenever deployment architecture or critical procedures change.

---

## 18. Production Readiness Checklist
The following checklist represents production launch requirements.

Items must only be marked as completed after implementation
and validation in the actual production environment.

Passing local development tests does not establish
production readiness.

Before the first production release, verify:

- [ ] Production frontend deployed.
- [ ] Production backend deployed.
- [ ] PostgreSQL configured securely.
- [ ] Database migrations applied successfully.
- [ ] Object storage configured.
- [ ] HTTPS enabled.
- [ ] Domain and DNS configured.
- [ ] Environment variables validated.
- [ ] Secrets stored securely.
- [ ] CORS configured.
- [ ] Authentication and authorization validated.
- [ ] Tenant isolation tests passing.
- [ ] Monitoring configured.
- [ ] Error logging configured.
- [ ] Database backups enabled.
- [ ] Backup restoration tested.
- [ ] Critical workflows validated.
- [ ] Production deployment and rollback procedures documented.
- [ ] GDPR and applicable legal obligations reviewed with qualified professionals.
- [ ] Production debug mode explicitly disabled.
- [ ] Production ASGI server configuration validated.
- [ ] Database connectivity and readiness checks implemented.
- [ ] Production frontend-to-backend communication validated.
- [ ] Tenant isolation validated in the deployed environment.
- [ ] Production secrets and credentials reviewed.
- [ ] Deployment version identification implemented.
- [ ] Production rollback procedure tested.

---

## 19. Cost Management

Infrastructure costs must be monitored from the beginning.

The initial deployment budget must prioritize the minimum
infrastructure required for reliable operation.

Provider selection should consider:

- Monthly baseline cost.
- Included resource limits.
- Database backup and recovery costs.
- Storage and network transfer costs.
- Scaling costs.
- Operational complexity.

No cloud provider or production hosting plan has been
selected yet.

Cost monitoring should include:

- Frontend hosting.
- Backend compute.
- PostgreSQL hosting.
- Object storage.
- Network transfer.
- Email delivery.
- Monitoring and logging.
- Backup storage.

Infrastructure upgrades should be based on actual usage, reliability requirements, and business growth.

The project must avoid introducing expensive infrastructure before it is justified.

---

## 20. Open Technical Decisions

The following decisions remain open:

| ID | Decision | Status |
|---|---|---|
| DEP-001 | Cloud provider | Open |
| DEP-002 | Frontend hosting platform | Open |
| DEP-003 | Backend hosting platform | Open |
| DEP-004 | Managed PostgreSQL provider | Open |
| DEP-005 | Object storage provider | Open |
| DEP-006 | Email delivery provider | Open |
| DEP-007 | CI/CD provider | Open |
| DEP-008 | Monitoring and error tracking provider | Open |
| DEP-009 | Production domain structure | Open |
| DEP-010 | Backup frequency and retention | Open |
| DEP-011 | RPO and RTO targets | Open |
| DEP-012 | Background worker strategy | Deferred |
| DEP-013 | Production resource sizing | Open |
| DEP-014 | Production ASGI server and process configuration | Open |
| DEP-015 | Production readiness and dependency health checks | Open |
| DEP-016 | Production environment variable inventory | Open |
| DEP-017 | Frontend-to-backend network architecture | Open |
| DEP-018 | Production deployment versioning strategy | Open |
| DEP-019 | Production database connection pooling configuration | Open |

These decisions must be evaluated before the production deployment milestone.

---

## 21. Current Deployment Snapshot

The following table summarizes the actual deployment status
of CaterFlow.

| Capability | Status |
|---|---|
| Local PostgreSQL 17 | Implemented |
| Docker Compose database service | Implemented |
| Backend FastAPI application | Implemented |
| Frontend Next.js application | Implemented |
| Backend environment configuration | Implemented |
| Alembic database migrations | Implemented |
| Dedicated test database configuration | Implemented |
| Production Docker images | Not implemented |
| Application container orchestration | Not implemented |
| Staging environment | Not implemented |
| Production hosting | Not implemented |
| Managed production database | Not selected |
| Production object storage | Not implemented |
| Automated CI/CD | Not implemented |
| Production monitoring | Not implemented |
| Automated production backups | Not configured |
| Production domain and HTTPS | Not configured |
| Production rollback procedure | Not implemented |

### Deployment Readiness

CaterFlow has a functional local development and testing
foundation, but it is not yet production-deployable.

The next deployment milestone should focus on selecting
a cost-effective hosting architecture, defining production
configuration, and establishing a reproducible staging
environment before the first production release.

## 22. Final Principles

The CaterFlow deployment strategy must ensure that:

1. Local development remains simple and reproducible.
2. Staging provides meaningful production validation.
3. Production infrastructure is secure and reliable.
4. Application instances do not own persistent business data.
5. Database changes are controlled and tested.
6. Customer data and files can be recovered.
7. Deployments are traceable and repeatable.
8. Infrastructure can scale without requiring architectural redesign.
9. Operational complexity remains proportional to the product's maturity.

This document establishes the deployment baseline for CaterFlow. Provider-specific implementation details will be defined when the infrastructure decisions are finalized.