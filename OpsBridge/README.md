# OpsBridge — Connected Engineering Intelligence Hub

**Connect. Correlate. Resolve.**

OpsBridge is a MERN engineering workspace that records deployments, infrastructure alerts and incidents, then suggests potentially related events using a transparent, deterministic correlation rule.

> Assessment prototype. Source-tool labels (Jenkins, GitHub Actions, AWS CloudWatch and Prometheus) represent manually entered or simulated events. No live integrations, machine learning, LLM calls or production authentication are included. A correlation is a hypothesis, not verified root cause.

## Quick start

Prerequisites: Node.js **22.12+** (Node 22 LTS or newer), npm, a browser, and optionally MongoDB Atlas or a local MongoDB instance.

Open a terminal in this project's root (the folder containing `package.json`).

```powershell
npm ci
npm run demo
```

Open http://localhost:5173. Demo mode has preloaded events and uses temporary in-memory storage. Changes disappear when the backend restarts. You can inspect the API at http://localhost:4000/api/health.

### Run the actual MERN version with persistent MongoDB

1. Create an Atlas cluster or run local MongoDB.
2. In PowerShell, execute `Copy-Item .env.example .env` (macOS/Linux: `cp .env.example .env`).
3. Edit `.env` and put your connection string into `MONGODB_URI`. Do not commit credentials.
4. Stop demo mode with Ctrl+C; run `npm run dev`.
5. Open http://localhost:5173. Click **Load sample data** in the empty dashboard to populate the database (optional, only works on an empty workspace).

The API binds to loopback by default. The Vite proxy forwards `/api` to the backend. If you need to change API port, change `PORT` in `.env` and restart both processes.

## What's implemented

- Overview with real counts, seven-day activity chart, service health, recent timeline and correlations.
- Create, read, update, delete deployments, alerts and incidents; search and filter by service, environment, status and severity/priority.
- Rule-based event correlation with configurable 5–120 minute window (default 30).
- Create a linked incident from a valid match; prevents duplicate creation through the correlation endpoint.
- Link existing events to manual incidents; reject mismatched service/environment and protect referenced records from deletion.
- Resolve/reopen incidents; require resolution notes; track incident resolution time.
- Unified chronological timeline with deployment, alert, incident and resolution events.
- Analytics (incident counts, resolution rate, mean time to resolve).
- Seeded scenarios, reusable UI/form components, server-side validation, REST APIs, tests and optional GitHub Actions CI.

## Architecture

```mermaid
flowchart LR
  U[Engineer] --> R[React / Vite]
  R <-->|JSON over REST| E[Express / Node.js]
  E --> V[Validation and service logic]
  V --> C[Correlation and analytics]
  V --> M[Mongoose models / repository]
  M --> D[(MongoDB)]
  M -. Demo mode only .-> I[(Memory repository)]
```

The three collections are `deployments`, `alerts`, and `incidents`. Incident records reference deployment and alert ObjectIds; correlations are computed from current records rather than stored separately.

## Correlation rule

An alert matches a deployment when:

1. Service names match after trim and case normalization.
2. Environments match exactly.
3. Deployment status is not Running.
4. Alert time minus deployment time is nonnegative and at most the selected window (inclusive).

All valid pairs are shown; there may be multiple candidates. The system suggests investigating, not blaming, a deployment.

## Project structure

```text
OpsBridge/
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx, api.js, format.js, main.jsx, styles.css
│       ├── components/     # Form, details, reusable UI
│       └── pages/          # Dashboard, CRUD, correlations, timeline, analytics
├── server/
│   ├── index.js           # Entry point and storage selection
│   ├── app.js             # Express REST endpoints
│   ├── constants.js
│   ├── models/            # Mongoose schemas
│   ├── repositories/      # MongoDB and demo implementations
│   ├── services/          # Validation, correlation, analytics, seed
│   └── tests/             # Node tests and real MongoDB integration
├── docs/
│   ├── IMPLEMENTATION_GUIDE.md
│   ├── OpsBridge.postman_collection.json
│   └── CODE0_ACTIVITY_LOG.md
├── .github/workflows/ci.yml
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Commands

| Command | Purpose |
|---|---|
| `npm ci` | Install locked dependencies |
| `npm run demo` | Run demo backend + Vite frontend; no MongoDB |
| `npm run dev` | Run persistent MongoDB backend + Vite frontend |
| `npm test` | Run automated tests (no database required) |
| `npm run test:mongo` | Run integration test against dedicated test MongoDB server |
| `npm run build` | Generate production frontend in client/dist |
| `npm start` | Serve built frontend + API using MongoDB |
| `npm run start:demo` | Serve built frontend + temporary sample data |

After building, open http://localhost:4000 for the combined frontend and API. The production build is local-only by default, and does not imply production readiness.

## REST API

Base: `http://localhost:4000/api`

| Method | Path | Purpose |
|---|---|---|
| GET | /health | Connection mode and health |
| GET | /overview | Dashboard and analytics |
| GET | /timeline | Unified events; optional kind, service, environment filters |
| GET | /correlations?window=30 | Potential matches (window 5–120) |
| GET | /deployments, /alerts, /incidents | Lists; q, service, status, environment filters |
| GET | /deployments/:id, /alerts/:id, /incidents/:id | Single record |
| POST | /deployments, /alerts, /incidents | Create record |
| PATCH | /deployments/:id, /alerts/:id, /incidents/:id | Update allowed fields |
| DELETE | /deployments/:id, /alerts/:id, /incidents/:id | Delete if not referenced |
| POST | /incidents/from-correlation | Create linked incident from pair |
| POST | /demo/seed | Load sample dataset into empty workspace |

Import `docs/OpsBridge.postman_collection.json` in Postman and run the requests in order with the backend running. The collection creates its own scenario and deletes only the records created by its own requests.

## Assessment demo

1. Open the populated overview.
2. Navigate to Correlations, locate the **Payment API** pair (Jenkins v2.4.1; CloudWatch high CPU; 7 min).
3. Select 5 minutes: the Payment match disappears. Restore 30 minutes.
4. Click **Create incident** and inspect the linked deployment and alert.
5. Edit the incident: select Investigating, assign Platform team. Save.
6. Edit again: select Resolved and enter resolution notes. Save.
7. Inspect Timeline and Resolution Analytics. Explain that the alert has its own status and can be acknowledged/resolved separately.

## Test status

- 12 automated tests passed in the development environment.
- One real MongoDB integration test passed against a local isolated MongoDB 7.0 test server.
- The production frontend build succeeded; the combined Express static assets, demo startup and Vite API proxy were also verified.
- Full browser UI automation could not be completed in this environment because the installed Chromium launcher had no executable. The manual UI checklist in the guide is important.
- Atlas must be configured and verified with your own account/network. No external accounts or integrations were used.

## Limitations & next steps

This is a single-instance, small-data assessment prototype. Data is loaded for server-side correlation and aggregation; a production version should use indexed queries, pagination, incremental event processing, authentication, authorization, audit logs, rate limiting, database transaction/unique-index strategies and validated webhook ingestion. Event source labels are not proof of live integration. Service health is based only on tracked local events. Links are historical references; editing event timing may change whether a pair currently matches the rule. The included GitHub Actions workflow is provided but has not run on your own repository yet. Code0 usage must be personally completed and documented; see the activity log template.

## Further documentation

Read [docs/IMPLEMENTATION_GUIDE.md](docs/IMPLEMENTATION_GUIDE.md) for a from-start-to-finish guide, structure walkthrough, troubleshooting, test and submission checklist.
