# Northside Digital — Full Stack Assessment Documentation

This document describes the **medesign** monorepo: what each part does, how it maps to the assessment brief, and **how to run and verify** each task end-to-end.

---

## Table of contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Repository layout](#3-repository-layout)
4. [Prerequisites](#4-prerequisites)
5. [Initial setup](#5-initial-setup)
6. [Environment variables](#6-environment-variables)
7. [Running the stack](#7-running-the-stack)
8. [Task-by-task verification](#8-task-by-task-verification)
   - [Task 1.1 — Campaign Dashboard UI](#task-11--campaign-dashboard-ui)
   - [Task 1.2 — AI Creative Brief Builder](#task-12--ai-creative-brief-builder)
   - [Task 2.1 — Campaign Management REST API](#task-21--campaign-management-rest-api)
   - [Task 2.2 — AI Content Generation Microservice](#task-22--ai-content-generation-microservice)
   - [Task 2.3 — Real-Time Notification System](#task-23--real-time-notification-system)
   - [Section 3 — Speed & practical tasks](#section-3--speed--practical-tasks)
9. [Build and production notes](#9-build-and-production-notes)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Overview

| Goal | Implementation |
|------|----------------|
| **Frontend** | React (Vite) + Tailwind + Recharts + jsPDF; dashboard data from static JSON; AI brief via server proxy |
| **Campaign API** | Express + PostgreSQL + JWT + Zod + soft delete + rate limiting + OpenAPI spec |
| **AI microservice** | Standalone Express app: copy (SSE), social captions, hashtags, health |
| **Notifications** | Socket.io on campaign API + alert rules in DB + React bell UI |
| **Speed tasks** | Reference files under `speed-tasks/` |

The **assessment PDF** (as reflected in the project plan) expects **runnable code**, **schema SQL**, **OpenAPI**, **Docker** where specified, and **README-style** run instructions. **Public cloud deployment** (Vercel, Netlify, etc.) is **not** a mandatory scored item in that brief; optional hosting is documented in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

**Default URLs (development)**

| Service | URL |
|---------|-----|
| Web app | http://localhost:5173 |
| Campaign API | http://localhost:3001 |
| AI microservice | http://localhost:3002 |
| PostgreSQL (Docker) | `localhost:5432` (user `agency`, db `agency`) |

---

## 2. Architecture

```mermaid
flowchart TB
  subgraph browser [Browser]
    Web[apps/web]
  end
  subgraph backend [Node services]
    API[apps/campaign-api]
    AI[apps/ai-service]
  end
  subgraph data [Data]
    PG[(PostgreSQL)]
  end
  Web -->|REST + JWT| API
  Web -->|optional direct calls| AI
  Web -->|Socket.io + JWT| API
  API --> PG
  AI -->|OpenAI API| LLM[OpenAI]
  API -->|OpenAI API| LLM
```

- **Dashboard (Task 1.1)** reads **`/public/data/campaigns.json`** in the browser (no hardcoded campaign rows in JSX). Optional **Sync from API** uses `GET /campaigns` after login.
- **Creative brief (Task 1.2)** calls **`POST /brief/generate`** on the campaign API so the **OpenAI API key never ships to the client**.
- **Campaign API (Task 2.1)** owns CRUD, auth, alerts list, brief proxy, and **Socket.io** for Task 2.3.
- **AI microservice (Task 2.2)** is a **separate** process (and Docker image) for `/generate/*` endpoints.

---

## 3. Repository layout

| Path | Purpose |
|------|---------|
| `apps/web/` | Vite React app: dashboard, brief wizard, notification bell |
| `apps/web/public/data/campaigns.json` | Mock campaign + daily trend data (Task 1.1) |
| `apps/campaign-api/` | Campaign REST API, JWT, brief proxy, Socket.io, alert engine |
| `apps/ai-service/` | LLM microservice + Dockerfile |
| `database/schema.sql` | PostgreSQL tables: `users`, `campaigns`, `alert_rules`, `alerts`, … |
| `openapi/campaign-api.yaml` | OpenAPI 3 description of the campaign API |
| `docker-compose.yml` | PostgreSQL + optional `ai-service` image |
| `speed-tasks/` | Section 3 artifacts (Q1–Q5) |
| `.env.example` | Template for secrets and ports |

---

## 4. Prerequisites

- **Node.js** 18 or newer  
- **npm** (workspaces)  
- **PostgreSQL** 16+ (via **Docker Compose**, **Homebrew**, or any host) — see [README.md](README.md) if `docker: command not found`  
- **Docker** — optional; only required if you start Postgres or the AI service via `docker compose`  
- **PostgreSQL client** (`psql`) on your PATH to apply `database/schema.sql`  
- **OpenAI API key** for AI-powered features (brief, AI microservice)

---

## 5. Initial setup

Run these from the **repository root** (`medesign/`).

1. **Copy environment file**

   ```bash
   cp .env.example .env
   ```

2. **Edit `.env`** — set at minimum:
   - `DATABASE_URL` — default from `.env.example` matches Docker Compose Postgres
   - `JWT_SECRET` — long random string for production
   - `OPENAI_API_KEY` — required for Task 1.2 brief and Task 2.2 AI routes

3. **Start PostgreSQL** — use Docker (`docker compose up -d postgres` or `npm run postgres:up`) **if** the `docker` CLI is available. If you see **`docker: command not found`**, use Homebrew or another Postgres instead — see **[README.md — Start PostgreSQL](README.md#start-postgresql)**.

4. **Apply schema**

   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   ```

   If `psql` cannot resolve `DATABASE_URL`, export it first, e.g.:

   ```bash
   export DATABASE_URL=postgresql://agency:agency@localhost:5432/agency
   psql "$DATABASE_URL" -f database/schema.sql
   ```

5. **Install dependencies**

   ```bash
   npm install
   ```

6. **Frontend env (optional)** — copy `apps/web/.env.example` to `apps/web/.env` if you need to override API URLs (defaults target localhost).

On first start, the **campaign API seeds** a demo user and sample campaigns if the `users` table is empty:

- Email: `manager@agency.test`  
- Password: `agency123`

---

## 6. Environment variables

| Variable | Used by | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | campaign-api | PostgreSQL connection string |
| `JWT_SECRET` | campaign-api | Signs and verifies JWTs |
| `CAMPAIGN_API_PORT` | campaign-api | Default `3001` |
| `CORS_ORIGINS` | campaign-api | Comma-separated allowed origins (e.g. Vite dev server) |
| `OPENAI_API_KEY` | campaign-api, ai-service | OpenAI calls (brief + generation) |
| `OPENAI_MODEL` | campaign-api, ai-service | Model name (e.g. `gpt-4o-mini`) |
| `AI_SERVICE_PORT` | ai-service | Default `3002` |
| `VITE_CAMPAIGN_API_URL` | web | Campaign API base URL |
| `VITE_AI_SERVICE_URL` | web | AI microservice base URL (if you wire UI tests) |

Campaign API and AI service load `.env` from the **repo root** first (see `dotenv.config` paths in each app’s `src/index.ts`).

---

## 7. Running the stack

Use **three terminals** in development:

```bash
# Terminal 1 — Campaign API (DB + HTTP + WebSocket)
npm run dev:campaign-api

# Terminal 2 — AI microservice
npm run dev:ai-service

# Terminal 3 — Frontend
npm run dev:web
```

**Health checks**

```bash
curl -s http://localhost:3001/health
curl -s http://localhost:3002/health
```

**Docker: build and run AI service only** (Postgres must be up; set `OPENAI_API_KEY` in `.env`):

```bash
docker compose build ai-service
docker compose up -d postgres ai-service
```

---

## 8. Task-by-task verification

Use this section as a **manual test checklist** when demonstrating or grading the assessment.

---

### Task 1.1 — Campaign Dashboard UI

**What to verify:** Sidebar (clients/campaigns/settings views), KPI cards, 30-day line chart, sortable/filterable table with status badges, date presets (7d / 30d / 90d / Custom), responsive layout, dark mode with persistence, **data from JSON only** (no inline metric arrays in JSX).

**Steps**

1. Start **only** the web app if you want to prove JSON-only behavior:  
   `npm run dev:web`  
   Open http://localhost:5173 — you should land on **`/login`**. Sign in, then open **`/dashboard`** (or `/` which redirects there when authenticated).

2. Confirm **Campaigns** on `/dashboard`:
   - KPIs (Impressions, Clicks, CTR, Conversions, Spend, ROAS) match aggregates from [`apps/web/public/data/campaigns.json`](apps/web/public/data/campaigns.json).
   - Line chart shows **dailyTrend** filtered by the selected date range.
   - Table: sort columns; filter by status; type in search — notice **~300ms debounce** before filtering (see [`apps/web/src/hooks/useDebounce.ts`](apps/web/src/hooks/useDebounce.ts)).

3. Use **Last 7d / 30d / 90d / Custom** — chart and KPIs should update. For **Custom**, pick start/end dates.

4. **Dark mode:** toggle **Light/Dark** in the header; refresh the page — preference should persist (`localStorage` key `theme`).

5. **Responsive:** resize the window to ~1440px, 1024px, 768px — layout should remain usable (sidebar on desktop; top nav links on small screens).

6. **Optional — API sync:** Start campaign API, sign in (Task 1.2 / 2.1 flow), click **Sync from API** — table can refresh from `GET /campaigns`.

**Source of truth for mock data:** [`apps/web/public/data/campaigns.json`](apps/web/public/data/campaigns.json).

---

### Task 1.2 — AI Creative Brief Builder

**What to verify:** Four-step form, submit to **server-side** OpenAI proxy, structured JSON response, print-style layout, **Export PDF**.

**Steps**

1. Ensure `.env` has `OPENAI_API_KEY` and **campaign API** is running (`npm run dev:campaign-api`).

2. Open http://localhost:5173 → **Sign in** → use `manager@agency.test` / `agency123` (you should be redirected to `/dashboard`).

3. Go to **Creative brief** (`/brief`) — complete Steps 1–3 (client, objective, creative prefs).

4. Step 4 **Review** → **Submit to AI**. You should see structured JSON (title, headlines, channels, etc., depending on model output).

5. Click **Export PDF** — a file download should start (jsPDF).

**API under test:** `POST http://localhost:3001/brief/generate` with `Authorization: Bearer <token>`.

**Quick curl (after obtaining a JWT from `/auth/login`):**

```bash
TOKEN=$(curl -s -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@agency.test","password":"agency123"}' | jq -r .accessToken)

curl -s -X POST http://localhost:3001/brief/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"clientName":"Acme","industry":"Tech","website":"https://acme.test","competitors":["OtherCo"],"objective":"awareness","audience":"SMB","budget":10000,"tone":"bold","imageryStyle":"minimal","colorDirection":"blue","dosAndDonts":"No stock smirks"}' | jq .
```

---

### Task 2.1 — Campaign Management REST API

**What to verify:** CRUD, filters/sort/pagination, JWT on campaign routes, validation errors, soft delete (`deleted_at`), rate limit 100 req/min, schema SQL, OpenAPI file.

**Steps**

1. DB migrated (`schema.sql`), campaign API running.

2. **Login** (get JWT):

   ```bash
   curl -s -X POST http://localhost:3001/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"manager@agency.test","password":"agency123"}'
   ```

3. **List with query params** — replace `$TOKEN`:

   ```bash
   curl -s "http://localhost:3001/campaigns?sort=spend&order=desc&page=1&limit=10" \
     -H "Authorization: Bearer $TOKEN" | jq .
   ```

4. **Create** — send valid JSON body; expect `201`.

5. **Get by id** — `GET /campaigns/:id` — expect full metrics including derived `ctr` / `roas` where implemented.

6. **Update** — `PUT /campaigns/:id` with partial fields.

7. **Soft delete** — `DELETE /campaigns/:id` — row should have `deleted_at` set in DB; list endpoints should exclude it.

8. **Auth** — `GET /campaigns` without `Authorization` → `401`.

9. **Validation** — `POST /campaigns` with invalid `status` or negative numbers → `400` with details.

10. **Rate limit** — send **more than 100 requests in one minute** from the same IP to any route under the global limiter → expect `429` (use a small loop script).

11. **OpenAPI** — open [`openapi/campaign-api.yaml`](openapi/campaign-api.yaml) in Swagger Editor or import into Postman.

**Schema file:** [`database/schema.sql`](database/schema.sql).

---

### Task 2.2 — AI Content Generation Microservice

**What to verify:** `POST /generate/copy` (SSE), `POST /generate/social`, `POST /generate/hashtags`, `GET /health`, env-based API key, request IDs in logs, Docker artifacts.

**Steps**

1. Set `OPENAI_API_KEY` in `.env`; run `npm run dev:ai-service`.

2. **Health:**

   ```bash
   curl -s http://localhost:3002/health | jq .
   ```

3. **Copy with SSE** — stream events (headers include `text/event-stream`):

   ```bash
   curl -N -X POST http://localhost:3002/generate/copy \
     -H "Content-Type: application/json" \
     -d '{"product":"Eco water bottle","tone":"playful","platform":"Instagram","word_limit":120}'
   ```

4. **Social captions:**

   ```bash
   curl -s -X POST http://localhost:3002/generate/social \
     -H "Content-Type: application/json" \
     -d '{"platform":"Instagram","campaign_goal":"launch","brand_voice":"witty"}' | jq .
   ```

5. **Hashtags:**

   ```bash
   curl -s -X POST http://localhost:3002/generate/hashtags \
     -H "Content-Type: application/json" \
     -d '{"content":"Summer sale on skincare","industry":"beauty"}' | jq .
   ```

6. **Request IDs** — repeat any request with header `x-request-id: my-test-id` and check server stdout for JSON log lines including that id.

7. **Docker** — from repo root:

   ```bash
   docker compose build ai-service
   docker compose up -d ai-service
   curl -s http://localhost:3002/health
   ```

**Implementation:** [`apps/ai-service/src/index.ts`](apps/ai-service/src/index.ts), [`apps/ai-service/Dockerfile`](apps/ai-service/Dockerfile).

---

### Task 2.3 — Real-Time Notification System

**What to verify:** WebSocket server, per-campaign alert rules, threshold evaluation, alerts persisted in PostgreSQL, React bell + dropdown + unread badge.

**Steps**

1. Campaign API + DB running; seed creates **alert rules** (e.g. CTR minimum, spend % of budget).

2. **Sign in** on the web app — the **bell** should appear in the header.

3. **List existing alerts:**

   ```bash
   curl -s "http://localhost:3001/alerts?limit=20" \
     -H "Authorization: Bearer $TOKEN" | jq .
   ```

4. **Mark read:** `PATCH http://localhost:3001/alerts/<alertId>/read`

5. **Alert rules for a campaign:**

   ```bash
   curl -s "http://localhost:3001/campaigns/<CAMPAIGN_UUID>/alert-rules" \
     -H "Authorization: Bearer $TOKEN" | jq .
   ```

6. **Evaluation loop** — the server runs [`evaluateAlertsAndEmit`](apps/campaign-api/src/alertEngine.ts) on startup and **every 60 seconds**. When a rule fires, a row is inserted into `alerts` and an event is emitted over Socket.io — the UI should show a new item and increment the badge.

7. **Optional — force a condition:** Temporarily lower CTR or raise spend in the DB for a campaign so a rule trips on the next evaluation cycle, or adjust `threshold` via `POST .../alert-rules` (see OpenAPI).

**UI:** [`apps/web/src/components/NotificationCenter.tsx`](apps/web/src/components/NotificationCenter.tsx).

---

### Section 3 — Speed & practical tasks

These are **offline artifacts** for the timed section; verification is **file review** plus optional execution where applicable.

| Item | Location | How to verify |
|------|----------|----------------|
| **Q1** — Debug Express (bugs + SQL injection) | [`speed-tasks/q1-express-bugs/`](speed-tasks/q1-express-bugs/) | Read `README.md` (lists issues). Compare `server.js` vs `server.fixed.js`. Optionally run with Node + Postgres **only on a throwaway DB** — the buggy sample is unsafe. |
| **Q2** — `useDebounce` (300ms) | [`apps/web/src/hooks/useDebounce.ts`](apps/web/src/hooks/useDebounce.ts) | Use dashboard **search** and observe delayed filtering; or import the hook in a small test component. |
| **Q3** — SQL top 5 ROAS per client | [`speed-tasks/q3-roas-query.sql`](speed-tasks/q3-roas-query.sql) | Run against a DB that has `campaigns` populated: `psql "$DATABASE_URL" -f speed-tasks/q3-roas-query.sql` |
| **Q4** — React perf (before/after) | [`speed-tasks/q4-slow-component/`](speed-tasks/q4-slow-component/) | Read `Before.tsx` vs `After.tsx`; confirm `memo` / stable callbacks / keys. |
| **Q5** — AI scaffold CRUD | [`speed-tasks/q5-ai-scaffold.md`](speed-tasks/q5-ai-scaffold.md) | Read the prompt notes; compare patterns with [`apps/campaign-api/src/routes/campaigns.ts`](apps/campaign-api/src/routes/campaigns.ts). |

---

## 9. Build and production notes

**Frontend production build**

```bash
npm run build --workspace=web
# Output: apps/web/dist
```

Serve `apps/web/dist` with any static host; set `VITE_*` at **build time** for API URLs.

**Typecheck backends**

```bash
cd apps/campaign-api && npx tsc
cd apps/ai-service && npx tsc
```

---

## 10. Troubleshooting

| Symptom | What to check |
|---------|----------------|
| `sh: docker: command not found` | Docker CLI is not installed or not on `PATH`. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/), or run PostgreSQL without Docker — see **README → Start PostgreSQL** (Homebrew example on macOS). |
| `ECONNREFUSED` to Postgres | Postgres not running; wrong `DATABASE_URL`. If using Docker: `docker compose ps`. Otherwise ensure `brew services list` shows `postgresql@16` started (or your provider is up). |
| Campaign API exits on boot | `psql` applied `schema.sql`; `DATABASE_URL` correct |
| `401` on all API calls | Login first; `Authorization: Bearer` header; `JWT_SECRET` unchanged between restarts |
| Brief or AI routes return 503 | `OPENAI_API_KEY` in **repo root** `.env`; restart services |
| Socket.io never connects | Same origin/CORS; token passed in `auth` / `query` as implemented; campaign API running |
| Vite cannot resolve `socket.io-client` | Run `npm install` from **repo root**; ensure workspace hoisting (see README) |
| Rate limit during demos | Wait 1 minute or test from another IP; limit is **100 req/min per IP** |

---

## Document history

- Generated for the **Advertising Agency Full Stack Developer** assessment implementation in this repository. Update this file when endpoints, ports, or env vars change.
