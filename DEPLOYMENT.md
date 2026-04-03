# Production deployment

## Secrets and Neon

- **Never commit `DATABASE_URL` or passwords to git.** Add them only in your host’s dashboard (Render / Railway / Fly) or in a local `.env` that stays gitignored.
- **Never paste database URLs in chat or tickets** — treat them as leaked. If you did, **reset the Neon role password** in the [Neon console](https://console.neon.tech) and use the **new** connection string everywhere.
- Neon’s **pooler** URL (ends in `-pooler.…neon.tech`) is fine for this Node API. If you see SSL or auth errors with Node `pg`, try the same connection string **without** `&channel_binding=require`, or use the **direct** (non-pooler) host from the Neon dashboard.

---

This document wires **frontend** and **backend** the way the codebase expects. Files in-repo:

| Piece | Config / artifact |
|--------|------------------|
| **Frontend (Vite)** | Root [`vercel.json`](vercel.json) — static build + SPA rewrites |
| **Backend (Node)** | [`render.yaml`](render.yaml), [`railway.toml`](railway.toml), [`Dockerfile.campaign-api`](Dockerfile.campaign-api), [`fly.toml`](fly.toml), or **[Netlify Functions](#d-netlify-express-serverless)** ([`netlify.toml`](netlify.toml)) |

---

## Can the API run on Vercel?

**No — not as this project is written.**

- **Vercel** runs **serverless functions** and static assets. It does not run a normal long-lived Node process that listens on a port.
- **campaign-api** uses **Express**, a **PostgreSQL pool**, and **Socket.io** (WebSockets). Those need an always-on server (or a major rewrite into many serverless functions and a separate real-time service).

So: **deploy the frontend on Vercel**, and **deploy the API on Render, Railway, Fly.io, or similar** (see below).

---

## Environment variables (checklist)

| Where | Variable | Purpose |
|--------|-----------|---------|
| **API host** | `DATABASE_URL` | PostgreSQL (e.g. Neon) — TLS URL with `sslmode=require` if required |
| **API host** | `JWT_SECRET` | Long random string for JWT signing |
| **API host** | `CORS_ORIGINS` | Your **Vercel** site origin(s), comma-separated, **no spaces**, e.g. `https://your-app.vercel.app` |
| **API host** | `PORT` | Usually set automatically (Render/Railway/Fly) |
| **API host** (optional) | `OPENAI_API_KEY`, `OPENAI_MODEL` | Creative brief `/brief/generate` |
| **Vercel (frontend)** | `VITE_CAMPAIGN_API_URL` | Public **HTTPS** base URL of the API, **no trailing slash** |

After changing `VITE_*` on Vercel, **redeploy** the frontend so Vite embeds the value in the build.

---

## 1. Database (Neon or any Postgres)

Create a database and copy **`DATABASE_URL`**. On first boot with an empty DB, the API runs [`database/schema.sql`](database/schema.sql) and seeds `manager@agency.test` / `agency123` (see [`apps/campaign-api/src/migrate.ts`](apps/campaign-api/src/migrate.ts)).

---

## 2. Deploy the API (pick one)

### A. Render (Blueprint) — **free web service**

[`render.yaml`](render.yaml) sets **`plan: free`** for the API (free instances may **spin down** after idle; first request can be slow).

1. Push this repo to **GitHub** (Render deploys from Git).
2. [Render](https://render.com) → **New** → **Blueprint** → connect the repo → apply [`render.yaml`](render.yaml).
3. When Render asks for environment variables, paste your Neon **`DATABASE_URL`** into the **`DATABASE_URL`** field (copy from the Neon dashboard — **do not** commit it to the repo).
4. Set **`CORS_ORIGINS`** to your Vercel site origin, e.g. `https://your-app.vercel.app` (comma-separated if several; no spaces).
5. Let **`JWT_SECRET`** be generated or set a long random string. Add **`OPENAI_API_KEY`** only if you need `/brief/generate`.
6. **Create Blueprint** / deploy. Copy the public service URL (e.g. `https://medesign-campaign-api.onrender.com`).

Then set **`VITE_CAMPAIGN_API_URL`** on Vercel to that URL and redeploy the frontend.

### B. Railway

1. Push the repo to GitHub.
2. [Railway](https://railway.app) → **New project** → **Deploy from GitHub** → select this repo.
3. Railway reads [`railway.toml`](railway.toml) (build + start). Add variables: **`DATABASE_URL`**, **`JWT_SECRET`**, **`CORS_ORIGINS`**.
4. Deploy and copy the generated **public URL**.

### C. Fly.io (Docker)

1. Install [`flyctl`](https://fly.io/docs/hands-on/install-flyctl/) and log in.
2. From the repo root:

   ```bash
   fly launch --dockerfile Dockerfile.campaign-api
   fly secrets set DATABASE_URL="postgresql://..." JWT_SECRET="..." CORS_ORIGINS="https://YOUR-APP.vercel.app"
   fly deploy --dockerfile Dockerfile.campaign-api
   ```

See [`fly.toml`](fly.toml).

### npm scripts (reference)

From the repository root:

```bash
npm run build:api          # compile campaign-api
npm run start:campaign-api # run compiled API (after build:api)
```

Platforms use these commands internally; you rarely run them by hand in production.

---

## 3. Deploy the frontend (Vercel)

1. Import the **same** Git repo into [Vercel](https://vercel.com). **Root directory** = repository root (so [`vercel.json`](vercel.json) applies).
2. **Settings → Environment variables** → add **`VITE_CAMPAIGN_API_URL`** = your API URL from step 2.
3. **Deploy** / **Redeploy** production.

---

## 4. Verify

- `GET https://YOUR-API/health` → `{"status":"ok",...}`
- Open the Vercel site → sign in with seeded user → dashboard loads.
- If login fails: check **`CORS_ORIGINS`** matches the Vercel URL exactly (scheme + host, no path).

---

### D. Netlify (Express serverless)

The repo includes **[`netlify.toml`](netlify.toml)** and **[`apps/campaign-api/netlify/functions/server.ts`](apps/campaign-api/netlify/functions/server.ts)** so the **HTTP** API (Express + `serverless-http`) can run on **Netlify Functions**.

**Limitations (important):**

- **No Socket.io server** — live notification WebSockets from the dashboard **will not** work on this deployment. Use **Render / Railway / Fly** for the full API with Socket.io.
- **No background timers** — the alert engine’s `setInterval` (local `index.ts`) does **not** run on serverless; scheduled alert evaluation is **not** active here.

**CLI (logged-in Netlify account):** from the repo root:

```bash
npm install
npm run build --workspace=campaign-api
npx netlify-cli@latest deploy --prod --build
```

**Linking this folder to Netlify** (required before `deploy`):

1. See what you already have:  
   `npx netlify-cli@latest sites:list`
2. If nothing matches, **create** a site (the name must be **globally** unique on Netlify):  
   `npx netlify-cli@latest sites:create --name medesign-campaign-api`  
   Copy the **Site ID** from the output (or open [app.netlify.com](https://app.netlify.com) → your site → **Site settings → Site details**).
3. Link from the repo root:  
   `npx netlify-cli@latest link --id YOUR_SITE_ID`  

**If `netlify link` search says “No project names found”:** your account has no site whose **name** contains the string you typed (e.g. `medesign`). Create a site (step 2) or run `sites:list` and link with **`link --id`**, not by name search.

Alternative wizard: `npx netlify-cli@latest init` → create a new site and link in one flow.

**Environment variables** in the Netlify UI (**Site settings → Environment variables**):

- **`DATABASE_URL`** — **required.** Your Neon connection string (same as in local `.env`). If this is missing, the function tries `127.0.0.1:5432` and crashes with `ECONNREFUSED`. After adding variables, **redeploy** (or **Clear cache and deploy**).
- **`JWT_SECRET`**, **`CORS_ORIGINS`** (your Vercel origin), optional **`OPENAI_*`**

Then set **`VITE_CAMPAIGN_API_URL`** on Vercel to your Netlify site base URL (no trailing slash), e.g. `https://your-api.netlify.app`. With [`netlify.toml`](netlify.toml) redirects, `GET /health` hits the function (try `https://your-api.netlify.app/health`).

---

## Netlify vs Vercel for the API

- **Vercel** — we do **not** ship this repo’s API as a Vercel serverless project; use Vercel for the **frontend** only ([`vercel.json`](vercel.json)).
- **Netlify** — optional **HTTP** API via Functions + redirects (above). For **full** parity (WebSockets + background jobs), use **Render / Railway / Fly**.
