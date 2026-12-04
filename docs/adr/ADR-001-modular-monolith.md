# ADR-001: Modular Monolith Architecture

- **Status:** Accepted
- **Date:** 2026-12-04
- **Decision Owners:** Project maintainers

## 1. Context

CaterFlow is a multi-tenant SaaS platform for catering and event management.

The application must support multiple business domains, including identity and access management, tenant administration, clients, catalog, menus, quotations, events, workforce, payments, expenses and financial reporting.

The system must remain maintainable as these domains evolve, while preserving consistent business rules, tenant isolation and transactional integrity.

The project also needs to keep infrastructure and operational complexity manageable during MVP development and initial customer validation.

A distributed microservices architecture would introduce additional infrastructure, deployment, communication and observability requirements that are not justified by the current product stage.

The current backend is implemented as a single FastAPI application with shared infrastructure and clearly separated application responsibilities.

## 2. Decision Drivers

The main factors behind this architecture are:

- Maintainability as business domains grow.
- Clear separation of responsibilities.
- Reliable tenant isolation.
- Consistent business rules across application modules.
- Transactional integrity for operations involving multiple records.
- Automated testing and straightforward local development.
- Lower infrastructure and operational complexity.
- Ability to evolve individual modules without requiring distributed services.
- Flexibility to extract services later if actual product requirements justify it.

## 3. Considered Options

The following architectural approaches represent the relevant alternatives for CaterFlow.

### Option A — Modular Monolith

A single backend application organized into business modules and shared infrastructure.

Advantages:

- Simple deployment and development workflow.
- Direct function calls between application layers.
- Straightforward database transactions.
- Shared authentication and authorization infrastructure.
- Clear internal organization without distributed-system overhead.
- Easier integration testing during MVP development.

Disadvantages:

- Requires discipline to preserve module boundaries.
- Modules share the same application runtime and deployment lifecycle.
- Poorly controlled dependencies can create unnecessary coupling.

### Option B — Microservices Architecture

Separate independently deployable services organized around business capabilities.

Advantages:

- Independent deployment and scaling.
- Stronger runtime isolation between services.
- Potentially independent technology choices.

Disadvantages:

- Distributed communication and failure handling.
- More complex deployment and infrastructure.
- Additional observability and operational requirements.
- More difficult cross-service transactions.
- Higher development and maintenance costs for the current project stage.

### Option C — Traditional Monolith Without Explicit Module Boundaries

A single application where business logic and persistence are organized without deliberate domain-oriented boundaries.

Advantages:

- Initially simple structure.
- Minimal architectural overhead.

Disadvantages:

- Higher risk of coupling between business capabilities.
- Harder maintenance as the codebase grows.
- Less explicit ownership of business responsibilities.
- More difficult future extraction of independent capabilities.

## 4. Decision

CaterFlow adopts a **Modular Monolith Architecture** for the backend.

The backend runs as a single FastAPI application and organizes its responsibilities into shared technical layers.

The current structure under `backend/app/` includes:

- `api/`: HTTP routers and API versioning.
- `core/`: application configuration and shared security functionality.
- `db/`: database engine, session management and tenant-aware persistence infrastructure.
- `dependencies/`: reusable FastAPI dependencies.
- `middleware/`: request-processing middleware.
- `models/`: SQLAlchemy persistence models.
- `repositories/`: database queries and persistence operations.
- `schemas/`: Pydantic request and response contracts.
- `services/`: business rules, application workflows and orchestration.
- `main.py`: FastAPI application initialization.

Business logic must remain in service functions rather than HTTP routers.

Repositories are responsible for controlled persistence operations. Services coordinate business workflows and own transaction boundaries.

Shared infrastructure, including authentication, authorization, database access and tenant context resolution, must be reused instead of independently reimplemented by each business capability.

The architecture does not require each business module to have a separate deployment, database or runtime.

Microservices are not part of the current MVP architecture.

## 5. Consequences

### Positive Consequences

- The application can evolve without introducing distributed infrastructure prematurely.
- Business responsibilities remain organized and easier to locate.
- Database transactions can cover operations involving multiple business entities.
- Tenant isolation and authorization can be enforced through shared backend infrastructure.
- Local development and automated testing remain relatively straightforward.
- The architecture leaves room for future service extraction when justified.

### Negative Consequences

- All backend modules share the same application deployment lifecycle.
- A failure or resource-intensive operation can affect the shared application process.
- Internal module boundaries depend on code organization and development discipline.
- Independent scaling of individual business capabilities is not available by default.

### Technical Trade-offs

The project prioritizes simplicity, consistency and maintainability over independent service deployment.

Modules may share models, repositories and infrastructure when their responsibilities require it, but dependencies should remain explicit and controlled.

A modular monolith does not mean unrestricted cross-module access or placing all business logic in a single service layer.

### Future Limitations

If a business capability develops significantly different scaling, availability, processing or integration requirements, its extraction into an independent service may be evaluated.

Such a change requires a new architectural decision and must not be introduced solely for theoretical scalability.

## 6. Implementation Notes

The following implementation principles apply:

1. Keep HTTP routers thin and focused on request handling.
2. Place business rules and workflow orchestration in services.
3. Keep database queries and persistence operations in repositories.
4. Use Pydantic schemas as API contracts.
5. Keep SQLAlchemy models responsible for persistence mapping and relational constraints.
6. Centralize database session and tenant-aware access infrastructure.
7. Preserve transaction boundaries at the service/use-case level.
8. Avoid circular dependencies between application layers.
9. Keep imports at module level and avoid hidden dependencies.
10. Introduce new infrastructure only when justified by product requirements or operational evidence.

The frontend is a separate Next.js application and communicates with the backend through the documented API, using Next.js Route Handlers as a Backend-for-Frontend (BFF) layer.

The frontend separation does not change the backend's modular monolith decision.

Related implementation guidance is maintained in:

- `docs/architecture/ARCHITECTURE.md`
- `docs/development/DEVELOPMENT_GUIDELINES.md`
- `docs/development/TESTING.md`

## 7. References

- [Architecture Overview](../architecture/ARCHITECTURE.md)
- [Development Guidelines](../development/DEVELOPMENT_GUIDELINES.md)
- [Testing Strategy](../development/TESTING.md)
- [Roadmap](../development/ROADMAP.md)

---

**Decision Summary:** CaterFlow uses a single FastAPI backend organized as a modular monolith. Business capabilities remain logically separated within one application, with shared infrastructure and controlled dependencies. Microservices are deferred until concrete requirements justify their additional complexity.