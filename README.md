# Advertising agency — full stack assessment

Monorepo for the **Full Stack Developer** take-home: **React (Vite) dashboard**, **AI creative brief**, **Campaign REST API** (PostgreSQL, JWT, rate limits), **AI microservice** (Docker, SSE), **Socket.io alerts**, and **Section 3 speed-task** artifacts.

---

## Alignment with the assessment brief (PDF)

The official brief (`fullstack_developer_test.docx.pdf`, summarized in the implementation plan) requires:

| Area | Expected deliverables |
|------|-------------------------|
| **Run & docs** | How to run DB, APIs, and frontend; test credentials; `.env.example` |
| **Data & API** | `database/schema.sql`, OpenAPI YAML, JWT, validation, rate limit |
| **Services** | Campaign API, separate AI microservice + Dockerfile / Compose |
| **Real-time** | WebSocket notifications + persisted alerts |
| **Section 3** | Q1–Q5 artifacts under `speed-tasks/` |

**Cloud deployment (Vercel, Netlify, Render, Fly, etc.) is *not* a stated requirement in that PDF.** The rubric centers on **local** execution and code quality. This repository **adds** optional production hosting in **[DEPLOYMENT.md](DEPLOYMENT.md)** for convenience; you can submit and demo entirely **localhost-only** using the steps below.

---

## Documentation map

| Document | Use it for |
|----------|------------|
| **This README** | Overview, quick start, task checklist, deliverables |
| **[DOCUMENTATION.md](DOCUMENTATION.md)** | Architecture, env vars, **task-by-task verification** (Sections 1–3) |
| **[DEPLOYMENT.md](DEPLOYMENT.md)** | **Optional** Vercel / Netlify / Render / Fly / Neon |
| **[VERIFICATION.md](VERIFICATION.md)** | Short regression checklist (auth, routes, tasks) |

---

## Prerequisites

- Node.js 18+
- **PostgreSQL** reachable at `DATABASE_URL` (Docker, Homebrew, Neon, etc.)
- **`psql`** to apply [`database/schema.sql`](database/schema.sql) if you do not rely on API auto-migration
- **`OPENAI_API_KEY`** in `.env` for creative brief + AI microservice (optional for non-AI demos)
- **Docker** — optional (`docker compose` for Postgres and/or `ai-service`)

---

## Setup

```bash
cp .env.example .env
# Edit .env — DATABASE_URL, JWT_SECRET, OPENAI_API_KEY (see .env.example)
npm install
```

### PostgreSQL

- **Docker:** `npm run postgres:up` (requires Docker on `PATH`)
- **Homebrew / other:** see **[DOCUMENTATION.md § Prerequisites](DOCUMENTATION.md#4-prerequisites)** and **Neon** notes in [.env.example](.env.example)

### Schema

```bash
psql "$DATABASE_URL" -f database/schema.sql
```

If **`campaign-api` starts against an empty DB**, it can apply the schema and seed the demo user automatically (see [DOCUMENTATION.md](DOCUMENTATION.md)).

**Demo login (after seed):** `manager@agency.test` / `agency123`

---

## Run (development)

### One terminal (macOS + Homebrew Postgres)

```bash
npm run start:dev
```

### Or three terminals

```bash
npm run dev:campaign-api   # http://localhost:3001
npm run dev:ai-service     # http://localhost:3002
npm run dev:web            # http://localhost:5173
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Campaign API | http://localhost:3001 — `GET /health` |
| AI service | http://localhost:3002 — `GET /health` |

### Frontend routes

| Path | Behavior |
|------|----------|
| `/` | → `/login` or `/dashboard` (auth) |
| `/login` | Sign-in |
| `/dashboard` | Task **1.1** dashboard (JWT required) |
| `/brief` | Task **1.2** brief builder (JWT required) |
| `/settings` | Placeholder (JWT required) |

---

## Completed requirements (at a glance)

| Section | Requirement | Where |
|---------|-------------|--------|
| **1.1** | Dashboard from JSON, KPIs, Recharts, table, filters, date presets, responsive, dark mode | `apps/web`, `apps/web/public/data/campaigns.json` |
| **1.2** | 4-step brief, server-side LLM proxy, structured JSON UI, PDF export | `apps/web`, `apps/campaign-api/src/routes/brief.ts` |
| **2.1** | CRUD, soft delete, filters/sort/pagination, JWT, Zod, rate limit, OpenAPI | `apps/campaign-api`, [`openapi/campaign-api.yaml`](openapi/campaign-api.yaml) |
| **2.2** | AI microservice: copy (SSE), social, hashtags, health, Dockerfile | `apps/ai-service`, [`docker-compose.yml`](docker-compose.yml) |
| **2.3** | Socket.io + JWT, alert rules, DB persistence, React bell | `apps/campaign-api`, `apps/web/src/components/NotificationCenter.tsx` |
| **§3** | Q1–Q5 speed tasks | [`speed-tasks/`](speed-tasks/), [`apps/web/src/hooks/useDebounce.ts`](apps/web/src/hooks/useDebounce.ts) |

Detailed verification steps: **[DOCUMENTATION.md § Task-by-task](DOCUMENTATION.md#8-task-by-task-verification)**.

---

## Optional: production deployment

Not required by the PDF brief. If you need a public URL:

- **Frontend:** Vercel — [`vercel.json`](vercel.json)
- **API:** Render / Railway / Fly (full Socket.io + timers) — see [DEPLOYMENT.md](DEPLOYMENT.md)
- **API (HTTP-only, limited):** Netlify Functions — see [DEPLOYMENT.md § Netlify](DEPLOYMENT.md#d-netlify-express-serverless)

Set **`VITE_CAMPAIGN_API_URL`** on the frontend host and **`CORS_ORIGINS`** on the API.

---

## Deliverables (repository)

| Item | Location |
|------|----------|
| Mock / dashboard data | `apps/web/public/data/campaigns.json` |
| OpenAPI | `openapi/campaign-api.yaml` |
| PostgreSQL schema | `database/schema.sql` |
| Docker Compose | `docker-compose.yml` |
| AI service image | `apps/ai-service/Dockerfile` |
| Section 3 tasks | `speed-tasks/` |

---

## Pass-mark self-check (assessment-aligned)

Use this before submit; expand in **[VERIFICATION.md](VERIFICATION.md)** and **[DOCUMENTATION.md](DOCUMENTATION.md)**.

- [ ] **1.1** Dashboard: KPIs, chart, table from data file (no hardcoded campaign rows in JSX); dark mode persists (`localStorage` `theme`); date presets / filters behave as expected.
- [ ] **1.2** Brief: 4 steps; `POST /brief/generate` with Bearer token; structured result + PDF export (`OPENAI_API_KEY` on campaign-api).
- [ ] **2.1** API: schema applied; JWT login; CRUD + soft delete; `GET /campaigns` query params; rate limit **429** after 100 req/min/IP; behavior matches OpenAPI.
- [ ] **2.2** AI service: `GET /health`; `POST /generate/copy` streams SSE; social + hashtags return JSON; Docker image builds.
- [ ] **2.3** Alerts: rules in DB; evaluation emits alerts; Socket.io + bell UI; mark-read works.
- [ ] **§3** All `speed-tasks/` artifacts present and readable.

---

## Docker (AI service + Postgres)

```bash
docker compose build ai-service
docker compose up -d postgres ai-service
```

Campaign API and the Vite app are usually run on the host for development; see [DOCUMENTATION.md](DOCUMENTATION.md) for full stack with Postgres.

---

## Push to GitHub ([NaseerAhmedse17/medesign_project](https://github.com/NaseerAhmedse17/medesign_project))

Target remote: **`https://github.com/NaseerAhmedse17/medesign_project`**

### Option A — helper script (recommended)

From the **project root** on your machine:

```bash
chmod +x scripts/push-to-naseer-github.sh
bash scripts/push-to-naseer-github.sh
```

The script sets `origin` to `medesign_project`, commits local changes, and if GitHub already has a `main` branch (e.g. an initial `.gitattributes` commit), it runs **`git pull --allow-unrelated-histories`** before **`git push`**.

Use a **[Personal Access Token](https://github.com/settings/tokens)** (`repo` scope) when Git asks for a password over HTTPS.

### Option B — manual CLI

```bash
cd /path/to/medesign
git init
git branch -M main
git remote add origin https://github.com/NaseerAhmedse17/medesign_project.git
# If origin already exists: git remote set-url origin https://github.com/NaseerAhmedse17/medesign_project.git

git add -A
git status   # ensure .env and node_modules are not listed
git commit -m "feat: full-stack assessment monorepo"

# If the repo already has commits on GitHub:
git pull origin main --allow-unrelated-histories --no-edit
git push -u origin main
```

**SSH:** `git remote set-url origin git@github.com:NaseerAhmedse17/medesign_project.git`

Generic helper (other repo names): [`scripts/github-push.sh`](scripts/github-push.sh).

---

## License / submission

Private assessment repository — follow your assessor’s submission instructions (zip, Git URL, etc.).
