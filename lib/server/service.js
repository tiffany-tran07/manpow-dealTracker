import crypto from 'node:crypto';
import * as logic from '../logic.js';
import { localDate, shortDate } from '../format.js';
import { sessionFromRequest, verifyPassword } from './auth.js';
import * as dbc from './db.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fail = (status, message) => { throw new HttpError(status, message); };

// The signed-in user for this request, from the session cookie.
export function userFromRequest(db, request) {
  const userId = sessionFromRequest(request);
  const user = userId && dbc.getUserById(db, userId);
  if (!user) fail(401, 'Please sign in.');
  return user;
}

export function signIn(db, input = {}) {
  const email = text(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  if (!email || !password) fail(400, 'Enter your email and password.');
  const login = dbc.getLoginByEmail(db, email);
  if (!login || !verifyPassword(password, login.passwordHash)) fail(401, 'Email or password is incorrect.');
  return login.user;
}

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalDate(value, message) {
  if (value === null || value === undefined || value === '') return null;
  if (!isDate(value)) fail(400, message);
  return value;
}

function numeric(value, label, { allowNull = false } = {}) {
  if (allowNull && (value === null || value === undefined || value === '')) return null;
  const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(number) || number < 0) fail(400, `Enter a valid ${label}.`);
  return number;
}

function addNote(db, deal, { type, body, stage = deal.stage, author, createdAt }) {
  dbc.insertNote(db, {
    id: `note-${crypto.randomUUID()}`,
    dealId: deal.id,
    type,
    author,
    stage,
    createdAt: createdAt || new Date().toISOString(),
    body
  });
}

function visibleDeal(db, user, id) {
  const deal = dbc.getDeal(db, id);
  if (!deal) fail(404, 'Deal not found.');
  if (user.role !== 'Manager' && deal.ownerId !== user.id) fail(404, 'Deal not found.');
  return deal;
}

function assertEditable(user, deal) {
  if (user.role !== 'Agent') fail(403, 'Priya has read-only access.');
  if (deal.ownerId !== user.id) fail(403, 'You can edit only your own deals.');
  if (deal.stage === 'Closed') fail(400, 'This deal is closed.');
}

export function listDealsForUser(db, user) {
  return dbc.listDeals(db, user.role === 'Manager' ? {} : { ownerId: user.id });
}

export function getDealForUser(db, user, id) {
  return visibleDeal(db, user, id);
}

export function createDeal(db, user, input = {}, today = localDate()) {
  if (user.role !== 'Agent') fail(403, 'Priya has read-only access.');
  const homeowner = text(input.homeowner);
  if (!homeowner) fail(400, 'Add a homeowner name.');
  const id = `deal-${crypto.randomUUID()}`;
  const deal = {
    id,
    propertyId: null,
    ownerId: user.id,
    homeowner,
    investor: text(input.investor) || null,
    stage: 'New lead',
    createdAt: today,
    lastHomeownerContact: null,
    nextStep: '',
    nextStepDate: optionalDate(input.nextStepDate, 'Enter a valid next step date.'),
    closingDate: null,
    holdUntil: null,
    holdReason: '',
    offerAmount: null,
    address: text(input.address) || 'Address not added',
    city: text(input.city),
    state: text(input.state),
    zip: text(input.zip),
    property_type: 'Unknown',
    beds: 0,
    baths: 0,
    sqft: 0,
    list_price: 0,
    arv_estimate: 0,
    notes: []
  };
  dbc.insertDeal(db, deal);
  addNote(db, deal, { type: 'system', author: user.name, stage: 'New lead', body: 'New lead created.' });
  return dbc.getDeal(db, id);
}

export function applyDealAction(db, user, id, payload = {}, today = localDate()) {
  const deal = visibleDeal(db, user, id);
  const action = text(payload.action);
  assertEditable(user, deal);

  if (action === 'next-step') {
    const nextStep = text(payload.nextStep);
    const nextStepDate = optionalDate(payload.nextStepDate, 'Enter a valid next step date.');
    return dbc.updateDeal(db, id, { nextStep, nextStepDate });
  }

  if (action === 'details') {
    const has = (key) => payload[key] !== undefined;
    const homeowner = has('homeowner') ? text(payload.homeowner) : deal.homeowner;
    if (!homeowner) fail(400, 'Add a homeowner name.');
    return dbc.updateDeal(db, id, {
      homeowner,
      investor: has('investor') ? (text(payload.investor) || null) : deal.investor,
      address: has('address') ? (text(payload.address) || 'Address not added') : deal.address,
      city: has('city') ? text(payload.city) : deal.city,
      state: has('state') ? text(payload.state) : deal.state,
      zip: has('zip') ? text(payload.zip) : deal.zip,
      property_type: has('property_type') ? (text(payload.property_type) || 'Unknown') : deal.property_type,
      beds: has('beds') ? numeric(payload.beds, 'bed count') : deal.beds,
      baths: has('baths') ? numeric(payload.baths, 'bath count') : deal.baths,
      sqft: has('sqft') ? numeric(payload.sqft, 'square feet') : deal.sqft,
      list_price: has('list_price') ? numeric(payload.list_price, 'list price') : deal.list_price,
      arv_estimate: has('arv_estimate') ? numeric(payload.arv_estimate, 'ARV') : deal.arv_estimate,
      offerAmount: has('offerAmount') ? numeric(payload.offerAmount, 'offer amount', { allowNull: true }) : deal.offerAmount,
      closingDate: has('closingDate') ? optionalDate(payload.closingDate, 'Enter a valid closing date.') : deal.closingDate
    });
  }

  if (action === 'log-contact') {
    const body = text(payload.note) || 'Contacted homeowner.';
    dbc.updateDeal(db, id, { lastHomeownerContact: today });
    addNote(db, deal, { type: 'contact', author: user.name, body });
    return dbc.getDeal(db, id);
  }

  if (action === 'move-stage') {
    const target = text(payload.stage);
    if (!logic.liveStages.includes(target)) fail(400, 'Choose a valid live stage.');
    if (!logic.canMove(deal.stage, target)) fail(400, `Cannot move from ${deal.stage} to ${target}.`);
    if (!deal.nextStepDate) fail(400, 'Add and save a next-step date before moving this deal.');
    const reason = text(payload.reason);
    if (logic.moveNeedsReason(deal.stage, target) && !reason) fail(400, 'Add a reason for this move.');
    dbc.updateDeal(db, id, { stage: target });
    addNote(db, deal, { type: 'stage', author: user.name, stage: target, body: `Moved from ${deal.stage} to ${target}.${reason ? ` Reason: ${reason}` : ''}` });
    return dbc.getDeal(db, id);
  }

  if (action === 'hold') {
    if (!logic.isLive(deal)) fail(400, 'Only live deals can be put on hold.');
    if (!isDate(payload.holdUntil)) fail(400, 'Choose a hold return date.');
    const reason = text(payload.reason);
    dbc.updateDeal(db, id, { holdUntil: payload.holdUntil, holdReason: reason });
    addNote(db, deal, { type: 'hold', author: user.name, body: `On hold until ${shortDate(payload.holdUntil)}${reason ? ` — ${reason}` : ''}` });
    return dbc.getDeal(db, id);
  }

  if (action === 'remove-hold') {
    dbc.updateDeal(db, id, { holdUntil: null, holdReason: '' });
    addNote(db, deal, { type: 'hold', author: user.name, body: 'Hold removed.' });
    return dbc.getDeal(db, id);
  }

  if (action === 'close') {
    const outcome = text(payload.outcome);
    if (outcome !== 'Closed' && outcome !== 'Fell through') fail(400, 'Choose Closed or Fell through.');
    if (!logic.canMove(deal.stage, outcome)) fail(400, `Cannot close a deal from ${deal.stage}.`);
    if (outcome === 'Closed') {
      if (!isDate(payload.closingDate)) fail(400, 'Choose a closing date.');
      dbc.updateDeal(db, id, { stage: 'Closed', closingDate: payload.closingDate, holdUntil: null, holdReason: '' });
      addNote(db, deal, { type: 'stage', author: user.name, stage: 'Closed', body: `Deal closed on ${shortDate(payload.closingDate)}.` });
      return dbc.getDeal(db, id);
    }
    const reason = text(payload.reason);
    if (!reason) fail(400, 'Add a reason for falling through.');
    dbc.updateDeal(db, id, { stage: 'Fell through', holdUntil: null, holdReason: '' });
    addNote(db, deal, { type: 'stage', author: user.name, stage: 'Fell through', body: `Deal fell through. Reason: ${reason}` });
    return dbc.getDeal(db, id);
  }

  fail(400, 'Unknown action.');
}
