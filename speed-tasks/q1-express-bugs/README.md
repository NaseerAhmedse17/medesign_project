# Q1 — Express bugs (debug exercise)

Intentional issues in `server.js`:

1. **SQL injection** — `GET /campaigns/:id` interpolates `id` into SQL. Use parameterized queries (`$1`).
2. **Wrong HTTP status** — `POST /campaigns` returns **404** on success. Should be **201 Created**.
3. **Unhandled rejection** — `GET /boom` queries a non-existent table without `try/catch`, which can crash the process or return 500 without a controlled response.
4. **Unsafe response** — `GET /first` assumes `r.rows[0]` exists and calls `.name` without null checks; may throw.

See `server.fixed.js` for a corrected pattern.
