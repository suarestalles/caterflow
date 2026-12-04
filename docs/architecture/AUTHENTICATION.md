# Authentication and Authorization Architecture

**Project:** CaterFlow  
**Document version:** 0.2
**Status:** Implementation-aligned specification
**Last updated:** December 4, 2026

---

## 1. Purpose

This document defines the authentication and authorization architecture for CaterFlow.

Its purpose is to establish how users authenticate, how sessions are managed, how access is granted, and how permissions are enforced throughout the application.

Authentication and authorization must be implemented as security-critical platform capabilities.

The backend is the authoritative source for identity validation and access control. Frontend restrictions are useful for user experience but must never be considered security boundaries.

## 2. Authentication and Authorization

CaterFlow must distinguish between two concepts.

### 2.1 Authentication

Authentication verifies the identity of a user.

It answers:

- Who is accessing the platform?
- Are their credentials valid?
- Is their account active?
- Is the current session valid?

### 2.2 Authorization

Authorization determines what an authenticated user is allowed to do.

It answers:

- Which tenant can the user access?
- What role does the user have within that tenant?
- Which resources can they access?
- Which operations can they perform?

A successfully authenticated user must not automatically receive access to every tenant or resource.

Authorization must be evaluated independently for each protected operation.


## 3. Authentication Strategy

CaterFlow uses email-and-password authentication with JWT-based access tokens and persisted refresh-token management.

User identity is global to the platform. A user has one account and one password, which can be used to access every tenant for which the user has a membership.

The authentication architecture separates two access contexts:

- Tenant authentication: for users accessing a catering company's operational application.
- Platform authentication: for administrators managing the CaterFlow SaaS platform itself.

These contexts are independent. Platform administration does not automatically grant access to tenant business data.

The current implementation supports separate tenant and platform authentication contexts through dedicated backend endpoints and session validation dependencies.

Tenant authentication establishes a tenant-specific session. Platform authentication establishes a platform session without a tenant context.

Access tokens are validated against the corresponding context, and refresh-token sessions are persisted in the database.

### 3.1 Core Components

The authentication system includes:

- Global user accounts.
- Password hashing using Argon2id.
- Tenant memberships.
- Platform administrator records.
- JWT access tokens.
- Persisted refresh tokens.
- Refresh token rotation and reuse detection.
- Tenant selection tokens.
- Tenant and platform session validation.
- Tenant-scoped role-based access control.
- Permission-based authorization.
- Account activation and deactivation.
- Tenant activation and suspension.
- Password change workflow.
- Password recovery, email verification, user invitations, and multi-factor authentication remain future capabilities.

### 3.2 Authentication Contexts

Tenant authentication and platform authentication use separate login operations.

Tenant authentication:
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/select-tenant`
- `POST /api/v1/auth/switch-tenant`
- `GET /api/v1/auth/me`

- Requires email, password, and tenant identifier.
- Validates the user's global account.
- Validates the selected tenant and membership.
- Resolves tenant-specific authorization context.

Platform authentication:
- `POST /api/v1/auth/platform/login`
- `POST /api/v1/auth/platform/login`
- `GET /api/v1/auth/platform/me`

- Requires email and password.
- Validates the user's global account.
- Requires an active Platform Administrator record.
- Does not require a tenant membership.

The backend exposes the corresponding session and lifecycle operations:

- `GET /api/v1/auth/platform/me`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`

Platform and tenant protected endpoints must validate the appropriate authentication context. A token or session from one context must not be accepted as authorization for the other context.



### 4.3 Global User Identity

A User represents a global platform identity, independent of any specific tenant.

The same user account can belong to multiple tenants through separate Membership records.

The user has one global email address and one global password. Tenant memberships do not create separate credentials.

Global user attributes and account status are managed independently of tenant-specific roles and permissions.

### 4.4 Platform Administrator

Platform administration is represented separately from tenant membership.

A Platform Administrator record associates a global User with platform-level administrative privileges.

The current implementation uses a revocation timestamp (`revoked_at`) to determine whether the Platform Administrator privilege is active.

Important rules:

- A Platform Administrator does not automatically receive access to any tenant.
- A Platform Administrator may have memberships in one or more tenants.
- A Platform Administrator may exist without any tenant memberships.
- Platform Administrator privileges and tenant roles are independent.
- Revoking Platform Administrator privileges does not automatically remove tenant memberships.
- Deactivating a global User prevents authentication and access regardless of their Platform Administrator record or memberships.

A user without Platform Administrator privileges must have at least one tenant membership to retain access to CaterFlow.


## 5. Password Security

Passwords must never be stored in plaintext.

The backend must use a dedicated password-hashing algorithm designed for password storage.

Recommended algorithms:

- Argon2id (preferred).
- bcrypt (acceptable alternative when properly configured).

Argon2id is the recommended initial choice.

The implementation must use a maintained library rather than implementing hashing algorithms manually.

### 5.1 Password Requirements

The initial password policy should:

- Require a minimum length of 12 characters.
- Allow long passphrases.
- Support password managers.
- Avoid arbitrary periodic password changes.
- Reject commonly compromised passwords when a suitable validation mechanism is available.
- Never truncate passwords silently.

The backend currently uses the recommended password hashing configuration provided by pwdlib.

The password hashing implementation uses Argon2id. Password verification is performed by the backend, and plaintext passwords are never persisted.

The application also supports a mandatory password-change state through the must_change_password user attribute.

A complete configurable password policy, compromised-password detection, and account recovery workflow remain future security improvements.

### 5.2 Password Storage

Only the password hash and its associated algorithm parameters may be stored.

Passwords must never appear in:

- Application logs.
- Error messages.
- Audit records.
- Analytics events.
- URLs.
- API responses.


## 6. Login Flow

CaterFlow provides separate authentication flows for tenant users and Platform Administrators.

### 6.1 Tenant Login

1. User submits email and password.
2. Backend validates the credentials against the global user account.
3. Backend verifies that the account is active.
4. Backend retrieves the user's available active tenant memberships.
5. Backend verifies that at least one accessible tenant exists.
6. If only one tenant is available, the backend creates a tenant session directly.
7. If multiple tenants are available, the backend issues a short-lived tenant-selection token and returns the available tenants.
8. The user selects a tenant through the frontend.
9. Backend validates the selection token and the user's membership in the selected tenant.
10. Backend creates the tenant-specific session.
11. Backend issues access and refresh tokens.

A user must have a valid membership in the selected tenant.

The tenant selection token is a temporary authentication artifact and is not equivalent to a tenant access token. It is valid only for the tenant-selection operation.

### 6.2 Platform Administrator Login

1. Administrator submits email and password.
2. Backend validates the request.
3. Backend retrieves the global user account.
4. Backend verifies the password hash.
5. Backend checks whether the user account is active.
6. Backend verifies the existence of an active Platform Administrator record.
7. Backend creates a platform-level authenticated session.
8. Backend issues access and refresh tokens.

Platform login does not require tenant membership.

Platform authentication creates a session without a tenant identifier. The platform access token must not contain a tenant context and must be validated through the dedicated platform authentication dependency.

### 6.3 Account and Tenant Restrictions

Authentication must be rejected when:

- The global user account is inactive.
- The supplied credentials are invalid.
- The selected tenant is suspended or otherwise unavailable.
- The user does not have a membership in the selected tenant.
- The user does not have an active Platform Administrator record when attempting platform login.
- The user has no accessible active tenant membership.
- The tenant-selection token is invalid or expired.
- The platform administrator privilege has been revoked.
- The refresh-token session has been revoked or expired.

Invalid credentials must produce a generic authentication error.


## 7. JWT Access Tokens

Access tokens will be used to authenticate API requests.

The backend must validate every access token before processing protected operations.

### 7.1 Token Claims

Access tokens should contain only the information necessary for authentication and authorization context.

Recommended claims:

| Claim | Purpose | Current implementation |
| --- | --- | --- |
| sub | Global user identifier | Implemented |
| type | Token type | Implemented |
| tenant_id | Tenant context | Present only in tenant sessions |
| sid | Refresh-token session family identifier | Implemented |
| iat | Issued-at timestamp | Implemented |
| exp | Expiration timestamp | Implemented |
| iss | Token issuer | Not currently implemented |
| aud | Intended audience | Not currently implemented |
| jti | Unique access-token identifier | Not currently implemented |

Tenant-specific roles and permissions should not be treated as permanently authoritative claims because memberships and permissions may change.

The backend must validate the active tenant membership and required permissions when processing tenant-specific requests.

The current JWT implementation validates the signature, configured signing algorithm, expiration, issued-at timestamp, subject, and token type.

Tenant and platform contexts are distinguished by the presence or absence of tenant_id and are validated through separate backend dependencies.

The session identifier (sid) is checked against the persisted refresh-token family to ensure that revoked sessions cannot continue using protected endpoints.

### 7.2 Token Lifetime

Recommended initial configuration:

| Token | Current configuration |
| Access token | 15 minutes |
| Refresh token | 30 days |
| Tenant selection token | 5 minutes |

These values are currently configured in the application. They should remain configurable through secure settings and must be reviewed before production deployment.

Short-lived access tokens reduce the impact of token exposure.

### 7.3 Token Signing

The application must use a maintained JWT library and a secure signing algorithm.

The selected algorithm and key-management strategy must be documented before production deployment.

The JWT signing algorithm is configured through backend application settings. The signing secret is stored as a protected backend configuration value.

The final production key-management, rotation, and secret-delivery strategy remains to be established.

## 8. Refresh Token Strategy

Refresh tokens allow users to obtain new access tokens without entering their credentials repeatedly.

CaterFlow implements persisted refresh-token rotation.

Refresh tokens are generated using cryptographically secure random values. The database stores a SHA-256 hash of each refresh token rather than its raw value.

Each refresh-token family is associated with a user and, when applicable, a tenant.

Whenever a refresh token is successfully used:

1. The backend validates the token.
2. The associated session is checked.
3. The current refresh token is invalidated.
4. A new access token is issued.
5. A new refresh token is issued.
6. The token family and session information are updated.

### 8.1 Token Reuse Detection

1. Backend hashes the supplied refresh token.
2. Backend retrieves and locks the corresponding database record.
3. Backend validates expiration and revocation state.
4. Backend validates the global user account.
5. Backend validates the associated tenant membership and tenant status, or the Platform Administrator privilege for platform sessions.
6. Backend generates a new refresh token within the same token family.
7. The previous token is revoked and linked to its replacement.
8. A new access token and refresh token are returned.

Reuse of a previously rotated refresh token triggers token-family revocation and a dedicated authentication error.

### 8.2 Refresh Token Storage

Refresh-token hashes are persisted in the refresh_tokens database table.

Raw refresh tokens are returned to the frontend authentication layer and stored in protected HTTP-only cookies. They are not stored in browser localStorage.

## 9. Session Management

Authentication sessions must be represented explicitly in the backend.

A session should contain information such as:

| Field | Description |
|---|---|
| id | Refresh-token record identifier |
| user_id | Associated global user |
| tenant_id | Associated tenant, nullable for platform sessions |
| token_hash | SHA-256 hash of the raw refresh token |
| family_id | Refresh-token family/session identifier |
| expires_at | Token expiration |
| revoked_at | Revocation timestamp |
| replaced_by_token_id | Replacement token reference when rotated |
| created_at | Creation timestamp |

Sensitive information must be handled carefully, especially IP addresses and device metadata.

Retention should follow the platform's security and privacy policies.

The current session model uses refresh-token families to represent authenticated sessions. Access-token validation checks that the associated session family still has an active, unexpired refresh-token record.

### 9.1 Session Revocation

The system must support:

- Logout from the current session.
- Logout from all sessions.
- Revocation of compromised sessions.
- Revocation after password changes when required.
- Revocation after account deactivation.
- Revocation of refresh token families.

Revoked sessions must not be allowed to generate new access tokens.

Short-lived access tokens may remain valid until expiration unless an additional access-token revocation mechanism is implemented.

The system must document this limitation and define how sensitive operations handle recently revoked sessions.

The current implementation supports logout of the refresh-token family and revocation of the family when refresh-token reuse is detected.

A dedicated user-facing session management interface and global logout-from-all-devices workflow remain future capabilities.

## 10. Logout Flow

The current logout endpoint revokes the refresh-token family associated with the supplied refresh token.

The frontend authentication layer then clears the access, refresh, session-type, and tenant-selection cookies.

Repeated logout operations are handled safely when the supplied token is already unknown or revoked.

## 11. Password Recovery

CaterFlow must provide a secure password recovery mechanism.

The flow should:

1. User submits their email address.
2. Backend returns a generic confirmation response.
3. If the account exists, a recovery token is generated.
4. The token is delivered through the configured email provider.
5. User opens the recovery link.
6. Backend validates the token.
7. User submits a new password.
8. Backend hashes and stores the new password.
9. Recovery token is invalidated.
10. Existing sessions are revoked according to the security policy.

Recovery tokens must:

- Be cryptographically random.
- Have a short expiration period.
- Be single-use.
- Be stored securely, preferably as hashes.
- Never appear in application logs.

A recovery link must not disclose sensitive account information.

The current implementation supports authenticated password changes through POST /api/v1/auth/change-password. This operation validates the current password, rejects reuse of the same password, updates the password hash, and clears the must_change_password flag.

This is separate from the future email-based password recovery workflow described below.

## 12. Email Verification

Email verification will help confirm that users control their registered email addresses.

The initial design should support:

- Verification token generation.
- Token expiration.
- Single-use verification.
- Resending verification emails.
- Verification status tracking.

Email verification requirements for account activation and sensitive actions must be finalized before public onboarding.

## 13. Authorization Model (RBAC)

CaterFlow will use Role-Based Access Control (RBAC) within each tenant.

Roles determine which permissions a user receives.

A user may have different roles in different tenants.

### 13.1 Initial Roles

The initial role model should include:

| Role | Description |
|---|---|
| Owner | Primary owner of the company account |
| Administrator | Manages company settings and users |
| Manager | Manages daily business operations |
| Staff | Accesses assigned operational functions |
| Finance | Manages financial operations and reports |
| Viewer | Read-only access to permitted information |

These are initial role definitions, not necessarily immutable system-wide permission sets.

The current application includes protected system roles such as Owner and Assistant, alongside tenant-managed roles. The exact role catalog and permission assignments are determined by the backend bootstrap and authorization configuration.

### 13.2 Permissions

Permissions should represent specific operations rather than relying only on frontend pages.

Examples:

| Permission | Description |
|---|---|
| clients.read | View clients |
| clients.create | Create clients |
| clients.update | Update clients |
| clients.archive | Archive clients |
| clients.restore | Restore archived clients |
| products.read | View products |
| products.create | Create products |
| products.update | Update products |
| menus.read | View menus |
| menus.create | Create menus |
| quotes.read | View quotations |
| quotes.create | Create quotations |
| quotes.update | Update quotations |
| quotes.send | Send quotations |
| events.read | View events |
| events.create | Create events |
| events.update | Update events |
| payments.read | View payments |
| expenses.read | View expenses |
| dashboard.read | Access dashboard |

The permission catalog is implemented through centralized permission codes. Effective permissions are calculated from the roles assigned to a tenant membership.

Backend endpoints enforce permissions through the require_permission dependency. Role names alone are not authorization mechanisms.

The Owner and Assistant roles are protected system roles. Their protection does not mean that their permissions are automatically interchangeable.

### 13.3 Role-Permission Relationship

The database model should support a relationship between:

- Tenant memberships.
- Roles.
- Permissions.

Recommended structure:

```text
users
  |
  | 1:N
  |
tenant_memberships
  |
  | N:1
  |
roles
  |
  | N:M
  |
permissions
```

The exact database implementation will be detailed in `DATABASE.md`.

### 13.4 Role Assignment

Role assignments must be scoped to a tenant.

An administrator must not assign permissions in another tenant.

The system should protect critical ownership operations, including:

- Transferring tenant ownership.
- Removing the last owner.
- Modifying administrator access.
- Deactivating the account responsible for tenant ownership.

Such operations should require additional authorization and audit logging.


## 14. Tenant Membership Authorization

A user can access tenant resources only when a valid membership exists between the user and the selected tenant.

The authorization process validates:

1. User identity.
2. User account status.
3. Tenant status.
4. Tenant membership.
5. Assigned tenant roles.
6. Required permission.
7. Resource ownership.

A user may belong to multiple tenants and may have different roles and permissions in each tenant.

Memberships are tenant-scoped associations. Removing a membership removes that user's association with the corresponding tenant without deleting the global user account or unrelated memberships.

The current Membership model does not use an independent `is_active` flag. Membership removal is handled through the membership lifecycle and association records.

Tenant role assignments are managed within the corresponding tenant authorization context.

Platform Administrators can manage global users and their tenant associations through platform administration endpoints. Tenant administrators remain restricted to their own tenant and the permissions assigned to them.

A Platform Administrator record does not replace a tenant membership and does not grant implicit access to tenant resources.

The current tenant authentication dependency validates the global user, the selected tenant, the active session family, the tenant's active state, and the existence of the corresponding membership.

Memberships do not currently use an independent is_active attribute. Access is determined by the membership association and the active status of the global user and tenant.

Effective permissions are resolved within the tenant context using the assigned membership roles.

## 15. Platform Administration and User Lifecycle

Platform administration is a separate authorization domain from tenant-level RBAC.

The Platform Administrator is responsible for managing the SaaS platform, including tenant accounts and global user identities.

Platform user management is implemented through dedicated platform administration endpoints and a separate frontend interface.

The platform administrator can manage global user records, tenant associations, and Platform Administrator privileges independently of tenant-level roles.

### 15.1 Platform User Management

The platform administration API supports:

- Listing global users.
- Retrieving individual users.
- Creating global user accounts.
- Updating global user identity information.
- Enabling or revoking Platform Administrator privileges.
- Managing tenant memberships.
- Activating global user accounts.
- Deactivating global user accounts.

A user has one global password across all tenant memberships.

The platform user management interface can associate a user with multiple tenants. Invitations and self-service membership acceptance are not part of the current MVP.

### 15.2 Platform Administrator Protection

The backend must prevent:

- Removing the last active Platform Administrator privilege.
- Deactivating the last active Platform Administrator account.
- Revoking the current administrator's own platform access through protected self-management operations.

### 15.3 Global User Deactivation

User deactivation is a global operation.

When a user is deactivated:

- Tenant authentication is blocked.
- Platform authentication is blocked.
- Refresh tokens are revoked.
- Existing tenant memberships are retained.
- Platform Administrator records are not automatically deleted.

Reactivation restores the ability to authenticate, subject to the user's remaining memberships and privileges.

Global user deactivation revokes associated refresh-token sessions. Existing memberships are retained so that reactivation does not require recreating the user's tenant associations.

### 15.4 Tenant Administration

Platform Administrators can create, list, retrieve, update, suspend, and reactivate tenant accounts.

Suspended tenants cannot be used for normal tenant authentication or protected tenant access.

Tenant suspension does not delete tenant data or remove its users and memberships.


## 16. API Security Requirements

All protected API endpoints must enforce authentication and authorization.

The backend must:

- Validate JWT signatures.
- Validate expiration.
- Validate issuer and audience.
- Reject malformed tokens.
- Reject revoked sessions when session validation is required.
- Validate tenant membership.
- Enforce permission checks.
- Prevent unauthorized resource access.
- Avoid exposing sensitive authentication details in errors.
- Validate the token type and authentication context.
- Validate the persisted refresh-token session family for protected requests.
- Reject tenant tokens on platform-only endpoints.
- Reject platform tokens on tenant-only endpoints.
- Validate tenant membership and tenant status for tenant requests.
- Resolve permissions through the tenant authorization context.
- Enforce the mandatory password-change state before allowing normal tenant operations.

Sensitive operations should receive additional authorization checks where appropriate.

## 17. Frontend Authentication Responsibilities

The frontend is responsible for providing a secure and understandable authentication experience.

Expected features:

| Feature | Status |
| --- | --- |
| Tenant login | Implemented |
| Platform login | Implemented |
| Tenant selection during login | Implemented |
| Tenant switching backend flow | Implemented |
| Tenant switching frontend experience | Further UI work required |
| Logout | Implemented |
| Refresh token handling | Implemented |
| Session validation | Implemented |
| Permission-aware navigation | Partially implemented |
| Password change | Implemented |
| Password recovery | Planned |
| Email verification | Planned |
| Session management interface | Planned |

Frontend route protection improves usability but does not replace backend authorization.

The backend must remain secure even if a user modifies frontend code or sends API requests directly.

### 17.1 Token Storage

The current frontend uses Next.js Route Handlers as the authentication boundary between the browser and the FastAPI backend.

Authentication tokens are stored in cookies with the following names:
- caterflow_access
- caterflow_refresh
- caterflow_session_type
- caterflow_tenant_selection
Cookie security configuration currently includes:
- HttpOnly.
- SameSite=Lax.
- Secure enabled in production.
- Restricted cookie paths where applicable.
Access tokens have a 15-minute cookie lifetime. Refresh tokens have a 30-day cookie lifetime. Tenant-selection tokens have a 5-minute cookie lifetime.

The browser does not need to access raw tokens through JavaScript. Next.js server-side authentication utilities communicate with the backend and manage the authentication cookies.

Production deployment must use HTTPS and validate cookie, CORS, origin, and CSRF-related behavior for the final deployment topology.

## 18. Brute Force and Abuse Protection

Authentication endpoints must include abuse protection.

Rate limiting, credential-stuffing protection, and centralized authentication abuse monitoring are not yet established as complete production controls. They remain required before public production exposure.

Recommended controls:

- Rate limiting for login attempts.
- Rate limiting for password recovery.
- Progressive delays for repeated failed attempts.
- Monitoring of suspicious authentication activity.
- Protection against automated credential-stuffing attempts.
- Generic authentication error responses.

Account lockout policies must be designed carefully to avoid allowing attackers to intentionally deny service to legitimate users.

## 19. Audit Logging

Security-relevant authentication events must be recorded.

Examples:

- Successful login.
- Failed login attempts.
- Logout.
- Password change.
- Password recovery.
- Email verification.
- Session revocation.
- Account deactivation.
- Role changes.
- Membership changes.
- Tenant ownership transfer.

Audit records should include relevant identifiers and timestamps without storing passwords, raw tokens, or other authentication secrets.

Audit access must be restricted according to the security model.

Authentication and authorization operations are covered by automated tests and backend validation. However, a complete centralized security audit trail for all authentication events is not yet implemented.

The system must not claim that every successful login, failed login, password change, or session event is already persisted in a dedicated audit log.

## 20. Testing Requirements

Authentication and authorization must have dedicated automated tests.

### 20.1 Authentication Tests

- Valid login succeeds.
- Invalid credentials are rejected.
- Inactive accounts cannot authenticate.
- Expired access tokens are rejected.
- Invalid signatures are rejected.
- Refresh token rotation works correctly.
- Reused refresh tokens trigger the defined security response.
- Revoked sessions cannot refresh.
- Passwords are never returned in API responses.
- Tenant login with one available membership.
- Tenant login requiring tenant selection.
- Tenant selection token validation and expiration.
- Tenant switching between authorized memberships.
- Platform login without tenant membership.
- Platform login rejection without active administrator privilege.
- Access-token rejection after session revocation.
- Refresh-token rotation.
- Refresh-token reuse detection.
- Refresh-token rejection after user deactivation.
- Refresh-token rejection after tenant suspension.
- Password change with current-password validation.
- Mandatory password-change enforcement.

### 20.2 Authorization Tests

- Users without membership cannot access tenant resources.
- Inactive memberships cannot access tenant resources.
- Users cannot execute operations without the required permission.
- Users can have different roles across tenants.
- Tenant administrators cannot manage users in another tenant.
- Ownership restrictions are enforced.
- Direct API requests cannot bypass frontend permission restrictions.
- Platform tokens cannot access tenant-only endpoints.
- Tenant tokens cannot access platform-only endpoints.
- Platform Administrator privileges do not grant implicit tenant access.
- Effective permissions are resolved from assigned tenant roles.

### 20.3 Security Tests

- Login rate limiting works.
- Recovery responses do not reveal account existence.
- Sensitive tokens are not logged.
- Cookie security attributes are configured correctly.
- CSRF protections work when required.
- Session revocation behaves consistently.

## 21. Open Decisions

The following decisions must be finalized before production implementation:

| Decision | Status |
|---|---|
| Global user identity | Implemented |
| Separate tenant and platform authentication | Implemented |
| Tenant selection during login | Implemented |
| Tenant switching backend operation | Implemented |
| Argon2id password hashing | Implemented |
| JWT access tokens | Implemented |
| Persisted refresh tokens | Implemented |
| Refresh token rotation | Implemented |
| Refresh token reuse detection | Implemented |
| HTTP-only authentication cookies | Implemented |
| Access token lifetime | Configured: 15 minutes |
| Refresh token lifetime | Configured: 30 days |
| Tenant-selection token lifetime | Configured: 5 minutes |
| JWT signing algorithm and production key management | Production review required |
| Issuer and audience claims | Future improvement |
| Password recovery | Not implemented |
| Email verification | Not implemented |
| User invitation workflow | Not implemented |
| Rate limiting and abuse monitoring | Production requirement |
| CSRF and deployment security review | Production requirement |
| Multi-factor authentication | Future consideration |
| Session management interface | Future consideration |
| Account deletion and retention behavior | Open |

## 22. Architectural Principles

The following principles are mandatory:

1. Passwords must never be stored in plaintext.
2. Authentication and authorization must remain separate concerns.
3. JWT validation must occur on the backend.
4. Access tokens must have limited lifetimes.
5. Refresh tokens must support rotation and revocation.
6. Tenant membership must be validated for every tenant-specific operation.
7. Permissions must be enforced by the backend.
8. Frontend access restrictions must never be considered sufficient security.
9. Authentication secrets must never be exposed in logs.
10. Critical authentication and authorization events must be auditable.
11. Session and token handling must be designed to minimize the impact of credential theft.
12. Security requirements must be covered by automated tests.
13. Tenant and platform authentication contexts must remain independent.
14. Refresh tokens must be persisted as hashes, rotated, and revocable.
15. Authentication cookies must remain inaccessible to browser JavaScript.
16. Tenant selection must be validated by the backend.
17. Platform Administrator privileges must never imply tenant business-data access.
18. Authentication implementation status must be distinguished from future security hardening requirements.

---

**End of document.**