import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

export function signToken(payload: { sub: number; email: string }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded !== "object" || decoded === null || !("sub" in decoded) || !("email" in decoded)) {
      return res.status(401).json({ error: "Invalid token payload" });
    }
    const rawSub = (decoded as { sub: unknown }).sub;
    const email = (decoded as { email: unknown }).email;
    const sub = typeof rawSub === "number" ? rawSub : typeof rawSub === "string" ? Number(rawSub) : NaN;
    if (!Number.isFinite(sub) || typeof email !== "string") {
      return res.status(401).json({ error: "Invalid token payload" });
    }
    req.user = { id: sub, email };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; email: string };
    }
  }
}
