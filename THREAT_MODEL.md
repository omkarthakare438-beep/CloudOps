# CloudOps Threat Model

Threat model for the CloudOps monitoring platform, covering authentication and authorization
(SECURITY PHASE 1: AUTHENTICATION AND RBAC). Based on STRIDE methodology.

## Assets

1. User accounts (credentials, roles, personal data)
2. Refresh tokens (long-lived session credentials)
3. Access tokens (short-lived API credentials)
4. Monitored resources (servers, services, metrics)
5. Alerts and alert rules
6. Incidents
7. Agent tokens (ingestion credentials for infrastructure agents)

## Trust Boundaries

- Browser <-> Frontend (Vite dev server / production build)
- Frontend <-> Backend API (CORS-restricted, credentials included)
- Backend <-> MongoDB Atlas
- Infrastructure agent <-> Backend (`/api/v1/monitoring/ingest`)

## Threat Inventory (STRIDE)

### Spoofing

| ID | Threat | Asset | Impact | Likelihood | Mitigation |
|----|--------|-------|--------|------------|------------|
| T1 | Attacker registers with role=Administrator via client | User accounts | Privilege escalation | High | Fixed: server ignores client-supplied role; registration hardcodes Viewer |
| T2 | Attacker forges JWT access token | Access tokens | Unauthorized API access | Low | HS256 signature verification with `JWT_ACCESS_SECRET` |
| T3 | Attacker reuses stolen refresh token | Refresh tokens | Session hijacking | Medium | Refresh tokens hashed (SHA-256); rotation on use; revocation on logout; TTL expiry |
| T4 | Attacker spoofs agent token to ingest false metrics | Agent tokens | False monitoring data | Medium | Agent tokens SHA-256 hashed; status active/revoked; rate-limited ingestion |

### Tampering

| ID | Threat | Asset | Impact | Likelihood | Mitigation |
|----|--------|-------|--------|------------|------------|
| T5 | Attacker modifies another user's resource | Resources | Data tampering | Medium | `requireOwnershipOrAdmin` on GET/PATCH/DELETE resource routes |
| T6 | Attacker changes own role via registration or profile | User roles | Privilege escalation | High | Fixed: role stripped from registration; no role-change endpoint exposed |
| T7 | Attacker modifies another user's alert rule | Alert rules | Denial of monitoring / false alerts | Medium | Ownership check in `alertService.updateAlertRule`/`deleteAlertRule` |
| T8 | Attacker changes incident status/assignee | Incidents | Incident mishandling | Medium | Creator/assignee/admin check in `incidentService.updateIncident` |
| T9 | Attacker submits metrics for another user's resource | Metrics | False data injection | Medium | `requireOwnershipOrAdmin` on monitoring ingest/metrics routes |

### Repudiation

| ID | Threat | Asset | Impact | Likelihood | Mitigation |
|----|--------|-------|--------|------------|------------|
| T10 | User denies creating an incident/resource | Incidents/Resources | Accountability gap | Low | `createdBy`/`owner` recorded on creation; timestamps via Mongoose `timestamps` |

### Information Disclosure

| ID | Threat | Asset | Impact | Likelihood | Mitigation |
|----|--------|-------|--------|------------|------------|
| T11 | Attacker reads another user's resources | Resources | Data leakage | Medium | `getResources` filters by owner for non-admins; `getResource` ownership-checked |
| T12 | Attacker reads another user's alerts | Alerts | Data leakage | Medium | `getAlerts` filters by resource ownership for non-admins |
| T13 | Attacker reads another user's incidents | Incidents | Data leakage | Medium | `getIncidents` filters by createdBy/assignee for non-admins |
| T14 | Refresh token cookie stolen via XSS | Refresh tokens | Session hijacking | High | Cookie `HttpOnly` prevents JS access; `SameSite=Strict` limits CSRF |
| T15 | Password hash exposed in API response | User credentials | Credential compromise | Low | `User.toJSON` transform removes `passwordHash` |
| T16 | Secrets leaked via error messages/logs | Secrets | Full system compromise | Low | Centralized error handler returns generic messages; no stack traces to clients |

### Denial of Service

| ID | Threat | Asset | Impact | Likelihood | Mitigation |
|----|--------|-------|--------|------------|------------|
| T17 | Brute-force login attempts | Auth endpoint | Account lockout / service degradation | Medium | Rate limit: 5 requests per 15 min per IP |
| T18 | Registration spam | Auth endpoint | Service degradation / fake accounts | Medium | Rate limit: 5 requests per hour per IP |
| T19 | Agent ingestion flood | Metrics endpoint | Service degradation | Medium | Rate limit: 120 requests per minute per agent |

### Elevation of Privilege

| ID | Threat | Asset | Impact | Likelihood | Mitigation |
|----|--------|-------|--------|------------|------------|
| T20 | Viewer accesses administrator-only alert rules | Alert rules | Unauthorized config changes | Medium | `authorize('Administrator','Operator')` on create/update/delete alert rules |
| T21 | Viewer provisions agents on resources | Agent tokens | Unauthorized monitoring | Medium | `authorize('Administrator','Operator')` + `requireOwnershipOrAdmin` on provision route |
| T22 | Non-owner deactivates another user's resource | Resources | Service disruption | Medium | `requireOwnershipOrAdmin` on deactivate route |
| T23 | Client supplies role to escalate privileges | User roles | Full compromise | High | Fixed: role ignored on registration; no role-change API |

## Data Flow Security

1. **Registration**: Client sends name/email/password only (no role). Server hashes password with bcrypt, creates user with role `Viewer`. Refresh token not issued at registration.
2. **Login**: Client sends email/password. Server verifies, issues access token (15 min) and sets refresh token cookie (HttpOnly, Secure, SameSite=Strict, 7 days).
3. **Refresh**: Client sends refresh token cookie. Server validates hash, rotates token (revoke old, issue new), sets new cookie.
4. **Logout**: Server revokes refresh token, clears cookie.
5. **Resource access**: Every resource operation checks authentication, then role, then ownership (unless Administrator).
6. **Agent ingestion**: Agent presents token in `Authorization: Bearer` header. Server validates hash against `AgentCredential`, marks resource online.

## Residual Risks

- MongoDB Atlas connection required; without it the server exits (no fallback datastore).
- No account lockout beyond rate limiting (recommendation for Phase 2).
- No email verification for registration (recommendation for Phase 2).
- No MFA (recommendation for Phase 2).
- Refresh token reuse detection: if a rotated token is presented again, all tokens for that user should be revoked (not yet implemented).

## Assumptions

- `FRONTEND_ORIGIN` is set to the exact frontend origin (no wildcards).
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REFRESH_TOKEN_SECRET` are high-entropy and rotated periodically.
- `NODE_ENV=production` in production to enable `Secure` cookie flag.
- Clients are modern browsers supporting `SameSite=Strict` cookies.

## Review Cycle

Reviewed at the end of each security phase. Updated when new endpoints, roles, or trust boundaries are added.
