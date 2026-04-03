import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "../db.js";
import { signToken } from "../middleware/auth.js";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
  }
  const { email, password } = parsed.data;
  const r = await pool.query<{ id: number; password_hash: string }>(
    `SELECT id, password_hash FROM users WHERE email = $1`,
    [email.toLowerCase()]
  );
  const user = r.rows[0];
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const token = signToken({ sub: user.id, email });
  res.json({ accessToken: token, tokenType: "Bearer", expiresIn: 28800 });
});
