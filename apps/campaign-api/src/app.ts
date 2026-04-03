import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { logWithId, requestIdMiddleware } from "./middleware/requestId.js";
import { authMiddleware } from "./middleware/auth.js";
import { campaignsRouter } from "./routes/campaigns.js";
import { authRouter } from "./routes/auth.js";
import { alertsRouter } from "./routes/alerts.js";
import { briefRouter } from "./routes/brief.js";

const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

/**
 * Express app only (no HTTP server, no Socket.io). Used by `index.ts` locally and by Netlify Functions.
 */
export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(requestIdMiddleware);
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use(limiter);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "campaign-api" });
  });

  app.use("/auth", authRouter);
  app.use("/campaigns", authMiddleware, campaignsRouter);
  app.use("/alerts", authMiddleware, alertsRouter);
  app.use("/brief", authMiddleware, briefRouter);

  app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logWithId(req, "error", { message: err.message });
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
