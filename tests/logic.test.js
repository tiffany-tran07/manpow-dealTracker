const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../logic.js');

const base = { stage: 'Evaluating', createdAt: '2026-12-01', lastHomeownerContact: '2026-12-20', nextStepDate: '2026-12-26', list_price: 100000, ownerId: 'daniel' };

test('stale thresholds are inclusive and vary by stage', () => {
  assert.equal(logic.isStale({ ...base, stage: 'New lead', createdAt: '2026-12-23', lastHomeownerContact: null }, '2026-12-25'), true);
  assert.equal(logic.isStale({ ...base, stage: 'Evaluating', lastHomeownerContact: '2026-12-20' }, '2026-12-25'), true);
  assert.equal(logic.isStale({ ...base, stage: 'Evaluating', lastHomeownerContact: '2026-12-21' }, '2026-12-25'), false);
});

test('on hold pauses stale warnings until the hold date', () => {
  const deal = { ...base, lastHomeownerContact: '2026-12-01', holdUntil: '2026-12-28' };
  assert.equal(logic.isStale(deal, '2026-12-25'), false);
  assert.equal(logic.isStale(deal, '2026-12-29'), true);
});

test('Today ranking is closing, overdue, missing or due, then stale', () => {
  const deals = [
    { ...base, id: 'stale', lastHomeownerContact: '2026-12-19' },
    { ...base, id: 'overdue', nextStepDate: '2026-12-24' },
    { ...base, id: 'closing', closingDate: '2026-12-27', nextStepDate: '2026-12-30' },
    { ...base, id: 'missing', nextStepDate: null }
  ];
  assert.deepEqual(logic.rankToday(deals, '2026-12-25').map((deal) => deal.id), ['closing', 'overdue', 'missing', 'stale']);
});

test('value uses offer amount before list price and totals closed separately', () => {
  const deals = [{ ...base, stage: 'Closed', offerAmount: 125000 }, { ...base, stage: 'Fell through', offerAmount: null }];
  const metrics = logic.pipelineMetrics(deals, '2026-12-25');
  assert.equal(metrics.closedValue, 125000);
  assert.equal(metrics.fellThroughValue, 100000);
});

test('agents edit only their own deals and Priya cannot edit', () => {
  assert.equal(logic.canEdit('Daniel', { ownerId: 'daniel' }, 'daniel'), true);
  assert.equal(logic.canEdit('Daniel', { ownerId: 'ida' }, 'daniel'), false);
  assert.equal(logic.canEdit('Priya', { ownerId: 'daniel' }, 'daniel'), false);
});

test('stage moves follow the brief', () => {
  assert.equal(logic.canMove('Offer made', 'Under contract'), true);
  assert.equal(logic.canMove('Under contract', 'Evaluating'), true);
  assert.equal(logic.canMove('New lead', 'Negotiating'), false);
  assert.equal(logic.canMove('Closed', 'Evaluating'), false);
  assert.equal(logic.canMove('Fell through', 'New lead'), true);
  assert.equal(logic.canMove('Evaluating', 'Closed'), true);
  assert.equal(logic.canMove('Under contract', 'Closed'), true);
  assert.equal(logic.canMove('Closed', 'Closed'), false);
  assert.equal(logic.canMove('Fell through', 'Closed'), false);
});

test('backward moves and fall-through need a reason', () => {
  assert.equal(logic.moveNeedsReason('Under contract', 'Evaluating'), true);
  assert.equal(logic.moveNeedsReason('Negotiating', 'Offer made'), true);
  assert.equal(logic.moveNeedsReason('Offer made', 'Under contract'), false);
  assert.equal(logic.moveNeedsReason('Evaluating', 'Fell through'), true);
  assert.equal(logic.moveNeedsReason('Fell through', 'New lead'), false);
});

test('attention queue keeps every active reason and excludes on-track deals', () => {
  const deal = { ...base, stage: 'Under contract', closingDate: '2026-12-27', nextStepDate: '2026-12-24', lastHomeownerContact: '2026-12-01' };
  const reasons = logic.attentionReasons(deal, '2026-12-25').map((reason) => reason.key);
  assert.deepEqual(reasons, ['closing', 'overdue', 'stale']);
  assert.equal(logic.rankToday([{ ...base, nextStepDate: '2026-12-30', lastHomeownerContact: '2026-12-24' }], '2026-12-25').length, 0);
});
