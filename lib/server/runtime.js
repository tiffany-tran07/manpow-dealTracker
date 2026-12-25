const path = require('node:path');
const dbc = require('./db.js');

function getDb() {
  if (!globalThis.__dealflowDb) {
    const dbPath = process.env.DEALFLOW_DB_PATH || path.join(process.cwd(), 'data', 'dealflow.db');
    globalThis.__dealflowDb = dbc.openDb(dbPath);
  }
  return globalThis.__dealflowDb;
}

module.exports = { getDb };
