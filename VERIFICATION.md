# Assessment task verification (re-check)

Use this checklist to confirm each deliverable after UI/routing updates (April 2026).

## Routing & auth (frontend)

| Check | How |
|-------|-----|
| `/` redirects unauthenticated users to `/login` | Open app in private window → should land on login. |
| `/` redirects authenticated users to `/dashboard` | Sign in → visit `/` → should go to dashboard. |
| Protected routes require JWT | While signed out, open `/dashboard` or `/brief` → redirect to `/login`. After login, deep links work. |
| Sign out returns to login | **Sign out** in sidebar → `/login`. |

## Section 1 — Frontend

| Task | Verify |
|------|--------|
| **1.1 Dashboard** | `/dashboard`: KPIs, Recharts trend, table, date presets, debounced search, dark mode (`theme` in localStorage), data from `/public/data/campaigns.json`. Optional **Sync API** when signed in. |
| **1.2 Brief** | `/brief`: 4 steps, submit calls `POST /brief/generate` with Bearer token, PDF export. Requires `OPENAI_API_KEY` on campaign-api. |

## Section 2 — Backend (manual / curl)

| Task | Verify |
|------|--------|
| **2.1 Campaign API** | `database/schema.sql`, JWT `POST /auth/login`, CRUD + soft delete, `GET /campaigns` filters, rate limit, [`openapi/campaign-api.yaml`](openapi/campaign-api.yaml). |
| **2.2 AI service** | `GET /health`, `POST /generate/copy` (SSE), social, hashtags, Docker in [`apps/ai-service`](apps/ai-service). |
| **2.3 Notifications** | Socket.io + DB alerts; bell on `/dashboard` after login; rules in `alert_rules`. |

## Section 3 — Speed tasks

Artifacts under [`speed-tasks/`](speed-tasks/): Q1 buggy Express, Q2 `useDebounce` in [`apps/web/src/hooks/useDebounce.ts`](apps/web/src/hooks/useDebounce.ts), Q3 SQL, Q4 React before/after, Q5 notes.

## Regression: campaign-api `.env`

Ensure [`apps/campaign-api/src/db.ts`](apps/campaign-api/src/db.ts) loads dotenv **before** `pg` Pool so `DATABASE_URL` applies (fixed earlier).
