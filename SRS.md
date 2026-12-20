# CloudOps --- Software Requirements Specification (SRS)

**Project:** CloudOps --- Cloud Resource Monitoring & Incident
Management Platform\
**Assessment:** Frigga Cloud --- MERN Stack Software Developer Intern
Challenge\
**Status:** Initial requirements baseline

## 1. Introduction

### 1.1 Purpose

This document defines the functional and non-functional requirements for
CloudOps. It is the reference for implementation, testing, and
acceptance. The application must be a working full-stack MERN solution,
not a static prototype.

### 1.2 Product scope

CloudOps will allow authorized users to register machines, receive real
system metrics from an installed monitoring agent, view metric history,
configure thresholds, manage alerts, and track incidents.

The first release is a focused monitoring and incident-management
system. It is not a full cloud-provider control plane and will not
provision AWS, Azure, or Google Cloud resources.

### 1.3 Intended users

-   **Administrator:** Manages users/roles and operational
    configuration.
-   **Operator:** Manages permitted resources, alert rules, and
    incidents.
-   **Viewer:** Reads permitted dashboards, resources, alerts, and
    incident information.

Exact role permissions must be enforced on the backend.

### 1.4 Definitions

-   **Resource:** A registered machine or host monitored by CloudOps.
-   **Agent:** A separately installed program that collects host
    metrics.
-   **Metric:** A timestamped measurement such as CPU, memory, or disk
    usage.
-   **Alert:** A notification generated when a configured condition is
    met.
-   **Incident:** A tracked operational issue that may be linked to one
    or more alerts.
-   **RBAC:** Role-based access control.
-   **Access token:** Short-lived JWT used to authenticate API requests; expires after 15 minutes; kept in frontend memory only.
-   **Refresh token:** Long-lived token used to obtain new access tokens; expires after 7 days; stored in an HttpOnly, Secure cookie with SameSite=Strict and CSRF protection; rotation and revocation supported.
-   **MERN:** MongoDB, Express.js, React.js, and Node.js.

## 2. Product overview

### 2.1 User workflow

1.  A user registers or signs in.
2.  The user registers a resource and obtains a secure agent
    provisioning procedure.
3.  The user installs and configures the agent on a supported machine.
4.  The agent authenticates and submits metrics to the backend.
5.  The user views current and historical metrics.
6.  CloudOps evaluates configured thresholds and creates alerts.
7.  An operator acknowledges an alert and creates or links an incident.
8.  The operator updates the incident through its lifecycle and records
    its resolution.
9.  Authorized users review analytics and audit history.

### 2.2 Operating environment

-   Modern desktop browser for the primary UI; responsive layouts for
    smaller screens.
-   Node.js runtime for backend and monitoring agent.
-   MongoDB Atlas or a compatible MongoDB instance.
-   HTTPS for deployed browser/API/agent communication.
-   Supported agent operating systems must be explicitly tested and
    listed in the README.

## 3. Functional requirements

Priority meanings: **P0** = essential for a valid working release;
**P1** = important enhancement; **P2** = optional if time permits.

### FR-01 --- User registration and authentication (P0)

-   The system shall allow a user to register with required identity and
    password fields.
-   The system shall validate input and reject invalid or duplicate
    registration.
-   Passwords shall be hashed before persistence.
-   The system shall allow users to sign in and access protected
    functionality.
-   Access tokens expire after 15 minutes and are kept in frontend memory.
-   Refresh tokens expire after 7 days, are stored in HttpOnly, Secure
    cookies with SameSite=Strict and CSRF protection, and support
    rotation and revocation.
-   The system shall provide a logout/token invalidation strategy that
    invalidates both access and refresh tokens.
-   Authentication failures shall return safe, consistent errors.

**Acceptance criteria** - A valid user can register and sign in. -
Duplicate or malformed registration is rejected. - No plaintext password
is stored or returned. - Unauthenticated requests to protected APIs are
rejected.

### FR-02 --- Authorization and user data isolation (P0)

-   The system shall support Administrator, Operator, and Viewer roles.
-   The backend shall enforce role permissions.
-   Users shall only access resources and records within their permitted
    ownership or administrative scope.
-   The frontend may hide unavailable actions, but backend checks remain
    authoritative.

**Acceptance criteria** - A Viewer cannot perform restricted write
actions. - A user cannot access another user's resource by changing an
identifier in a request. - Unauthorized and forbidden requests return
appropriate status codes.

### FR-03 --- Resource management (P0)

-   Authorized users shall register a resource with a name and required
    metadata.
-   Users shall view and update permitted resources.
-   Users with sufficient permission shall deactivate or remove a
    resource.
-   The system shall show resource/agent connection status based on
    recorded agent activity, not a fabricated value.
-   Resource records shall have an owner or tenant scope.

**Acceptance criteria** - Create, read, update, and delete/deactivate
operations persist in MongoDB. - Invalid resource data is rejected. -
Users cannot modify resources outside their scope.

### FR-04 --- Agent provisioning and identity (P0)

-   The system shall provide a secure method to provision an agent for a
    resource.
-   Agent credentials shall be cryptographically secure, high-entropy
    random tokens.
-   Agent credentials shall be stored as SHA-256 hashes; never plaintext.
-   Agent credentials shall be revocable immediately and rotatable.
-   The agent shall identify the resource it is authorized to report
    for.
-   The backend shall not trust a resource identifier supplied by an
    agent without checking the credential-resource association.

**Acceptance criteria** - A valid agent can authenticate for its
assigned resource. - An invalid, revoked, or mismatched credential is
rejected. - Agent secrets are not exposed in frontend bundles, logs, or
committed files.

### FR-05 --- Real system metric collection and ingestion (P0)

-   The agent shall collect a documented initial set of metrics: CPU
    utilization, memory utilization/usage, disk utilization/usage,
    hostname or resource identity, agent version, and collection
    timestamp.
-   The agent shall send metrics to the backend over HTTPS in deployed
    environments.
-   The backend shall validate payload shape, numeric ranges, timestamp,
    credential, and resource association.
-   The backend shall persist accepted metrics.
-   The agent shall use timeouts and bounded retries; repeated failures
    shall not create an unbounded queue.
-   The application shall display the latest metric timestamp and
    distinguish stale/offline data from current data.

**Acceptance criteria** - Metrics from a running agent are stored and
can be queried. - Malformed or unauthorized ingestion is rejected. -
Dashboard values are derived from persisted metric records. - If an
agent stops reporting, the UI eventually indicates stale/offline status
based on a documented threshold.

### FR-06 --- Monitoring dashboard (P0)

-   The dashboard shall display counts and summaries derived from
    database records.
-   It shall show registered resources, agent status, active alerts, and
    open incidents.
-   It shall show recent metrics and their timestamps.
-   It shall provide loading, empty, and error states.
-   It shall not present hardcoded values as live monitoring data.

**Acceptance criteria** - Dashboard values change when underlying
records change. - An empty account displays a meaningful empty state. -
API errors are shown without crashing the page.

### FR-07 --- Metric history and analytics (P1)

-   Authorized users shall view metric history over a selectable time
    range.
-   The UI shall visualize CPU, memory, and disk trends.
-   Aggregations shall be computed from stored data or a documented
    query strategy.
-   Missing data shall be represented honestly rather than interpolated
    as real measurements.

**Acceptance criteria** - Charts are backed by API/database results. -
Time filters change the returned data. - Empty ranges are handled
correctly.

### FR-08 --- Alert rules and alert lifecycle (P0)

-   Authorized users shall configure supported thresholds, initially
    including CPU, memory, and disk usage.
-   The backend shall evaluate accepted metrics against enabled rules.
-   A threshold breach shall create an alert.
-   Repeated measurements above the same threshold shall not create
    unlimited duplicate active alerts. Use a configurable 5-minute
    cooldown. Maintain one active alert per resource and alert rule.
    Track repeat occurrences instead of creating duplicate active alerts.
    Allow resolved alerts to trigger new alerts when conditions recur.
-   Users with permission shall acknowledge and resolve alerts.
-   Alerts shall include resource, metric, observed value, threshold,
    severity, and timestamps.

**Acceptance criteria** - A metric crossing a configured threshold
creates a persisted alert. - Repeated breaches follow the deduplication
rule. - Acknowledgement and resolution persist and appear in the UI.

### FR-09 --- Incident management (P0)

-   Authorized users shall create incidents manually or from alerts.
-   Incidents shall have a title, description, priority, status,
    resource association where applicable, and timestamps.
-   The system shall support this incident workflow: Open → Acknowledged
    → In Progress → Resolved → Closed. Permit valid forward transitions.
    Allow reopening a Resolved incident. Do not allow direct reopening of
    Closed incidents. Enforce all transitions on the backend.
-   Permitted users shall update status and add resolution notes.
-   The system shall preserve an incident history or audit trail for
    important changes.

**Acceptance criteria** - Users can create, view, update, and resolve
incidents according to permissions. - Invalid status transitions are
rejected if transitions are constrained. - Incident changes persist and
are reflected in the UI.

### FR-10 --- Audit logging (P0)

-   The system shall record important security and operational actions,
    including authentication events and changes to resources, alert
    rules, and incidents.
-   Audit entries shall include actor (when known), action, target,
    timestamp, and safe contextual metadata.
-   Secrets, passwords, and bearer tokens shall never be recorded.

**Acceptance criteria** - A tested action creates the expected audit
entry. - Audit records cannot be silently edited through ordinary user
endpoints. - Sensitive values are redacted.

### FR-11 --- Notifications (P1)

-   The system may provide in-app notifications for new alerts and
    incident updates.
-   Notification read/unread state shall persist if implemented.
-   External email or messaging integrations are out of initial scope
    unless time and configuration permit.

### FR-12 --- API documentation and health (P0)

-   The backend shall expose versioned REST endpoints under `/api/v1`.
-   The API shall have documented request/response schemas and
    authentication requirements.
-   A safe health endpoint shall report application availability.
-   API errors shall use a consistent JSON structure.

**Acceptance criteria** - Core endpoints are documented and can be
exercised independently. - Health check does not reveal secrets or
sensitive infrastructure details.

## 4. Non-functional requirements

### NFR-01 --- Security

-   Use password hashing, protected routes, server-side authorization,
    validation, rate limiting, secure secret handling, and HTTPS in
    production.
-   Apply least privilege to database and agent access.
-   Do not expose sensitive internal errors.

### NFR-02 --- Reliability

-   Handle missing records, invalid input, database outages, and agent
    connectivity loss gracefully.
-   Use bounded retries and timeouts for agent/API communication.
-   Do not report stale metrics as current.

### NFR-03 --- Maintainability

-   Use modular frontend features and backend modules.
-   Separate routes, controllers, services, validation, and persistence
    responsibilities.
-   Use consistent naming and formatting.
-   Document meaningful architectural decisions.

### NFR-04 --- Performance

-   Paginate potentially large resource, metric, alert, incident, and
    audit queries.
-   Add appropriate database indexes based on query patterns.
-   Avoid loading unbounded metric history.
-   Define sensible request limits.

### NFR-05 --- Usability and accessibility

-   Provide clear navigation, readable status labels, form feedback, and
    responsive layouts.
-   Provide loading, empty, success, and failure states.
-   Use accessible labels and keyboard-operable controls.

### NFR-06 --- Portability

-   Provide clear local setup instructions.
-   Use environment configuration rather than hardcoded machine-specific
    paths or URLs.
-   Use Docker Compose where it improves reproducibility.

### NFR-07 --- Observability

-   Log meaningful operational events with appropriate severity.
-   Include request/agent correlation identifiers where practical.
-   Never log credentials or secrets.

## 5. Data requirements

Initial conceptual entities:

  -----------------------------------------------------------------------
  Entity                              Key data
  ----------------------------------- -----------------------------------
  User                                Name, email, password hash, role,
                                      status, timestamps

  Resource                            Owner/scope, name, hostname, OS,
                                      status, timestamps

  Agent credential                    Resource association, credential
                                      hash, status, created/revoked
                                      timestamps

  Metric                              Resource, CPU, memory, disk,
                                      collection time, received time,
                                      agent version

  Alert rule                          Owner/scope, metric, operator,
                                      threshold, severity, enabled state

  Alert                               Resource, rule, observed value,
                                      threshold, severity, status,
                                      timestamps

  Incident                            Title, description, priority,
                                      status, resource/alert links,
                                      creator, assignee, timestamps

  Audit log                           Actor, action, target, timestamp,
                                      safe metadata

  Notification                        Recipient, type, message/reference,
                                      read state, timestamp
  -----------------------------------------------------------------------

Metric raw data retention is 30 days initially; retention is
configurable. Use TTL indexes or scheduled cleanup for raw metrics, while
ensuring retention does not delete data required by analytics.

Final field definitions, validation, indexes, retention, and deletion
behaviour must be documented before schema implementation.

## 6. API requirements

The following is an initial endpoint inventory, not a final API
contract. Request/response schemas and exact permissions must be defined
before implementation.

  -------------------------------------------------------------------------------------
  Area                    Example endpoint                      Purpose
  ----------------------- ------------------------------------- -----------------------
  Auth                    `POST /api/v1/auth/register`          Register

  Auth                    `POST /api/v1/auth/login`             Sign in

  Auth                    `POST /api/v1/auth/logout`            Sign out/invalidate
                                                                session as designed

  Users                   `GET /api/v1/users/me`                Current user

  Resources               `GET /api/v1/resources`               List resources

  Resources               `POST /api/v1/resources`              Register resource

  Resources               `GET /api/v1/resources/:id`           Resource detail

  Resources               `PATCH /api/v1/resources/:id`         Update resource

  Resources               `DELETE /api/v1/resources/:id`        Deactivate/delete
                                                                according to policy

  Monitoring              `POST /api/v1/monitoring/ingest`      Agent metric ingestion

  Monitoring              `GET /api/v1/resources/:id/metrics`   Metric history

  Alerts                  `GET /api/v1/alerts`                  List alerts

  Alerts                  `PATCH /api/v1/alerts/:id`            Acknowledge/resolve

  Alert rules             `/api/v1/alert-rules`                 Manage thresholds

  Incidents               `/api/v1/incidents`                   Incident CRUD/workflow

  Analytics               `/api/v1/analytics/overview`          Dashboard aggregates

  Audit                   `GET /api/v1/audit-logs`              Authorized audit
                                                                history

  System                  `GET /api/v1/health`                  Health check
  -------------------------------------------------------------------------------------

## 7. Validation and error handling

-   Validate all request bodies, route parameters, and query parameters
    on the server.
-   Reject unknown or invalid fields where appropriate.
-   Use consistent status codes: 400 for malformed/invalid requests, 401
    for unauthenticated, 403 for forbidden, 404 for missing resources,
    409 for conflicts, 429 for rate limits, and 500 for unexpected
    server errors.
-   Return a consistent error body containing a safe message and stable
    error code.
-   Log internal diagnostic details on the server with secrets redacted.
-   Never trust frontend validation alone.
-   Apply rate limits: login 5 failed attempts per 15 minutes per IP;
    registration 5 requests per hour per IP; agent ingestion 120 requests
    per minute per agent. All limits are configurable.

## 8. Testing requirements

Minimum test coverage areas:

1.  Registration, login, invalid credentials, and protected routes.
2.  Role and ownership authorization.
3.  Resource create/read/update/delete and invalid data.
4.  Agent authentication, valid ingestion, invalid payload, revoked
    credential, and resource mismatch.
5.  Metric persistence and historical retrieval.
6.  Threshold crossing, deduplication/cooldown, acknowledgement, and
    resolution.
7.  Incident creation, updates, and invalid transitions.
8.  Audit log creation and secret redaction.
9.  Dashboard API aggregation and empty states.
10. Frontend build and key user workflows.

Use an isolated test database. Tests must not modify production data.

## 9. Frigga Cloud assessment deliverables

The final submission must include:

-   A public GitHub repository.
-   Working React frontend.
-   Node.js/Express backend APIs.
-   MongoDB integration.
-   Validation and error handling.
-   Tests and documented test results.
-   README with project description, features, technologies,
    architecture, installation, run instructions, screenshots or demo,
    and Code0 AI development experience.
-   Three to five genuine Code0 development activities. Each activity
    must explain what Code0 assisted with, what was independently
    verified, and the outcome.
-   Live deployment and demonstration links if deployment is completed
    and verified.

## 10. Scope boundaries and known limitations

MVP scope: User authentication and authorization, resource management,
metric ingestion from the CloudOps agent, dashboard views, threshold-based
alerting with cooldown deduplication, incident lifecycle management,
audit logging, and basic analytics.

Initial release does not include: - Actual cloud resource provisioning
or billing integrations. - Kubernetes orchestration. - Microservices. -
Enterprise-grade distributed alerting. - Guaranteed 24/7 monitoring on
free hosting. - External email/SMS integrations unless explicitly
implemented. - Operating-system support that has not been tested.

Simulated seed/sample records may be provided for evaluation, but must
be clearly labelled as sample data. They must never be presented as
real-time measurements.

## 11. Definition of Done

A feature is complete only when: - Its acceptance criteria are met. -
The implementation follows the approved architecture. - Input validation
and authorization are present where required. - Relevant success and
failure paths are tested. - Tests pass and the build succeeds. - No
secrets are committed. - Documentation is updated. - The feature is
demonstrated using actual application behaviour.

A feature must be labelled **Planned**, **In Progress**,
**Implemented**, or **Verified** accurately. "Implemented" does not mean
"Verified."
