import { existsSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';

/**
 * Load `.env` before anything else in the process.
 *
 * This module is imported first in `main.ts`, and that ordering is load-bearing:
 * `ProvidersModule` calls `createProviders()` at module-evaluation time, which
 * reads `process.env` and throws if a selected vendor is missing its keys. Load
 * the file after that import and the API dies at boot with a misleading error.
 *
 * The `.env` lives at the monorepo root, not next to this app, so we walk up
 * looking for the workspace marker rather than assuming a fixed depth — `dist/`
 * and `src/` sit at different levels.
 */
const findWorkspaceRoot = (from: string): string | null => {
  let current = from;
  for (let depth = 0; depth < 8; depth += 1) {
    if (existsSync(path.join(current, 'pnpm-workspace.yaml'))) return current;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
};

const root = findWorkspaceRoot(__dirname);
if (root) {
  config({ path: path.join(root, '.env') });
}

// An app-local .env wins over the shared one, for per-developer overrides.
config({ path: path.resolve(__dirname, '..', '.env'), override: true });
