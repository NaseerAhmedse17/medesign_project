import { readFileSync } from "fs";
import { join } from "path";
import { pool } from "./db.js";
import { esmDirname } from "./paths.js";
const here = esmDirname();
/**
 * Apply database/schema.sql on first boot when `users` is missing.
 * Tries several paths (local dev, Docker, Netlify function bundle with included_files).
 */
export async function migrateIfNeeded() {
    const { rows } = await pool.query(`SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users' LIMIT 1`);
    if (rows.length > 0)
        return;
    const candidates = [
        process.env.SCHEMA_PATH,
        join(process.cwd(), "database", "schema.sql"),
        join(here, "schema.sql"),
        join(here, "../../../database/schema.sql"),
    ].filter(Boolean);
    let sql;
    let used;
    for (const p of candidates) {
        try {
            sql = readFileSync(p, "utf8");
            used = p;
            break;
        }
        catch {
            continue;
        }
    }
    if (!sql) {
        console.error(`[campaign-api] Cannot read schema. Tried:\n  ${candidates.join("\n  ")}`);
        throw new Error("schema.sql not found");
    }
    await pool.query(sql);
    console.log(`[campaign-api] Applied database schema (from ${used})`);
}
