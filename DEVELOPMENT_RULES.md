# CloudOps --- Development Rules & AI Agent Instructions

**Project:** CloudOps --- Cloud Resource Monitoring & Incident
Management Platform\
**Status:** Mandatory development baseline

These rules apply to human contributors, Claude Code, Code0-assisted
workflows, and any other coding assistant working in this repository.

## 1. Source of truth

Before changing code, read: 1. `SYSTEM_ARCHITECTURE.md` 2. `SRS.md` 3.
`DEVELOPMENT_RULES.md`

If present, also inspect the current `PROJECT_STATUS.md`, relevant
module documentation, API specifications, and existing tests.

When documents conflict: - Do not silently choose one. - Identify the
conflict and explain it. - Propose the smallest correction. - Wait for
approval before changing an approved requirement or architecture.

The SRS defines required behaviour. The architecture defines system
boundaries. This file defines how work is performed.

## 2. AI coding agent operating rules

Claude Code is the primary coding agent in VS Code. Code0 is also
required by the Frigga Cloud assessment and must be used for genuine,
documented development activities.

Every AI coding task must follow this sequence:

1.  **Understand:** Restate the requested task and identify the relevant
    requirements.
2.  **Inspect:** Read the existing files, related modules, tests,
    package scripts, and Git status before editing.
3.  **Plan:** List files to create/change and explain the intended
    approach.
4.  **Check scope:** Identify dependencies, API changes, database
    changes, security implications, and possible regressions.
5.  **Implement:** Make only changes needed for the approved task.
6.  **Verify:** Run relevant tests, lint, type/build checks, or manual
    checks.
7.  **Report:** Summarize changed files, commands run, actual results,
    remaining issues, and documentation updates.

### AI must not

-   Invent completed functionality, test results, deployment URLs, or
    Code0 usage.
-   Replace entire files without first inspecting them and explaining
    why.
-   Change architecture, dependencies, authentication design, API
    contracts, or database schemas without identifying the impact and
    obtaining approval.
-   Delete user work, unrelated files, tests, or configuration.
-   Introduce placeholder buttons or fake metrics presented as live
    data.
-   Add packages without explaining why existing tools are insufficient.
-   weaken security checks to make a test pass.
-   Commit secrets, credentials, private keys, or real `.env` files.
-   Run destructive commands, database resets, migrations that drop
    data, or Git history rewrites without explicit approval.
-   Commit, push, create pull requests, or deploy unless the user
    explicitly authorizes that action.

### AI must

-   Prefer small, reviewable changes.
-   Preserve existing working behaviour.
-   Explain unfamiliar code in simple language when asked.
-   Mark assumptions clearly.
-   Ask one focused question when a missing decision blocks safe
    implementation.
-   Keep implementation and documentation aligned.
-   Report failures honestly; do not claim a command passed if it was
    not run.

## 3. Project architecture rules

-   Use a modular monolith for the Express backend.
-   Keep frontend and backend separated into `client/` and `server/`;
    keep the monitoring agent in `agent/`.
-   Keep backend modules grouped by business capability.
-   Use the flow: route → middleware/validation → controller → service →
    model/data access.
-   Keep controllers thin; business rules belong in services.
-   Keep database access out of React components.
-   Centralize frontend API communication in service modules.
-   Avoid circular dependencies and oversized files.
-   Do not introduce microservices or Kubernetes for the initial
    assessment scope.
-   Do not create abstractions without a real use case.

## 4. Naming and code style

-   Use descriptive names that communicate intent.
-   Use consistent camelCase for JavaScript variables and functions.
-   Use PascalCase for React components and model/class names.
-   Use kebab-case or the established convention for filenames
    consistently within each area.
-   Prefer `const`; use `let` only when reassignment is required.
-   Avoid `var`.
-   Use `async/await` for asynchronous flows.
-   Handle rejected promises and asynchronous errors.
-   Keep functions focused and reasonably small.
-   Avoid unexplained magic numbers; use named configuration/constants.
-   Add comments to explain non-obvious decisions, not to narrate every
    line.
-   Remove dead code, debug statements, and unused imports before
    completion.
-   Follow the formatter and lint rules configured in the repository.

## 5. Frontend rules

-   Build reusable components for repeated UI patterns.
-   Keep pages, feature logic, shared components, hooks, and API
    services organized.
-   Do not put API calls directly throughout presentation components;
    use the service layer.
-   Provide loading, empty, success, and error states for data-driven
    pages.
-   Validate forms for usability, but always rely on backend validation
    for enforcement.
-   Protect authenticated routes for navigation convenience; backend
    authorization remains mandatory.
-   Avoid hardcoded dashboard totals or fake live metric values.
-   Clearly label seed/sample data.
-   Make controls functional; do not display actions that do nothing.
-   Use responsive layouts and accessible labels, keyboard focus, and
    readable contrast.

## 6. Backend and API rules

-   Put application routes under `/api/v1`.
-   Keep route definitions separate from controller logic.
-   Put business logic in services.
-   Validate body, params, and query data at the API boundary.
-   Use a consistent response and error format.
-   Use correct HTTP methods and status codes.
-   Implement centralized error middleware.
-   Do not return stack traces or internal database errors to clients.
-   Enforce authentication, role permissions, and resource ownership on
    every protected operation.
-   Use pagination for potentially large collections.
-   Add timeouts and bounded retries for outbound requests.
-   Document endpoint purpose, authentication, validation, and response
    examples.
-   Provide a safe health endpoint.

## 7. Database rules

-   Define Mongoose schemas with appropriate types, required fields,
    validation, and indexes.
-   Document ownership and relationships.
-   Scope all user-facing queries to the authenticated user's permitted
    data.
-   Avoid unbounded metric queries.
-   Use pagination and time filters.
-   Do not store plaintext passwords or ordinary plaintext long-lived
    agent secrets.
-   Never connect tests to production databases.
-   Do not drop collections or reset persistent data without explicit
    approval.
-   Consider retention and growth for high-volume metric records.
    Metric raw data retention is 30 days initially; retention is
    configurable. Use TTL indexes or scheduled cleanup for raw metrics,
    while ensuring retention does not delete data required by analytics.
-   Update schema/API documentation when data structures change.

## 8. Security rules

-   Hash passwords using bcrypt.
-   Use a documented token/session strategy: JWT access tokens expire
    after 15 minutes and are kept in frontend memory; refresh tokens
    expire after 7 days, are stored in HttpOnly, Secure cookies with
    SameSite=Strict and CSRF protection, and support rotation and
    revocation.
-   Enforce server-side RBAC and ownership checks.
-   Validate and normalize untrusted input.
-   Configure CORS using environment-variable-defined allowed frontend
    origins; never use unrestricted origins in production; support local
    development and the eventual Vercel frontend domain.
-   Apply rate limits: login 5 failed attempts per 15 minutes per IP;
    registration 5 requests per hour per IP; agent ingestion 120
    requests per minute per agent. All limits are configurable.
-   Use HTTPS in deployed environments.
-   Store secrets in environment variables or hosting secret stores.
-   Keep `.env`, credentials, tokens, and private keys out of Git.
-   Maintain `.env.example` with placeholder values only.
-   Redact secrets from logs and error responses.
-   Use least-privilege database and agent credentials.
-   Rotate or revoke agent credentials when required.
-   Never put backend secrets in React environment variables or frontend
    bundles.

## 9. Monitoring agent rules

-   Collect only the metrics defined in the SRS.
-   Clearly identify supported operating systems and test each claimed
    platform.
-   Authenticate each agent and bind its identity to an authorized
    resource.
-   Use HTTPS in production, request timeouts, and bounded retries.
-   Do not trust resource identifiers supplied by an agent without
    credential binding checks.
-   Avoid collecting file contents, passwords, or unrelated personal
    information.
-   Report timestamps and distinguish collection time from server
    receipt time.
-   Ensure an agent cannot submit metrics for another user's resource.
-   Document installation, configuration, start/stop, and
    troubleshooting steps.

## 10. Testing and quality gates

For every feature: - Add or update unit tests for business logic. - Add
API tests for success and failure paths. - Test unauthenticated and
forbidden access where relevant. - Test invalid input, missing records,
and conflict cases. - Test database persistence using an isolated test
database. - Run the relevant test suite after changes. - Run lint and
production builds when configured. - Do not weaken or delete a test
merely to obtain a passing result. - Record exact commands and actual
outcomes.

### Minimum pre-merge checklist

-   [ ] Requirement and acceptance criteria satisfied.
-   [ ] Existing code inspected before modification.
-   [ ] No unrelated changes.
-   [ ] Validation and authorization covered.
-   [ ] Error handling covered.
-   [ ] Relevant tests pass.
-   [ ] Lint/build checks pass, if configured.
-   [ ] No secrets or generated junk committed.
-   [ ] Documentation updated.
-   [ ] Remaining limitations recorded.

## 11. Git and GitHub workflow

-   Use meaningful branch names, for example `feature/authentication` or
    `fix/metric-validation`.
-   Make small commits with clear messages.
-   Do not commit generated build output, dependency folders, local
    databases, or secrets.
-   Keep `.gitignore` current.
-   Review `git status` and the diff before committing.
-   Do not amend, reset, rebase, force-push, or delete branches without
    explicit approval.
-   Do not commit or push on the user's behalf without explicit
    approval.
-   The final repository must be public for examiner access, but secrets
    and private data must remain excluded.
-   Use GitHub Actions for automated checks when configured.

Suggested commit message examples: -
`feat(auth): add user registration and login` -
`feat(resources): add resource management APIs` -
`test(monitoring): cover authenticated metric ingestion` -
`docs: update local setup instructions` -
`fix(alerts): prevent duplicate active threshold alerts`

## 12. Environment and configuration

-   Keep separate local and production configuration.
-   Provide `.env.example` containing variable names and safe
    placeholders.
-   Validate required environment variables at application startup.
-   Never hardcode hostnames, credentials, API keys, or deployment URLs
    in source code.
-   Keep frontend public configuration distinct from backend secrets.
-   Document all required variables and where they are used.
-   Do not print secret values in terminal output or logs.

## 13. Code0 assessment evidence

Frigga Cloud requires three to five specific Code0 development
activities. Maintain a factual record in `docs/code0-activity-log.md`.

For each activity record: - Date. - Feature or task. - What Code0 was
asked to do. - What Code0 produced or helped investigate. - What the
developer independently inspected or tested. - Exact verification
evidence (test command/result, API response, or observed behaviour). -
Final outcome and any limitations.

Possible activities, to be recorded only after they actually happen: 1.
Understanding the existing repository and planning a module. 2.
Assisting with React component development. 3. Assisting with Express
API implementation. 4. Assisting with MongoDB model/query integration.
5. Assisting with debugging, refactoring, or test creation.

Do not invent activity records or attribute Claude Code work to Code0.
The final README must summarize three to five real activities.

## 14. Documentation rules

-   Keep `SYSTEM_ARCHITECTURE.md`, `SRS.md`, and this file aligned.
-   Document API changes and data model changes.
-   Maintain setup and run instructions in `README.md`.
-   Record actual test commands and results.
-   Distinguish Planned, In Progress, Implemented, and Verified.
-   Record known limitations honestly.
-   Update screenshots and demonstration links only after they exist and
    are checked.

## 15. Definition of Done

A task is done only when: 1. Its acceptance criteria are satisfied. 2.
Code follows the approved architecture and these rules. 3. Validation,
authorization, and error handling are appropriate. 4. Relevant automated
tests pass. 5. The application builds and the relevant workflow has been
checked. 6. No secrets or unrelated files are included. 7. Documentation
and status are updated. 8. The developer can explain the implementation.

**Final rule:** AI-generated code is a proposal until reviewed and
verified. A successful generation response is not proof that the
application works.
