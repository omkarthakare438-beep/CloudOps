# CloudOps --- System Architecture

**Project:** CloudOps --- Cloud Resource Monitoring & Incident
Management Platform\
**Assessment:** Frigga Cloud --- MERN Stack Software Developer Intern
Challenge\
**Status:** Architecture baseline (proposed; implementation not yet
verified)

## 1. Purpose

CloudOps is a browser-based operations application for registering
machines, collecting system metrics through an installed monitoring
agent, detecting threshold violations, and managing incidents. It will
be a functional full-stack application, not a static dashboard or mock
demonstration.

The initial release targets machines on which the CloudOps agent can be
installed. It does not claim native AWS, Azure, or Google Cloud
integration unless those integrations are separately implemented and
tested.

## 2. Architectural principles

-   Use the required MERN stack: MongoDB, Express.js, React.js, and
    Node.js.
-   Use a **modular monolith** for the backend rather than
    microservices.
-   Keep frontend presentation, API transport, business logic, data
    access, and infrastructure concerns separate.
-   Define and document API contracts before frontend integration.
-   Validate all untrusted input on the server.
-   Enforce authentication and authorization on protected backend
    routes.
-   Store secrets in environment variables or deployment secret stores;
    never commit them.
-   Build incrementally, test each module, and only mark verified
    functionality complete.
-   Prefer the simplest implementation that meets a demonstrated
    requirement.

## 3. System context and data flow

``` mermaid
flowchart TD
    U[Administrator / Operator / Viewer] -->|HTTPS| FE[React Web Application]
    FE -->|REST JSON /api/v1| API[Node.js + Express API]
    AG[Installed Node.js Monitoring Agent] -->|Authenticated HTTPS metrics| API
    API --> AUTH[Authentication and Authorization]
    AUTH --> MOD[Application Modules]
    MOD --> DAL[Mongoose Data Access]
    DAL --> DB[(MongoDB Atlas)]
    MOD --> LOG[Application Logs and Audit Events]
    MOD --> ALERT[Threshold and Alert Processing]
    ALERT --> INC[Incident Workflow]
```

### Main flows

1.  A user registers or signs in through the React application.
2.  The frontend sends requests to the Express API over HTTPS.
3.  Express middleware validates the request, authenticates the user,
    and checks permissions.
4.  Controllers call module services; services apply business rules and
    use Mongoose models for persistence.
5.  An installed monitoring agent collects permitted host metrics and
    sends them to an authenticated ingestion endpoint.
6.  The monitoring service validates and stores metrics, evaluates
    configured thresholds, and creates or updates alerts.
7.  Users review alerts and manage incidents through the frontend.
8.  Important user and system actions are recorded in audit logs.

## 4. Technology choices

  -----------------------------------------------------------------------
  Area                    Baseline choice         Responsibility
  ----------------------- ----------------------- -----------------------
  IDE                     Visual Studio Code      Main development
                                                  environment

  Primary coding agent    Claude Code             Code planning,
                                                  implementation, review,
                                                  and debugging

  LLM routing             Existing FreeLLMAPI +   Route Claude Code model
                          OmniRoute setup         requests; configuration
                                                  is environment-specific

  Required AI extension   Code0 for VS Code       Frigga-required
                                                  AI-assisted development
                                                  activities

  Frontend                React.js + Vite         Browser UI and
                                                  client-side navigation

  Styling                 Tailwind CSS            Consistent responsive
                                                  interface

  Backend                 Node.js + Express.js    REST API and
                                                  application runtime

  Database                MongoDB Atlas           Persistent application
                                                  data

  ODM                     Mongoose                Models, schema
                                                  validation, and
                                                  database access

  Authentication          JWT access tokens (15-min expiry,
                          stored in frontend memory) + refresh tokens
                          (7-day expiry, HttpOnly Secure SameSite=Strict
                          cookies with CSRF protection,
                          rotation + revocation) + bcrypt password
                          hashing

  Charts                  Recharts                Monitoring and incident
                                                  visualizations

  API documentation       OpenAPI / Swagger UI    Discoverable API
                                                  contract

  Testing                 Node test tooling       Unit, API, and
                          selected during setup;  integration tests
                          Jest/Supertest if
                          compatible

  Version control         Git + public GitHub     Source history and
                          repository              examiner access

  Frontend hosting        Vercel                  React application
                                                  hosting

  Backend hosting         Render or another       Long-running API and
                          verified                agent-related services
                          Node-compatible host

  Containers              Docker / Docker Compose Reproducible local
                                                  development where
                                                  useful

  CI                      GitHub Actions          Automated lint, test,
                                                  and build checks
  -----------------------------------------------------------------------

Technology versions and exact package choices must be pinned in package
manifests and lockfiles after environment verification. Do not assume a
package or hosting feature is available on a free plan without checking.

## 5. Logical layers

### 5.1 Presentation layer --- React

Responsibilities: - Login, registration, and authenticated application
layout. - Dashboard, resources, monitoring, alerts, incidents,
analytics, and settings pages. - Reusable UI components, forms, tables,
charts, and feedback states. - API communication through a centralized
service layer. - Loading, empty, success, and error states.

The frontend is not an authorization boundary. All permissions must also
be enforced by the backend.

### 5.2 API and security layer --- Express

Responsibilities: - Versioned REST endpoints under `/api/v1`. - Request
parsing and schema validation. - Authentication and role/ownership
authorization. - CORS policy, rate limiting, and centralized error
handling. - Consistent response and error formats. - API documentation
and health endpoint.

### 5.3 Application layer --- modular business logic

Initial modules: - `auth`: registration, login, token/session
handling. - `users`: user profile and role administration. -
`resources`: registered machine records and lifecycle. - `monitoring`:
agent registration/authentication, metric ingestion, metric queries,
agent health. - `alerts`: threshold configuration, alert generation,
acknowledgement, and resolution. - `incidents`: incident creation,
assignment, status transitions, and resolution. - `analytics`:
aggregated metrics and operational summaries. - `audit`: traceable
records of important actions. - `notifications`: in-app notifications
and delivery status where implemented.

Each module should have clearly separated routes, controllers, services,
validation, models (when needed), and tests. Avoid creating unnecessary
layers that contain no meaningful logic.

### 5.4 Data access layer --- Mongoose

Responsibilities: - Define schemas, indexes, and model relationships. -
Centralize database access. - Enforce data constraints at the
persistence boundary as appropriate. - Scope queries to the
authenticated user's permitted data. - Handle database errors without
leaking secrets or internal stack traces to clients.

### 5.5 Persistence layer --- MongoDB

Proposed collections: - `users` - `resources` - `agentCredentials` or
equivalent secure agent identity records - `metrics` - `alertRules` -
`alerts` - `incidents` - `auditLogs` - `notifications` (if implemented)

Metric raw data retention is 30 days initially; retention is configurable.
Use TTL indexes or scheduled cleanup for raw metrics, while ensuring
retention does not delete data required by analytics.

Final schemas, indexes, retention policy, and ownership model must be
specified in the SRS/design before implementation. Do not store
plaintext passwords, raw secrets, or long-lived agent tokens in ordinary
documents.

## 6. Monitoring agent architecture

The monitoring agent is a separate Node.js process installed on each
machine to be monitored.

Responsibilities: - Collect a defined, minimal set of host metrics such
as CPU, memory, disk, hostname, operating system, and collection
timestamp. - Identify itself using a provisioned agent credential. -
Send metrics to the backend over HTTPS. - Apply bounded retries and
timeouts. - Avoid collecting file contents, credentials, or unrelated
personal data. - Report agent version and last-seen time.

The backend must authenticate the agent using cryptographically secure,
high-entropy random tokens stored as SHA-256 hashes, never plaintext;
bind the agent identity to an authorized resource; validate payloads;
support token rotation and immediate revocation; rate-limit ingestion;
and reject malformed or stale data according to documented rules.

The first implementation should support a clearly documented
operating-system scope. Cross-platform support should only be claimed
after tests on each supported OS.

## 7. API conventions

-   Prefix application endpoints with `/api/v1`.
-   Use HTTP methods and status codes consistently.
-   Validate request bodies, parameters, and query strings.
-   Return JSON with a consistent success/error shape.
-   Never expose stack traces, database credentials, tokens, or internal
    secrets.
-   Document authentication requirements and example requests.
-   Provide a health endpoint that reports service health without
    exposing sensitive configuration.

Example conceptual endpoints (final contract to be defined in the
SRS/API specification):

  ------------------------------------------------------------------------------------
  Method                  Endpoint                             Purpose
  ----------------------- ------------------------------------ -----------------------
  POST                    `/api/v1/auth/register`              Register a user

  POST                    `/api/v1/auth/login`                 Authenticate a user

  GET                     `/api/v1/resources`                  List permitted
                                                               resources

  POST                    `/api/v1/resources`                  Register a resource

  POST                    `/api/v1/monitoring/ingest`          Receive authenticated
                                                               agent metrics

  GET                     `/api/v1/monitoring/resources/:id`   Retrieve resource
                                                               metrics

  GET                     `/api/v1/alerts`                     List permitted alerts

  POST                    `/api/v1/incidents`                  Create an incident

  PATCH                   `/api/v1/incidents/:id`              Update an incident

  GET                     `/api/v1/health`                     Check API health
  ------------------------------------------------------------------------------------

## 8. Security architecture

-   Hash user passwords using bcrypt with an appropriate work factor.
-   Access tokens expire after 15 minutes and are kept in frontend memory.
-   Refresh tokens expire after 7 days, are stored in HttpOnly, Secure
    cookies with SameSite=Strict, and support rotation and revocation.
-   CSRF protection is applied to state-changing operations.
-   Apply role-based access control and resource ownership checks on the
    server.
-   Validate and normalize inputs; use Mongoose safely and avoid unsafe
    query construction.
-   Configure CORS using environment-variable-defined allowed frontend
    origins; never use unrestricted origins in production; support local
    development and the eventual Vercel frontend domain.
-   Apply rate limits: login 5 failed attempts per 15 minutes per IP;
    registration 5 requests per hour per IP; agent ingestion 120 requests
    per minute per agent. All limits are configurable.
-   Use HTTPS in deployed environments.
-   Keep `.env` files out of Git; provide `.env.example` with
    placeholders only.
-   Redact credentials and sensitive values from logs.
-   Apply least privilege to database and agent credentials.
-   Do not expose agent provisioning secrets in frontend code.

## 9. Deployment and infrastructure

Proposed deployment: - React frontend: Vercel. - Express API: Render or
another verified host that supports the required persistent process
behaviour. - Database: MongoDB Atlas. - Monitoring agent: installed and
run separately on supported target machines. - Repository: public GitHub
repository, with secrets excluded.

The frontend and backend are separate deployable components. Configure
the frontend API base URL using environment configuration. Configure
backend CORS to allow the deployed frontend origin.

Free hosting may sleep, impose quotas, or restrict background
processing. Verify current plan limits and cold-start behaviour before
selecting a final plan. Do not promise continuous monitoring if the
selected hosting plan cannot support it. For the MVP, demonstrate working
local integration and document cold-start behavior honestly; never
represent simulated data as real monitoring data.

## 10. CI/CD, testing, logging, and recovery

### CI/CD

-   Use GitHub Actions for repeatable lint, test, and build checks.
-   Deploy only from the agreed branch after checks pass.
-   Keep deployment secrets in GitHub/hosting secret stores.
-   Do not put credentials in workflow files.

### Testing

-   Unit-test business services and validation.
-   API-test authentication, authorization, CRUD, ingestion, alerts, and
    incident workflows.
-   Test database operations against an isolated test database.
-   Include negative tests for invalid input, unauthenticated access,
    forbidden access, missing records, and database failures.
-   Run frontend build and key user-flow checks.

### Logging and observability

-   Use structured application logs.
-   Include request correlation identifiers where practical.
-   Record agent last-seen and ingestion outcomes.
-   Expose a safe health endpoint.
-   Audit security-sensitive and operational changes.
-   Never log passwords, tokens, or full secrets.

### Backup and recovery

-   Configure Atlas backup capability according to the selected plan.
-   Document the backup frequency, retention, and restore procedure
    actually available.
-   Test restoration before claiming recovery has been verified.

## 11. Repository layout

``` text
cloudops/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── context/
│   │   └── utils/
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── database/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
├── agent/
│   ├── src/
│   └── package.json
├── docs/
│   ├── architecture/
│   ├── api/
│   ├── testing/
│   └── code0-activity-log.md
├── .github/
│   └── workflows/
├── SYSTEM_ARCHITECTURE.md
├── SRS.md
├── DEVELOPMENT_RULES.md
├── README.md
├── .gitignore
└── .env.example
```

The structure may be adjusted only when implementation evidence
justifies the change. Keep the root `.env.example` or separate per-app
examples aligned with the final configuration.

## 12. Architecture decision record

  -----------------------------------------------------------------------
  Decision                Baseline                Reason
  ----------------------- ----------------------- -----------------------
  Backend style           Modular monolith        Easier to build and
                                                  test within assessment
                                                  scope

  API style               Versioned REST          Clear frontend/backend
                                                  boundary

  Monitoring              Separate Node.js agent  Collects real host
                                                  metrics

  Database                MongoDB with Mongoose   Required MERN
                                                  persistence

  Hosting                 Vercel + persistent     Separates frontend,
                          Node host + Atlas       API, and database

  Containers              Docker for              Helps consistent local
                          reproducibility         setup

  CI                      GitHub Actions          Repeatable quality
                                                  checks

  Authentication          JWT access (15 min, frontend memory) +
                          refresh (7 days, HttpOnly Secure cookie,
                          rotation/revocation, CSRF)     Security for
                                                      MVP + assessment

  Agent credentials       SHA-256 hashed, high-entropy random tokens   Prevent
                          with rotation/revocation                     credential
                                                                       exposure

  Alert dedup             5-minute cooldown, one active alert per      Prevent
                          resource + rule                            alert spam

  Incident workflow       Open → Acknowledged → In Progress →          Backend-enforced
                          Resolved → Closed; reopen Resolved only      transitions

  CORS                    Environment-variable-defined frontend        Prevent
                          origins; never unrestricted                  origin
                                                                       misconfiguration

  Metric retention        30 days raw metric retention, configurable,  Prevent
                          TTL indexes or scheduled cleanup             unbounded
                                                                       storage growth

  Rate limiting           Login: 5/15min/IP; Register: 5/hour/IP;      Prevent
                          Ingestion: 120/min/agent                     abuse

  MVP scope               Frontend: dashboard, login/register,         Deliverable
                          resources, metrics, alerts, incidents        within
                          Backend: auth, resources, monitoring,        2 hours
                          alerts, incidents, health
  -----------------------------------------------------------------------

## 13. Change control

Any architectural change must: 1. Identify the limitation or requirement
motivating the change. 2. Describe the proposed change and affected
components. 3. Explain trade-offs and security implications. 4. Update
this document and related API/SRS documentation. 5. Be reviewed before
implementation.

**Important:** This document describes the approved target design. It is
not evidence that features have already been implemented. Update
implementation status only after code and tests verify the feature.
