import path from 'node:path';
import { openDb } from './db.js';

// One shared connection per server process (survives dev hot reloads).
export function getDb() {
  if (!globalThis.__dealflowDb) {
    const dbPath = process.env.DEALFLOW_DB_PATH || path.join(process.cwd(), 'data', 'dealflow.db');
    globalThis.__dealflowDb = openDb(dbPath);
  }
  return globalThis.__dealflowDb;
}
