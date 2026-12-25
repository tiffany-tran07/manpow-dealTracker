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

test('seeded deals are visible to their agents and Priya', () => {
  const db = fresh();
  assert.equal(service.listDealsForUser(db, daniel).length, 30);
  const idaDeals = service.listDealsForUser(db, ida);
  assert.equal(idaDeals.length, 10);
  assert.ok(idaDeals.every((deal) => logic.isLive(deal)));
  assert.equal(service.listDealsForUser(db, priya).length, 40);
  const deal = service.getDealForUser(db, daniel, 'P019');
  assert.equal(deal.stage, 'Under contract');
  assert.equal(deal.notes.length, 1);
  const idaDeal = service.getDealForUser(db, ida, 'ida-P001');
  assert.equal(idaDeal.ownerId, 'ida');
  assert.equal(idaDeal.notes[0].author, 'Ida');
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
  assert.equal(service.listDealsForUser(db, ida).length, 11);
  assert.equal(service.listDealsForUser(db, daniel).length, 30);
  assert.equal(service.listDealsForUser(db, priya).length, 41);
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
  assert.throws(() => service.applyDealAction(db, daniel, 'P015', { action: 'move-stage', stage: 'Under contract' }, today), hasStatus(400, /due date/));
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

test('contact details persist on deals and validate email', () => {
  const db = fresh();
  const created = service.createDeal(db, daniel, {
    homeowner: 'Alex Morgan',
    homeownerPhone: '(555) 010-1234',
    homeownerEmail: 'alex@example.com'
  }, today);
  assert.equal(created.homeownerPhone, '(555) 010-1234');
  assert.equal(created.homeownerEmail, 'alex@example.com');
  assert.throws(() => service.applyDealAction(db, daniel, created.id, { action: 'details', investorEmail: 'invalid' }, today), hasStatus(400, /contact email/));
  const changed = service.applyDealAction(db, daniel, created.id, {
    action: 'details', investor: 'Cedar Street Capital', investorPhone: '555-0200', investorEmail: 'deals@cedar.example'
  }, today);
  assert.equal(changed.investorPhone, '555-0200');
  assert.equal(changed.investorEmail, 'deals@cedar.example');
  assert.equal(service.listDealsForUser(db, daniel).find((deal) => deal.id === created.id).homeownerEmail, 'alex@example.com');
  db.close();
});

test('profile contact edits update all related deals', () => {
  const db = fresh();
  const related = service.listDealsForUser(db, daniel).filter((deal) => deal.investor === 'Westline Investments');
  assert.ok(related.length > 1, 'seed data should include an investor on several deals');
  const changed = service.applyDealAction(db, daniel, related[0].id, {
    action: 'update-contact', contactType: 'investor', name: 'Westline Investments', phone: '555-0999', email: 'deals@westline-new.example'
  }, today);
  assert.equal(changed.investorPhone, '555-0999');
  assert.equal(changed.investorEmail, 'deals@westline-new.example');
  for (const deal of service.listDealsForUser(db, daniel).filter((item) => item.investor === 'Westline Investments')) {
    assert.equal(deal.investorPhone, '555-0999');
    assert.equal(deal.investorEmail, 'deals@westline-new.example');
  }
  assert.throws(() => service.applyDealAction(db, priya, related[0].id, {
    action: 'update-contact', contactType: 'investor', name: 'Westline Investments', phone: '', email: 'x@y.example'
  }, today), hasStatus(403, /read-only/));
  assert.throws(() => service.applyDealAction(db, daniel, related[0].id, {
    action: 'update-contact', contactType: 'investor', name: 'Westline Investments', phone: '', email: 'invalid'
  }, today), hasStatus(400, /contact email/));
  db.close();
});

test('waiting for a response takes a move off the list until the person replies', () => {
  const db = fresh();
  const waiting = service.applyDealAction(db, daniel, 'P019', { action: 'wait-for-response', waitingCheckBack: addDays(today, 3) }, today);
  assert.equal(waiting.waitingSince, today);
  assert.equal(waiting.waitingCheckBack, addDays(today, 3));
  assert.match(waiting.notes.at(-1).body, /Waiting on/);
  assert.equal(logic.isOverdue(waiting, addDays(today, 3)), false);
  const back = service.applyDealAction(db, daniel, 'P019', { action: 'response-received' }, today);
  assert.equal(back.waitingSince, null);
  assert.equal(back.waitingCheckBack, null);
  assert.match(back.notes.at(-1).body, /responded/);
  assert.throws(() => service.applyDealAction(db, daniel, 'P023', { action: 'wait-for-response' }, today), hasStatus(400, /closed/));
  db.close();
});

test('notes save date, time, author and stay in the right stage visit', () => {
  const db = fresh();
  const created = service.createDeal(db, daniel, { homeowner: 'Visit Test', nextStepDate: today }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'move-stage', stage: 'Evaluating' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'First evaluating note.' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'move-stage', stage: 'Offer made' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'First offer note.' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'move-stage', stage: 'Evaluating', reason: 'Seller countered' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'Second evaluating note.' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'move-stage', stage: 'Offer made' }, today);
  service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'Second offer note.' }, today);
  const deal = service.getDealForUser(db, daniel, created.id);
  const saved = deal.notes.find((note) => note.body === 'Second offer note.');
  assert.equal(saved.author, 'Daniel');
  assert.equal(saved.stage, 'Offer made');
  assert.match(saved.createdAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
  const visits = logic.buildStageVisits(deal);
  assert.deepEqual(visits.map((visit) => `${visit.stage} ${visit.repeatLabel}`), ['New lead 1st time', 'Evaluating 1st time', 'Offer made 1st time', 'Evaluating 2nd time', 'Offer made 2nd time']);
  const notesByVisit = visits.map((visit) => visit.entries.filter((entry) => entry.type === 'note').map((entry) => entry.body));
  assert.deepEqual(notesByVisit, [[], ['First evaluating note.'], ['First offer note.'], ['Second evaluating note.'], ['Second offer note.']]);
  assert.equal(visits[3].reason, 'Seller countered');
  assert.equal(visits[4].isCurrent, true);
  assert.throws(() => service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: '   ' }, today), hasStatus(400, /Write a note/));
  assert.throws(() => service.applyDealAction(db, priya, created.id, { action: 'add-note', note: 'No access' }, today), hasStatus(403, /read-only/));
  db.close();
});

test('seeded deals include contact info and flag the ones without it', () => {
  const db = fresh();
  const deals = service.listDealsForUser(db, daniel);
  assert.equal(logic.missingContactInfo(deals.find((deal) => deal.id === 'P001')), true);
  assert.equal(logic.missingContactInfo(deals.find((deal) => deal.id === 'P002')), false);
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
  assert.throws(() => service.applyDealAction(db, daniel, 'P019', { action: 'hold', holdUntil: addDays(today, -1) }, today), hasStatus(400, /today or later/));
  assert.equal(service.applyDealAction(db, daniel, 'P019', { action: 'hold', holdUntil: today }, today).holdUntil, today);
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

test('notes can include a camera photo and reject invalid images', () => {
  const db = fresh();
  const created = service.createDeal(db, daniel, { homeowner: 'Photo Test' }, today);
  const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2w==';
  const photoNote = service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: '', image }, today);
  assert.equal(photoNote.notes.at(-1).image, image);
  assert.equal(photoNote.notes.at(-1).body, '');
  const both = service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'Roof damage', image }, today);
  assert.equal(both.notes.at(-1).body, 'Roof damage');
  assert.equal(both.notes.at(-1).image, image);
  assert.throws(() => service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'Bad photo', image: 'https://example.com/a.jpg' }, today), hasStatus(400, /valid image/));
  assert.throws(() => service.applyDealAction(db, daniel, created.id, { action: 'add-note', note: 'Huge photo', image: `data:image/jpeg;base64,${'A'.repeat(6_000_001)}` }, today), hasStatus(400, /too large/));
  db.close();
});

test('Priya and other agents are refused every write action', () => {
  const db = fresh();
  const before = service.getDealForUser(db, daniel, 'P019');
  const actions = ['add-note', 'update-contact', 'next-step', 'details', 'log-contact', 'move-stage', 'wait-for-response', 'response-received', 'hold', 'remove-hold', 'close'];
  for (const action of actions) {
    assert.throws(() => service.applyDealAction(db, priya, 'P019', { action }, today), hasStatus(403, /read-only/), `Priya ${action}`);
    assert.throws(() => service.applyDealAction(db, ida, 'P019', { action }, today), hasStatus(404, /Deal not found/), `Ida ${action}`);
  }
  assert.deepEqual(service.getDealForUser(db, daniel, 'P019'), before);
  db.close();
});
