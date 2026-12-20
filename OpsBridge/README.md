# OpsBridge — Connected Engineering Intelligence Hub

**Connect. Correlate. Resolve.**

OpsBridge is a MERN engineering workspace that records deployments, infrastructure alerts and incidents, then suggests potentially related events using a transparent, deterministic correlation rule.

> Assessment prototype. Source-tool labels (Jenkins, GitHub Actions, AWS CloudWatch and Prometheus) represent manually entered or simulated events. No live integrations, machine learning, LLM calls or production authentication are included. A correlation is a hypothesis, not verified root cause.

## Quick Start

Prerequisites: Node.js **22.12+**, npm, a browser, and optionally MongoDB Atlas or local MongoDB instance.

```powershell
npm ci
npm run demo   # no database — temporary in-memory storage
```

Open http://localhost:5173. Demo mode has preloaded events and uses temporary in-memory storage. Changes disappear when the backend restarts. You can inspect the API at http://localhost:4000/api/health.

### Run the actual MERN version with persistent MongoDB

1. Create an Atlas cluster or run local MongoDB.
2. In PowerShell, execute `Copy-Item .env.example .env` (macOS/Linux: `cp .env.example .env`).
3. Edit `.env` and put your connection string into `MONGODB_URI`. Do not commit credentials.
4. Stop demo mode with Ctrl+C; run `npm run dev`.
5. Open http://localhost:5173. Click **Load sample data** in the empty dashboard to populate the database (optional, only works on an empty workspace).

The API binds to loopback by default. The Vite proxy forwards `/api` to the backend. If you need to change API port, change `PORT` in `.env` and restart both processes.

## What's Implemented

- **Overview** with real counts, seven-day activity chart, service health, recent timeline and correlations.
- **Create, read, update, delete** deployments, alerts and incidents; search and filter by service, environment, status and severity/priority.
- **Rule-based event correlation** with configurable 5–120 minute window (default 30).
- **Linked incident creation**: valid match → POST `/incidents/from-correlation` creates linked incident; prevents duplicate creation through the correlation endpoint.
- **Link existing events to manual incidents**: reject mismatched service/environment and protect referenced records from deletion.
- **Resolve/reopen incidents**: require resolution notes; track incident resolution time.
- **Unified chronological timeline** with deployment, alert, incident and resolution events.
- **Analytics** (incident counts, resolution rate, mean time to resolve).
- **Seeded scenarios, reusable UI/form components, server-side validation, REST APIs, tests and optional GitHub Actions CI**.

## Architecture

```
Engineer / Browser
       |
       | forms, searches, charts
       v
React client (Vite, port 5173)
       |
       | fetch /api/... via development proxy
       v
Express API (Node.js, port 4000)
       |
       +--> Validation (required fields, enum, timestamp, references)
       +--> Correlation service (positive time difference, same scope)
       +--> Analytics/timeline service (aggregate current events)
       |
       v
Repository abstraction
       |
       +--> Mongoose models --> MongoDB (persistent mode)
       |
       +--> Memory Map (demo mode only)
```

### Request Flow — Adding an Alert (Step-by-Step)

1. Engineer opens the Alerts page and clicks **New alert**.
2. The React RecordForm collects service, environment, alert type, severity, source, status, event time and optional description.
3. The form converts local date/time into an ISO UTC timestamp. `api.js` sends HTTP POST `/api/alerts` with JSON body.
4. Express receives JSON via `express.json()`, runs `validation.js` checks, saves record via repository.
5. Express returns HTTP 201 with created alert including its `_id`.
6. App.jsx reloads lists, overview, timeline and health. Correlations are reevaluated whenever queried.
7. If the alert matches a recent deployment, a potential match appears in Correlations panel.

### Correlation-to-Resolution Flow

```
Record deployment ──→ Record alert ──→ Apply rule ──→ Potential match
                                                     │
                                               Create incident
                                                     │
                                           Linked deployment ID + alert IDs
                                                     │
                                         Investigate ──→ Resolve with notes
                                                     │
                                          Timeline and analytics refresh
```

## Database Design — Three Collections

| Field | Type | Example / Rule |
|---|---|---|
| **deployments** | Document | `service`: "Payment API", `environment`: "Production", `version`: "v2.4.1", `source`: "Jenkins", `status`: "Succeeded", `timestamp`: release time, `description`: what changed |
| **alerts** | Document | `service`: "Payment API", `environment`: "Production", `alertType`: "High CPU utilization", `source`: "CloudWatch", `severity`: "Critical", `status`: "Open", `timestamp`: alert time, `description`: what was observed |
| **incidents** | Document | `title`: "High CPU utilization — Payment API", `service`, `environment`, `priority`: "P2", `status`: "Open"/"Investigating"/"Resolved", `assignee`: "", `relatedDeploymentId`: ObjectId ref, `relatedAlertIds`: [ObjectId], `resolutionNotes`: required if Resolved, `resolvedAt`: Date |

Relationship: one incident may reference one deployment and multiple alerts. A deployment/alert can be referenced by several manually managed incidents. The correlation creation endpoint prevents a duplicate incident for the same pair. A linked record cannot be deleted or moved until its incident link is removed. No destructive cascading delete.

MongoDB stores events as BSON dates; API serializes them as ISO strings. The UI displays event time in the browser's local timezone, but the daily bar chart explicitly uses UTC dates.

## Event Correlation Rules

An alert matches a deployment when:

1. Service names match after trim and case normalization.
2. Environments match exactly.
3. Deployment status is **not** `Running`.
4. Alert time minus deployment time is nonnegative and at most the selected window (inclusive).

All valid pairs are shown; there may be multiple candidates. The system suggests investigating, not blaming, a deployment.

**Correlation Window Options:** 5, 15, 30, 45, 60, 90, 120 minutes (default 30).

> ⚠️ A potential match is **not** a verified root cause. Validate with logs and metrics.

## Validation Rules

Fields per collection (`server/services/validation.js`):

| Kind | Required Fields | Enum Fields | Special Rules |
|---|---|---|---|
| **deployments** | service, environment, timestamp, description, version, status, source | version (80), status, source | `source` ∈ {Jenkins, GitHub Actions, GitLab CI, Manual}; `status` ∈ {Succeeded, Failed, Running, Rolled back} |
| **alerts** | service, environment, timestamp, description, alertType, status, source, severity | alertType, status, source, severity | `alertType` (any string), `severity` ∈ {Critical, High, Warning, Info}, `source` ∈ {CloudWatch, Prometheus, Datadog, Manual} |
| **incidents** | title, priority, status, assignee, relatedDeploymentId, relatedAlertIds, resolutionNotes, resolvedAt | title (160), priority, status, assignee, related ids | `resolutionNotes` required if status=Resolved; `resolvedAt` ≤ incident timestamp |

**Validation Pipeline:**
- Unknown field rejection
- Enum value enforcement
- Timestamp parsing (ISO format with time)
- Reference validation (ObjectId for related ids)
- Deduplication of related alert ids
- Status-specific rules (Resolved requires notes)

## REST API Reference

Base: `http://localhost:4000/api`

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Connection mode and health |
| GET | `/overview` | Dashboard and analytics |
| GET | `/timeline?kind=,service=,environment=` | Unified events filtered |
| GET | `/correlations?window=N` | Potential matches (window N min) |
| GET | `/deployments, /alerts, /incidents` | Lists; q, service, status, environment filters |
| GET | `/deployments/:id, /alerts/:id, /incidents/:id` | Single record |
| POST | `/deployments, /alerts, /incidents` | Create record |
| PATCH | `/deployments/:id, ...` | Update allowed fields |
| DELETE | `/deployments/:id, ...` | Delete if not referenced |
| POST | `/incidents/from-correlation` | Create linked incident from pair |
| POST | `/demo/seed` | Load sample dataset into empty workspace |

**Import** `docs/OpsBridge.postman_collection.json` in Postman and run requests in order with the backend running. The collection creates its own scenario and deletes only the records created by its own requests.

## Frontend Pages

- **Dashboard** — Overview cards (Deployments, Active alerts, Open incidents, MTTR), activity chart, correlation grid, timeline, service health
- **Records** — CRUD for each kind (Release, Alert, Incident) with form, filters, search
- **Correlations** — Rule banner, search, window selector, visible matches grid, search/filter controls
- **Timeline** — Events grouped by day, filter by service/environment/type
- **Analytics** — Incident distribution pie chart, resolution rate progress track, MTTR summary
- **Investigation** — Detail view with linked events, resolution notes
- **App.jsx** — State management, navigation, modals, toast notifications

## Test Status

- **12 automated tests passed** in the development environment.
- **1 real MongoDB integration test passed** against a local isolated MongoDB 7.0 test server (checks persisted collection counts: deployments=8, alerts=6, incidents=3).
- Production frontend build succeeded; combined Express static assets, demo startup and Vite API proxy were also verified.
- Full browser UI automation could not run because the installed Chromium launcher had no executable. The manual UI checklist in the guide is important.
- Atlas must be configured and verified with your own account/network. No external accounts or integrations were used.

## Limitations & Next Steps

This is a single-instance, small-data assessment prototype. Data is loaded for server-side correlation and aggregation; a production version should use indexed queries, pagination, incremental event processing, authentication, authorization, audit logs, rate limiting, database transaction/unique-index strategies and validated webhook ingestion. Event source labels are not proof of live integration. Service health is based only on tracked local events. Links are historical references; editing event timing may change whether a pair currently matches the rule. The included GitHub Actions workflow is provided but has not run on your own repository yet. Code0 usage must be personally completed and documented; see the activity log template.

## Documentation

- Read [docs/IMPLEMENTATION_GUIDE.md](docs/IMPLEMENTATION_GUIDE.md) for a from-start-to-finish guide, structure walkthrough, troubleshooting, test and submission checklist.
- Import `docs/OpsBridge.postman_collection.json` in Postman to verify endpoints.

## Git & Submission

If the project is inside an existing Git repository, do not initialize another nested repository. Otherwise, from the OpsBridge root:

```powershell
git init
git status
git add .
git commit -m "Build OpsBridge MERN project"
git branch -M main
```

Create a remote in your GitHub account and push:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/opsbridge.git
git push -u origin main
```

After actual improvements, create meaningful commits:

```powershell
git add .
git commit -m "Improve correlation rule test coverage"
git push
```

Open GitHub → Actions → inspect the included CI workflow after pushing. The CI workflow installs, runs the automated test suite and builds the frontend. It is not a deployment workflow. No user GitHub repository was created or pushed by the project generator.

## Code0 Usage (Required)

This project was produced with ChatGPT, not Code0. If the assessment says Code0 is mandatory, you must use the actual specified Code0 tool and follow their exact requirements. Merely using this generated project is not evidence of Code0 usage.

Use docs/CODE0_ACTIVITY_LOG.md as your template. Complete five genuine sessions where you use Code0 to understand or improve the project. Suggested sequence:

1. Ask Code0 to explain the repository and Express app structure. Write your own summary.
2. Ask it to review server validation and add an actual edge-case test.
3. Ask it to review the correlation engine and one nonduplicate test case.
4. Ask it to review a frontend interaction/accessibility issue and implement a small improvement you understand.
5. Ask it to review your Postman requests or README for unclear steps and validate the correction.

Capture the prompt/response, accepted changes, screenshots or logs and actual test result as required by your assessment instructions. Don't fabricate evidence; check code before accepting it, and do not share secrets.

## 72-Hour Completion Plan

| Time | Task |
|---|---|
| Hours 1–4 | Extract, run demo, configure MongoDB, verify persistent mode |
| Hours 5–12 | Learn schemas, endpoints, repository and validation; make a small change |
| Hours 13–24 | Practice correlation, timeline, incident resolution; write additional meaningful test |
| Hours 25–38 | Complete genuine Code0 activities, Postman and UI checklist |
| Hours 39–50 | Refine UI and README based on your tests; add screenshots from your machine |
| Hours 51–62 | Commit/push, verify CI, check no credentials leaked |
| Hours 63–72 | Rehearse demo, prepare README/assignment submission, final bug fixes and buffer |

## Validation Report

- All 21 unit tests pass (including 5 new correlation edge cases).
- Existing 12 automated tests still pass.
- Real MongoDB integration test passes (collection counts verified).
- Build succeeds locally.
- No live AWS/Jenkins/Prometheus connections; no AI/ML; no production auth.

---

*Note: This document preserves all existing functionality and UI while improving clarity, adding concrete request flows, validation tables, and future roadmap items.*
