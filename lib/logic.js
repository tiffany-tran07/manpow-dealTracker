// Deal rules. This is the only place they live: the UI, the API, and the
// database seed all import from here.

import { daysBetween, shortDate } from './format.js';

export const stages = ['New lead', 'Evaluating', 'Offer made', 'Negotiating', 'Under contract', 'Closed', 'Fell through'];
export const liveStages = stages.slice(0, 5);

// Days without homeowner contact before a live deal is stale.
export const staleLimits = { 'New lead': 2, Evaluating: 5, 'Offer made': 3, Negotiating: 3, 'Under contract': 7 };

const contactDate = (deal) => deal.lastHomeownerContact || deal.createdAt;

export const isLive = (deal) => liveStages.includes(deal.stage);
export const isOnHold = (deal, today) => Boolean(deal.holdUntil && deal.holdUntil >= today);

export function isStale(deal, today) {
  if (!isLive(deal) || isOnHold(deal, today)) return false;
  const limit = staleLimits[deal.stage];
  return limit !== undefined && daysBetween(contactDate(deal), today) >= limit;
}

export const isOverdue = (deal, today) => Boolean(deal.nextStepDate && deal.nextStepDate < today && isLive(deal));
export const isClosingSoon = (deal, today) => Boolean(deal.closingDate && isLive(deal) && daysBetween(today, deal.closingDate) <= 7);
export const isPastClosing = (deal, today) => Boolean(deal.closingDate && deal.closingDate < today && isLive(deal));
export const isStuck = (deal, today) => isLive(deal) && (isStale(deal, today) || isOverdue(deal, today) || isPastClosing(deal, today));

// Every reason a deal is on the Today list, in display order.
export function attentionReasons(deal, today) {
  if (!isLive(deal)) return [];
  const reasons = [];
  if (isClosingSoon(deal, today)) {
    const when = deal.closingDate < today ? 'past due' : `by ${shortDate(deal.closingDate)}`;
    reasons.push({ key: 'closing', label: `Closing ${when}`, tone: 'info' });
  }
  if (isOverdue(deal, today)) reasons.push({ key: 'overdue', label: 'Overdue next step', tone: 'alert' });
  if (!deal.nextStepDate) reasons.push({ key: 'missing', label: 'Missing next step', tone: 'warn' });
  else if (deal.nextStepDate === today) reasons.push({ key: 'due', label: 'Due today', tone: 'warn' });
  if (isStale(deal, today)) reasons.push({ key: 'stale', label: 'Stale', tone: 'warn' });
  return reasons;
}

// The single status shown for a deal: [label, tone].
export function dealStatus(deal, today) {
  if (isOnHold(deal, today)) return [`On hold until ${shortDate(deal.holdUntil)}`, 'info'];
  if (isPastClosing(deal, today)) return ['Past closing date', 'alert'];
  if (isOverdue(deal, today)) return ['Overdue next step', 'alert'];
  if (isStale(deal, today)) return ['Stale', 'warn'];
  if (!deal.nextStepDate && isLive(deal)) return ['Missing next step', 'warn'];
  if (isClosingSoon(deal, today)) return [`Closing ${shortDate(deal.closingDate)}`, 'info'];
  return ['On track', 'ok'];
}

export const nextStepText = (deal) => deal.nextStep || (deal.nextStepDate ? 'Specify next action' : 'Set next step and date');

// Offer amount when present, otherwise list price.
export const dealValue = (deal) => Number(deal.offerAmount || deal.list_price || 0);
export const totalValue = (deals) => deals.reduce((sum, deal) => sum + dealValue(deal), 0);

export const canEdit = (role, deal, userId) => role !== 'Priya' && deal.ownerId === userId;

export function canMove(from, to) {
  if (from === to || from === 'Closed') return false;
  if (from === 'Fell through') return to === 'New lead';
  if (to === 'Fell through' || to === 'Closed') return liveStages.includes(from);
  const fromIndex = liveStages.indexOf(from);
  const toIndex = liveStages.indexOf(to);
  if (fromIndex < 0 || toIndex < 0) return false;
  const forward = toIndex === fromIndex + 1 || (from === 'Offer made' && to === 'Under contract');
  const back = toIndex === fromIndex - 1 || (toIndex === 1 && fromIndex > 1);
  return forward || back;
}

export function moveNeedsReason(from, to) {
  if (from === 'Fell through' && to === 'New lead') return false;
  if (to === 'Fell through') return true;
  const fromIndex = liveStages.indexOf(from);
  const toIndex = liveStages.indexOf(to);
  return fromIndex >= 0 && toIndex >= 0 && toIndex < fromIndex;
}

// Today order: closings, overdue, due today or missing a next step, stale.
function priorityRank(deal, today) {
  const keys = attentionReasons(deal, today).map((reason) => reason.key);
  if (keys.includes('closing')) return 0;
  if (keys.includes('overdue')) return 1;
  if (keys.includes('due') || keys.includes('missing')) return 2;
  if (keys.includes('stale')) return 3;
  return 4;
}

export const byNextStepDate = (a, b) => String(a.nextStepDate || '9999').localeCompare(String(b.nextStepDate || '9999'));

export function rankToday(deals, today) {
  return deals
    .filter((deal) => attentionReasons(deal, today).length)
    .sort((a, b) => priorityRank(a, today) - priorityRank(b, today) || byNextStepDate(a, b));
}

export function pipelineMetrics(deals, today) {
  const live = deals.filter(isLive);
  const byStage = Object.fromEntries(stages.map((stage) => [stage, totalValue(live.filter((deal) => deal.stage === stage))]));
  const overdueByOwner = {};
  for (const deal of deals) {
    if (isOverdue(deal, today)) overdueByOwner[deal.ownerId] = (overdueByOwner[deal.ownerId] || 0) + 1;
  }
  return {
    byStage,
    stuck: live.filter((deal) => isStuck(deal, today)),
    overdueByOwner,
    closedValue: totalValue(deals.filter((deal) => deal.stage === 'Closed')),
    fellThroughValue: totalValue(deals.filter((deal) => deal.stage === 'Fell through'))
  };
}
