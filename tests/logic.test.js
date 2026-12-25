import test from 'node:test';
import assert from 'node:assert/strict';
import * as logic from '../lib/logic.js';
import { greetingForHour } from '../lib/format.js';

const base = { stage: 'Evaluating', createdAt: '2026-12-01', lastHomeownerContact: '2026-12-20', nextStepDate: '2026-12-26', list_price: 100000, ownerId: 'daniel' };

test('today intro shows once per local day per account', () => {
  assert.equal(logic.shouldShowTodayIntro(null, '2026-12-25'), true);
  assert.equal(logic.shouldShowTodayIntro('2026-12-24', '2026-12-25'), true);
  assert.equal(logic.shouldShowTodayIntro('2026-12-25', '2026-12-25'), false);
  assert.notEqual(logic.todayIntroStorageKey('daniel'), logic.todayIntroStorageKey('ida'));
  assert.equal(logic.todayIntroStorageKey('daniel'), 'porchlight:today-intro:daniel');
});

test('greeting matches the local hour', () => {
  assert.equal(greetingForHour(8), 'Good morning');
  assert.equal(greetingForHour(12), 'Good afternoon');
  assert.equal(greetingForHour(16), 'Good afternoon');
  assert.equal(greetingForHour(17), 'Good evening');
});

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

test('Today ranking is closing today/passed, overdue oldest first, due today, closing within 7 days, missing, stale', () => {
  const deals = [
    { ...base, id: 'stale', nextStepDate: '2026-12-26', lastHomeownerContact: '2026-12-19' },
    { ...base, id: 'missing', nextStepDate: null },
    { ...base, id: 'closingSoon', closingDate: '2026-12-30', nextStepDate: '2026-12-31' },
    { ...base, id: 'due', nextStepDate: '2026-12-25' },
    { ...base, id: 'overdueNew', nextStepDate: '2026-12-24' },
    { ...base, id: 'overdueOld', nextStepDate: '2026-12-22' },
    { ...base, id: 'closingToday', closingDate: '2026-12-25', nextStepDate: '2026-12-25' },
    { ...base, id: 'closingPassed', closingDate: '2026-12-23', nextStepDate: '2026-12-22' }
  ];
  assert.deepEqual(logic.rankToday(deals, '2026-12-25').map((deal) => deal.id), ['closingPassed', 'closingToday', 'overdueOld', 'overdueNew', 'due', 'closingSoon', 'missing', 'stale']);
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

test('contact info is flagged only when a person has no phone and no email', () => {
  assert.equal(logic.missingContactInfo({ ...base }), true);
  assert.equal(logic.missingContactInfo({ ...base, homeownerPhone: '555-0100' }), false);
  assert.equal(logic.missingContactInfo({ ...base, homeownerEmail: 'a@example.com' }), false);
  assert.equal(logic.missingContactInfo({ ...base, homeownerPhone: '555', investor: 'Northstar Holdings' }), true);
  assert.equal(logic.missingContactInfo({ ...base, homeownerPhone: '555', investor: 'Northstar Holdings', investorEmail: 'x@example.com' }), false);
});

test('waiting for a response pauses stale and overdue flags', () => {
  const deal = { ...base, waitingSince: '2026-12-24', nextStepDate: '2026-12-20', lastHomeownerContact: '2026-12-01' };
  assert.equal(logic.isWaiting(deal), true);
  assert.equal(logic.isStale(deal, '2026-12-25'), false);
  assert.equal(logic.isOverdue(deal, '2026-12-25'), false);
  assert.deepEqual(logic.attentionReasons({ ...deal, closingDate: '2026-12-27' }, '2026-12-25').map((reason) => reason.key), ['closing']);
  assert.match(logic.dealStatus({ ...deal, lastHomeownerContact: '2026-12-24' }, '2026-12-25')[0], /Waiting on response/);
});

test("today's next actions cover overdue steps, missing dates, stale contact, and waiting deals", () => {
  const deals = [
    { ...base, id: 'overdue', homeowner: 'Marcus Bell', nextStep: 'Call Marcus', nextStepDate: '2026-12-23', lastHomeownerContact: '2026-12-22' },
    { ...base, id: 'due', homeowner: 'Avery Morgan', nextStep: '', nextStepDate: '2026-12-25', lastHomeownerContact: '2026-12-24' },
    { ...base, id: 'missing', homeowner: 'Derrick Cole', nextStepDate: null, lastHomeownerContact: '2026-12-24' },
    { ...base, id: 'stale', homeowner: 'Grace Kim', nextStep: 'Show home', nextStepDate: '2026-12-29', lastHomeownerContact: '2026-12-01' },
    { ...base, id: 'waiting', homeowner: 'Robert Hayes', nextStep: 'Send offer', nextStepDate: '2026-12-25', waitingSince: '2026-12-24', lastHomeownerContact: '2026-12-24' },
    { ...base, id: 'held', homeowner: 'Nina Patel', nextStepDate: '2026-12-25', holdUntil: '2026-12-28', lastHomeownerContact: '2026-12-24' }
  ];
  const { ready, waiting } = logic.actionTasks(deals, '2026-12-25');
  assert.deepEqual(ready.map((task) => task.deal.id), ['overdue', 'due', 'missing', 'stale']);
  assert.equal(ready[0].action, 'Call Marcus · Marcus Bell');
  assert.equal(ready[0].statusLabel, '2d late');
  assert.equal(ready[0].tone, 'alert');
  assert.equal(ready[1].action, 'Call Avery · Avery Morgan');
  assert.equal(ready[1].statusLabel, 'Today');
  assert.equal(ready[1].tone, 'warn');
  assert.equal(ready[2].action, 'Set a follow-up · Derrick Cole');
  assert.equal(ready[2].statusLabel, 'No date');
  assert.equal(ready[2].tone, 'neutral');
  assert.equal(ready[3].action, 'Check in · Grace Kim');
  assert.equal(ready[3].statusLabel, 'Stale');
  assert.equal(waiting.length, 1);
  assert.equal(waiting[0].deal.id, 'waiting');
  assert.equal(waiting[0].statusLabel, 'Waiting');
});

test('waiting on them returns to the checklist on the check-back date', () => {
  const deal = { ...base, id: 'waiting', homeowner: 'Robert Hayes', nextStep: 'Send offer', waitingSince: '2026-12-20', waitingCheckBack: '2026-12-27', nextStepDate: '2026-12-20' };
  const early = logic.actionTasks([deal], '2026-12-25');
  assert.equal(early.ready.length, 0);
  assert.equal(early.waiting[0].statusLabel, 'Check back Dec 27');
  const due = logic.actionTasks([deal], '2026-12-27');
  assert.equal(due.ready.length, 1);
  assert.equal(due.ready[0].action, 'Check back · Robert Hayes');
  assert.equal(due.ready[0].statusLabel, 'Today');
  assert.equal(logic.actionTasks([deal], '2026-12-29').ready[0].statusLabel, '2d late');
});

test('next up uses the first item of the sorted checklist and the task line without the name', () => {
  const deals = [
    { ...base, id: 'stale', nextStepDate: '2026-12-30', lastHomeownerContact: '2026-12-01' },
    { ...base, id: 'overdue', homeowner: 'Marcus Bell', nextStep: 'Call homeowner for details', nextStepDate: '2026-12-24' },
    { ...base, id: 'due', homeowner: 'Avery Morgan', nextStepDate: '2026-12-25' },
    { ...base, id: 'missing', homeowner: 'Derrick Cole', nextStepDate: null },
    { ...base, id: 'closingSoon', homeowner: 'Tanya Brooks', nextStep: 'Check closing documents', closingDate: '2026-12-27', nextStepDate: '2026-12-28' },
    { ...base, id: 'waiting', nextStepDate: '2026-12-25', waitingSince: '2026-12-24' }
  ];
  const first = logic.nextUp(deals, '2026-12-25');
  assert.equal(first.deal.id, 'overdue');
  assert.equal(first.key, logic.actionTasks(deals, '2026-12-25').ready[0].key);
  assert.equal(first.action, 'Call homeowner for details · Marcus Bell');
  assert.equal(first.plainAction, 'Call homeowner for details');
  assert.equal(logic.nextUp([deals[4]], '2026-12-25').statusLabel, 'Closes Sun');
  assert.equal(logic.nextUp([deals[4]], '2026-12-25').plainAction, 'Check closing documents');
  assert.equal(logic.nextUp([deals[3]], '2026-12-25').deal.id, 'missing');
  assert.equal(logic.nextUp([deals[0]], '2026-12-25').deal.id, 'stale');
  assert.equal(logic.nextUp([deals[5]], '2026-12-25').deal.id, 'waiting');
  assert.equal(logic.nextUp([], '2026-12-25'), null);
});

test('today checklist sorts by highest priority before limiting rows', () => {
  const deals = [
    { ...base, id: 'stale', homeowner: 'Stale Home', nextStepDate: '2026-12-26', lastHomeownerContact: '2026-12-19' },
    { ...base, id: 'missing', homeowner: 'Missing Date', nextStepDate: null },
    { ...base, id: 'closingSoon', homeowner: 'Closing Soon', closingDate: '2026-12-30', nextStepDate: '2026-12-31' },
    { ...base, id: 'due', homeowner: 'Due Today', nextStepDate: '2026-12-25' },
    { ...base, id: 'overdueNew', homeowner: 'Late One', nextStep: 'Call late one', nextStepDate: '2026-12-24' },
    { ...base, id: 'overdueOld', homeowner: 'Late Three', nextStep: 'Call late three', nextStepDate: '2026-12-22' },
    { ...base, id: 'closingToday', homeowner: 'Closing Today', nextStep: 'Close today', closingDate: '2026-12-25', nextStepDate: '2026-12-25' },
    { ...base, id: 'closingPassed', homeowner: 'Closing Passed', nextStep: 'Fix closing', closingDate: '2026-12-23', nextStepDate: '2026-12-22' }
  ];
  const { ready } = logic.actionTasks(deals, '2026-12-25');
  assert.deepEqual(ready.map((task) => task.deal.id), ['closingPassed', 'closingToday', 'overdueOld', 'overdueNew', 'due', 'closingSoon', 'missing', 'stale']);
  assert.deepEqual(ready.map((task) => task.statusLabel), ['Closing passed', 'Closes today', '3d late', '1d late', 'Today', 'Closes Wed', 'No date', 'Stale']);
  assert.deepEqual(ready.map((task) => task.tone), ['alert', 'alert', 'alert', 'alert', 'warn', 'warn', 'neutral', 'neutral']);
  assert.equal(ready[2].plainAction, 'Call late three');
  assert.equal(ready[2].action, 'Call late three · Late Three');
  assert.deepEqual(ready.map((task) => task.rank), [0, 0, 1, 1, 2, 3, 4, 5]);
  assert.deepEqual(logic.carouselTasks(ready).map((task) => task.deal.id), ['closingPassed', 'closingToday', 'overdueOld', 'overdueNew', 'due', 'closingSoon']);
  assert.equal(logic.carouselTasks(ready.slice(6)).length, 2);
  const briefing = logic.todayBriefing(ready);
  assert.equal(briefing.mustDo, 5);
  assert.equal(briefing.highPriority, 1);
  assert.deepEqual(briefing.topTasks.map((task) => task.deal.id), ['closingPassed', 'closingToday', 'overdueOld']);
});

test('Daily briefing summary uses the restored wording and fallback copy', () => {
  assert.equal(logic.briefingSummary(9, 2), '9 must do today · 2 closing within 7 days');
  assert.equal(logic.briefingSummary(0, 2), '2 closing within 7 days');
  assert.equal(logic.briefingSummary(3, 0), '3 must do today');
  assert.equal(logic.briefingSummary(0, 0, 4), 'All clear for today · 4 ready to review');
  assert.equal(logic.briefingSummary(0, 0, 0), 'All caught up for today');
});

test('coming up agenda covers the next 5 days from tomorrow with closings first', () => {
  const deals = [
    { ...base, id: 'closing', closingDate: '2026-12-28', nextStepDate: '2026-12-28' },
    { ...base, id: 'step', nextStepDate: '2026-12-28', nextStep: 'Call homeowner' },
    { ...base, id: 'today', closingDate: '2026-12-25', nextStepDate: '2026-12-25' },
    { ...base, id: 'later', closingDate: '2027-01-08', nextStepDate: '2027-01-08' }
  ];
  const days = logic.comingUp(deals, '2026-12-25');
  assert.equal(days.length, 5);
  assert.equal(days[0].date, '2026-12-26');
  assert.deepEqual(days[2].items.map((item) => [item.deal.id, item.type]), [['closing', 'closing'], ['step', 'step']]);
  assert.equal(days.some((day) => day.items.some((item) => item.deal.id === 'later')), false);
});

test('calendar month grid marks closing and step days', () => {
  const deals = [
    { ...base, id: 'closing', closingDate: '2026-12-28', nextStepDate: '2026-12-28' },
    { ...base, id: 'step', nextStepDate: '2026-12-30', nextStep: 'Call homeowner' },
    { ...base, id: 'later', closingDate: '2027-01-08', nextStepDate: '2027-01-08' }
  ];
  const weeks = logic.calendarMonth(deals, 2026, 11);
  assert.equal(weeks.length, 5);
  assert.equal(weeks.every((week) => week.length === 7), true);
  assert.equal(weeks[0][0].date, '2026-11-29');
  assert.equal(weeks[0][0].inMonth, false);
  const day28 = weeks.flat().find((cell) => cell.date === '2026-12-28');
  assert.equal(day28.inMonth, true);
  assert.deepEqual(day28.items.map((item) => [item.deal.id, item.type]), [['closing', 'closing']]);
  const day30 = weeks.flat().find((cell) => cell.date === '2026-12-30');
  assert.deepEqual(day30.items.map((item) => [item.deal.id, item.type]), [['step', 'step']]);
  const jan = logic.calendarMonth(deals, 2027, 0).flat().find((cell) => cell.date === '2027-01-08');
  assert.equal(jan.inMonth, true);
  assert.deepEqual(jan.items.map((item) => item.deal.id), ['later']);
});

test('stage visits follow every move and keep each note in its visit', () => {
  const deal = {
    ...base,
    id: 'visits',
    stage: 'Offer made',
    notes: [
      { id: 'n0', type: 'system', author: 'Daniel', stage: 'Evaluating', createdAt: '2026-12-01T09:00:00', body: 'Deal created.' },
      { id: 'n1', type: 'note', author: 'Daniel', stage: 'Evaluating', createdAt: '2026-12-01T10:00:00', body: 'Checked repairs.' },
      { id: 'm1', type: 'stage', author: 'Daniel', stage: 'Offer made', createdAt: '2026-12-02T09:00:00', body: 'Moved from Evaluating to Offer made.' },
      { id: 'n2', type: 'note', author: 'Daniel', stage: 'Offer made', createdAt: '2026-12-02T11:00:00', body: 'Sent offer.' },
      { id: 'm2', type: 'stage', author: 'Daniel', stage: 'Evaluating', createdAt: '2026-12-03T09:00:00', body: 'Moved from Offer made to Evaluating. Reason: Seller countered.' },
      { id: 'n3', type: 'note', author: 'Daniel', stage: 'Evaluating', createdAt: '2026-12-03T12:00:00', body: 'Rechecking roof.' },
      { id: 'm3', type: 'stage', author: 'Daniel', stage: 'Offer made', createdAt: '2026-12-04T09:00:00', body: 'Moved from Evaluating to Offer made.' },
      { id: 'n4', type: 'note', author: 'Daniel', stage: 'Offer made', createdAt: '2026-12-04T10:00:00', body: 'Sent final offer.' }
    ]
  };
  const visits = logic.buildStageVisits(deal);
  assert.deepEqual(visits.map((visit) => `${visit.stage} ${visit.repeatLabel}`), ['Evaluating 1st time', 'Offer made 1st time', 'Evaluating 2nd time', 'Offer made 2nd time']);
  assert.deepEqual(visits.map((visit) => visit.entries.filter((entry) => entry.type === 'note').map((entry) => entry.body)), [['Checked repairs.'], ['Sent offer.'], ['Rechecking roof.'], ['Sent final offer.']]);
  assert.deepEqual(visits.map((visit) => visit.noteCount), [1, 1, 1, 1]);
  assert.equal(visits[2].reason, 'Seller countered');
  assert.equal(visits[0].reason, null);
  assert.deepEqual(visits.map((visit) => visit.isCurrent), [false, false, false, true]);
  assert.equal(visits[0].endAt, '2026-12-02T09:00:00');
  assert.equal(visits[3].endAt, null);
});

test('attention queue keeps every active reason and excludes on-track deals', () => {
  const deal = { ...base, stage: 'Under contract', closingDate: '2026-12-27', nextStepDate: '2026-12-24', lastHomeownerContact: '2026-12-01' };
  const reasons = logic.attentionReasons(deal, '2026-12-25').map((reason) => reason.key);
  assert.deepEqual(reasons, ['closing', 'overdue', 'stale']);
  assert.equal(logic.rankToday([{ ...base, nextStepDate: '2026-12-30', lastHomeownerContact: '2026-12-24' }], '2026-12-25').length, 0);
});

test('stage ages count from the latest stage move, or creation if never moved', () => {
  const moved = { ...base, id: 'a', notes: [
    { type: 'system', stage: 'New lead', createdAt: '2026-12-01T09:00:00', body: 'New lead created.' },
    { type: 'stage', stage: 'Evaluating', createdAt: '2026-12-21T09:00:00', body: 'Moved from New lead to Evaluating.' }
  ] };
  const unmoved = { ...base, id: 'b', createdAt: '2026-12-15', notes: [] };
  const rows = logic.stageAges([moved, unmoved], '2026-12-25');
  const evaluating = rows.find((row) => row.stage === 'Evaluating');
  assert.equal(evaluating.count, 2);
  assert.equal(evaluating.average, 7);
  assert.equal(rows.find((row) => row.stage === 'New lead').average, null);
});

test('overdue alert fires only when one agent has more than 10 overdue next steps', () => {
  const late = (ownerId, count) => Array.from({ length: count }, () => ({ ...base, ownerId, nextStepDate: '2026-12-24' }));
  const agents = [{ id: 'daniel' }, { id: 'ida' }];
  assert.deepEqual(logic.overdueAlerts([...late('daniel', 10), ...late('ida', 5)], agents, '2026-12-25'), []);
  const alerts = logic.overdueAlerts(late('daniel', 11), agents, '2026-12-25');
  assert.deepEqual(alerts.map((item) => [item.agent.id, item.count]), [['daniel', 11]]);
});

test('a hold or a pending reply never hides a near closing', () => {
  const held = { ...base, id: 'held', holdUntil: '2026-12-31', closingDate: '2026-12-26' };
  const waiting = { ...base, id: 'waiting', waitingSince: '2026-12-24', closingDate: '2026-12-25' };
  const { ready, waiting: pending } = logic.actionTasks([held, waiting], '2026-12-25');
  assert.deepEqual(ready.map((task) => [task.deal.id, task.statusLabel]), [['waiting', 'Closes today'], ['held', 'Closes Sat']]);
  assert.equal(pending.length, 0);
  assert.deepEqual(logic.rankToday([held, waiting], '2026-12-25').map((deal) => deal.id), ['waiting', 'held']);
  const far = logic.actionTasks([{ ...held, closingDate: '2027-01-20' }, { ...waiting, closingDate: '2027-01-20' }], '2026-12-25');
  assert.equal(far.ready.length, 0);
  assert.deepEqual(far.waiting.map((task) => task.deal.id), ['waiting']);
});

test('value uses the offer before list price, and ended deals total separately', () => {
  assert.equal(logic.dealValue({ offerAmount: 90000, list_price: 100000 }), 90000);
  assert.equal(logic.dealValue({ offerAmount: null, list_price: 100000 }), 100000);
  assert.equal(logic.dealValue({}), 0);
  const deals = [
    { stage: 'Evaluating', list_price: 100000 },
    { stage: 'Negotiating', offerAmount: 90000, list_price: 120000 },
    { stage: 'Closed', list_price: 200000 },
    { stage: 'Fell through', list_price: 300000 }
  ];
  assert.equal(logic.totalValue(deals.filter(logic.isLive)), 190000);
  assert.equal(logic.totalValue(deals.filter((deal) => deal.stage === 'Closed')), 200000);
  assert.equal(logic.totalValue(deals.filter((deal) => deal.stage === 'Fell through')), 300000);
});

test('every live stage turns stale on its limit day, not the day before', () => {
  for (const [stage, limit] of Object.entries({ 'New lead': 2, Evaluating: 5, 'Offer made': 3, Negotiating: 3, 'Under contract': 7 })) {
    const deal = { ...base, stage, lastHomeownerContact: '2026-12-10' };
    assert.equal(logic.isStale(deal, `2026-12-${10 + limit - 1}`), false, `${stage} the day before`);
    assert.equal(logic.isStale(deal, `2026-12-${10 + limit}`), true, `${stage} on the limit day`);
  }
});

test('due today is not overdue, and closing soon ends after 7 days', () => {
  assert.equal(logic.isOverdue({ ...base, nextStepDate: '2026-12-25' }, '2026-12-25'), false);
  assert.equal(logic.isOverdue({ ...base, nextStepDate: '2026-12-24' }, '2026-12-25'), true);
  const flags = (closingDate) => logic.attentionReasons({ ...base, closingDate }, '2026-12-25').map((reason) => reason.key);
  assert.equal(flags('2027-01-01').includes('closing'), true);
  assert.equal(flags('2027-01-02').includes('closing'), false);
});
