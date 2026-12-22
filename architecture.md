# System Architecture - The Sales Lead Management Tool

## 1. Goals and scope

The system gives dealership salespeople one workspace to receive, browse, inspect, and follow up on sales leads.

Current capabilities:

- Create leads and store customer/contact details.
- Browse a paginated lead inbox ordered by newest creation time.
- Filter inbox results by lead status and partial customer name.
- Open lead details and inspect the activity history, which the API returns newest-first.
- Create, edit, and persist `Call`, `Email`, or `Note` activities while a lead is open; closed leads have read-only activity history.
- Move an in-progress lead to `Closed`.
- Check API and database health.
- Show success/error toast feedback for API mutations; data loads use inline/loading states without toast noise.
- Use SQL row versions and concurrency conflict handling for lead/activity writes.

The solution is a React single-page application backed by an ASP.NET Core REST API and SQL Server. Authentication and authorization are not implemented in the challenge scope.

## 2. Architecture diagram

```mermaid
flowchart LR
    User[Salesperson]

    subgraph Browser[Browser SPA]
        Router[React Router]
        Pages[Inbox and lead detail pages]
        UI[React components and UI controls]
        Store[MobX sales lead store]
        Client[Axios API client]
        Toast[Toast provider/context]
        Router --> Pages --> UI
        Pages --> Store
        UI --> Store
        Store --> Client
        Toast -.-> UI
    end

    subgraph FrontendHost[Frontend delivery]
        Vite[Vite development server]
        Nginx[Nginx production container]
    end

    subgraph Backend[ASP.NET Core 9 API]
        Controller[SalesLeadsController]
        Service[SalesLeadService]
        Domain[SalesLead and SalesLeadActivity]
        EF[EF Core DbContext]
        Health[Database health check]
        OpenAPI[OpenAPI document]
        ExceptionHandler[Global exception handler]
        Controller --> Service --> Domain
        Service --> EF
        Health --> EF
        ExceptionHandler -.-> Controller
    end

    SQL[(SQL Server)]
    AppLogs[ASP.NET Core structured logs]

    User --> Router
    Client -->|Local development: Vite proxy to localhost:5137| Vite
    Vite -->|/api/v1| Controller
    Client -->|Docker: same-origin /api proxy| Nginx
    Nginx -->|backend:8080 on backend_default| Controller
    EF -->|SQL through EF Core| SQL
    Controller --> OpenAPI
    Backend --> AppLogs
```

The diagram shows the logical runtime boundaries. In development, React/Vite is served on
port `5174` and forwards `/api` traffic to ASP.NET Core on port `5137`. In the Docker
topology, Nginx serves the built SPA on host port `5174`, forwards `/api` to the backend
service on the shared `backend_default` network, and the backend exposes port `8080`.
SQL Server is the only durable data store in the deployed architecture.

The OpenAPI document is available at `http://localhost:5137/openapi/v1.json` when running
the backend with the HTTP launch profile, and at
`http://localhost:8080/openapi/v1.json` when running with Docker Compose.

## 3. Component responsibilities

| Component                           | Responsibility                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React SPA                           | Renders the inbox, lead workspace, activity timeline, and status/actions UI; observer components react to MobX store updates.                                                                                                                                                                                                                                                                                                                            |
| MobX sales lead store               | Owns shared inbox and detail data, loading/error state, filters, pagination, and activity updates; exposes observable state to React through `mobx-react-lite`.                                                                                                                                                                                                                                                                                          |
| Toast notification provider/context | Displays success, error, and informational feedback for API mutations; auto-dismisses and supports manual dismissal. Load states remain inline.                                                                                                                                                                                                                                                                                                          |
| Vite development server             | Serves the frontend with HMR on port `5174` and proxies `/api` to `VITE_API_PROXY_TARGET`, defaulting to the host API on port `5137`.                                                                                                                                                                                                                                                                                                                    |
| Nginx production container          | Serves the built SPA on container port `8080`, maps to host port `5174`, and proxies `/api` to `BACKEND_URL` (default `http://backend:8080`). It does not watch source files.                                                                                                                                                                                                                                                                            |
| React Router                        | Maps `/` to the inbox, `/leads/:leadId` to details, and unknown paths to the not-found page.                                                                                                                                                                                                                                                                                                                                                             |
| Axios API client                    | Sets the API base URL, 15-second timeout, JSON headers, and request cancellation.                                                                                                                                                                                                                                                                                                                                                                        |
| Frontend lead feature               | Separates pages, focused inbox/timeline/composer components, API calls, types, and the MobX store. Status filters apply on selection; customer-name search applies on submit; Clear filters resets both. A shared abort-controller hook cancels stale or unmounted read requests. The inbox page grows and scrolls when content exceeds the viewport. The timeline scrolls after 300px, and closed leads do not expose activity edit or create controls. |
| ASP.NET Core controller             | Exposes versioned routes, applies model binding and validation, and maps results to HTTP status codes.                                                                                                                                                                                                                                                                                                                                                   |
| Sales lead application service      | Coordinates use cases, database reads/writes, response mapping, and missing-lead behavior.                                                                                                                                                                                                                                                                                                                                                               |
| Domain entities                     | Encapsulate lead status, activity creation/editing, timestamps, and closing rules.                                                                                                                                                                                                                                                                                                                                                                       |
| EF Core DbContext                   | Maps entities to SQL tables and executes parameterized, asynchronous queries.                                                                                                                                                                                                                                                                                                                                                                            |
| Database configurations             | Configure table relationships, keys, required fields, and indexes.                                                                                                                                                                                                                                                                                                                                                                                       |
| EF Core migrations                  | Reproduce the database schema and seed/reset changes across environments.                                                                                                                                                                                                                                                                                                                                                                                |
| SQL Server                          | Provides transactional persistence for leads and activities.                                                                                                                                                                                                                                                                                                                                                                                             |
| Database health check               | Reports whether the API can connect to SQL Server.                                                                                                                                                                                                                                                                                                                                                                                                       |
| OpenAPI middleware                  | Publishes the development API contract at `/openapi/v1.json`.                                                                                                                                                                                                                                                                                                                                                                                            |
| Global exception handler            | Maps EF concurrency exceptions to `409 Conflict` and unexpected exceptions to `500`, with `ProblemDetails` responses.                                                                                                                                                                                                                                                                                                                                    |

## 4. Data model

### SalesLead

- `Id`: GUID primary key.
- `CustomerName`: required, maximum 150 characters.
- `Email`: optional, maximum 254 characters.
- `Phone`: optional, maximum 30 characters.
- `Message`: optional, maximum 2,000 characters.
- `CreatedAt`: server-side creation timestamp.
- `Status`: `New`, `InProgress`, or `Closed`.
- `RowVersion`: SQL Server row-version concurrency token.
- `Activities`: one-to-many collection.

### SalesLeadActivity

- `Id`: GUID primary key.
- `SalesLeadId`: required foreign key to `SalesLead`.
- `Type`: `Call`, `Email`, or `Note`.
- `Description`: required, maximum 1,000 characters.
- `CreatedAt`: server-side creation timestamp.
- `CreatedBy`: optional string reserved for future identity integration.
- `RowVersion`: SQL Server row-version token used for optimistic concurrency.

The lead-to-activity relationship is enforced by EF Core and SQL Server. Inbox reads order by `CreatedAt` descending with `Id` as a deterministic tie-breaker. Lead details return activities by `CreatedAt` descending and then `Id` descending. The current timeline caption says “Oldest first,” which does not match the API's newest-first response order.

## 5. API contract

Base route: `/api/v1/sales-leads`

| Method and route                                                         | Purpose                                                                                        | Important responses                                      |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `POST /sales-leads`                                                      | Receive and persist a lead.                                                                    | `201 Created`, `400` validation failure                  |
| `GET /sales-leads?page=1&pageSize=10&status=InProgress&customerName=Sam` | Retrieve a bounded inbox page with optional status and customer-name filters.                  | `200 OK`; page size 1-100                                |
| `GET /sales-leads/{id}`                                                  | Retrieve lead details and activities.                                                          | `200 OK`, `404` missing lead                             |
| `POST /sales-leads/{id}/activities`                                      | Add an activity and move an open lead to `InProgress`. Requires the current lead row version.  | `201 Created`, `400`, `409` for closed/stale lead, `404` |
| `PUT /sales-leads/{leadId}/activities/{activityId}`                      | Update activity type or description while the lead is open. Requires the activity row version. | `200 OK`, `400`, `409` for closed/stale activity, `404`  |
| `PATCH /sales-leads/{id}/status`                                         | Close an in-progress lead using its row version.                                               | `200 OK`, `400`, `409`, `404`                            |

JSON enum values are serialized as strings, such as `Call`, `Email`, `Note`, `New`, `InProgress`, and `Closed`. ASP.NET Core model validation protects DTO fields. Domain and application rules prevent closing a non-`InProgress` lead, adding an activity to a closed lead, and editing an activity belonging to a closed lead.

The create-activity request includes `salesLeadRowVersion`; update-activity and close-lead requests include `rowVersion`. These are Base64-encoded SQL Server row-version values returned by the corresponding lead/activity responses. Closed-lead activity writes return `409 Conflict` with `ProblemDetails`.

The inbox status filter accepts `New`, `InProgress`, or `Closed`. `customerName` performs a trimmed, case-insensitive partial match. The service applies filters before counting and paginating, so `totalCount` describes only matching leads.

## 6. Data flow

At a high level, browser interactions follow this unidirectional path:

```mermaid
sequenceDiagram
    actor Salesperson
    participant SPA as React SPA
    participant API as ASP.NET Core API
    participant Service as SalesLeadService
    participant DB as SQL Server

    Salesperson->>SPA: View or change lead data
    SPA->>API: JSON/HTTP request
    API->>API: Validate DTO and apply routing
    API->>Service: Execute application use case
    Service->>DB: EF Core query or transaction
    DB-->>Service: Entities or SQL error
    Service-->>API: DTO or domain/application exception
    API-->>SPA: JSON response or ProblemDetails
    SPA-->>Salesperson: Inline state, table/timeline, or toast feedback
```

The application has two data directions:

- **Read direction:** browser -> React pages/components -> MobX store -> Axios API client -> controller -> application service -> EF Core -> SQL Server -> DTO response -> MobX observable state -> observer-rendered UI.
- **Write direction:** browser form -> DTO validation -> domain/application validation -> EF Core save -> SQL transaction -> success response or `409/400/500` -> MobX store update or error feedback.

### 1. Lead inbox

1. `InboxPage` triggers the MobX store to send `GET /api/v1/sales-leads?page={page}&pageSize={pageSize}`; the request includes `status` on selection and `customerName` after the search form is submitted.
2. Vite proxies this request to `http://localhost:5137` in development.
3. `SalesLeadsController` validates the paging bounds and delegates to `SalesLeadService`.
4. The service applies optional status/name filters, counts the matching leads, and queries one page ordered newest-first.
5. SQL Server returns the filtered page; the API maps it and the matching total to `SalesLeadPageResponse`.
6. The MobX store updates loading, connected/offline, error, result, filter, and pagination state; observer components render those changes.
7. Loading, empty, offline, and page states are shown inline; no load toast is displayed.

### 2. Lead details

1. A lead link navigates to `/leads/{leadId}`.
2. `LeadDetailsPage` asks the MobX store to request `GET /api/v1/sales-leads/{leadId}`. A shared abort-controller hook cancels the request if the page unmounts or the route changes.
3. The service loads the lead and included activities without tracking for the read.
4. Activities are ordered newest-first in the application before DTO mapping.
5. The SPA renders the profile and a timeline with a maximum height of 300px and vertical scrolling, or a not-found/API-error state.
6. Loading and failure states are rendered inline; no load toast is displayed.

### 2.1 Docker deployment path

1. The backend Compose project starts SQL Server as `db` and the API as `backend` on the `backend_default` network. The API listens on container port `8080` and is published on host port `8080`.
2. The frontend Dockerfile builds the Vite application with Node, then copies the static build into Nginx.
3. The frontend Compose project joins the external `backend_default` network and publishes Nginx container port `8080` at host port `5174`.
4. Browser requests to `/api/...` are proxied by Nginx to `http://backend:8080`; browser and API share the frontend origin, so browser CORS is not used for this proxied path.
5. This is a production-style static container and does not provide Docker source watching/HMR. Rebuild the frontend image after source changes. For HMR, run `npm run dev` on the host; the Vite proxy defaults to `http://localhost:5137`, or can target the Docker-published API port `http://localhost:8080` through `VITE_API_PROXY_TARGET`.

### 3. Create or edit an activity

1. While the lead is open, the salesperson selects a type and enters a description; existing activities expose an edit control.
2. The composer calls `POST /sales-leads/{leadId}/activities` with the current lead row version; editing calls `PUT /.../activities/{activityId}` with the current activity row version.
3. Controller and DTO validation reject invalid payloads.
4. The service verifies the lead/activity and rejects writes when the lead is `Closed`.
5. Adding an activity changes an open lead's status to `InProgress`.
6. SQL Server commits the write; the API returns `201` or `200`. Closed-lead and stale-row-version conflicts return `409`.
7. The SPA adds or replaces the activity locally and preserves unsaved text on failure. For a closed lead, the timeline remains visible but the edit controls and composer are hidden.
8. The shared toast provider reports success or the server/fallback error.

### 4. Close a lead

1. The lead workspace sends `PATCH /sales-leads/{leadId}/status` with `{ "status": "Closed" }`.
2. The controller currently accepts only `Closed`.
3. The service loads the lead and activities, calls `SalesLead.Close()`, and saves the status.
4. The domain rejects closing a lead that is not `InProgress`; the API returns `400`.
5. The backend sets the original lead `RowVersion` before save and maps stale-write `DbUpdateConcurrencyException` failures to `409`; the UI displays the failure through inline and toast feedback.

## 7. Technology choices and justification

| Technology                               | Why it was chosen                                                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| React 19                                 | Declarative component model for an interactive inbox, detail workspace, and timeline.                                         |
| TypeScript 5                             | Static checking of API and component types and fewer client-side shape errors; `@/` resolves to `src` in Vite and TypeScript. |
| Vite 6                                   | Fast development serving, HMR, proxy configuration, and production bundling.                                                  |
| MobX / mobx-react-lite                   | Observable shared sales lead state and reactive React components for inbox and detail workflows.                              |
| Nginx                                    | Serves the compiled SPA and reverse-proxies API traffic in the frontend production container.                                 |
| React Router 7                           | Browser routes for the inbox and lead detail pages.                                                                           |
| Tailwind CSS 4                           | Utility styling provides responsive layouts and a consistent visual system.                                                   |
| Axios                                    | Shared timeout, JSON, environment base URL, and request-cancellation configuration.                                           |
| ASP.NET Core 9                           | Typed controllers, dependency injection, OpenAPI, validation, CORS, health checks, and exception handling.                    |
| EF Core 9                                | Relational mapping, migrations, parameterized queries, and async database operations.                                         |
| SQL Server                               | Relational constraints and transactions suitable for lead/activity persistence.                                               |
| xUnit/InMemory                           | Fast service tests without requiring SQL Server for domain and persistence behavior.                                          |
| Vitest/Testing Library                   | Tests visible behavior through accessible React interactions and browser-like DOM APIs.                                       |
| HealthChecks                             | Exposes API/database readiness in a small operational endpoint.                                                               |
| Toast provider/context                   | Provides reusable, dismissible success/error notifications in the SPA.                                                        |
| ProblemDetails/global exception handling | Returns structured validation, server, and concurrency conflict responses.                                                    |

## 8. Reliability and maintainability

- API controllers remain thin; application services coordinate use cases and EF Core.
- Domain entities contain status and activity rules instead of relying only on controllers.
- DTOs keep public API contracts separate from persistence entities.
- EF Core migrations are the source of database schema changes.
- Database reads use `AsNoTracking`; writes use save operations and cancellation tokens.
- Page size is bounded and totals/counts are kept in the API response.
- CORS is restricted by `FrontendOrigin`, which defaults to the host Vite origin `http://localhost:5174`. Same-origin Vite/Nginx proxy requests do not require browser CORS.
- Docker Compose uses a shared external `backend_default` network; backend service DNS is `backend:8080`, while the host-published API port is `8080`. Local Vite development remains configured for API port `5137`.
- The frontend Docker image is static production hosting; source edits require a rebuild. Host-run Vite provides HMR.
- SQL Server row-version concurrency tokens are implemented for lead and activity writes. Frontend types and API wrappers submit and retain these tokens for activity creation/update and lead closure. Activity history is read-only once its lead is closed; the UI hides write controls and the API rejects write attempts.
- Customer PII is not intended for logs or health responses.
- Authentication, authorization, audit identity, and multi-tenancy are explicitly deferred until the production requirements define them.
- Before production, add HTTPS enforcement, secrets management, durable migration deployment, least-privilege SQL access, and data retention controls.

## 9. Observability strategy

### Current implementation

- ASP.NET Core emits framework and application logs according to `Logging` configuration.
- The global exception handler records concurrency conflicts at warning level and other unhandled exceptions at error level, including the HTTP method and request path.
- `GET /health` performs `CanConnectAsync` on SQL Server and returns `200` for healthy or `503` for unhealthy.
- The health response identifies the `database` check status.
- OpenAPI exposes the current route contract in Development.
- The SPA exposes operational state to users through loading indicators, connected/offline status, inline error states, and success/error toasts for mutations.
- No PII or lead payloads are intentionally included in the implemented database-health or exception responses.

| Signal        | Implemented today                                         | Primary use                                                                |
| ------------- | --------------------------------------------------------- | -------------------------------------------------------------------------- |
| Logs          | ASP.NET Core logging and the global exception handler     | Diagnose unexpected failures and database concurrency conflicts.           |
| Health        | `GET /health` plus the database connectivity check        | Signal API/database availability to deployers and container orchestration. |
| Metrics       | Not yet implemented                                       | Planned for request rates, latency, errors, and database health.           |
| Tracing       | Not yet implemented                                       | Planned for browser-to-API-to-SQL request correlation.                     |
| User feedback | Frontend loading, offline, inline error, and toast states | Communicate request outcome without PII-heavy telemetry.                   |

### Recommended production extension

- **Structured logs:** include timestamp, severity, environment, request ID, trace ID, route template, status code, and duration. Log validation and exceptions without names, emails, phone numbers, message bodies, or SQL credentials.
- **Metrics:** collect request count, latency, 4xx/5xx rate, active requests, EF Core/SQL latency, database failures, and health status.
- **Tracing:** propagate browser/API trace context and instrument controller use cases and SQL operations. Do not place PII or lead payloads in span attributes.
- **Alerting:** alert for sustained 5xx errors, high latency, database unhealthy state, or migration/readiness failures.
- **Operations:** publish dashboards, define alert ownership and incident response, restrict telemetry access, and set retention for logs and traces.

The current health check is a foundation; distributed telemetry can be added as OpenTelemetry exporters without changing the controller/service/domain boundaries.

## 10. GenAI assistance in the design phase

GitHub Copilot was used as a design and implementation assistant during the challenge.

| Design task                   | How GenAI assisted                                                                                                               | Human verification                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Requirements decomposition    | Proposed an SPA/API/database component model and identified inbox, detail, activity, and close-lead use cases.                   | Confirmed every capability against the actual pages and API routes.                                            |
| API and data design           | Suggested versioned REST routes, DTO boundaries, pagination, and optimistic-concurrency row versions.                            | Reviewed controller contracts, EF entities, migrations, and domain methods against the implemented behavior.   |
| Frontend structure            | Suggested separating pages, lead components, API types/calls, and shared UI feedback.                                            | Checked the resulting source tree and React tests.                                                             |
| Reliability and observability | Prompted consideration of validation, stale writes, health checks, structured logging, PII-safe telemetry, metrics, and tracing. | Kept documented observability explicitly divided into implemented behavior and production recommendations.     |
| Architecture documentation    | Drafted diagrams and a component narrative, then helped reconcile the narrative with the repository.                             | Added deployment details, identified the Docker networks and ports, and removed unsupported production claims. |

GenAI-generated suggestions were not treated as authoritative. The design was reconciled with
the actual repository: controller routes, EF Core entities, migrations, frontend API calls,
test suites, Docker Compose files, Vite configuration, and health-check implementation.
Domain rules and security-sensitive choices were reviewed manually.

Before finalizing the architecture, the implementation was checked with build/test
commands and runtime behavior. This verification matters because the final document
distinguishes implemented authentication/observability boundaries from future production
needs: authentication and authorization are not implemented, distributed tracing and
production metrics are not currently configured, and HTTPS/secrets/data-retention controls
remain production work.
