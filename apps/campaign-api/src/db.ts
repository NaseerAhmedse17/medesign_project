import dotenv from "dotenv";
import path from "path";
import pg from "pg";
import { esmDirname } from "./paths.js";

const __dirname = esmDirname();
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL?.trim();

/** Netlify / AWS Lambda / Vercel serverless — no local Postgres; pg defaults to 127.0.0.1:5432 if URL is missing. */
function isServerlessRuntime() {
  return (
    process.env.NETLIFY === "true" ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    process.env.VERCEL === "1"
  );
}

if (!databaseUrl && isServerlessRuntime()) {
  throw new Error(
    "[campaign-api] DATABASE_URL is not set. In Netlify: Site settings → Environment variables → add DATABASE_URL with your Neon (or other) PostgreSQL URL, then redeploy."
  );
}

export const pool = new Pool({
  connectionString: databaseUrl,
  max: 20,
});

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  return pool.query<T>(text, params);
}
