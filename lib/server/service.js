import crypto from 'node:crypto';
import * as logic from '../logic.js';
import { localDate, shortDate } from '../format.js';
import { sessionFromRequest, verifyPassword } from './auth.js';
import * as dbc from './db.js';

class HttpError extends Error {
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

function contactEmail(value) {
  const email = text(value);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid contact email.');
  return email;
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

function addNote(db, deal, { type, body, image = null, stage = deal.stage, author, createdAt }) {
  dbc.insertNote(db, {
    id: `note-${crypto.randomUUID()}`,
    dealId: deal.id,
    type,
    author,
    stage,
    createdAt: createdAt || new Date().toISOString(),
    body,
    image
  });
}

const MAX_NOTE_IMAGE_LENGTH = 6_000_000;

// A note photo is a compressed image data URL, not a remote link.
function noteImage(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^data:image\/(png|jpe?g|webp|gif);base64,/.test(value)) fail(400, 'Attach a valid image.');
  if (value.length > MAX_NOTE_IMAGE_LENGTH) fail(400, 'That photo is too large.');
  return value;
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
    homeownerPhone: text(input.homeownerPhone),
    homeownerEmail: contactEmail(input.homeownerEmail),
    investor: text(input.investor) || null,
    investorPhone: text(input.investorPhone),
    investorEmail: contactEmail(input.investorEmail),
    stage: 'New lead',
    createdAt: today,
    lastHomeownerContact: null,
    waitingSince: null,
    waitingCheckBack: null,
    nextStep: '',
    nextStepDate: optionalDate(input.nextStepDate, 'Enter a valid due date.'),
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

  // Notes can also be added to closed deals by their owning agent.
  if (action === 'add-note') {
    if (user.role !== 'Agent') fail(403, 'Priya has read-only access.');
    if (deal.ownerId !== user.id) fail(403, 'You can edit only your own deals.');
    const body = text(payload.note);
    const image = noteImage(payload.image);
    if (!body && !image) fail(400, 'Write a note or add a photo.');
    addNote(db, deal, { type: 'note', author: user.name, body, image });
    return dbc.getDeal(db, id);
  }

  if (action === 'update-contact') {
    if (user.role !== 'Agent') fail(403, 'Priya has read-only access.');
    if (deal.ownerId !== user.id) fail(403, 'You can edit only your own deals.');
    const contactType = text(payload.contactType);
    if (contactType !== 'homeowner' && contactType !== 'investor') fail(400, 'Choose a contact type.');
    const nameField = contactType === 'homeowner' ? 'homeowner' : 'investor';
    const phoneField = contactType === 'homeowner' ? 'homeownerPhone' : 'investorPhone';
    const emailField = contactType === 'homeowner' ? 'homeownerEmail' : 'investorEmail';
    const name = text(payload.name) || deal[nameField];
    if (!name) fail(400, 'Contact name is missing.');
    const phone = text(payload.phone);
    const email = contactEmail(payload.email);
    const related = dbc.listDeals(db, { ownerId: user.id }).filter((item) => item[nameField] === name);
    if (!related.length) fail(404, 'Contact not found.');
    for (const item of related) dbc.updateDeal(db, item.id, { [phoneField]: phone, [emailField]: email });
    return dbc.getDeal(db, id);
  }

  assertEditable(user, deal);

  if (action === 'next-step') {
    const nextStep = text(payload.nextStep);
    const nextStepDate = optionalDate(payload.nextStepDate, 'Enter a valid due date.');
    return dbc.updateDeal(db, id, { nextStep, nextStepDate });
  }

  if (action === 'details') {
    const has = (key) => payload[key] !== undefined;
    const value = (key, parse = text) => (has(key) ? parse(payload[key]) : deal[key]);
    const orFallback = (key, fallback) => (has(key) ? (text(payload[key]) || fallback) : deal[key]);
    const email = (key) => (has(key) ? contactEmail(payload[key]) : deal[key]);
    const homeowner = has('homeowner') ? text(payload.homeowner) : deal.homeowner;
    if (!homeowner) fail(400, 'Add a homeowner name.');
    return dbc.updateDeal(db, id, {
      homeowner,
      homeownerPhone: value('homeownerPhone'),
      homeownerEmail: email('homeownerEmail'),
      investor: has('investor') ? (text(payload.investor) || null) : deal.investor,
      investorPhone: value('investorPhone'),
      investorEmail: email('investorEmail'),
      address: orFallback('address', 'Address not added'),
      city: value('city'),
      state: value('state'),
      zip: value('zip'),
      property_type: orFallback('property_type', 'Unknown'),
      beds: value('beds', (input) => numeric(input, 'bed count')),
      baths: value('baths', (input) => numeric(input, 'bath count')),
      sqft: value('sqft', (input) => numeric(input, 'square feet')),
      list_price: value('list_price', (input) => numeric(input, 'list price')),
      arv_estimate: value('arv_estimate', (input) => numeric(input, 'ARV')),
      offerAmount: value('offerAmount', (input) => numeric(input, 'offer amount', { allowNull: true })),
      closingDate: value('closingDate', (input) => optionalDate(input, 'Enter a valid closing date.'))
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
    if (!deal.nextStepDate) fail(400, 'Add and save a due date before moving this deal.');
    const reason = text(payload.reason);
    if (logic.moveNeedsReason(deal.stage, target) && !reason) fail(400, 'Add a reason for this move.');
    dbc.updateDeal(db, id, { stage: target, waitingSince: null, waitingCheckBack: null });
    addNote(db, deal, { type: 'stage', author: user.name, stage: target, body: `Moved from ${deal.stage} to ${target}.${reason ? ` Reason: ${reason}` : ''}` });
    return dbc.getDeal(db, id);
  }

  if (action === 'wait-for-response') {
    if (!logic.isLive(deal)) fail(400, 'Only live deals can wait for a response.');
    const waitingCheckBack = payload.waitingCheckBack === undefined
      ? (deal.waitingCheckBack || null)
      : optionalDate(payload.waitingCheckBack, 'Enter a valid check-back date.');
    if (!deal.waitingSince) {
      dbc.updateDeal(db, id, { waitingSince: today, waitingCheckBack });
      addNote(db, deal, { type: 'waiting', author: user.name, body: `Waiting on ${deal.homeowner}.${waitingCheckBack ? ` Check back ${shortDate(waitingCheckBack)}.` : ''}` });
    } else if (waitingCheckBack !== deal.waitingCheckBack) {
      dbc.updateDeal(db, id, { waitingCheckBack });
    }
    return dbc.getDeal(db, id);
  }

  if (action === 'response-received') {
    if (deal.waitingSince) {
      dbc.updateDeal(db, id, { waitingSince: null, waitingCheckBack: null });
      addNote(db, deal, { type: 'waiting', author: user.name, body: `${deal.homeowner} responded.` });
    }
    return dbc.getDeal(db, id);
  }

  if (action === 'hold') {
    if (!logic.isLive(deal)) fail(400, 'Only live deals can be put on hold.');
    if (!isDate(payload.holdUntil)) fail(400, 'Choose a hold return date.');
    if (payload.holdUntil < today) fail(400, 'Choose a return date of today or later.');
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
    const cleared = { holdUntil: null, holdReason: '', waitingSince: null, waitingCheckBack: null };
    const outcome = text(payload.outcome);
    if (outcome !== 'Closed' && outcome !== 'Fell through') fail(400, 'Choose Closed or Fell through.');
    if (!logic.canMove(deal.stage, outcome)) fail(400, `Cannot close a deal from ${deal.stage}.`);
    if (outcome === 'Closed') {
      if (!isDate(payload.closingDate)) fail(400, 'Choose a closing date.');
      dbc.updateDeal(db, id, { stage: 'Closed', closingDate: payload.closingDate, ...cleared });
      addNote(db, deal, { type: 'stage', author: user.name, stage: 'Closed', body: `Deal closed on ${shortDate(payload.closingDate)}.` });
      return dbc.getDeal(db, id);
    }
    const reason = text(payload.reason);
    if (!reason) fail(400, 'Add a reason for falling through.');
    dbc.updateDeal(db, id, { stage: 'Fell through', ...cleared });
    addNote(db, deal, { type: 'stage', author: user.name, stage: 'Fell through', body: `Deal fell through. Reason: ${reason}` });
    return dbc.getDeal(db, id);
  }

  fail(400, 'Unknown action.');
}
