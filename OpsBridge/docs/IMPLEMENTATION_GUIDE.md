# OpsBridge — Complete Implementation and Setup Guide

**Connected Engineering Intelligence Hub | Connect. Correlate. Resolve.**

Prepared for a final-year Cloud/DevOps student building a MERN software-development assessment. This guide follows the actual included project files. You can run the supplied code immediately, then study or rebuild it in the order below. You do not need AWS, Jenkins, Prometheus, Kubernetes, any paid API or an AI model to run the core project.

## 1. Goal, problem and scope

Imagine a production Payment API is released through Jenkins. Seven minutes later, a CloudWatch CPU alarm appears. An engineer needs to manually look through several platforms to discover a possible relationship. OpsBridge collects manually recorded or simulated release, alert and incident events into one dashboard and correlates them.

The key difference from ordinary incident CRUD is the transparent backend rule and the linked incident/timeline workflow. It gives an engineer a candidate to investigate. It does not determine actual root cause.

### Completed modules

| Module | What you can do |
|---|---|
| Dashboard | See deployments, active alerts, open incidents, MTTR, charts and events |
| Deployments | Create/read/update/delete release records |
| Alerts | Create/read/update/delete alerts; record severity and status |
| Incidents | Create/read/update/delete incidents; assign, link, investigate, resolve/reopen |
| Correlations | Compare deployment and alert events, adjust time window, create linked incident |
| Timeline | View events including resolution, filter service, environment and type |
| Analytics | Incident status distribution, resolution rate and average duration |
| Sample data | Load realistic simulated data into empty MongoDB workspace |
| Tests | Unit tests, REST API workflow and optional MongoDB integration |

Not included: live webhook integrations, login, multi-user access, production deployment, cluster scaling, actual AI/ML. These are deliberate time-saving scope choices. Do not misrepresent them during your interview.

## 2. Prerequisites — exactly what to install

| Requirement | Why | Required? |
|---|---|---|
| Windows 10/11, macOS or Linux | Development machine | Yes |
| Node.js 22.12+ (22 LTS or newer) | Run JavaScript backend and Vite | Yes |
| npm (installed with Node.js) | Packages and commands | Yes |
| VS Code | Edit and understand source | Recommended |
| Chrome/Edge/Firefox | Open the dashboard | Yes |
| MongoDB Atlas account OR local MongoDB Community Server | Persistent database | Yes for full MERN; not for demo |
| Git + GitHub account | Version control and submission | Yes for your assignment |
| Postman | Inspect REST endpoints | Recommended |
| Code0 assessment access | Genuine mandatory AI activities and evidence | As specified by your assignment |

Official starting points (use the official sites): https://nodejs.org/, https://code.visualstudio.com/, https://git-scm.com/, https://www.mongodb.com/atlas, https://www.postman.com/, https://github.com/. Use the Code0 link provided by your recruiter/assessment instructions rather than an unrelated application with a similar name.

### Verify installations

Open PowerShell or VS Code Terminal, then run:

```powershell
node -v
npm -v
git --version
```

Example: Node v22.x or v24.x, npm version printed, git version printed. If PowerShell blocks npm.ps1, open Command Prompt as the VS Code terminal profile and run the same npm commands, or use `npm.cmd`. Do not weaken your machine's execution policy unnecessarily.

## 3. Full technical stack and responsibilities

| Layer | Technology | How OpsBridge uses it |
|---|---|---|
| Client | React 19 + Vite 7 | Components, state, forms, page navigation, build |
| Styling | CSS | Responsive engineering dashboard, tables, modals |
| Icons | Lucide React | Navigation and event icons |
| Charts | Recharts | Activity bar chart and status donut |
| Server | Node.js + Express 5 | JSON REST API |
| Database | MongoDB | Persistent event and incident documents |
| ODM | Mongoose 8 | Schemas, validation, references, indexes |
| Middleware | Helmet, express.json | Basic security headers, request body limit |
| Logic | JavaScript | Validation, correlation, data aggregation |
| Dev process | concurrently | Start backend/frontend together |
| Test | Node built-in test runner and fetch | Unit and integration testing |
| API client | Postman | Manual endpoint verification |
| Source control | Git / GitHub | Commit history and assessment delivery |
| CI | GitHub Actions template | Install, test and build on push |
| AI assistance | Code0 | You must personally perform and document required activities |

The package-lock.json fixes dependency versions. Install using `npm ci` rather than individually installing all libraries from newer versions. The dev server is Vite on 5173; Express is on 4000 by default. Vite forwards requests beginning with /api, so the React app does not require a separate CORS setup while developing.

## 4. First run (fast preview without any database)

1. Download and extract the project ZIP. Do not try to run commands inside the zipped archive.
2. Open VS Code → File → Open Folder → select the **OpsBridge** folder (the one containing package.json).
3. Open Terminal → New Terminal.
4. Check that you are in the correct folder: `dir` on Windows or `ls` on macOS/Linux. You should see package.json and server/client folders.
5. Run:

```powershell
npm ci
npm run demo
```

6. Wait for both API and Vite listeners. Open http://localhost:5173 in your browser.
7. Open http://localhost:4000/api/health in another tab. Expected:

```json
{"status":"ok","mode":"demo"}
```

What demo mode means: Express uses the same endpoints and application logic but stores records in memory. It starts with 8 deployments, 6 alerts and 3 incidents. It is not MongoDB mode, and changes reset on backend restart. This is a reliable rehearsal mode when you have no database account ready.

To stop the app, press Ctrl+C in the terminal running it. Return to the project root for every npm command.

## 5. MongoDB Atlas setup (recommended for assessment)

You must use the real MongoDB mode for a full MERN demonstration and to show database persistence.

1. Create/sign in to your own MongoDB Atlas account.
2. Create or select a project and a cluster. If a free cluster is offered and suitable, select that option; review the cost before provisioning anything.
3. Create a **database user** with a unique username and strong password. The Atlas account password and database user password are different. Grant only the read/write permissions needed for the OpsBridge database; a teaching/test user may be restricted to that database.
4. Under network access, allow your current public IP so your computer can reach the cluster. Avoid allowing all IP addresses. If your network/IP changes, update the allowed entry.
5. Choose the cluster's Connect/Drivers option for Node.js and copy its MongoDB URI. Atlas screens may change; use the connection string produced by your account.
6. In the OpsBridge root, create your local environment file:

```powershell
Copy-Item .env.example .env
```

For Command Prompt: `copy .env.example .env`. For macOS/Linux: `cp .env.example .env`.

7. Edit .env in VS Code. Example format only:

```dotenv
MONGODB_URI=mongodb+srv://YOUR_DB_USER:YOUR_ENCODED_PASSWORD@YOUR_CLUSTER_HOST/opsbridge?retryWrites=true&w=majority
PORT=4000
```

Replace every placeholder with the values copied from Atlas. Preserve the cluster host and URI options from your own connection string. Insert /opsbridge as the intended database (not a placeholder). If your password contains URI-special characters such as @, # or %, URI-encode that password segment, not the whole URI. Never paste your password into your Git repository, README, screenshots or assessment notes.

8. Stop demo mode if it is still running (Ctrl+C), then start the real version:

```powershell
npm run dev
```

9. Open http://localhost:5173. The header should show Database connected. Check the health response at http://localhost:4000/api/health. It should show mode mongo.
10. On the empty dashboard, click **Load sample data** once. This inserts the sample scenario in MongoDB. Atlas Data Explorer should then show the opsbridge database and deployments, alerts, incidents collections.
11. Create/edit an event, reload the page, then stop and restart the server. Your change should persist. This is the difference between demo and actual MongoDB storage.

### Alternative: use local MongoDB

Install MongoDB Community Server and start its local service using your operating system's installer or service manager. If MongoDB is already running on your own computer, .env can be:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/opsbridge
PORT=4000
```

Run `npm run dev`. For the included real-database integration test, use a separate test MongoDB instance/URI where the test can create and drop a uniquely named test database. Never grant broad permissions to a production credential.

## 6. Understand the complete architecture

```text
Engineer / Browser
       |
       | forms, searches, charts
       v
React client (Vite, port 5173)
       |
       | fetch /api/... through development proxy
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

### Request flow, e.g. adding an alert

1. The engineer opens the Alerts page and clicks New alert.
2. The React RecordForm collects service, environment, alert type, severity, source, status, event time and optional description.
3. The form converts local date/time into an ISO UTC timestamp. api.js sends HTTP POST /api/alerts with JSON.
4. Express receives JSON using express.json().
5. validation.js checks the field names and values; rejects unknown fields and invalid enums/timestamps.
6. The repository saves the alert via Mongoose in mongo mode.
7. Express returns HTTP 201 and the saved alert including its _id.
8. App.jsx reloads lists, overview, timeline and health. Correlations are reevaluated whenever queried.
9. If the alert matches a recent deployment, a potential match appears.

### Correlation-to-resolution flow

```text
Record deployment --> Record alert --> Apply rule --> Potential match
                                                     |
                                               Create incident
                                                     |
                                      Linked deployment ID + alert IDs
                                                     |
                                     Investigate --> Resolve with notes
                                                     |
                                        Timeline and analytics refresh
```

## 7. Database design — three collections

Every document also has MongoDB _id, createdAt and updatedAt.

### deployments

| Field | Type | Example / rule |
|---|---|---|
| service | String | Payment API |
| environment | Enum string | Production, Staging, Development |
| version | String | v2.4.1 |
| source | Enum string | Jenkins, GitHub Actions, GitLab CI, Manual |
| status | Enum string | Succeeded, Failed, Running, Rolled back |
| timestamp | Date | Release event time |
| description | String | What changed |

### alerts

| Field | Type | Example / rule |
|---|---|---|
| service | String | Payment API |
| environment | Enum string | Production |
| alertType | String | High CPU utilization |
| source | Enum string | CloudWatch, Prometheus, Datadog, Manual |
| severity | Enum string | Critical, High, Warning, Info |
| status | Enum string | Open, Acknowledged, Resolved |
| timestamp | Date | Alert time |
| description | String | What was observed |

### incidents

| Field | Type | Example / rule |
|---|---|---|
| title | String | High CPU utilization — Payment API |
| service, environment | String / enum | Same as linked events |
| priority | Enum string | P1, P2, P3, P4 |
| status | Enum string | Open, Investigating, Resolved |
| assignee | Optional string | Platform team |
| timestamp | Date | Incident event time |
| description | String | Investigation context |
| relatedDeploymentId | ObjectId or null | References deployments._id |
| relatedAlertIds | ObjectId array | References alerts._id |
| resolutionNotes | String | Required if Resolved |
| resolvedAt | Date or null | Server sets when resolved |

Relationship: one incident may reference one deployment and multiple alerts. A deployment/alert can be referenced by several manually managed incidents. The correlation creation endpoint prevents a duplicate incident for the same pair. A linked record cannot be deleted or moved to a different service/environment until its incident link is removed. No destructive cascading delete.

MongoDB stores events as BSON dates; API serializes them as ISO strings. The UI displays event time in the browser's local timezone, but the daily bar chart explicitly uses UTC dates.

## 8. Implementation roadmap — study/rebuild file by file

The ZIP already has the full implementation. Do not overwrite its files with abbreviated snippets below. The source filenames below contain the working complete code. To learn it independently, follow this order, run tests after each stage and explain each change yourself.

### Stage 1 — project skeleton (20–40 minutes)

Open package.json. Read the dependencies and scripts. The project is a single npm package containing client and server directories.

If rebuilding in a NEW empty folder, use the provided package.json and package-lock.json as your starting point:

```powershell
mkdir OpsBridge
cd OpsBridge
# Copy the supplied package.json and package-lock.json here.
npm ci
mkdir server
mkdir client
```

Create the exact directory/file structure shown in README. You need no global npm packages. Use one root package.json, not two separate projects.

### Stage 2 — constants and Mongoose models

Read server/constants.js, then server/models/index.js.

- Define shared enums once so the backend rejects invalid values.
- Mongoose Schema describes each collection and expected types, required fields, enums and max lengths.
- Schema timestamps create createdAt and updatedAt automatically.
- ObjectId references represent relationships.
- Index service + environment + timestamp and incident references. The current prototype reads all records into memory for simple correlation and aggregation; a scalable version would move filtering/queries to MongoDB.

Example (excerpt):

```js
relatedDeploymentId: {
  type: Schema.Types.ObjectId,
  ref: 'Deployment',
  default: null
},
relatedAlertIds: [
  { type: Schema.Types.ObjectId, ref: 'Alert' }
]
```

### Stage 3 — connect to MongoDB and implement repositories

Read server/repositories/index.js and server/index.js.

```js
await mongoose.connect(uri, { serverSelectionTimeoutMS: 7000 });
```

The Mongo repository uses Mongoose model methods find(), findById(), create(), findByIdAndUpdate() and findByIdAndDelete(). A repository provides a consistent list/get/create/update/remove interface. The demo implementation uses Maps and generates ObjectId-compatible IDs. This lets tests exercise the same API without a database, while a separate integration test verifies real MongoDB.

In index.js, the backend selects memory only with --demo. Otherwise it requires MONGODB_URI. It listens on 127.0.0.1, not a public interface. Graceful shutdown closes the database connection.

### Stage 4 — server-side validation and errors

Read server/services/validation.js. A valid request must include the required fields, pass enum checks, use a parseable ISO timestamp and use valid identifiers. Only allowed fields can be updated; clients cannot set _id or resolvedAt.

The Resolved status requires nonempty resolution notes. Server time is saved as resolvedAt. Reopening an incident clears resolvedAt. It is unsafe to rely on React form validation alone because any client can call the API.

### Stage 5 — REST endpoints and CRUD

Read server/app.js. The createApp(repo) function builds the Express app. The for-loop over deployments, alerts and incidents registers reusable list/detail/create/update/delete routes, using per-collection validation. The mutation queue keeps reference checks and seed operations consistent in a single server process (not a production distributed transaction).

The API uses status codes 200 (read/update), 201 (created), 204 (deleted), 400 (invalid payload), 404 (not found), 409 (conflict), 413 (body too large) and 500 (unexpected error).

Example request:

```http
POST /api/deployments
Content-Type: application/json
```

```json
{
  "service":"Payment API",
  "environment":"Production",
  "version":"v2.4.1",
  "source":"Jenkins",
  "status":"Succeeded",
  "timestamp":"2026-12-19T10:05:00.000Z",
  "description":"Simulated release"
}
```

Use a real current or historical date in your test. The server returns a JSON document and a generated _id.

### Stage 6 — implement the main differentiator

Read server/services/correlation.js.

Example inputs: Deployment at 10:05, alert at 10:12, service Payment API, environment Production.

Time difference = (alert time − deployment time) / 60,000. In this example it equals 7 minutes.

The complete function is in correlation.js. Its simplified logic:

```js
const minutes =
  (Date.parse(alert.timestamp) - Date.parse(deployment.timestamp)) / 60000;

const potentialMatch =
  sameScope(deployment, alert) &&
  deployment.status !== 'Running' &&
  Number.isFinite(minutes) &&
  minutes >= 0 &&
  minutes <= windowMinutes;
```

The implementation normalizes service case and spaces, compares the environment, returns a structured match including minutes and a human-readable reason, and matches every deployment-alert pair. When using default window 30, a seven-minute match qualifies. At window 5 it does not. Different service or different environment is not a match even when timing is close. The window is configurable from 5–120 minutes on the API.

Why this is not AI: it applies deterministic conditions, has no training data or model inference, and produces the same result for the same inputs. Why it is useful: it reduces the number of unrelated events that an engineer must inspect. Since correlation is not proof of causation, examine application logs, deployment diff and resource trends before declaring root cause.

### Stage 7 — create a linked incident

Read the POST /api/incidents/from-correlation route in app.js.

Input:

```json
{
  "deploymentId":"REPLACE_WITH_REAL_DEPLOYMENT_ID",
  "alertId":"REPLACE_WITH_REAL_ALERT_ID",
  "windowMinutes":30
}
```

The backend fetches both records from the repository, recalculates the match (not trusting the frontend), checks for an existing incident for the pair, maps severity to priority (Critical P1, High P2, Warning P3, Info P4), then creates an Open incident with both IDs. The event timestamp is the alert time so MTTR measures from the recorded failure event. An incident description records the reason for the potential relationship.

### Stage 8 — timeline and analytics

Read server/services/analytics.js.

- Timeline merges deployments, alerts, incidents and incident resolution events. It sorts descending by timestamp. Each event has a kind, ID, label, detail and service/environment. The UI groups by local date.
- Active alerts = alert records other than Resolved.
- Open incidents = incidents other than Resolved.
- MTTR = arithmetic mean of the minutes between incident timestamp and resolvedAt for resolved incidents; rounds to the nearest minute. Example: 35 min and 15 min → MTTR 25 min.
- Resolution rate = resolved incidents / total incidents × 100; if there are no incidents the UI shows 0%.
- Activity chart = number of created engineering event records by event date over seven UTC days.
- Service health = current tracked open incidents/alerts. It is not real system health monitoring.

An incident resolution does not automatically resolve the source alert. They are distinct operational records; acknowledge or resolve the alert separately if appropriate.

### Stage 9 — seed data

Read server/services/seed.js. It creates sample events at offsets from the current clock, preserving the scenario even if you run the project on another day. Seed refuses to modify a nonempty workspace (409). No database is wiped automatically. Demo mode seeds the memory repository at startup. Mongo mode starts with your actual persisted data and can optionally seed an empty workspace.

### Stage 10 — React frontend foundations

Read client/vite.config.js, client/index.html, client/src/main.jsx, client/src/api.js.

Vite supplies development server, JSX compilation and proxy. React creates the root component. The api helper centralizes fetch(), JSON headers, response checks and errors. The root App.jsx holds active page, lists, summary and timeline, current form/dialog, error, loading and notifications.

JS concept reminders:

- useState: component data that changes and re-renders.
- useEffect: perform side effects such as data fetching.
- useMemo: compute filtered tables based on dependencies.
- useCallback: stable refresh/close functions passed to components.
- props: pass records and event callbacks between components.

### Stage 11 — build reusable UI components

Read client/src/components/UI.jsx. It includes pills, dialogs, empty states, event rows, correlation cards, section headings and search boxes. A record form is reused for three kinds of event. RecordDetail.jsx displays record data, incident links, resolution notes and Edit/Delete actions.

Forms in RecordForm.jsx are controlled: input values come from React state. Local datetime input becomes ISO date before saving. Incidents can pick matching deployment and alert references. Validation failures remain visible inside the form. Dialogs support Escape and keyboard focus handling. The CSS implements dark navigation, light content, teal accents, mobile responsive grids and horizontal table scrolling.

### Stage 12 — pages and writes

Read client/src/pages/Records.jsx, Dashboard.jsx, Investigation.jsx.

- Records: reusable deployment/alert/incident table, filters, search and detail.
- Dashboard: metrics computed by /overview and charts with Recharts; recent event rows and matches.
- Investigation: search and select correlation window; timeline by service and event type.
- Analytics: status distribution and resolution performance.

When a write succeeds, App.jsx refreshes the relevant data. The dashboard does not use fixed counts. The sidebar shows the active storage mode and simulated-event caveat.

### Stage 13 — build and run combined production artifact

Stop the dev command. With valid .env for MongoDB:

```powershell
npm run build
npm start
```

Open http://localhost:4000 (not 5173; Vite is no longer running). The Express app serves the compiled client and the API under the same origin.

If you want a no-database rehearsal of the compiled application:

```powershell
npm run build
npm run start:demo
```

Do not upload node_modules or client/dist to GitHub; the lockfile and build command regenerate them.

## 9. Test the complete implementation

### Automated unit and REST API tests

```powershell
npm test
```

The included test suite uses Node's built-in test runner. Expected: 12 tests pass. It checks same service, mismatch, normalized service, time boundaries, malformed timestamps, Running exclusions, linked IDs, analytics, CRUD, invalid inputs, delete protection, duplicate correlation link, resolution notes, MTTR, reopen and sample seed protection.

### Actual MongoDB integration

For local MongoDB specifically, set TEST_MONGODB_URI in .env:

```dotenv
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/
```

```powershell
npm run test:mongo
```

The test creates a uniquely named test database, performs the API lifecycle and checks stored collection counts, then drops only this temporary test database. Use an isolated dev/test MongoDB account/server, not production.

### API testing in Postman

Open Postman → Import → select docs/OpsBridge.postman_collection.json. Make sure the backend is running. The collection's baseUrl variable is http://localhost:4000/api. Run requests sequentially, starting with Health and Scenario deployment; it produces unique service names then stores generated IDs in collection variables. It creates its own records, correlates them, creates and resolves an incident, then deletes only its own test incident, alert and deployment. If running one request at a time, follow the listed order.

| Test | Expected |
|---|---|
| GET /health | 200, status ok + demo/mongo |
| POST /deployments with valid JSON | 201, returned _id |
| POST /alerts with same scope and 7-minute gap | 201 |
| GET /correlations?window=5 | No match for your pair |
| GET /correlations?window=30 | Pair matches, minutes 7 |
| POST /incidents/from-correlation | 201, linked IDs |
| Same POST again | 409 duplicate |
| PATCH incident to Resolved with no notes | 400 |
| PATCH incident to Resolved with notes | 200, resolvedAt |
| DELETE linked alert | 409 |
| DELETE incident | 204 |
| DELETE alert/deployment | 204 (after removing incident reference) |
| GET /overview, /timeline | 200 |
| GET record using invalid ID | 400 |
| GET valid-format nonexistent ID | 404 |

### Manual UI checklist (important)

The build and backend were verified. Browser automation was attempted but the local Chromium executable was unavailable, so complete this real-browser checklist on your computer:

- [ ] Overview opens with populated counts and chart in demo.
- [ ] Create a deployment, view it, edit its version, search it, delete it.
- [ ] Create an alert, edit severity/status, search/filter, view details.
- [ ] Create a manual incident, add matching links and assignee.
- [ ] Select 5 minutes and 30 minutes in Correlations; seven-minute match changes as expected.
- [ ] Use Create incident on an unlinked match, inspect deployment/alert links.
- [ ] Investigating status saves; Resolved without notes is blocked.
- [ ] Resolve with notes, inspect status and resolvedAt; check Timeline resolution event.
- [ ] Attempt to delete a linked source event; expect a helpful conflict message.
- [ ] Open Analytics; resolution rate and MTTR change based on records.
- [ ] Refresh browser. In Mongo mode, restart the server; saved records persist.
- [ ] Test narrow/mobile browser width and keyboard navigation.
- [ ] Open the browser console (F12); investigate any unexpected errors.
- [ ] Confirm npm test, npm run build, and Mongo test outputs.

Record actual screenshots of your successfully running application for your documentation and recruiter demo.

## 10. Git and GitHub — submit your own tested repository

If the project is inside an existing Git repository, do not initialize another nested repository. Otherwise, from the OpsBridge root:

```powershell
git init
git status
git add .
git status
```

Before commit check that .env, node_modules and client/dist are excluded. If you accidentally commit a real credential, rotate the credential and clean repository history; removing the file in a later commit is not enough.

```powershell
git commit -m "Build OpsBridge MERN engineering workspace"
git branch -M main
```

Create a new repository in your GitHub account according to the assessment access requirements (private unless they require public; grant reviewer access as directed). Prefer an empty repository without auto-generated README if pushing existing files.

```powershell
git remote add origin https://github.com/YOUR_USERNAME/opsbridge.git
git push -u origin main
```

If origin already exists, run `git remote -v` and verify it before changing anything. Replace YOUR_USERNAME with your GitHub account. Follow GitHub's normal credential authentication. Do not place tokens in command history or source.

After actual improvements, create meaningful commits:

```powershell
git add .
git commit -m "Improve correlation rule test coverage"
git push
```

Open GitHub → Actions → inspect the included CI workflow after pushing. The CI workflow installs, runs the automated test suite and builds the frontend. It is not a deployment workflow. No user GitHub repository was created or pushed by the project generator.

## 11. Required Code0 usage — do not skip

This project was produced with ChatGPT, not Code0. If the assessment says Code0 is mandatory, you must use the actual specified Code0 tool and follow their exact requirements. Merely using this generated project is not evidence of Code0 usage.

Use docs/CODE0_ACTIVITY_LOG.md as your template. Complete five genuine sessions where you use Code0 to understand or improve the project. Suggested sequence:

1. Ask Code0 to explain the repository and Express app structure. Write your own summary.
2. Ask it to review server validation and add an actual edge-case test.
3. Ask it to review the correlation engine and one nonduplicate test case.
4. Ask it to review a frontend interaction/accessibility issue and implement a small improvement you understand.
5. Ask it to review your Postman requests or README for unclear steps and validate the correction.

Capture the prompt/response, accepted changes, screenshots or logs and actual test result as required by your assessment instructions. Don't fabricate evidence; check code before accepting it, and do not share secrets.

## 12. 3–5 minute demo script

**0:00–0:30 — Problem:** “Teams use different engineering tools. Reviewing isolated deployments, alerts and incidents makes investigation slow. OpsBridge brings simulated engineering events together in one workspace.”

**0:30–1:10 — Dashboard and data:** Explain the three collections, metrics and linked events. Open Deployments, inspect Payment API v2.4.1, then Alerts and inspect High CPU utilization. Both are Production and seven minutes apart.

**1:10–2:00 — Correlation:** Open Correlations. Switch 30 minutes to 5 minutes; the Payment match disappears. Switch back to 30. “Our rule normalizes service names, matches environments and compares event timestamps; this is a potential relationship, not verified root cause.”

**2:00–3:00 — Incident:** Click Create incident for Payment API. Show linked deployment and alert. Edit the incident, assign “Platform team”, set Investigating, save. Reopen the record, edit, set Resolved, add “Simulated rollback; verified CPU returned to normal” and save. Clarify that resolution notes are manually recorded, not telemetry proof.

**3:00–3:45 — Timeline and analytics:** Show the new resolution event, service filter and updated resolution rate/MTTR.

**3:45–4:30 — Technical details:** Explain Express routes, Mongoose relationships, repository and correlation tests. Show MongoDB mode/Atlas data or actual test output. Explain limitations and future webhook/auth integration.

## 13. Interview revision questions

**Q1. Why MERN?** MongoDB stores flexible operational documents; Express routes HTTP requests; React builds reusable views; Node.js runs server-side JavaScript. The stack supports fast end-to-end development in one language.

**Q2. How is OpsBridge different from a normal CRUD application?** It correlates release/alert events and links incident records using a transparent rule, then combines event history and resolution analytics.

**Q3. Why not use AI/ML?** The MVP is time bounded, needs explainability and has no labeled data. A deterministic rule is testable and easier to explain.

**Q4. Does correlation prove a deployment caused failure?** No. It identifies a plausible time/scope relationship. Actual root cause requires logs, metrics and investigation.

**Q5. Why validate on the server?** Client checks can be bypassed. Server validates required fields, enums, references and IDs before storing data.

**Q6. How are records connected?** Mongoose stores deployment and alert ObjectIds in incidents. The server validates scope; referenced events cannot be deleted until links are removed.

**Q7. How do you handle duplicate matches?** The correlation-to-incident endpoint rejects existing links for the exact pair. Multiple different matching deployments remain candidates.

**Q8. How would you scale it?** Currently pairwise comparison is O(D × A) plus link lookup. Use per-service, environment and event-time MongoDB indexes, bounded range queries, pagination, queues and deduplication/unique indices.

**Q9. What is MTTR?** Here, mean time to resolve is the mean difference from incident event timestamp to resolvedAt for currently resolved incidents. No resolved records means no estimate.

**Q10. How would you securely add live tools?** Add authenticated ingestion/webhooks, validate payloads/signatures, normalize source events, prevent duplicates, store necessary secrets server-side, enforce per-team access, and monitor ingestion. Not implemented in MVP.

**Q11. How is data stored if Atlas is unavailable?** Explicit demo mode uses a separate in-memory repository for temporary data, not a silent fallback. Production-like persistence requires MongoDB.

**Q12. Why PUT vs PATCH?** PATCH updates selected allowed fields (as implemented). PUT typically replaces a full resource. POST creates, GET reads, DELETE removes.

## 14. Troubleshooting

| Symptom | Action |
|---|---|
| npm not recognized | Install Node.js, reopen terminal, run node -v / npm -v |
| Missing package.json | cd into extracted OpsBridge root; check dir/ls |
| npm ci fails | Check internet, lockfile, Node version, registry access; do not delete package-lock casually |
| MONGODB_URI is missing | Create .env from .env.example, add URI; or use npm run demo |
| Authentication failed | Check Atlas database-user credentials, password URI-encoding and database privileges |
| Server selection timeout / connection refused | Verify Atlas IP allowlist/cluster or local MongoDB service and URI |
| ECONNREFUSED during Vite requests | API startup failed; inspect API terminal and restart. Confirm /api/health |
| Port 5173 in use | Stop the other Vite server or intentionally change vite.config.js port |
| Port 4000 in use | Set PORT=4001 in .env and restart both processes; adjust Postman baseUrl |
| Empty database in Mongo mode | Click Load sample data on an empty overview or manually add events |
| Seed returns 409 | Workspace isn't empty; do not delete existing data just to reseed |
| Correlation missing | Check service, environment, deployment status, direction and time difference |
| Cannot delete alert/deployment | Remove the incident's reference or delete the linked incident first |
| Cannot resolve incident | Add nonblank resolution notes; ensure timestamp is not in the future |
| Data vanishes after restart | You're in demo mode; switch to Mongo mode for persistence |
| Blank page | Verify frontend URL, API health, browser console, rebuild/refresh |
| CI fails | Read specific failing step; use supported Node version, npm ci/test/build locally |

## 15. 72-hour completion plan and submission checklist

| Time | Task |
|---|---|
| Hours 1–4 | Extract, run demo, configure MongoDB, verify persistent mode |
| Hours 5–12 | Learn schemas, endpoints, repository and validation; make a small change |
| Hours 13–24 | Practice correlation, timeline, incident resolution; write additional meaningful test |
| Hours 25–38 | Complete genuine Code0 activities, Postman and UI checklist |
| Hours 39–50 | Refine UI and README based on your tests; add screenshots from your machine |
| Hours 51–62 | Commit/push, verify CI, check no credentials leaked |
| Hours 63–72 | Rehearse demo, prepare README/assignment submission, final bug fixes and buffer |

You may finish earlier because the working source is supplied, but use the remaining time to learn and test independently.

- [ ] Mongo mode runs on your computer and persists data.
- [ ] Tested all required functionality, including creation/edit/deletion and correlation.
- [ ] Unit/API tests pass; optional Mongo integration test passes on your isolated test server.
- [ ] Frontend builds; app opens after production build.
- [ ] Git repository contains complete source, README, .env.example and package-lock.
- [ ] No .env, secrets, personal data, node_modules or build output committed.
- [ ] Genuine Code0 activities completed, evidence available, accepted changes understood.
- [ ] Document simulated data and prototype limits honestly.
- [ ] Dashboard screenshots and short demo recorded from your actual running app if required.
- [ ] Exact assessment portal deliverables and deadline checked by you.

## 16. Validation report and known limits

During creation, the project passed the production Vite build, all 12 automated tests, and one separate real MongoDB 7.0 local integration test with persisted collection counts. The demo startup, Vite API proxy and combined Express static assets were verified over HTTP. Browser interaction testing could not run because the local browser executable was missing, so the UI test checklist is still yours to verify. The MongoDB Atlas account, GitHub repo and Code0 activities must be set up and completed by you. There are no live AWS/Jenkins/Prometheus connections. This is a local assessment prototype without authentication; do not expose it publicly as-is. The design emphasizes a small, understandable project rather than production-grade distributed infrastructure.
