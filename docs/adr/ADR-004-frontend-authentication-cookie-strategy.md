# ADR-004: Frontend Authentication Cookie Strategy

- **Status:** Accepted
- **Date:** 2026-12-04
- **Decision Owners:** Project maintainers

## 1. Context

CaterFlow uses a Next.js frontend and a FastAPI backend.

The frontend communicates with the backend through Next.js Route Handlers, which act as a Backend-for-Frontend (BFF).

The authentication system issues short-lived JWT access tokens and rotating refresh tokens. These credentials must be stored and transmitted securely by the browser.

The frontend must support:

- Tenant authentication.
- Platform authentication.
- Multiple tenant memberships.
- Tenant selection and switching.
- Automatic access token renewal.
- Session expiration handling.
- Secure logout.
- Separation between browser-facing and backend-facing authentication operations.

The main architectural concern is preventing authentication credentials from being exposed to client-side JavaScript while preserving a practical browser authentication experience.

## 2. Decision Drivers

The main factors behind this decision are:

- Protection against token theft through XSS.
- Avoiding JavaScript-accessible persistent authentication credentials.
- Secure browser-to-frontend communication.
- Separation between frontend and backend authentication responsibilities.
- Compatibility with Next.js Route Handlers.
- Support for tenant and platform authentication contexts.
- Automatic token refresh.
- Controlled session expiration and logout.
- Appropriate cookie security attributes.
- Maintainability and straightforward frontend integration.

## 3. Considered Options

### Option A — HttpOnly Cookies Managed by the Next.js BFF

Authentication tokens are stored in cookies configured by server-side Next.js Route Handlers.

The browser sends cookies automatically to the frontend application. The BFF reads the credentials server-side and forwards the access token to FastAPI through the Authorization header.

Advantages:

- Tokens are inaccessible to browser JavaScript.
- Refresh tokens remain server-side from the frontend application's perspective.
- The backend does not need to expose tokens directly to client-side code.
- Cookie security attributes can be configured centrally.
- The BFF provides a controlled boundary between browser and backend.
- Token renewal can be implemented without exposing refresh credentials.

Disadvantages:

- Requires additional frontend server-side logic.
- Cookie-based authentication requires CSRF considerations.
- The BFF introduces an additional network hop.
- Cookie paths and expiration policies must remain consistent across authentication operations.

### Option B — Browser Storage Using localStorage or sessionStorage

The frontend stores access and refresh tokens in browser-accessible storage.

Advantages:

- Simple implementation.
- Direct access to tokens from frontend JavaScript.
- Straightforward integration with API clients.

Disadvantages:

- Tokens are accessible to JavaScript.
- An XSS vulnerability can expose persistent authentication credentials.
- Refresh tokens become more difficult to protect.
- Session handling and credential lifecycle become frontend responsibilities.

### Option C — In-Memory Access Tokens with HttpOnly Refresh Cookies

The access token is kept in application memory while the refresh token is stored in an HttpOnly cookie.

Advantages:

- Access tokens are not persistently stored in browser storage.
- Refresh credentials remain inaccessible to JavaScript.
- Reduced exposure of persistent authentication credentials.

Disadvantages:

- Access tokens must be restored after page reloads.
- Additional session initialization logic is required.
- Authentication state management becomes more complex.

## 4. Decision

CaterFlow adopts **HttpOnly cookies managed by Next.js Route Handlers**, with the Next.js application acting as the BFF between the browser and FastAPI.

Authentication credentials are not exposed through frontend API responses.

The browser communicates with the Next.js application, while the BFF handles authentication credentials and forwards authorized requests to the backend.

### 4.1 Authentication Cookies

The current implementation defines four authentication-related cookies:

| Cookie | Purpose | Path |
|---|---|---|
| `caterflow_access` | JWT access token | `/` |
| `caterflow_refresh` | Refresh token | `/api/auth` |
| `caterflow_session_type` | Identifies tenant or platform session | `/` |
| `caterflow_tenant_selection` | Temporary tenant selection credential | `/` |

All cookies are configured with:

- `HttpOnly: true`
- `SameSite: Lax`
- `Secure: true` in production.
- Explicit expiration or maximum age.
- Restricted paths where appropriate.

The `Secure` attribute is disabled in local development to support HTTP development environments.

### 4.2 Cookie Lifetimes

The current frontend configuration uses:

| Cookie | Maximum Age |
|---|---|
| Access token | 15 minutes |
| Refresh token | 30 days |
| Session type | 30 days |
| Tenant selection token | 5 minutes |

The cookie lifetimes must remain consistent with the corresponding backend token expiration policies.

The frontend must not extend the validity of a credential beyond the backend's actual token expiration.

### 4.3 HttpOnly Protection

Authentication cookies must remain inaccessible to browser JavaScript.

The frontend must not retrieve authentication credentials through:

- `document.cookie`.
- Client-side local storage.
- Client-side session storage.
- React application state.
- JavaScript-accessible persistent storage.

The Next.js server reads the cookies through the server-side cookie API and uses them when communicating with FastAPI.

This reduces the risk of direct credential extraction through client-side JavaScript.

HttpOnly cookies do not eliminate XSS risks. Malicious scripts may still perform authenticated actions within the browser session.

### 4.4 Backend-for-Frontend Architecture

The browser must communicate with the Next.js BFF rather than directly accessing protected FastAPI endpoints.

The current frontend API client uses:

`/api/backend/{path}`

The BFF:

1. Validates the HTTP method.
2. Validates the requested path.
3. Reads the access token from the server-side cookie store.
4. Reads the session context.
5. Checks compatibility between the session type and requested API area.
6. Builds the backend API URL.
7. Forwards the access token through the `Authorization: Bearer` header.
8. Forwards the request body and supported headers.
9. Returns the backend response to the browser.

The BFF must not expose the access token or refresh token in its response payload.

### 4.5 Tenant and Platform Session Separation

The `caterflow_session_type` cookie identifies the current authentication context.

Supported values:

- `tenant`
- `platform`

The BFF uses this value to prevent requests from being forwarded through an incompatible session context.

Platform routes are explicitly identified and require a platform session.

Other tenant application routes require a tenant session.

The backend remains responsible for authoritative authentication and authorization checks.

The cookie value is a routing and context indicator, not an independent authorization mechanism.

### 4.6 Automatic Access Token Renewal

The frontend API client handles expired access tokens automatically.

When a protected API request receives an HTTP `401` response:

1. The frontend calls `POST /api/auth/refresh`.
2. The browser sends the refresh cookie to the Next.js route.
3. The server reads the refresh token.
4. The BFF sends the refresh token to FastAPI.
5. The backend validates and rotates the refresh token.
6. The BFF updates the authentication cookies.
7. The frontend retries the original API request once.

The original request must not be retried indefinitely.

If renewal fails, the request returns an authentication error and the session must be treated as expired.

### 4.7 Concurrent Refresh Protection

The frontend API client uses a shared refresh promise.

When multiple requests receive `401` responses simultaneously, they reuse the same refresh operation instead of independently attempting token rotation.

This avoids unnecessary concurrent refresh requests and reduces the possibility of refresh token reuse caused by simultaneous frontend operations.

After the shared refresh operation succeeds, the original requests can be retried.

### 4.8 Tenant Selection Cookie

When a user has multiple available tenant memberships, the backend issues a temporary tenant selection token.

The BFF stores it in:

`caterflow_tenant_selection`

The cookie:

- Is HttpOnly.
- Uses SameSite=Lax.
- Uses Secure in production.
- Has a maximum age of five minutes.
- Uses the root path.

The token is submitted to the backend through the server-side tenant selection operation.

After successful tenant selection, the BFF clears the temporary selection cookie and establishes the tenant session cookies.

The selection token must not be used as a normal access token.

### 4.9 Tenant Switching

Tenant switching is handled through a dedicated Next.js route.

The BFF:

1. Validates the request origin.
2. Validates the requested tenant identifier.
3. Reads the current access token and session type.
4. Requires an existing tenant session.
5. Sends the request to the backend.
6. Receives the new tenant authentication credentials.
7. Updates the authentication cookies.

The backend validates the user's membership and authorization for the requested tenant.

A frontend tenant identifier must never be treated as proof of tenant access.

### 4.10 Logout

Logout is handled by a dedicated Next.js Route Handler.

The BFF:

1. Reads the refresh token from the server-side cookie store.
2. Requests backend session revocation when a refresh token is available.
3. Clears the access token cookie.
4. Clears the refresh token cookie.
5. Clears the session type cookie.
6. Clears the tenant selection cookie.

Cookie deletion must use the same paths used when the cookies were originally created.

The frontend must also clear its application authentication state and redirect the user to the appropriate unauthenticated page.

## 5. CSRF and Request Origin Protection

Cookie-based authentication introduces cross-site request forgery considerations because browsers automatically attach cookies to eligible requests.

The current implementation uses:

- `SameSite=Lax` on authentication cookies.
- Origin validation for unsafe HTTP methods handled by the BFF proxy.
- Origin validation in the tenant switching operation.
- Server-side request validation.

The BFF rejects state-changing proxy requests when the `Origin` header is missing or does not match the request origin.

However, these controls do not yet constitute a complete centralized CSRF protection strategy for every authentication endpoint.

Production hardening must evaluate:

- Consistent Origin and Referer validation.
- CSRF token requirements where appropriate.
- Protection of login, logout, refresh and tenant selection operations.
- Cross-origin deployment requirements.
- Cookie domain and path configuration.
- HTTPS enforcement.

SameSite=Lax is a defense-in-depth measure, not a complete replacement for CSRF protection.

## 6. Consequences

### Positive Consequences

- Authentication tokens are not exposed to browser JavaScript.
- Refresh credentials remain protected by HttpOnly cookies.
- Backend authentication credentials are managed centrally by the BFF.
- Tenant and platform contexts remain distinct.
- Token renewal is integrated into the frontend API client.
- Concurrent refresh attempts are coordinated.
- Cookie expiration and security attributes are configured centrally.
- The browser does not need to manage JWT signing or refresh token rotation.

### Negative Consequences

- Next.js Route Handlers must handle authentication operations.
- The BFF adds an additional request-processing layer.
- Cookie configuration must remain consistent across login, refresh, switching and logout.
- Cookie-based authentication requires explicit CSRF protection.
- Frontend and backend deployment arrangements affect cookie and origin behavior.

### Security Trade-offs

HttpOnly cookies reduce direct access to authentication credentials from JavaScript.

However, they do not prevent malicious scripts from issuing authenticated requests from an already compromised page.

The architecture therefore requires complementary controls, including:

- Input validation.
- Output encoding.
- Appropriate Content Security Policy.
- Dependency security.
- CSRF protection.
- Secure production transport.
- Backend authorization.

## 7. Implementation Notes

### 7.1 Current Frontend Components

| Component | Responsibility |
|---|---|
| `frontend/src/lib/server/auth.ts` | Server-side authentication, cookie management and backend communication |
| `frontend/src/lib/api/client.ts` | Frontend API requests and automatic refresh handling |
| `frontend/src/app/api/backend/[...path]/route.ts` | BFF proxy for backend API requests |
| `frontend/src/app/api/auth/login/route.ts` | Tenant login |
| `frontend/src/app/api/auth/platform/login/route.ts` | Platform login |
| `frontend/src/app/api/auth/refresh/route.ts` | Refresh token renewal |
| `frontend/src/app/api/auth/logout/route.ts` | Logout and cookie clearing |
| `frontend/src/app/api/auth/select-tenant/route.ts` | Tenant selection |
| `frontend/src/app/api/auth/switch-tenant/route.ts` | Tenant switching |

### 7.2 Frontend API Requests

The shared API client uses:

`credentials: "same-origin"`

Protected requests are sent through the Next.js BFF.

The client is responsible for:

- Normalizing API paths.
- Setting request headers.
- Handling JSON and multipart requests.
- Parsing API errors.
- Triggering refresh after an unauthorized response.
- Retrying the original request once after successful renewal.

The client must never attach raw refresh tokens to normal API requests.

### 7.3 Cookie Configuration

Cookie configuration is centralized in:

`frontend/src/lib/server/auth.ts`

The implementation uses a shared cookie security configuration:

- HttpOnly enabled.
- SameSite=Lax.
- Secure enabled in production.

Cookie paths and maximum ages are configured individually according to their responsibilities.

Changes to cookie names, paths or lifetimes must be coordinated with login, refresh, logout and tenant selection operations.

### 7.4 Testing Requirements

Automated tests should verify:

- Authentication cookies are created correctly.
- Authentication cookies use HttpOnly.
- Secure is enabled in production.
- SameSite is configured correctly.
- Cookie paths match their intended endpoints.
- Cookie expiration matches token policies.
- Login does not expose authentication tokens in response bodies.
- Platform and tenant sessions remain separated.
- BFF requests forward access tokens server-side.
- BFF requests reject missing access tokens.
- BFF rejects incompatible session contexts.
- Refresh updates the authentication cookies.
- Failed refresh clears invalid session cookies.
- Concurrent unauthorized requests share the refresh operation.
- Original requests are retried only once.
- Tenant selection cookies are single-purpose and short-lived.
- Tenant switching validates request origin.
- Logout clears all authentication cookies.
- Cookie deletion uses the original cookie paths.
- State-changing BFF requests reject invalid origins.

## 8. Production Considerations

Before production deployment, the following controls must be reviewed:

- HTTPS enforcement.
- Secure cookie behavior behind reverse proxies.
- Cookie domain configuration.
- Cross-origin request requirements.
- Complete CSRF protection strategy.
- Content Security Policy.
- Security headers.
- Session expiration and renewal behavior.
- Logging of authentication failures without exposing credentials.
- Production environment configuration.

Development defaults must never be assumed to be appropriate for production.

The BFF must not become an alternative authorization boundary. FastAPI remains responsible for validating credentials, tenant membership, platform privileges and resource permissions.

## 9. Related Documentation

- `docs/architecture/AUTHENTICATION.md`
- `docs/architecture/SECURITY.md`
- `docs/architecture/ARCHITECTURE.md`
- `docs/adr/ADR-003-jwt-authentication-and-refresh-tokens.md`

## 10. References

- [Next.js Documentation — Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [Next.js Documentation — Cookies](https://nextjs.org/docs/app/api-reference/functions/cookies)
- [MDN — Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie)
- [OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP — Cross-Site Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

---

**Decision Summary:** CaterFlow uses HttpOnly cookies managed by Next.js Route Handlers. The Next.js BFF reads authentication credentials server-side and forwards access tokens to FastAPI. Refresh tokens remain inaccessible to browser JavaScript, and automatic session renewal is coordinated through the shared frontend API client. Tenant and platform authentication contexts remain separate.