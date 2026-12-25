import test from 'node:test';
import assert from 'node:assert/strict';
import * as logic from '../lib/logic.js';
import * as dbc from '../lib/server/db.js';
import { USERS, DEMO_PASSWORDS } from '../lib/demo-data.js';
import * as auth from '../lib/server/auth.js';
import { localDate, addDays } from '../lib/format.js';
import * as service from '../lib/server/service.js';

const today = localDate();
const daniel = USERS.find((user) => user.id === 'daniel');
const ida = USERS.find((user) => user.id === 'ida');
const priya = USERS.find((user) => user.id === 'priya');

const fresh = () => dbc.openDb(':memory:');
const hasStatus = (status, pattern) => (error) => error.status === status && pattern.test(error.message);

test('seeded deals are visible to Daniel and Priya, not to Ida', () => {
  const db = fresh();
  assert.equal(service.listDealsForUser(db, daniel).length, 30);
  assert.equal(service.listDealsForUser(db, ida).length, 0);
  assert.equal(service.listDealsForUser(db, priya).length, 30);
  const deal = service.getDealForUser(db, daniel, 'P019');
  assert.equal(deal.stage, 'Under contract');
  assert.equal(deal.notes.length, 1);
  db.close();
});

test('permissions are enforced on the server', () => {
  const db = fresh();
  assert.throws(() => service.getDealForUser(db, ida, 'P019'), hasStatus(404, /Deal not found/));
  assert.throws(() => service.applyDealAction(db, ida, 'P019', { action: 'next-step', nextStep: 'Call', nextStepDate: today }, today), hasStatus(404, /Deal not found/));
  assert.throws(() => service.applyDealAction(db, priya, 'P019', { action: 'next-step', nextStep: 'Call', nextStepDate: today }, today), hasStatus(403, /read-only/));
  assert.throws(() => service.createDeal(db, priya, { homeowner: 'Test' }, today), hasStatus(403, /read-only/));
  const idaDeal = service.createDeal(db, ida, { homeowner: 'Test Lead', nextStepDate: today }, today);
  assert.equal(idaDeal.ownerId, 'ida');
  assert.equal(service.listDealsForUser(db, ida).length, 1);
  assert.equal(service.listDealsForUser(db, daniel).length, 30);
  assert.equal(service.listDealsForUser(db, priya).length, 31);
  db.close();
});

test('stage moves, reasons, fell-through, and revival follow the rules', () => {
  const db = fresh();
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'move-stage', stage: 'Negotiating' }, today), hasStatus(400, /reason/));
  const moved = service.applyDealAction(db, daniel, 'P019', { action: 'move-stage', stage: 'Negotiating', reason: 'Repair quote' }, today);
  assert.equal(moved.stage, 'Negotiating');
  assert.equal(moved.notes.at(-1).body, 'Moved from Under contract to Negotiating. Reason: Repair quote');
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'move-stage', stage: 'New lead', reason: 'Back' }, today), hasStatus(400, /Cannot move/));
  assert.equal(service.applyDealAction(db, daniel, 'P019', { action: 'move-stage', stage: 'Under contract' }, today).stage, 'Under contract');

  const p015 = service.getDealForUser(db, daniel, 'P015');
  assert.equal(p015.nextStepDate, null);
  assert.throws(() => service.applyDealAction(db, daniel, 'P015', { action: 'move-stage', stage: 'Under contract' }, today), hasStatus(400, /next-step date/));
  service.applyDealAction(db, daniel, 'P015', { action: 'next-step', nextStep: 'Send contract', nextStepDate: today }, today);
  assert.equal(service.applyDealAction(db, daniel, 'P015', { action: 'move-stage', stage: 'Under contract' }, today).stage, 'Under contract');

  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'close', outcome: 'Fell through' }, today), hasStatus(400, /reason/));
  const fell = service.applyDealAction(db, daniel, 'P019', { action: 'close', outcome: 'Fell through', reason: 'Buyer backed out' }, today);
  assert.equal(fell.stage, 'Fell through');
  const revived = service.applyDealAction(db, daniel, 'P019', { action: 'move-stage', stage: 'New lead' }, today);
  assert.equal(revived.stage, 'New lead');
  db.close();
});

test('logging homeowner contact resets the stale clock', () => {
  const db = fresh();
  const stale = service.listDealsForUser(db, daniel).find((deal) => logic.isStale(deal, today));
  assert.ok(stale, 'seed data should include a stale deal');
  const logged = service.applyDealAction(db, daniel, stale.id, { action: 'log-contact', note: 'Talked to owner' }, today);
  assert.equal(logged.lastHomeownerContact, today);
  assert.equal(logged.notes.at(-1).type, 'contact');
  assert.equal(logged.notes.at(-1).body, 'Talked to owner');
  assert.equal(logic.isStale(logged, today), false);
  db.close();
});

test('hold pauses stale warnings and remove-hold clears it', () => {
  const db = fresh();
  const until = addDays(today, 3);
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'hold', holdUntil: 'not-a-date' }, today), hasStatus(400, /hold return date/));
  const held = service.applyDealAction(db, daniel, 'P019', { action: 'hold', holdUntil: until, reason: 'Waiting on appraisal' }, today);
  assert.equal(held.holdUntil, until);
  assert.equal(held.holdReason, 'Waiting on appraisal');
  assert.equal(logic.isOnHold(held, today), true);
  assert.match(held.notes.at(-1).body, /^On hold until /);
  const released = service.applyDealAction(db, daniel, 'P019', { action: 'remove-hold' }, today);
  assert.equal(released.holdUntil, null);
  assert.equal(released.notes.at(-1).body, 'Hold removed.');
  db.close();
});

test('closing records the date and makes the deal read-only', () => {
  const db = fresh();
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'close', outcome: 'Closed' }, today), hasStatus(400, /closing date/));
  const closed = service.applyDealAction(db, daniel, 'P019', { action: 'close', outcome: 'Closed', closingDate: today }, today);
  assert.equal(closed.stage, 'Closed');
  assert.equal(closed.closingDate, today);
  assert.match(closed.notes.at(-1).body, /^Deal closed on /);
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'details', homeowner: 'Someone' }, today), hasStatus(400, /closed/));
  assert.throws(() => service.applyDealAction(db, daniel, 'P023', { action: 'next-step', nextStep: 'Call' }, today), hasStatus(400, /closed/));
  db.close();
});

test('details update validates numbers and dates', () => {
  const db = fresh();
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'details', homeowner: '   ' }, today), hasStatus(400, /homeowner name/));
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'details', homeowner: 'Avery', offerAmount: -5 }, today), hasStatus(400, /offer amount/));
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'details', homeowner: 'Avery', closingDate: '2026-13-40' }, today), hasStatus(400, /closing date/));
  const changed = service.applyDealAction(db, daniel, 'P019', { action: 'details', homeowner: 'Avery Morgan Jr', investor: 'Northstar Holdings', address: '5718 Elm Blvd', city: 'Fort Worth', state: 'TX', zip: '76191', property_type: 'Single Family', beds: 3, baths: 2, sqft: 1322, list_price: 428000, arv_estimate: 520000, offerAmount: null, closingDate: null }, today);
  assert.equal(changed.homeowner, 'Avery Morgan Jr');
  assert.equal(changed.investor, 'Northstar Holdings');
  assert.equal(changed.offerAmount, null);
  assert.equal(changed.closingDate, null);
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'dance' }, today), hasStatus(400, /Unknown action/));
  db.close();
});

test('demo users sign in with email and password', () => {
  const db = fresh();
  for (const user of USERS) {
    const signedIn = service.signIn(db, { email: user.email, password: DEMO_PASSWORDS[user.id] });
    assert.equal(signedIn.id, user.id);
    assert.equal(signedIn.role, user.role);
  }
  assert.equal(service.signIn(db, { email: ' DANIEL@porchlight.demo ', password: DEMO_PASSWORDS.daniel }).id, 'daniel');
  assert.throws(() => service.signIn(db, { email: 'daniel@porchlight.demo', password: DEMO_PASSWORDS.ida }), hasStatus(401, /incorrect/));
  assert.throws(() => service.signIn(db, { email: 'nobody@porchlight.demo', password: 'x' }), hasStatus(401, /incorrect/));
  assert.throws(() => service.signIn(db, { email: '', password: '' }), hasStatus(400, /email and password/));
  const stored = db.prepare('SELECT password_hash FROM users WHERE id = ?').get('daniel').password_hash;
  assert.ok(stored.startsWith('scrypt:') && !stored.includes(DEMO_PASSWORDS.daniel));
  db.close();
});

test('requests are identified by a signed session cookie', () => {
  const db = fresh();
  const withCookie = (value) => new Request('http://localhost/api/deals', { headers: { cookie: `other=1; porchlight_session=${value}` } });
  assert.equal(service.userFromRequest(db, withCookie(auth.createSessionToken('priya'))).id, 'priya');
  const [, expires, signature] = auth.createSessionToken('daniel').split('.');
  assert.throws(() => service.userFromRequest(db, withCookie(`priya.${expires}.${signature}`)), hasStatus(401, /sign in/));
  assert.throws(() => service.userFromRequest(db, withCookie(auth.createSessionToken('daniel', Date.now() - 8 * 86400000))), hasStatus(401, /sign in/));
  assert.throws(() => service.userFromRequest(db, new Request('http://localhost/api/deals', { headers: { 'x-demo-user': 'Daniel' } })), hasStatus(401, /sign in/));
  db.close();
});
