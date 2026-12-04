# ADR-003: JWT Authentication and Refresh Token Strategy

- **Status:** Accepted
- **Date:** 2026-12-04
- **Decision Owners:** Project maintainers

## 1. Context

CaterFlow is a multi-tenant SaaS platform where users authenticate with a global identity and may access multiple catering companies through separate tenant memberships.

The authentication architecture must support:

- Secure user authentication.
- Short-lived API access credentials.
- Persistent sessions without requiring repeated password entry.
- Refresh token rotation and revocation.
- Separate tenant and platform authentication contexts.
- Tenant selection for users associated with multiple companies.
- Account and tenant lifecycle validation.
- Protection against refresh token theft and reuse.

The system must also support a browser-based frontend communicating with the FastAPI backend through a separate Backend-for-Frontend layer.

A session strategy must preserve the distinction between authentication, tenant membership and authorization.

## 2. Decision Drivers

The main factors behind this decision are:

- Security of authentication credentials.
- Limited lifetime of exposed access credentials.
- Refresh token rotation and compromise detection.
- Server-side session revocation.
- Compatibility with FastAPI and the current frontend architecture.
- Support for multiple tenant memberships.
- Separation between platform and tenant access.
- Straightforward local development and automated testing.
- Minimal exposure of sensitive authentication information.
- Maintainability and operational simplicity.

## 3. Considered Options

### Option A — JWT Access Tokens with Persisted Rotating Refresh Tokens

Short-lived JWT access tokens are issued for API authentication. Random refresh tokens are persisted as cryptographic hashes and rotated whenever used.

Advantages:

- Stateless access token validation.
- Short-lived API credentials.
- Server-side refresh session management.
- Refresh token revocation.
- Reuse detection through token family tracking.
- Support for tenant and platform authentication contexts.

Disadvantages:

- Additional database operations for refresh and revocation.
- Access tokens remain valid until expiration unless additional revocation checks are implemented.
- Rotation requires careful transaction and concurrency handling.
- Token family management introduces additional persistence complexity.

### Option B — Long-Lived JWT Tokens Without Persisted Refresh Sessions

A single long-lived JWT is issued and used throughout the session.

Advantages:

- Simpler implementation.
- No refresh token persistence.
- Fewer database operations.

Disadvantages:

- Greater exposure if a token is compromised.
- Difficult server-side revocation.
- Longer window for unauthorized access.
- Less control over individual sessions.

### Option C — Server-Side Opaque Session Tokens

Clients receive random opaque credentials, while the backend validates each session against persistent server-side records.

Advantages:

- Centralized session control.
- Straightforward revocation.
- No JWT claim management.
- Session state remains server-controlled.

Disadvantages:

- Database or cache lookups are required for authenticated requests.
- Additional infrastructure may be required for high-volume session validation.
- Less convenient for independently validating signed access credentials.

## 4. Decision

CaterFlow adopts **JWT access tokens combined with persisted, rotating refresh tokens**.

The backend is responsible for issuing, validating, rotating and revoking authentication credentials.

### 4.1 Access Tokens

Access tokens are signed JWTs.

The current implementation uses:

- Default algorithm: `HS256`.
- Configurable signing algorithm.
- Configurable signing secret.
- Default lifetime: 15 minutes.
- Required claims: `sub`, `type`, `iat` and `exp`.

Additional claims:

| Claim | Purpose |
|---|---|
| `sub` | Global user identifier |
| `type` | Identifies the token as an access token |
| `iat` | Token issuance timestamp |
| `exp` | Token expiration timestamp |
| `tenant_id` | Active tenant identifier for tenant sessions |
| `sid` | Refresh token family/session identifier |

The `tenant_id` claim is omitted for platform sessions.

The `sid` claim associates an access token with its refresh token family.

The backend validates the signature, expiration and required claims before accepting an access token.

The implementation does not currently require `iss`, `aud` or `jti` claims for access tokens. Their adoption may be evaluated as part of future authentication hardening.

### 4.2 Refresh Tokens

Refresh tokens are generated using cryptographically secure random values.

The current implementation uses:

- Random token generation through Python's `secrets` module.
- A 64-byte URL-safe random token.
- SHA-256 hashing before persistence.
- Default lifetime of 30 days.
- Token family identifiers.
- Revocation timestamps.
- Replacement token references.

The original refresh token is returned to the client but is never stored in plaintext in the database.

The database model is `RefreshToken`, defined in:

`backend/app/models/refresh_token.py`

### 4.3 Refresh Token Rotation

Every successful refresh operation must rotate the refresh token.

The process is:

1. Hash the presented refresh token.
2. Retrieve and lock the corresponding database record.
3. Validate that the token exists and has not expired.
4. Validate that the token has not been revoked.
5. Validate the associated global user.
6. Validate the associated tenant or platform access context.
7. Generate a replacement refresh token.
8. Persist the replacement token hash in the same family.
9. Revoke the previous token.
10. Record the replacement token relationship.
11. Issue a new access token.
12. Commit the operation.

The previous refresh token must no longer be usable after successful rotation.

### 4.4 Refresh Token Reuse Detection

If a previously rotated refresh token is presented again, the backend treats the event as a potential credential compromise.

The current implementation revokes all active tokens belonging to the affected token family.

This prevents the continued use of the compromised session family.

A revoked token that was not replaced is rejected as an invalid refresh token.

### 4.5 Session and Token Family Management

Each authentication session is represented by a refresh token family.

The family identifier is included in the access token through the `sid` claim.

Revocation operates on the complete family rather than only the presented refresh token.

This supports:

- Logout.
- Refresh token rotation.
- Refresh token reuse response.
- Tenant switching.
- Session revocation.

The current implementation does not provide a complete user-facing session management interface.

### 4.6 Tenant and Platform Authentication Contexts

CaterFlow maintains separate authentication contexts.

Tenant sessions include a tenant identifier and require a valid user membership and active tenant.

Platform sessions do not include a tenant identifier and require an active Platform Administrator privilege.

A platform access token must not grant implicit access to tenant business data.

Refresh operations revalidate the associated user and the relevant tenant membership or Platform Administrator privilege.

### 4.7 Tenant Selection Tokens

When a user has multiple available tenant memberships, CaterFlow uses a separate short-lived token for tenant selection.

The current implementation uses:

- Token type: `tenant_selection`.
- Default lifetime: 5 minutes.
- A unique `jti` identifier.
- A persisted token record.
- Single-use consumption.

The token is not an access token and must not authorize normal tenant API operations.

After validating the selected tenant and consuming the selection token, the backend establishes the corresponding tenant authentication session.

## 5. Consequences

### Positive Consequences

- Access credentials have a limited lifetime.
- Refresh tokens can be revoked server-side.
- Token reuse can trigger session-family revocation.
- Raw refresh credentials are not persisted.
- Tenant and platform authentication contexts remain separate.
- Multiple tenant memberships are supported without separate global credentials.
- Authentication lifecycle operations remain centralized in the backend.

### Negative Consequences

- Refresh operations require database access.
- Token rotation requires transactional consistency.
- Token reuse detection introduces additional security logic.
- Access tokens cannot be immediately invalidated solely by revoking their refresh token family.
- Signing secret management remains an operational responsibility.

### Technical Trade-offs

The architecture combines stateless access token validation with stateful refresh session management.

This avoids requiring a database lookup for every access token solely to validate the token itself, while preserving server-side control over session renewal.

However, access token revocation is not immediate by default.

When a refresh family is revoked, previously issued access tokens may remain usable until their expiration unless the protected operation performs an additional session-state check.

The default 15-minute access token lifetime limits this exposure window.

Sensitive operations may require additional authorization or session validation.

### Future Limitations

The current implementation does not provide:

- Access token denylisting.
- User-facing session management.
- Configurable per-device session policies.
- Multi-factor authentication.
- Single sign-on.
- Automated signing key rotation.
- Asymmetric JWT signing.

These capabilities may be evaluated as security and operational requirements evolve.

## 6. Implementation Notes

### 6.1 Current Backend Components

| Component | Responsibility |
|---|---|
| `app/core/security.py` | Password hashing and JWT creation/validation |
| `app/services/auth.py` | User authentication, tenant selection and login context |
| `app/services/refresh_tokens.py` | Refresh token generation, rotation, revocation and reuse detection |
| `app/models/refresh_token.py` | Persisted refresh token records |
| `app/models/tenant_selection_token.py` | Tenant selection token persistence |
| `app/core/config.py` | Authentication configuration |

### 6.2 Password Hashing

Passwords are hashed using `pwdlib` with `PasswordHash.recommended()`.

The current implementation uses Argon2id through the recommended password hashing configuration.

Password hashing and JWT signing are separate security concerns and must remain independently configured.

### 6.3 Configuration

The current authentication settings include:

| Setting | Default |
|---|---|
| `jwt_algorithm` | `HS256` |
| `access_token_expire_minutes` | `15` |
| `refresh_token_expire_days` | `30` |
| `tenant_selection_token_expire_minutes` | `5` |

The JWT signing secret must be supplied through environment configuration and must never be committed to source control.

Production deployments must use a strong, independently generated secret and secure configuration management.

### 6.4 API Operations

The authentication API includes:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/platform/login`
- `GET /api/v1/auth/platform/me`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`

Additional tenant selection and tenant switching operations are implemented as part of the authentication workflow.

### 6.5 Testing Requirements

Automated tests must verify:

- Access token creation and validation.
- Rejection of expired or invalid JWTs.
- Rejection of incorrect token types.
- Refresh token hashing and persistence.
- Successful refresh token rotation.
- Rejection of expired refresh tokens.
- Rejection of revoked refresh tokens.
- Detection of refresh token reuse.
- Revocation of the affected token family.
- User deactivation handling.
- Tenant suspension handling.
- Membership removal handling.
- Platform Administrator revocation handling.
- Tenant selection token expiration and single-use behavior.
- Separation of tenant and platform authentication contexts.

### 6.6 Related Documentation

The following documentation must remain consistent with this decision:

- `docs/architecture/AUTHENTICATION.md`
- `docs/architecture/SECURITY.md`
- `docs/architecture/MULTI_TENANCY.md`
- `docs/architecture/ARCHITECTURE.md`

Frontend token transport and cookie configuration are documented separately.

## 7. References

- [Authentication and Authorization Architecture](../architecture/AUTHENTICATION.md)
- [Security Architecture](../architecture/SECURITY.md)
- [Multi-Tenancy Architecture](../architecture/MULTI_TENANCY.md)
- [System Architecture](../architecture/ARCHITECTURE.md)

---

**Decision Summary:** CaterFlow uses short-lived signed JWT access tokens and persisted rotating refresh tokens. Refresh credentials are stored as SHA-256 hashes, grouped into token families and revoked when reuse is detected. Tenant and platform authentication contexts remain separate.