import "./db.js";
import http from "http";
import jwt from "jsonwebtoken";
import { Server as IoServer } from "socket.io";
import { createApp } from "./app.js";
import { seedIfEmpty } from "./seed.js";
import { evaluateAlertsAndEmit } from "./alertEngine.js";
import { migrateIfNeeded } from "./migrate.js";
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const PORT = Number(process.env.PORT ?? process.env.CAMPAIGN_API_PORT ?? 3001);
const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const app = createApp();
const server = http.createServer(app);
const io = new IoServer(server, {
    cors: { origin: corsOrigins, methods: ["GET", "POST"] },
});
io.use((socket, next) => {
    const token = socket.handshake.auth?.token ||
        socket.handshake.query.token ||
        "";
    if (!token)
        return next(new Error("Unauthorized"));
    try {
        jwt.verify(token, JWT_SECRET);
        next();
    }
    catch {
        next(new Error("Unauthorized"));
    }
});
io.on("connection", (socket) => {
    console.log(JSON.stringify({ ts: new Date().toISOString(), message: "socket connected", socketId: socket.id }));
    socket.emit("connected", { ok: true });
});
function maskDatabaseUrl(url) {
    if (!url)
        return "(DATABASE_URL not set)";
    try {
        const u = new URL(url);
        if (u.password)
            u.password = "****";
        return u.toString();
    }
    catch {
        return "(invalid DATABASE_URL)";
    }
}
async function start() {
    try {
        await migrateIfNeeded();
        await seedIfEmpty();
    }
    catch (e) {
        const nested = e instanceof AggregateError && e.errors[0] ? e.errors[0] : e;
        const code = nested?.code;
        if (code === "ECONNREFUSED" || code === "ENOTFOUND") {
            console.error(`
[campaign-api] Cannot reach PostgreSQL: ${code}
  Connection target: ${maskDatabaseUrl(process.env.DATABASE_URL)}

  Fix (from repo root):
    1. Start Postgres:
         docker compose up -d postgres
    2. Create tables:
         psql "$DATABASE_URL" -f database/schema.sql
    3. Retry: npm run dev:campaign-api
`);
            process.exit(1);
        }
        throw e;
    }
    server.on("error", (listenErr) => {
        if (listenErr.code === "EADDRINUSE") {
            console.error(`[campaign-api] Port ${PORT} is already in use. Set CAMPAIGN_API_PORT in .env or stop the other process (e.g. lsof -i :${PORT}).`);
            process.exit(1);
        }
        throw listenErr;
    });
    server.listen(PORT, "0.0.0.0");
    server.on("listening", () => {
        console.log(`campaign-api listening on port ${PORT}`);
    });
    evaluateAlertsAndEmit(io).catch((e) => console.error("alert eval", e));
    setInterval(() => {
        evaluateAlertsAndEmit(io).catch((e) => console.error("alert eval", e));
    }, 60_000);
}
start().catch((e) => {
    console.error(e);
    process.exit(1);
});
export { io };
