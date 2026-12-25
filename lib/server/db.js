import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import properties from '../../data/properties.json' with { type: 'json' };
import { staleLimits } from '../logic.js';
import { localDate, addDays } from '../format.js';
import { USERS, DEMO_PASSWORDS, HOMEOWNER_NAMES, INVESTOR_NAMES, SEEDED_STAGES } from '../demo-data.js';
import { hashPassword } from './auth.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  email TEXT,
  password_hash TEXT
);
CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY,
  property_id TEXT,
  owner_id TEXT NOT NULL REFERENCES users(id),
  homeowner TEXT NOT NULL,
  investor TEXT,
  stage TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_homeowner_contact TEXT,
  next_step TEXT NOT NULL DEFAULT '',
  next_step_date TEXT,
  closing_date TEXT,
  hold_until TEXT,
  hold_reason TEXT NOT NULL DEFAULT '',
  offer_amount REAL,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  zip TEXT NOT NULL DEFAULT '',
  property_type TEXT NOT NULL DEFAULT 'Unknown',
  beds REAL NOT NULL DEFAULT 0,
  baths REAL NOT NULL DEFAULT 0,
  sqft REAL NOT NULL DEFAULT 0,
  year_built INTEGER,
  lot_sqft REAL,
  list_price REAL NOT NULL DEFAULT 0,
  arv_estimate REAL NOT NULL DEFAULT 0,
  repair_estimate REAL,
  rent_estimate_monthly REAL,
  days_listed INTEGER,
  status TEXT,
  source TEXT
);
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  deal_id TEXT NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  author TEXT NOT NULL,
  stage TEXT NOT NULL,
  created_at TEXT NOT NULL,
  body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_deals_owner ON deals(owner_id);
CREATE INDEX IF NOT EXISTS idx_notes_deal ON notes(deal_id);
`;

const UPDATE_COLUMNS = {
  ownerId: 'owner_id',
  homeowner: 'homeowner',
  investor: 'investor',
  stage: 'stage',
  lastHomeownerContact: 'last_homeowner_contact',
  nextStep: 'next_step',
  nextStepDate: 'next_step_date',
  closingDate: 'closing_date',
  holdUntil: 'hold_until',
  holdReason: 'hold_reason',
  offerAmount: 'offer_amount',
  address: 'address',
  city: 'city',
  state: 'state',
  zip: 'zip',
  property_type: 'property_type',
  beds: 'beds',
  baths: 'baths',
  sqft: 'sqft',
  year_built: 'year_built',
  lot_sqft: 'lot_sqft',
  list_price: 'list_price',
  arv_estimate: 'arv_estimate',
  repair_estimate: 'repair_estimate',
  rent_estimate_monthly: 'rent_estimate_monthly',
  days_listed: 'days_listed',
  status: 'status',
  source: 'source'
};

// Databases created before sign-in existed lack the login columns.
function migrateUsers(db) {
  const columns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
  if (!columns.includes('email')) db.exec('ALTER TABLE users ADD COLUMN email TEXT');
  if (!columns.includes('password_hash')) db.exec('ALTER TABLE users ADD COLUMN password_hash TEXT');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)');
}

function seedUsers(db) {
  const insert = db.prepare('INSERT OR IGNORE INTO users (id, name, role) VALUES (?, ?, ?)');
  const hasLogin = db.prepare('SELECT password_hash FROM users WHERE id = ?');
  const setLogin = db.prepare('UPDATE users SET email = ?, password_hash = ? WHERE id = ?');
  for (const user of USERS) {
    insert.run(user.id, user.name, user.role);
    if (!hasLogin.get(user.id).password_hash) setLogin.run(user.email, hashPassword(DEMO_PASSWORDS[user.id]), user.id);
  }
}

const rowToUser = (row) => {
  const demo = USERS.find((user) => user.id === row.id);
  return { id: row.id, name: row.name, role: row.role, email: row.email, initials: demo?.initials || row.name[0] };
};

export function getUserById(db, id) {
  const row = db.prepare('SELECT id, name, role, email FROM users WHERE id = ?').get(id);
  return row ? rowToUser(row) : null;
}

// Returns the user and password hash for a login attempt, or null.
export function getLoginByEmail(db, email) {
  const row = db.prepare('SELECT id, name, role, email, password_hash FROM users WHERE email = ?').get(email);
  return row ? { user: rowToUser(row), passwordHash: row.password_hash } : null;
}

function seedDeals(db, today) {
  const count = db.prepare('SELECT COUNT(*) AS total FROM deals').get().total;
  if (count > 0) return;
  db.exec('BEGIN');
  try {
    properties.forEach((property, index) => {
      const stage = SEEDED_STAGES[index] || 'New lead';
      const createdAt = addDays(today, -(index % 17 + 2));
      const staleLimit = staleLimits[stage] || 5;
      const lastHomeownerContact = addDays(today, index % 6 === 0 ? -(staleLimit + 1) : -(index % Math.max(staleLimit, 2)));
      const nextStepDate = index % 8 === 0 ? addDays(today, -2) : index % 7 === 0 ? null : index % 4 === 0 ? today : addDays(today, (index % 5) + 1);
      const closingDate = stage === 'Under contract' ? addDays(today, index % 3 === 0 ? 4 : 15) : null;
      const offerAmount = ['Offer made', 'Negotiating', 'Under contract', 'Closed'].includes(stage) ? Math.round(property.list_price * (0.91 + (index % 4) * 0.01)) : null;
      insertDeal(db, {
        id: property.id,
        propertyId: property.id,
        ownerId: 'daniel',
        homeowner: HOMEOWNER_NAMES[index % HOMEOWNER_NAMES.length],
        investor: index % 5 === 0 ? null : INVESTOR_NAMES[index % INVESTOR_NAMES.length],
        stage,
        createdAt,
        lastHomeownerContact,
        nextStep: '',
        nextStepDate,
        closingDate,
        holdUntil: index === 6 ? addDays(today, 3) : null,
        holdReason: index === 6 ? 'Seller requested time to review documents' : '',
        offerAmount,
        ...property,
        notes: [{ id: `note-${property.id}`, type: 'system', author: 'Daniel', stage, createdAt: `${createdAt}T09:15:00`, body: 'Deal added to the pipeline.' }]
      });
    });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDb(dbPath = path.join(process.cwd(), 'data', 'dealflow.db')) {
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  migrateUsers(db);
  seedUsers(db);
  seedDeals(db, localDate());
  return db;
}

function noteRowToNote(row) {
  return { id: row.id, type: row.type, author: row.author, stage: row.stage, createdAt: row.created_at, body: row.body };
}

function rowToDeal(row, notes) {
  return {
    id: row.id,
    propertyId: row.property_id || undefined,
    ownerId: row.owner_id,
    homeowner: row.homeowner,
    investor: row.investor || null,
    stage: row.stage,
    createdAt: row.created_at,
    lastHomeownerContact: row.last_homeowner_contact || null,
    nextStep: row.next_step || '',
    nextStepDate: row.next_step_date || null,
    closingDate: row.closing_date || null,
    holdUntil: row.hold_until || null,
    holdReason: row.hold_reason || '',
    offerAmount: row.offer_amount === null || row.offer_amount === undefined ? null : row.offer_amount,
    address: row.address,
    city: row.city,
    state: row.state,
    zip: row.zip,
    property_type: row.property_type,
    beds: row.beds,
    baths: row.baths,
    sqft: row.sqft,
    year_built: row.year_built,
    lot_sqft: row.lot_sqft,
    list_price: row.list_price,
    arv_estimate: row.arv_estimate,
    repair_estimate: row.repair_estimate,
    rent_estimate_monthly: row.rent_estimate_monthly,
    days_listed: row.days_listed,
    status: row.status,
    source: row.source,
    notes: notes.map(noteRowToNote)
  };
}

function getNotes(db, dealId) {
  return db.prepare('SELECT * FROM notes WHERE deal_id = ? ORDER BY rowid ASC').all(dealId);
}

export function insertNote(db, note) {
  db.prepare('INSERT INTO notes (id, deal_id, type, author, stage, created_at, body) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(note.id, note.dealId, note.type, note.author, note.stage, note.createdAt, note.body);
}

export function insertDeal(db, deal) {
  db.prepare(`INSERT INTO deals (
    id, property_id, owner_id, homeowner, investor, stage, created_at, last_homeowner_contact,
    next_step, next_step_date, closing_date, hold_until, hold_reason, offer_amount,
    address, city, state, zip, property_type, beds, baths, sqft, year_built, lot_sqft,
    list_price, arv_estimate, repair_estimate, rent_estimate_monthly, days_listed, status, source
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(
      deal.id, deal.propertyId || null, deal.ownerId, deal.homeowner, deal.investor || null, deal.stage, deal.createdAt,
      deal.lastHomeownerContact || null, deal.nextStep || '', deal.nextStepDate || null, deal.closingDate || null,
      deal.holdUntil || null, deal.holdReason || '', deal.offerAmount === undefined ? null : deal.offerAmount,
      deal.address || '', deal.city || '', deal.state || '', deal.zip || '', deal.property_type || 'Unknown',
      Number(deal.beds) || 0, Number(deal.baths) || 0, Number(deal.sqft) || 0,
      deal.year_built === undefined ? null : deal.year_built, deal.lot_sqft === undefined ? null : deal.lot_sqft,
      Number(deal.list_price) || 0, Number(deal.arv_estimate) || 0,
      deal.repair_estimate === undefined ? null : deal.repair_estimate,
      deal.rent_estimate_monthly === undefined ? null : deal.rent_estimate_monthly,
      deal.days_listed === undefined ? null : deal.days_listed, deal.status || null, deal.source || null
    );
  for (const note of deal.notes || []) insertNote(db, { ...note, dealId: deal.id });
  const rows = db.prepare('SELECT * FROM deals WHERE id = ?').all(deal.id);
  return rowToDeal(rows[0], getNotes(db, deal.id));
}

export function listDeals(db, { ownerId } = {}) {
  const rows = ownerId
    ? db.prepare('SELECT * FROM deals WHERE owner_id = ? ORDER BY rowid ASC').all(ownerId)
    : db.prepare('SELECT * FROM deals ORDER BY rowid ASC').all();
  const notes = db.prepare('SELECT * FROM notes ORDER BY rowid ASC').all();
  const grouped = new Map();
  for (const note of notes) {
    if (!grouped.has(note.deal_id)) grouped.set(note.deal_id, []);
    grouped.get(note.deal_id).push(note);
  }
  return rows.map((row) => rowToDeal(row, grouped.get(row.id) || []));
}

export function getDeal(db, id) {
  const row = db.prepare('SELECT * FROM deals WHERE id = ?').get(id);
  if (!row) return null;
  return rowToDeal(row, getNotes(db, id));
}

export function updateDeal(db, id, changes) {
  const keys = Object.keys(changes).filter((key) => UPDATE_COLUMNS[key] && changes[key] !== undefined);
  if (!keys.length) return getDeal(db, id);
  const assignments = keys.map((key) => `${UPDATE_COLUMNS[key]} = ?`).join(', ');
  const values = keys.map((key) => {
    const value = changes[key];
    return value === undefined ? null : value;
  });
  db.prepare(`UPDATE deals SET ${assignments} WHERE id = ?`).run(...values, id);
  return getDeal(db, id);
}
