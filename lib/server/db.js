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
  homeowner_phone TEXT NOT NULL DEFAULT '',
  homeowner_email TEXT NOT NULL DEFAULT '',
  investor TEXT,
  investor_phone TEXT NOT NULL DEFAULT '',
  investor_email TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_homeowner_contact TEXT,
  waiting_since TEXT,
  waiting_check_back TEXT,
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
  body TEXT NOT NULL,
  image TEXT
);
CREATE INDEX IF NOT EXISTS idx_deals_owner ON deals(owner_id);
CREATE INDEX IF NOT EXISTS idx_notes_deal ON notes(deal_id);
`;

const UPDATE_COLUMNS = {
  ownerId: 'owner_id',
  homeowner: 'homeowner',
  homeownerPhone: 'homeowner_phone',
  homeownerEmail: 'homeowner_email',
  investor: 'investor',
  investorPhone: 'investor_phone',
  investorEmail: 'investor_email',
  stage: 'stage',
  lastHomeownerContact: 'last_homeowner_contact',
  waitingSince: 'waiting_since',
  waitingCheckBack: 'waiting_check_back',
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

const tableColumns = (db, table) => new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((column) => column.name));

// Older databases may lack columns added after the first seed.
function ensureColumns(db, table, columns) {
  const existing = tableColumns(db, table);
  for (const [name, definition] of Object.entries(columns)) {
    if (!existing.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
  }
}

function migrate(db) {
  ensureColumns(db, 'users', { email: 'TEXT', password_hash: 'TEXT' });
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)');
  ensureColumns(db, 'deals', {
    homeowner_phone: "TEXT NOT NULL DEFAULT ''",
    homeowner_email: "TEXT NOT NULL DEFAULT ''",
    investor_phone: "TEXT NOT NULL DEFAULT ''",
    investor_email: "TEXT NOT NULL DEFAULT ''",
    waiting_since: 'TEXT',
    waiting_check_back: 'TEXT'
  });
  ensureColumns(db, 'notes', { image: 'TEXT' });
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

// Contact details for seeded homes. Every seventh deal has none, so the
// "add contact info" red dot shows in the demo.
function seededContacts(index, deal) {
  if (index % 7 === 0) return { homeownerPhone: '', homeownerEmail: '', investorPhone: '', investorEmail: '' };
  const slug = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
  const phone = `(${[214, 469, 972, 817][index % 4]}) 555-${String(1000 + index * 37).slice(-4)}`;
  return {
    homeownerPhone: phone,
    homeownerEmail: `${slug(deal.homeowner)}@example.com`,
    investorPhone: deal.investor ? `(214) 555-${String(2000 + index * 13).slice(-4)}` : '',
    investorEmail: deal.investor ? `deals@${slug(deal.investor)}.example` : ''
  };
}

const SEEDED_NEXT_STEPS = {
  'New lead': 'Call homeowner for details',
  Evaluating: 'Review repair estimate',
  'Offer made': 'Follow up on offer',
  Negotiating: 'Agree on final price',
  'Under contract': 'Check closing documents'
};

// Older databases were seeded without contact details or next-step text.
// Fill only empty fields so real edits are kept.
function backfillSeededDeals(db) {
  const select = db.prepare('SELECT homeowner, investor, stage FROM deals WHERE id = ?');
  const updateContacts = db.prepare(`UPDATE deals SET homeowner_phone = ?, homeowner_email = ?, investor_phone = ?, investor_email = ?
    WHERE id = ? AND homeowner_phone = '' AND homeowner_email = ''`);
  const updateNextStep = db.prepare("UPDATE deals SET next_step = ? WHERE id = ? AND next_step = ''");
  properties.forEach((property, index) => {
    const row = select.get(property.id);
    if (!row) return;
    const contacts = seededContacts(index, row);
    updateContacts.run(contacts.homeownerPhone, contacts.homeownerEmail, contacts.investorPhone, contacts.investorEmail, property.id);
    if (SEEDED_NEXT_STEPS[row.stage]) updateNextStep.run(SEEDED_NEXT_STEPS[row.stage], property.id);
  });
  db.prepare("UPDATE notes SET body = 'Deal created.' WHERE body = 'Deal added to the pipeline.'").run();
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
      const homeowner = HOMEOWNER_NAMES[index % HOMEOWNER_NAMES.length];
      const investor = index % 5 === 0 ? null : INVESTOR_NAMES[index % INVESTOR_NAMES.length];
      insertDeal(db, {
        id: property.id,
        propertyId: property.id,
        ownerId: 'daniel',
        homeowner,
        investor,
        ...seededContacts(index, { homeowner, investor }),
        stage,
        createdAt,
        lastHomeownerContact,
        nextStep: SEEDED_NEXT_STEPS[stage] || '',
        nextStepDate,
        closingDate,
        holdUntil: index === 6 ? addDays(today, 3) : null,
        holdReason: index === 6 ? 'Seller requested time to review documents' : '',
        offerAmount,
        ...property,
        notes: [{ id: `note-${property.id}`, type: 'system', author: 'Daniel', stage, createdAt: `${createdAt}T09:15:00`, body: 'Deal created.' }]
      });
    });
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const IDA_SEEDED_STAGES = [
  'New lead', 'New lead',
  'Evaluating', 'Evaluating',
  'Offer made', 'Offer made',
  'Negotiating', 'Negotiating',
  'Under contract', 'Under contract'
];

// Ida's demo pipeline is seeded separately so older databases that already
// contain Daniel's deals receive her ten live deals without replacing edits.
function seedIdaDeals(db, today) {
  const exists = db.prepare('SELECT 1 FROM deals WHERE id = ?');
  const missing = IDA_SEEDED_STAGES
    .map((stage, index) => ({ id: `ida-${properties[index].id}`, stage, index }))
    .filter(({ id }) => !exists.get(id));
  if (!missing.length) return;

  db.exec('BEGIN');
  try {
    for (const { id, stage, index } of missing) {
      const property = properties[index];
      const createdAt = addDays(today, -(index + 2));
      const staleLimit = staleLimits[stage];
      const homeowner = HOMEOWNER_NAMES[(index + 4) % HOMEOWNER_NAMES.length];
      const investor = index % 4 === 0 ? null : INVESTOR_NAMES[(index + 2) % INVESTOR_NAMES.length];
      const nextStepDate = index === 1 ? null : index === 2 ? addDays(today, -1) : index === 3 ? today : addDays(today, (index % 4) + 1);
      const closingDate = stage === 'Under contract' ? addDays(today, index === 8 ? 5 : 12) : null;
      const offerAmount = ['Offer made', 'Negotiating', 'Under contract'].includes(stage)
        ? Math.round(property.list_price * (0.9 + (index % 3) * 0.02))
        : null;

      insertDeal(db, {
        ...property,
        id,
        propertyId: property.id,
        ownerId: 'ida',
        homeowner,
        investor,
        ...seededContacts(index + 40, { homeowner, investor }),
        stage,
        createdAt,
        lastHomeownerContact: addDays(today, -(index % Math.max(staleLimit, 2))),
        nextStep: SEEDED_NEXT_STEPS[stage],
        nextStepDate,
        closingDate,
        holdUntil: null,
        holdReason: '',
        offerAmount,
        notes: [{ id: `note-${id}`, type: 'system', author: 'Ida', stage, createdAt: `${createdAt}T10:30:00`, body: 'Deal created.' }]
      });
    }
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
  migrate(db);
  seedUsers(db);
  seedDeals(db, localDate());
  seedIdaDeals(db, localDate());
  backfillSeededDeals(db);
  return db;
}

function noteRowToNote(row) {
  return { id: row.id, type: row.type, author: row.author, stage: row.stage, createdAt: row.created_at, body: row.body, image: row.image || null };
}

function rowToDeal(row, notes) {
  return {
    id: row.id,
    propertyId: row.property_id || undefined,
    ownerId: row.owner_id,
    homeowner: row.homeowner,
    homeownerPhone: row.homeowner_phone || '',
    homeownerEmail: row.homeowner_email || '',
    investor: row.investor || null,
    investorPhone: row.investor_phone || '',
    investorEmail: row.investor_email || '',
    stage: row.stage,
    createdAt: row.created_at,
    lastHomeownerContact: row.last_homeowner_contact || null,
    waitingSince: row.waiting_since || null,
    waitingCheckBack: row.waiting_check_back || null,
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
  db.prepare('INSERT INTO notes (id, deal_id, type, author, stage, created_at, body, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(note.id, note.dealId, note.type, note.author, note.stage, note.createdAt, note.body, note.image || null);
}

export function insertDeal(db, deal) {
  db.prepare(`INSERT INTO deals (
    id, property_id, owner_id, homeowner, homeowner_phone, homeowner_email, investor, investor_phone, investor_email, stage, created_at, last_homeowner_contact,
    waiting_since, waiting_check_back, next_step, next_step_date, closing_date, hold_until, hold_reason, offer_amount,
    address, city, state, zip, property_type, beds, baths, sqft, year_built, lot_sqft,
    list_price, arv_estimate, repair_estimate, rent_estimate_monthly, days_listed, status, source
  ) VALUES (${Array(37).fill('?').join(', ')})`)
    .run(
      deal.id, deal.propertyId || null, deal.ownerId, deal.homeowner,
      deal.homeownerPhone || '', deal.homeownerEmail || '', deal.investor || null,
      deal.investorPhone || '', deal.investorEmail || '', deal.stage, deal.createdAt,
      deal.lastHomeownerContact || null, deal.waitingSince || null, deal.waitingCheckBack || null, deal.nextStep || '', deal.nextStepDate || null, deal.closingDate || null,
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
  const values = keys.map((key) => changes[key] ?? null);
  db.prepare(`UPDATE deals SET ${assignments} WHERE id = ?`).run(...values, id);
  return getDeal(db, id);
}
