# Q5 — AI-assisted scaffold (Cursor / Copilot)

**Prompt used (example):**

> In Express + TypeScript, add a router `resources` with full CRUD: GET list, GET by id, POST create, PUT update, DELETE soft-delete. Use Zod validation, `pg` parameterized queries, and return JSON. Mount at `/api/resources`.

**Generated output location:** Reference implementation patterns live in the main app (`apps/campaign-api/src/routes/campaigns.ts`) — same CRUD + validation style as the assessment requires.

**Time:** Under 10 minutes when using editor AI with existing `db` pool and middleware patterns.
