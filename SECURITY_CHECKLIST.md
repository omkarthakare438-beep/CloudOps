# CloudOps Security Checklist

Security Phase 1: Authentication and RBAC. Use this checklist to verify that all
security controls are implemented and working before considering Phase 1 complete.

## A. Authentication

### A1. JWT Access Tokens
- [ ] Access token expires in 15 minutes (`ACCESS_TOKEN_EXPIRY`)
- [ ] Access token contains `userId`, `email`, `role` claims
- [ ] Access token verified with `JWT_ACCESS_SECRET` on every protected request
- [ ] Expired tokens return `TOKEN_EXPIRED` (401)
- [ ] Invalid tokens return `UNAUTHENTICATED` (401)
- [ ] Missing/malformed `Authorization` header returns 401

### A2. Refresh Tokens
- [ ] Refresh token expires in 7 days (`REFRESH_TOKEN_EXPIRY`)
- [ ] Refresh token stored as SHA-256 hash (never plaintext)
- [ ] Refresh token rotated on every use (old revoked, new issued)
- [ ] Refresh token revoked on logout
- [ ] Replayed/already-revoked refresh token rejected (401)
- [ ] Expired refresh token rejected (401)
- [ ] TTL index on `expiresAt` (`expireAfterSeconds: 0`) for automatic cleanup

### A3. Refresh Token Cookie
- [ ] `HttpOnly` flag set
- [ ] `Secure` flag set in production (`NODE_ENV === 'production'`)
- [ ] `SameSite=Strict`
- [ ] Path `/api/v1/auth/refresh`
- [ ] `maxAge` 7 days
- [ ] Cleared on logout

### A4. Password Hashing
- [ ] Passwords hashed with bcrypt
- [ ] Salt rounds = 12 (`BCRYPT_SALT_ROUNDS`)
- [ ] Minimum password length 6 enforced
- [ ] `passwordHash` excluded from API responses (`toJSON` transform)

### A5. Login / Register Endpoints
- [ ] Login rate-limited: 5 requests per 15 min per IP
- [ ] Register rate-limited: 5 requests per hour per IP
- [ ] Email validated and normalized on register/login
- [ ] Duplicate email registration rejected (409)
- [ ] Invalid credentials rejected with generic message (401)

### A6. Secrets
- [ ] `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REFRESH_TOKEN_SECRET`, `FRONTEND_ORIGIN` validated at startup
- [ ] Server exits if any required env var is missing
- [ ] No secrets committed to version control
- [ ] No secrets logged or returned in error responses

## B. Authorization (RBAC)

### B1. Roles
- [ ] Three roles: `Administrator`, `Operator`, `Viewer`
- [ ] Default role for new users: `Viewer`
- [ ] Role enum enforced in Mongoose schema

### B2. Public Registration
- [ ] Registration form has NO role selection field
- [ ] Client-supplied `role` ignored by `authController.register`
- [ ] `authService.register` hardcodes `role: 'Viewer'` and discards client input
- [ ] Public registration CANNOT create `Operator` or `Administrator` accounts

### B3. Role-Based Access Control (`authorize` middleware)
- [ ] `authenticate` middleware runs before `authorize` on all protected routes
- [ ] `authorize(...allowedRoles)` returns 403 when user role not in list
- [ ] `authorize(...allowedRoles)` returns 401 when unauthenticated
- [ ] Administrator-only routes: alert rule create/update/delete, agent provision
- [ ] Operator+ routes: alert rule create/update/delete, agent provision
- [ ] Viewer routes: read own resources/alerts/incidents

### B4. Resource Ownership (`requireOwnershipOrAdmin` middleware)
- [ ] `GET /api/v1/resources/:id` — owner or admin only
- [ ] `PATCH /api/v1/resources/:id` — owner or admin only
- [ ] `DELETE /api/v1/resources/:id` — owner or admin only
- [ ] `POST /api/v1/resources/:id/provision` — admin/operator AND owner
- [ ] `GET /api/v1/monitoring/resources/:id/metrics` — owner or admin only
- [ ] `POST /api/v1/monitoring/` (ingest) — owner or admin only
- [ ] Alert rule update/delete — owner or admin only
- [ ] Alert acknowledge/resolve — resource owner or admin only
- [ ] Incident update — creator/assignee/admin only
- [ ] Administrator bypasses ownership checks

### B5. Data Filtering by Role
- [ ] `GET /api/v1/resources` — admins see all, others see own only
- [ ] `GET /api/v1/alert-rules` — admins see all, others see own only
- [ ] `GET /api/v1/alerts` — admins see all, others see own resources' alerts
- [ ] `GET /api/v1/incidents` — admins see all, others see own (createdBy/assignee)

### B6. Role Protection
- [ ] No API endpoint allows a user to change their own role
- [ ] No API endpoint allows a user to change another user's role
- [ ] No client-side role field can influence server-side role assignment

### B7. Mass-Assignment Protection
- [ ] `PATCH /api/v1/resources/:id` updates only allowlisted fields: `name`, `hostname`, `os`, `status`
- [ ] `owner`, `_id`, `lastSeen`, `createdAt`, `updatedAt` are NOT writable via `updateResource`
- [ ] `PATCH /api/v1/alert-rules/:id` updates only allowlisted fields: `metric`, `operator`, `threshold`, `severity`, `enabled`, `cooldownMinutes`
- [ ] `owner`, `resource`, `_id`, `createdAt`, `updatedAt` are NOT writable via `updateAlertRule`
- [ ] Administrator cannot bypass mass-assignment protection to change `owner`/`resource` via update

## C. Input Validation & Rate Limiting

### C1. Validation
- [ ] `express-validator` on all mutating endpoints
- [ ] MongoId validation on all `:id` parameters
- [ ] Enum validation for `role`, `status`, `metric`, `operator`, `severity`, `priority`
- [ ] Range validation for `threshold` (0-100)
- [ ] `trim` and `normalizeEmail` sanitizers applied

### C2. Rate Limiting
- [ ] Login: 5/15min/IP
- [ ] Register: 5/hour/IP
- [ ] Agent ingestion: 120/min/agent
- [ ] `app.set('trust proxy', 1)` for correct IP behind proxies

## D. Transport & Session

### D1. CORS
- [ ] `origin` set to `FRONTEND_ORIGIN` (no wildcards)
- [ ] `credentials: true`

### D2. Error Handling
- [ ] Centralized error handler catches all errors
- [ ] 500 errors return generic message (no stack traces)
- [ ] Validation errors return field-level messages only
- [ ] 404 handler for unknown routes

## E. Frontend

### E1. Register Page
- [ ] No role dropdown/select field
- [ ] Form submits only name, email, password
- [ ] Registration success redirects to login

### E2. Auth Context
- [ ] Access token stored in `sessionStorage`
- [ ] `me()` called on mount to validate session
- [ ] Invalid/expired token cleared from sessionStorage
- [ ] Login stores access token and user data
- [ ] Logout clears token and user data

### E3. Route Protection
- [ ] `/dashboard`, `/resources`, `/alerts`, `/incidents` require authentication
- [ ] Unauthenticated users redirected to `/login`
- [ ] Authenticated users accessing `/` redirected to `/dashboard`

## F. How to Verify

### F1. Backend tests
```
cd server
npm test
```
Test files:
- `test/authService.test.js` — registration role enforcement (Viewer default, ignores client role)
- `test/authController.test.js` — strips role from client input
- `test/authMiddleware.test.js` — `authorize` and `requireOwnershipOrAdmin`
- `test/resourceService.test.js` — mass-assignment protection for resource updates (owner/_id/lastSeen not writable)
- `test/alertService.test.js` — mass-assignment protection for alert-rule updates (owner/resource/_id not writable)

### F2. Frontend build
```
cd client
npm run build
```

### F3. Manual registration test cases
1. Register without role field → user created with role `Viewer`
2. Register with `role=Administrator` in request body → user created with role `Viewer` (role ignored)
3. Register with `role=Operator` in request body → user created with role `Viewer` (role ignored)
4. Duplicate email → 409 conflict

### F4. Manual authorization test cases
1. Viewer user tries `POST /api/v1/alert-rules` → 403
2. Operator user tries `POST /api/v1/alert-rules` → 201 (if valid)
3. User A tries `GET /api/v1/resources/<resource owned by User B>` → 403
4. Administrator tries `GET /api/v1/resources/<any resource>` → 200

### F5. Manual mass-assignment test cases
1. `PATCH /api/v1/resources/res1` with `body.owner=attacker-id` → resource still owned by original owner (200, owner unchanged)
2. `PATCH /api/v1/resources/res1` with `body._id=res999` → `_id` unchanged (200)
3. `PATCH /api/v1/alert-rules/rule1` with `body.owner=attacker-id` → rule still owned by original owner (200, owner unchanged)
4. `PATCH /api/v1/alert-rules/rule1` with `body.resource=res-other` → `resource` unchanged (200)

## G. Unresolved / Phase 2 Recommendations

- [ ] Account lockout after repeated failed logins
- [ ] Email verification for new registrations
- [ ] Multi-factor authentication (MFA)
- [ ] Refresh token reuse detection (revoke all tokens for user on replay)
- [ ] Password strength policy (beyond min length 6)
- [ ] Audit logging for security-relevant events
- [ ] Role change workflow (admin-only, audited)
- [ ] Session timeout / idle timeout

### G1. Resolved in Phase 1 hardening
- [x] Mass-assignment via `Object.assign(resource, req.body)` — replaced with explicit allowlist in `resourceService.updateResource` and `alertService.updateAlertRule`
- [x] Route-level ownership middleware on `PATCH /api/v1/resources/:id` and `DELETE /api/v1/resources/:id`
