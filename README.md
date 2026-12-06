# Habit and Activity Tracking System

CPE 334 Software Engineering Group Project · Semester 1/2026 · KMUTT  
**Theme 8: Habit and Activity Tracking System**

---

## 1. Team Members
| Name | Student ID | GitHub | Roles (Sprints 1–3 & Final Delivery) |
|---|---|---|---|
| Nitithorn Ketkaew | 67070505203 | [@SANOP19](https://github.com/SANOP19) | Author: P0 (#2), SRS & SDS context (#10, #11), Sprint 1 (F-01, F-03, F-05), Lab 5 deploy/CI & Lab 7 backend, Lab 6 corrections & releases (#69–#81, #90–#96), Sprint 2 contracts (#118), F-06, F-08, F-09, TEST-66, UAT handoff, Final release (planned, #136) · Reviewer: F-02, F-04, F-07, TEST-64/65, Baseline docs |
| Nara Kosiyaporn | 67070505218 | [@narakosi-dev](https://github.com/narakosi-dev) | Author: P1 server foundation (#12), SRS §4, SDS §1–4, Sprint 1 (F-02, F-04, E2E & Release Prep), Lab 5 Docker image/Compose (#46) & release (#48), Lab 6 UAT handoff & coverage review (#84, #85), F-04 entry-correction UI (#102), F-07, `v0.4.0-sprint2` (#125), Sprint 3 contracts, TEST-64/65, Final baseline docs · Reviewer: F-01, F-03, F-05, F-06, F-08, F-09, TEST-66, UAT & Releases |

---

## 2. System Overview & Architecture
Habit and Activity Tracking System is a web-based habit and activity tracking platform designed for university students and program managers.
- **Features:** program managers create and publish activity templates; participants set goals, log one entry per day (correctable for 7 days, with a revision history), see progress, change a goal's target, pause, resume or archive it, read its history and streak, see a weekly or monthly summary on the Goals page, and add reminder times to a goal with today's schedule shown in the app (nothing is sent).
- **Frontend:** React 18, TypeScript, Vite, Bootstrap 5 (Responsive Single Page Application with client proxy).
- **Backend:** Node.js 24 LTS, Express, TypeScript, Prisma ORM, PostgreSQL.
- **Security:** Session-based authentication stored in PostgreSQL, random 256-bit token delivered via HttpOnly/SameSite (and Secure in production) cookies, only SHA-256 token hashes stored in DB, bcrypt password hashing with salt rounds = 10, role-based access control (`PARTICIPANT` vs `PROGRAM_MANAGER`).
- **Testing:** Vitest, Supertest, React Testing Library, Playwright for End-to-End browser automation.

---

## 3. Prerequisites & Database Setup
Before setting up the project, ensure you have:
1. **Node.js:** v24.x LTS (v20+ supported)
2. **PostgreSQL:** v16+ or v18 running locally
3. **npm:** v10+

### Database Provisioning
Connect to your local PostgreSQL instance (via `psql` or pgAdmin) as superuser and create a dedicated role and two databases:

```sql
-- Create role (credentials are examples; use alphanumeric characters only)
CREATE ROLE habituser WITH LOGIN PASSWORD 'habitpassword';

-- Create development and test databases
CREATE DATABASE habittracker OWNER habituser;
CREATE DATABASE habittracker_test OWNER habituser;
```

> [!NOTE]
> Use alphanumeric characters (letters and digits only) for the password to avoid URL encoding complications in the `DATABASE_URL` and `DATABASE_URL_TEST` connection strings.

---

## 4. Environment Variables Setup
The server reads its configuration from `server/.env`. A template is provided at `server/.env.example`.

Copy the example file to `.env`:
```bash
cp server/.env.example server/.env
```

Configure your local PostgreSQL connection and seed passwords in `server/.env`:
```env
PORT=3000
DATABASE_URL="postgresql://<user>:<password>@localhost:<port>/<dbname>?schema=public"
DATABASE_URL_TEST="postgresql://<user>:<password>@localhost:<port>/<dbname_test>?schema=public"
SESSION_TTL_HOURS=24
TZ="Asia/Bangkok"

# Seed passwords (read by seed.ts, hashed with bcryptjs)
SEED_MANAGER_PASSWORD="your-strong-manager-password"
SEED_PARTICIPANT_PASSWORD="your-strong-participant-password"
```

> [!IMPORTANT]
> **Zero Secrets Policy:** Never commit `.env` or any production credentials into Git. Only placeholder variable names are permitted in documentation and `.env.example`.

---

## 5. Quickstart & Clean-Clone Protocol (NFR-06)
To setup and run the application from a clean repository clone:

### 5.1 Install Dependencies
```bash
# 1. Install root dependencies (Playwright, root scripts)
npm ci

# 2. Install server dependencies (runs "prisma generate" into server/node_modules)
cd server && npm ci && cd ..

# 3. Install client dependencies
cd client && npm ci && cd ..

# 4. Install Playwright Chromium browser binary for E2E tests
npx playwright install chromium
```

> [!NOTE]
> Run the server install from inside `server/` (as CI does). With `npm ci --prefix server` Prisma writes the client to the root `node_modules/.prisma` and the server cannot start.

### 5.2 Initialize Database (Migrations & Seed)
Ensure your PostgreSQL daemon is running, then run migrations on both dev and test databases, followed by seeding:

```bash
# 1. Apply committed migrations to development database (uses migrate deploy, no CREATEDB shadow DB needed)
npm run migrate
# (or: npm --prefix server run migrate:deploy)

# 2. Apply committed migrations to test database (required for test:server)
npm run migrate:test
# (or: npm --prefix server run migrate:test)

# 3. Seed initial accounts and template
npm run seed
```

### 5.3 Demo Accounts (from Seed)
Seeded accounts use reserved `.test` domains:
| Role | Email | Display Name | Password |
|---|---|---|---|
| Program Manager | `manager@example.test` | Dr. Morgan Staff | `${SEED_MANAGER_PASSWORD}` from `server/.env` |
| Participant 1 | `participant@example.test` | Alex Student | `${SEED_PARTICIPANT_PASSWORD}` from `server/.env` |
| Participant 2 | `participant2@example.test` | Blake Student | `${SEED_PARTICIPANT_PASSWORD}` from `server/.env` |

---

## 6. Running the Development Application
Start the backend and frontend development servers:

- **Option A (Separate terminals):**
  ```bash
  # Terminal 1: Backend API (runs on http://localhost:3000)
  npm run dev:server

  # Terminal 2: Frontend Client (runs on http://localhost:5173 with /api proxy)
  npm run dev:client
  ```

Open your browser and navigate to `http://localhost:5173`.

---

## 7. Testing & Verification

### 7.1 Running All Tests
```bash
# Run server, client, and e2e test suites
npm test
```

### 7.2 Running Individual Test Suites
```bash
# Server unit and integration tests (PostgreSQL):
npm run test:server

# Client component tests (React Testing Library + JSDOM):
npm run test:client

# End-to-End browser tests (Playwright):
npm run test:e2e

# NFR-04 Application Restart & Data Persistence verification:
npm run test:restart
```

> [!NOTE]
> `npm run test:restart` verifies NFR-04 by spawning an isolated server instance, logging an activity entry, killing the process with `SIGTERM`, launching a brand new server process, and reading back the entry to verify persistence. It automatically builds `server/dist` if not already present.

### 7.3 Production Builds & Docker / Compose
Verify that both TypeScript compilation and Vite bundling pass cleanly:
```bash
npm run build
```

Run the production container stack locally with Docker Compose (uses `.env` copied from `.env.example`):
```bash
cp .env.example .env
docker compose up --build -d   # db -> migrate (migrate + seed) -> app on http://localhost:3000
docker compose ps
curl http://localhost:3000/api/health
curl http://localhost:3000/api/ready
docker compose down            # keeps postgres_data volume so data persists across restarts
```

### 7.4 Cloud Deployment (GCP Cloud Run)
Production/demo releases deploy from `main` via GitHub Actions (`.github/workflows/deploy.yml`) using Workload Identity Federation (WIF) to Google Cloud Run (`asia-southeast1`) with Cloud SQL (`PostgreSQL`) and Secret Manager. See [`docs/labs/lab-05/deployment.md`](docs/labs/lab-05/deployment.md) for the full deployment, migration, rollback, and verification procedure.

---

## 8. Project Documentation
- **Project Brief:** [`docs/project-brief.md`](docs/project-brief.md)
- **Software Requirements Specification (SRS):** [`docs/srs.md`](docs/srs.md)
- **System Software Design Specification (SDS):** [`docs/system-sds.md`](docs/system-sds.md)
- **Feature Inventory:** [`docs/features.md`](docs/features.md)
- **Requirements Traceability Matrix:** [`docs/traceability.md`](docs/traceability.md)
- **Product Definition of Done:** [`docs/sprints/sprint-1/dod.md`](docs/sprints/sprint-1/dod.md)
- **Sprint Plan:** [`docs/sprints/plan.md`](docs/sprints/plan.md)
- **Sprint 1 Feature Contracts:**
  - F-01 Authentication & Session: [`docs/sprints/sprint-1/F-01-auth.md`](docs/sprints/sprint-1/F-01-auth.md)
  - F-02 Activity Template Management: [`docs/sprints/sprint-1/F-02-templates.md`](docs/sprints/sprint-1/F-02-templates.md)
  - F-03 Goal Setting: [`docs/sprints/sprint-1/F-03-goals.md`](docs/sprints/sprint-1/F-03-goals.md)
  - F-04 Daily Activity Logging & Correction: [`docs/sprints/sprint-1/F-04-logging.md`](docs/sprints/sprint-1/F-04-logging.md)
  - F-05 Progress & Privacy Isolation: [`docs/sprints/sprint-1/F-05-progress-privacy.md`](docs/sprints/sprint-1/F-05-progress-privacy.md)
  - PR7 Release Preparation: [`docs/sprints/sprint-1/PR7-release-prep.md`](docs/sprints/sprint-1/PR7-release-prep.md)
- **Sprint 2 Feature Contracts:**
  - F-06 Goal Revision, Pause & Archive: [`docs/sprints/sprint-2/F-06-goal-lifecycle.md`](docs/sprints/sprint-2/F-06-goal-lifecycle.md)
  - F-07 History & Streak: [`docs/sprints/sprint-2/F-07-history-streak.md`](docs/sprints/sprint-2/F-07-history-streak.md)
  - F-08 Progress Summaries: [`docs/sprints/sprint-2/F-08-summaries.md`](docs/sprints/sprint-2/F-08-summaries.md)
- **Sprint 3 Contracts & Plans:**
  - F-09 Reminder Schedule Placeholders: [`docs/sprints/sprint-3/F-09-reminders.md`](docs/sprints/sprint-3/F-09-reminders.md)
  - CC-05 Hardening, Usability & Regression: [`docs/sprints/sprint-3/CC-05-hardening.md`](docs/sprints/sprint-3/CC-05-hardening.md)
  - Remaining Work & Plan: [`docs/sprints/sprint-3/remaining-work.md`](docs/sprints/sprint-3/remaining-work.md)
- **Deployment & Operations:** [`docs/labs/lab-05/deployment.md`](docs/labs/lab-05/deployment.md)
- **Final UAT Cases & Handoff:** [`docs/uat/uat-cases-final.md`](docs/uat/uat-cases-final.md) · [`docs/uat/handoff-final.md`](docs/uat/handoff-final.md)
- **AI Tool Usage Declaration:** [`AI_USE.md`](AI_USE.md)
- **Contributing Guidelines:** [`CONTRIBUTING.md`](CONTRIBUTING.md)
