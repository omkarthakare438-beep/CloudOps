# CloudOps Security Standards

This document defines the security standards and controls for the CloudOps monitoring platform
(SECURITY PHASE 1: AUTHENTICATION AND RBAC). It is a living document maintained alongside the codebase.

## Scope

- Authentication: JWT access tokens + refresh tokens (rotation/revocation)
- Authorization: Role-Based Access Control (RBAC) + resource ownership
- Session and cookie handling
- Input validation and rate limiting
- Secrets management

## Authentication Standards

### JWT Access Tokens
- Algorithm: HS256
- Expiry: 15 minutes (`ACCESS_TOKEN_EXPIRY`)
- Claims: `userId`, `email`, `role`
- Secret: `JWT_ACCESS_SECRET` (minimum 32 random bytes, never committed)
- Transmitted via `Authorization: Bearer <token>` header

### Refresh Tokens
- Expiry: 7 days (`REFRESH_TOKEN_EXPIRY`)
- Stored as SHA-256 hash in MongoDB (never plaintext)
- Rotation on every use: old token revoked, new token issued
- Revocation on logout
- TTL index on `expiresAt` (`expireAfterSeconds: 0`) for automatic cleanup
- Cookie attributes: `HttpOnly`, `Secure` (production), `SameSite=Strict`, path `/api/v1/auth/refresh`, `maxAge` 7 days

### Password Hashing
- Algorithm: bcrypt (`bcryptjs`)
- Salt rounds: 12 (`BCRYPT_SALT_ROUNDS`, configurable)
- Password minimum length: 6 characters (enforced by express-validator)

### Token Secrets
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REFRESH_TOKEN_SECRET` are required at startup
- `server/src/config/env.js` validates all required env vars and exits if missing
- Secrets must never be committed to version control

## Authorization Standards

### Roles
| Role | Capabilities |
|------|-------------|
| Viewer | Read own resources, alerts, incidents; no writes |
| Operator | Viewer + create/update alert rules, acknowledge/resolve alerts, create/update incidents |
| Administrator | Full access: all resources, all users, system configuration |

### Default Role
- **Public registration always creates accounts with role `Viewer`.**
- Any `role` value supplied by the client during registration is **ignored and never trusted**.
- `authService.register` hardcodes `role: 'Viewer'` and discards client input.
- `authController.register` does not forward `role` from `req.body`.
- `Register.jsx` frontend has no role selection field.

### Role Protection
- Users cannot modify their own role via any API.
- Role changes are not exposed through any public endpoint (administrator-only operations are not exposed via the public API surface).
- `authorize(...roles)` middleware enforces role-based access on every protected route.
- Deny-by-default: a request is rejected unless the user's role is explicitly in the allowed list.

### Resource Ownership
- Resources are owned by the user who created them (`owner` field).
- `getResources` / `listResources`: Administrators see all resources; others see only their own.
- `getResource`, `updateResource`, `deactivateResource`: ownership enforced via `requireOwnershipOrAdmin` middleware.
- `provisionAgent`: restricted to Administrator/Operator AND requires ownership (or admin).
- Alert rules: ownership enforced in `alertService` (update/delete).
- Alerts: acknowledge/resolve enforced via resource ownership in `alertService`.
- Incidents: create/read/update enforced by creator/assignee/admin in `incidentService`.
- Metrics: `getMetrics` and `ingest` require ownership via `requireOwnershipOrAdmin`.

### Deny-by-Default
- All API routes under `/api/v1/*` require authentication unless explicitly exempt.
- Exempt routes: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/health`.
- Every other route applies `authenticate` middleware first, then role/ownership checks.

## Input Validation

- `express-validator` on all mutating endpoints
- Email normalization and validation on register/login
- Password minimum length 6
- MongoId validation on `:id` params
- Enum validation for role, status, metric, operator, threshold, severity, priority
- `trim` and `normalizeEmail` sanitizers applied

## Rate Limiting

| Endpoint | Window | Max requests |
|----------|--------|--------------|
| Login | 15 min | 5 per IP |
| Register | 1 hour | 5 per IP |
| Agent ingestion | 1 min | 120 per agent |

- `app.set('trust proxy', 1)` enables correct IP detection behind proxies.

## CORS

- `origin` restricted to `FRONTEND_ORIGIN` env var
- `credentials: true` to support HttpOnly cookies
- No wildcard origins allowed

## Error Handling

- Centralized error handler (`server/src/middleware/error.js`)
- Errors return generic messages to clients (`Internal server error` for 500s)
- Validation errors return field-level messages
- No stack traces or internal details leaked to clients

## Secure Coding Rules

1. **Do not trust client-supplied roles.** Server always enforces the default Viewer role on registration.
2. **Never expose passwordHash.** `User` schema `toJSON` transform deletes `passwordHash`.
3. **Never store refresh tokens plaintext.** SHA-256 hash only.
4. **Always validate ownership** before returning or modifying a resource.
5. **Always validate input** with express-validator before business logic.
6. **Do not disable security controls** (auth, rate limiting, CORS, cookie flags).
7. **Keep changes minimal** and scoped to the security concern.

## OWASP ASVS References

- V2.1 Verification Architecture
- V4.1 Access Control Authentication
- V4.2 Access Control Authorization
- V5.1 Token-Based Authentication
- V7.1 Error Handling and Logging
- V14.1 Configuration

## Review Cycle

This document is reviewed at the end of each security phase and updated when controls change.
