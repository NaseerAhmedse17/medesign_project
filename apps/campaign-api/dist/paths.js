import { dirname } from "path";
import { fileURLToPath } from "url";
/**
 * Directory of the current module. Netlify's esbuild bundle may omit `import.meta.url`,
 * which would make `fileURLToPath(undefined)` throw — fall back to `process.cwd()`.
 */
export function esmDirname() {
    const url = typeof import.meta !== "undefined" ? import.meta.url : undefined;
    if (typeof url === "string" && url.length > 0) {
        try {
            return dirname(fileURLToPath(url));
        }
        catch {
            /* ignore */
        }
    }
    return process.cwd();
}
