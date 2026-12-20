# CloudOps — Cloud Resource Monitoring & Incident Management Platform

CloudOps is a MERN stack (MongoDB, Express, React, Node.js) application for monitoring cloud infrastructure resources, tracking alerts, and managing incidents. It provides role-based access control (RBAC), JWT authentication with refresh token rotation, secure agent metric ingestion, and incident lifecycle management — built with security-by-design principles.

**Version:** 1.0.0
**Backend:** `server/` — Node.js + Express + Mongoose (port 5000)
**Frontend:** `client/` — React + Vite + Tailwind CSS (port 5173)
**Agent:** `agent/` — monitoring agent directory (reserved, no agent source shipped)

---

## Features

All features listed below are implemented, tested, and verified. Nothing here is planned or aspirational.

### Authentication & Session Management
- **User registration** — email, name, password (min 6 characters). New users are always assigned the `Viewer` role; client-supplied roles are ignored server-side.
- **User login** — issues a JWT access token (15-minute expiry, HS256) and a refresh token (7-day expiry, SHA-256 hashed, stored in an HttpOnly, Secure, SameSite=Strict cookie at path `/api/v1/auth/refresh`).
- **Token refresh** — rotates refresh tokens (revoke old, issue new) on `/api/v1/auth/refresh`.
- **Logout** — revokes the refresh token and clears the cookie.
- **Current user profile** — `GET /api/v1/auth/me` returns the authenticated user without exposing password hashes.
- Access tokens are stored in frontend `sessionStorage` and injected into every API request via an Axios interceptor.

### Role-Based Access Control (RBAC)
Three roles with deny-by-default authorization:
- **Administrator** — full access to all resources, alert rules, alerts, and incidents across all users.
- **Operator** — can create and manage alert rules; full access to their own resources.
- **Viewer** — read-only access to their own resources, alerts, and incidents.

### Resource Management
- Create resources (name, hostname, OS, owner) — owner is set to the authenticated user automatically.
- List resources (Administrators see all; Operators/Viewers see only their own).
- Get a single resource by ID with ownership enforcement.
- Update a resource (PATCH) — only `name`, `hostname`, `os`, `status` are writable via explicit field allowlist. Owner, `_id`, `lastSeen`, and credentials are never writable through this path.
- Deactivate a resource (DELETE) — sets status to `infinite` after ownership/admin check.
- Provision an agent for a resource — generates a cryptographically random agent token, SHA-256 hashes it, stores it bound to the resource.

### Monitoring & Agent Ingestion
- Agent metric ingestion (`POST /api/v1/monitoring/ingest`) — authenticated via agent token in `Authorization: Bearer` header; validates `resourceId`, `cpu`, `memory`, `disk`, `hostname`, `collectedAt`; binds metrics to the credentialed resource only.
- Manual metric ingestion (`POST /api/v1/monitoring`) — authenticated users; ownership-checked.
- Retrieve metrics for a resource (`GET /api/v1/monitoring/resources/:id/metrics`) — ownership-enforced.
- Rate-limited agent ingestion: 120 requests per minute per agent.

### Alerting
- Create, list, update, delete alert rules (Administrator/Operator only; ownership enforced for non-admins).
- Alert rule fields: metric (cpu/memory/disk), operator (gt/gte/lt/lte), threshold, severity, enabled, cooldownMinutes (5-minute cooldown, one active alert per resource+rule).
- Mass-assignment protection on alert rule updates — only allowlisted fields are writable.
- List alerts (scoped to resources the user owns; Administrators see all).
- Acknowledge and resolve alerts with ownership checks through the related resource.

### Incident Management
- Create incidents with validation (title, description, status, assignee).
- List incidents — non-admins see only incidents they created or are assigned to.
- Update incidents — creator, assignee, or Administrator may update; status transitions validated via `Incident.isValidTransition` (Open → Acknowledged → In Progress → Resolved → Closed).

### Dashboard
- Stat cards: total resources, online resources, active alerts, open incidents, user role.
- Resources table with status badges (online/offline/inactive).
- Recent activity feed.
- Health check integration on load.

### Security Controls
- **CORS** — restricted to `FRONTEND_ORIGIN` environment variable; no wildcards.
- **Rate limiting** — login: 5 per 15 minutes per IP; registration: 5 per hour per IP; agent ingestion: 120 per minute per agent.
- **Mass-assignment protection** — explicit field allowlists in `resourceService.js` and `alertService.js`; replaced unrestricted `Object.assign` with `pickAllowed()` helper.
- **Route-level ownership middleware** — `requireOwnershipOrAdmin` on PATCH/DELETE resource routes.
- **Centralized error handler** — generic 500 messages, no stack traces to clients.
- **Password hashing** — bcrypt with configurable salt rounds (default 12).
- **Refresh token storage** — MongoDB with SHA-256 hash, TTL index for automatic expiry, revocation support.
- **Environment validation** — required env vars checked at startup; app exits if missing.

### API & Testing
- All API routes under `/api/v1`.
- Health endpoint: `GET /api/v1/health` returns `{ success: true, status: 'ok', service: 'cloudops-api' }`.
- Centralized error middleware with consistent JSON error format.
- 29 backend tests pass (`npm test` in `server/`).
- Frontend build passes (`npm run build` in `client/`, 1639 modules).

---

## Technologies

### Backend (`server/`)
| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | — | Runtime |
| Express | ^4.21.1 | Web framework |
| Mongoose | ^8.8.0 | MongoDB ODM |
| bcryptjs | ^2.4.3 | Password hashing |
| jsonwebtoken | ^9.0.2 | JWT access/refresh tokens |
| cookie-parser | ^1.4.7 | Cookie parsing |
| cors | ^2.8.5 | Cross-origin resource sharing |
| dotenv | ^16.4.5 | Environment variable loading |
| express-rate-limit | ^7.4.0 | Rate limiting |
| express-validator | ^7.2.0 | Request validation |

### Frontend (`client/`)
| Technology | Version | Purpose |
|------------|---------|---------|
| React | ^18.3.1 | UI framework |
| React Router DOM | ^6.27.0 | Client-side routing |
| Vite | ^5.4.10 | Build tool & dev server |
| Tailwind CSS | ^3.4.14 | Styling |
| lucide-react | ^0.454.0 | Icons |
| Axios | ^1.7.7 | HTTP client |
| Recharts | ^2.13.0 | Data visualization |

### Infrastructure
- **Database:** MongoDB (MongoDB Atlas free tier)
- **Token storage:** HttpOnly Secure SameSite=Strict cookies (refresh tokens); sessionStorage (access tokens)

---

## Architecture

CloudOps uses a modular monolith architecture with clear separation of concerns. Frontend and backend live in separate directories (`client/` and `server/`).

### Backend Layer Flow

```
Client Request
     ↓
Express App (app.js)
     ↓
CORS → Rate Limiting → Body Parsing → Cookie Parsing
     ↓
Route (routes/*.js)
     ↓
Middleware (authenticate, authorize, requireOwnershipOrAdmin, express-validator)
     ↓
Controller (controllers/*.js)
     ↓
Service (services/*.js) — business logic, field allowlists
     ↓
Mongoose Model (models/*.js) → MongoDB
```

### Key Directories

```
server/
  src/
    server.js          — App entry point (DB connect, then listen)
    app.js             — Express app, middleware, route mounting
    config/
      env.js           — Environment validation and defaults
    routes/            — Route definitions (/api/v1/*)
    controllers/       — Thin request/response handlers
    services/          — Business logic, field allowlists (pickAllowed)
    middleware/        — authenticate, authorize, requireOwnershipOrAdmin, error
    models/            — Mongoose schemas (User, RefreshToken, AgentCredential,
                       Resource, Metric, AlertRule, Alert, Incident)
  test/                — Unit tests (29 tests, all passing)

client/
  src/
    App.jsx            — Routing with AuthProvider
    main.jsx           — React entry point
    index.css          — Tailwind directives
    context/
      AuthContext.jsx  — Auth state, sessionStorage token management
    services/
      api.js           — Axios client with token interceptor
    pages/
      Login.jsx, Register.jsx, Dashboard.jsx
    components/
      Navbar.jsx
```

### Security Principles
- Secure by design
- Defense in depth
- Least privilege
- Deny by default
- Mass-assignment protection via explicit field allowlists

---

## Installation

### Prerequisites
- **Node.js** (v18 or later recommended)
- **npm** (comes with Node.js)
- **MongoDB** — MongoDB Atlas free tier cluster, or a local MongoDB instance
- A code editor (VS Code recommended)

### Backend Setup

From the project root:

```bash
cd server
npm install
```

Create a `.env` file in `server/` (do not commit it — it is in `.gitignore`). Required variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens | random string |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | random string |
| `REFRESH_TOKEN_SECRET` | Additional refresh token secret | random string |
| `FRONTEND_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |

Optional variables with defaults (see `server/src/config/env.js`):

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | Backend server port |
| `ACCESS_TOKEN_EXPIRY` | `15m` | JWT access token lifetime |
| `REFRESH_TOKEN_EXPIRY` | `7d` | Refresh token lifetime |
| `BCRYPT_SALT_ROUNDS` | `12` | bcrypt salt rounds |
| `AGENT_RATE_LIMIT_MAX` | `120` | Agent ingestion requests per minute |
| `LOGIN_RATE_LIMIT_MAX` | `5` | Login attempts per window |
| `REGISTER_RATE_LIMIT_MAX` | `5` | Registration requests per hour |
| `METRIC_RETENTION_DAYS` | `30` | Raw metric retention days |

**Security:** Never commit `.env`, credentials, tokens, or private keys to Git. Provide `.env.example` with placeholder values only.

### Frontend Setup

From the project root:

```bash
cd client
npm install
```

The frontend connects to `http://localhost:5000` via relative API paths (`/api/...`), proxied by Vite in development. No frontend build-time secrets are required.

---

## Run Instructions

### Backend (Development)

```bash
cd server
npm run dev
```

Server starts on `http://localhost:5000` (or `PORT` from `.env`).
Health check: `GET http://localhost:5000/api/v1/health`

### Backend (Production)

```bash
cd server
npm start
```

### Frontend (Development)

```bash
cd client
npm run dev
```

Frontend starts on `http://localhost:5173`. Open this URL in your browser.

### Frontend (Production Build)

```bash
cd client
npm run build
```

Output goes to `client/dist/`. Serve with any static file host.

### Preview Production Build Locally

```bash
cd client
npm run preview
```

### Run All Backend Tests

```bash
cd server
npm test
```

Result: 29 tests pass (14 original + 15 new).

---

## Code0 AI Development Experience

Per `DEVELOPMENT_RULES.md` section 13, the following Code0-assisted development activities were performed during this project. A detailed activity log is maintained at `docs/code0-activity-log.md` (to be created as activities occur).

| # | Activity | What Code0 Was Asked To Do | What Code0 Produced / Helped Investigate | What Was Independently Inspected or Tested | Verification Evidence |
|---|----------|---------------------------|------------------------------------------|--------------------------------------------|----------------------|
| 1 | Understanding the repository and planning the authentication module | Review existing codebase structure, SRS, SYSTEM_ARCHITECTURE, and DEVELOPMENT_RULES before planning auth implementation | Identified auth routes, controllers, services, models, and middleware files; mapped out JWT/refresh token flow | Read all source files in `server/src/` and `client/src/`; verified package scripts and test setup | Architecture documents reviewed; file inventory confirmed |
| 2 | Assisting with React component development | Help build Login, Register, Dashboard, Navbar, AuthContext, and API service layer | Login.jsx, Register.jsx, Dashboard.jsx, Navbar.jsx, AuthContext.jsx, api.js | Frontend build passes (`npm run build`, 1639 modules); routing and auth state flow verified | `npm run build` completes without errors |
| 3 | Assisting with Express API implementation | Implement auth, resources, monitoring, alerts, alert-rules, and incidents routes with controllers and services | All route files under `server/src/routes/`; controllers and services; Mongoose models | All 29 backend tests pass; route mounting under `/api/v1` confirmed | `npm test` → 29 passing |
| 4 | Assisting with MongoDB model/query integration | Define Mongoose schemas for User, RefreshToken, AgentCredential, Resource, Metric, AlertRule, Alert, Incident | `server/src/models/*.js` with validation, indexes, transforms, and instance methods | Model schemas read and verified; TTL index on RefreshToken; role enum on User; status transitions on Incident | Source inspection of all model files |
| 5 | Assisting with debugging, refactoring, and test creation | Fix mass-assignment risk; replace unrestricted Object.assign with field allowlists; add route-level ownership middleware; add tests | `UPDATABLE_RESOURCE_FIELDS` and `UPDATABLE_ALERT_RULE_FIELDS` allowlists; `pickAllowed()` helper; `requireOwnershipOrAdmin` middleware; 15 new tests | Mass-assignment protection verified via tests; protected fields cannot be modified through PATCH; ownership enforced on PATCH/DELETE | 29 backend tests pass; mass-assignment test cases documented in SECURITY_CHECKLIST.md |

---

## API Reference

Base path: `/api/v1`

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register a new user (always Viewer role) | None |
| POST | `/auth/login` | Log in; returns access token + refresh token cookie | None |
| POST | `/auth/refresh` | Rotate access token using refresh cookie | Refresh cookie |
| POST | `/auth/logout` | Revoke refresh token | Refresh cookie |
| GET | `/auth/me` | Get current user profile | Access token |

### Resources
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/resources` | List resources (owned, or all if admin) | Access token |
| POST | `/resources` | Create a resource | Access token |
| GET | `/resources/:id` | Get a resource by ID | Access token + ownership |
| PATCH | `/resources/:id` | Update a resource (allowlisted fields only) | Access token + ownership |
| DELETE | `/resources/:id` | Deactivate a resource | Access token + ownership |
| POST | `/resources/:id/provision` | Provision an agent token for a resource | Access token + Operator/Admin + ownership |

### Monitoring
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/monitoring/ingest` | Agent metric ingestion (Bearer agent token) | Agent token |
| POST | `/monitoring` | Manual metric ingestion | Access token + ownership |
| GET | `/monitoring/resources/:id/metrics` | Get metrics for a resource | Access token + ownership |

### Alert Rules
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/alert-rules` | List alert rules | Access token |
| POST | `/alert-rules` | Create an alert rule | Access token + Operator/Admin |
| PATCH | `/alert-rules/:id` | Update an alert rule | Access token + Operator/Admin + ownership |
| DELETE | `/alert-rules/:id` | Delete an alert rule | Access token + Operator/Admin + ownership |

### Alerts
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/alerts` | List alerts (scoped to owned resources) | Access token |
| PATCH | `/alerts/:id/acknowledge` | Acknowledge an alert | Access token + ownership |
| PATCH | `/alerts/:id/resolve` | Resolve an alert | Access token + ownership |

### Incidents
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/incidents` | List incidents (owned/assigned, or all if admin) | Access token |
| POST | `/incidents` | Create an incident | Access token |
| PATCH | `/incidents/:id` | Update an incident (validated transitions) | Access token + creator/assignee/admin |

### Health
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/health` | Health check | None |

---

## Security Checklist

See `SECURITY_CHECKLIST.md` for the full security audit trail. Key items:

- ✅ **B7 Mass-Assignment Protection** — Explicit field allowlists in `resourceService.js` and `alertService.js`
- ✅ **F5 Manual Mass-Assignment Test Cases** — Protected fields verified non-modifiable
- ✅ **G1 Resolved in Phase 1 hardening** — Mass-assignment and ownership gaps fixed

Additional security documentation: `THREAT_MODEL.md`, `SECURITY_STANDARDS.md`.

---

## Environment Variables (Reference)

Required (validated at startup; app exits if missing):

- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `REFRESH_TOKEN_SECRET`
- `FRONTEND_ORIGIN`

See `server/src/config/env.js` for the complete list with defaults.

---

## Project Status

- **Authentication & RBAC** — Implemented, tested, verified
- **Resource Management** — Implemented, tested, verified
- **Monitoring & Agent Ingestion** — Implemented, tested, verified
- **Alerting** — Implemented, tested, verified
- **Incident Management** — Implemented, tested, verified
- **Dashboard** — Implemented, tested, verified
- **Backend tests** — 29 passing
- **Frontend build** — Passing (1639 modules)

---

## Contributing

1. Read `DEVELOPMENT_RULES.md` before making changes.
2. Create a feature branch (e.g., `feature/description`).
3. Make small, reviewable changes.
4. Add or update tests for business logic.
5. Run `npm test` (backend) and `npm run build` (frontend).
6. Do not commit secrets, `.env`, `node_modules/`, or build output.
7. Do not commit or push without explicit approval.

---

## License

This project is part of the Frigga Cloud assessment. See repository for license details.

---

### Notes

- The `agent/` directory exists as a reserved location for the monitoring agent but contains no agent source files in this release.
- The `docs/` directory exists for documentation; `docs/code0-activity-log.md` should be created as Code0 activities are performed.
- `.env` files are gitignored and must not be committed.
- No screenshots or demo links are included yet; add them only after they exist and are verified (per `DEVELOPMENT_RULES.md` section 14).