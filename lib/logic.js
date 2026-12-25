// Deal rules. This is the only place they live: the UI, the API, and the
// database seed all import from here.

import { addDays, daysBetween, localDate, shortDate } from './format.js';

export const stages = ['New lead', 'Evaluating', 'Offer made', 'Negotiating', 'Under contract', 'Closed', 'Fell through'];
export const liveStages = stages.slice(0, 5);

// Days without homeowner contact before a live deal is stale.
export const staleLimits = { 'New lead': 2, Evaluating: 5, 'Offer made': 3, Negotiating: 3, 'Under contract': 7 };

const contactDate = (deal) => deal.lastHomeownerContact || deal.createdAt;

export const isLive = (deal) => liveStages.includes(deal.stage);
export const isOnHold = (deal, today) => Boolean(deal.holdUntil && deal.holdUntil >= today);
// Set when the agent is waiting for the other person to respond.
export const isWaiting = (deal) => Boolean(deal.waitingSince);

export function isStale(deal, today) {
  if (!isLive(deal) || isOnHold(deal, today) || isWaiting(deal)) return false;
  const limit = staleLimits[deal.stage];
  return limit !== undefined && daysBetween(contactDate(deal), today) >= limit;
}

export const isOverdue = (deal, today) => Boolean(deal.nextStepDate && deal.nextStepDate < today && isLive(deal) && !isWaiting(deal));
const isClosingSoon = (deal, today) => Boolean(deal.closingDate && isLive(deal) && daysBetween(today, deal.closingDate) <= 7);
const isPastClosing = (deal, today) => Boolean(deal.closingDate && deal.closingDate < today && isLive(deal));
export const isStuck = (deal, today) => isLive(deal) && (isStale(deal, today) || isOverdue(deal, today) || isPastClosing(deal, today));

// Priya is alerted when one agent has more than this many overdue next steps.
const OVERDUE_ALERT_LIMIT = 10;
export function overdueAlerts(deals, agents, today) {
  return agents
    .map((agent) => ({ agent, count: deals.filter((deal) => deal.ownerId === agent.id && isOverdue(deal, today)).length }))
    .filter((item) => item.count > OVERDUE_ALERT_LIMIT);
}

// Every reason a deal is on the Today list, in display order.
export function attentionReasons(deal, today) {
  if (!isLive(deal)) return [];
  const reasons = [];
  if (isClosingSoon(deal, today)) {
    const when = deal.closingDate < today ? 'past due' : `by ${shortDate(deal.closingDate)}`;
    reasons.push({ key: 'closing', label: `Closing ${when}`, tone: 'info' });
  }
  // A waiting deal is off the to-do list until the other person replies.
  if (isWaiting(deal)) return reasons;
  if (isOverdue(deal, today)) reasons.push({ key: 'overdue', label: 'Overdue', tone: 'alert' });
  if (!deal.nextStepDate) reasons.push({ key: 'missing', label: 'No next step', tone: 'warn' });
  else if (deal.nextStepDate === today) reasons.push({ key: 'due', label: 'Due today', tone: 'warn' });
  if (isStale(deal, today)) reasons.push({ key: 'stale', label: 'Stale', tone: 'warn' });
  return reasons;
}

// The single status shown for a deal: [label, tone].
export function dealStatus(deal, today) {
  if (isOnHold(deal, today)) return [`On hold until ${shortDate(deal.holdUntil)}`, 'info'];
  if (isPastClosing(deal, today)) return ['Past closing date', 'alert'];
  if (isWaiting(deal)) return [`Waiting on response since ${shortDate(deal.waitingSince)}`, 'info'];
  if (isOverdue(deal, today)) return ['Overdue', 'alert'];
  if (isStale(deal, today)) return ['Stale', 'warn'];
  if (!deal.nextStepDate && isLive(deal)) return ['No next step', 'warn'];
  if (isClosingSoon(deal, today)) return [`Closing ${shortDate(deal.closingDate)}`, 'info'];
  return ['On track', 'ok'];
}

export const nextStepText = (deal) => deal.nextStep || (deal.nextStepDate ? 'Name the next step' : 'Set a next step');

// Contact info: a phone or an email. Not required, but flagged when missing.
export const hasContactInfo = (phone, email) => Boolean(String(phone || '').trim() || String(email || '').trim());
export function missingContactInfo(deal) {
  if (!hasContactInfo(deal.homeownerPhone, deal.homeownerEmail)) return true;
  return Boolean(deal.investor) && !hasContactInfo(deal.investorPhone, deal.investorEmail);
}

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

// One priority per deal for Today. The highest priority wins:
// 0 closing today or passed, 1 overdue, 2 due today, 3 closing within 7 days,
// 4 missing next step, 5 stale.
function dealPriority(deal, today) {
  if (deal.closingDate && deal.closingDate <= today) return { rank: 0, kind: deal.closingDate < today ? 'closing-passed' : 'closing-today' };
  if (deal.nextStepDate && deal.nextStepDate < today) return { rank: 1, kind: 'overdue' };
  if (deal.nextStepDate && deal.nextStepDate === today) return { rank: 2, kind: 'due' };
  if (deal.closingDate && deal.closingDate > today && daysBetween(today, deal.closingDate) <= 7) return { rank: 3, kind: 'closing-soon' };
  if (!deal.nextStepDate) return { rank: 4, kind: 'missing' };
  if (isStale(deal, today)) return { rank: 5, kind: 'stale' };
  return null;
}

// The closing part of a deal's priority. A hold or a pending reply never hides it.
function closingPriority(deal, today) {
  if (!deal.closingDate) return null;
  if (deal.closingDate <= today) return { rank: 0, kind: deal.closingDate < today ? 'closing-passed' : 'closing-today' };
  return daysBetween(today, deal.closingDate) <= 7 ? { rank: 3, kind: 'closing-soon' } : null;
}

// Queue rank for attention lists. Waiting deals only keep a closing flag.
function priorityRank(deal, today) {
  if (isWaiting(deal)) return closingPriority(deal, today)?.rank ?? 6;
  const priority = dealPriority(deal, today);
  return priority ? priority.rank : 6;
}

const byNextStepDate = (a, b) => String(a.nextStepDate || '9999').localeCompare(String(b.nextStepDate || '9999'));

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'contact';
const weekdayShort = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
const named = (action, name) => `${action} · ${name}`;

// Today's Next actions: one short named action per live deal, plus waiting
// deals on a separate tab. Deals are sorted by highest priority before the UI
// limits rows. Tone sets the status label style.
export function actionTasks(deals, today) {
  const ready = [];
  const waiting = [];
  const task = ({ key, state = 'ready', deal, plain, statusLabel, tone, rank, order }) => ({
    key,
    state,
    deal,
    action: named(plain, deal.homeowner),
    plainAction: plain,
    statusLabel,
    tone,
    rank,
    order
  });

  for (const deal of deals) {
    if (!isLive(deal)) continue;
    const { homeowner: name } = deal;
    const first = firstName(name);
    // Held and waiting deals leave the checklist unless a closing is near.
    const paused = isOnHold(deal, today) || isWaiting(deal);
    const closing = paused ? closingPriority(deal, today) : null;
    if (isOnHold(deal, today) && !closing) continue;

    if (isWaiting(deal) && !closing) {
      const checkBack = deal.waitingCheckBack || null;
      if (checkBack && checkBack <= today) {
        const late = checkBack < today;
        const rank = late ? 1 : 2;
        ready.push(task({
          key: `checkback-${deal.id}`,
          deal,
          plain: 'Check back',
          statusLabel: late ? `${daysBetween(checkBack, today)}d late` : 'Today',
          tone: late ? 'alert' : 'warn',
          rank,
          order: [rank, checkBack]
        }));
      } else {
        waiting.push(task({
          key: `waiting-${deal.id}`,
          state: 'waiting',
          deal,
          plain: deal.nextStep || 'Follow up',
          statusLabel: checkBack ? `Check back ${shortDate(checkBack)}` : 'Waiting',
          tone: 'neutral',
          order: [0, deal.waitingSince || '']
        }));
      }
      continue;
    }

    const priority = closing || dealPriority(deal, today);
    if (!priority) continue;
    const { rank, kind } = priority;

    if (kind === 'closing-passed' || kind === 'closing-today' || kind === 'closing-soon') {
      const statusLabel = kind === 'closing-passed' ? 'Closing passed' : kind === 'closing-today' ? 'Closes today' : `Closes ${weekdayShort(deal.closingDate)}`;
      ready.push(task({
        key: `closing-${deal.id}`,
        deal,
        plain: deal.nextStep || 'Prepare closing',
        statusLabel,
        tone: kind === 'closing-soon' ? 'warn' : 'alert',
        rank,
        order: [rank, deal.closingDate || '']
      }));
    } else if (kind === 'overdue' || kind === 'due') {
      const days = daysBetween(deal.nextStepDate, today);
      ready.push(task({
        key: `step-${deal.id}`,
        deal,
        plain: deal.nextStep || `Call ${first}`,
        statusLabel: days > 0 ? `${days}d late` : 'Today',
        tone: days > 0 ? 'alert' : 'warn',
        rank,
        order: [rank, deal.nextStepDate || '']
      }));
    } else if (kind === 'missing') {
      ready.push(task({
        key: `plan-${deal.id}`,
        deal,
        plain: 'Set a follow-up',
        statusLabel: 'No date',
        tone: 'neutral',
        rank,
        order: [rank, deal.createdAt || '']
      }));
    } else if (kind === 'stale') {
      ready.push(task({
        key: `stale-${deal.id}`,
        deal,
        plain: 'Check in',
        statusLabel: 'Stale',
        tone: 'neutral',
        rank,
        order: [rank, contactDate(deal) || '']
      }));
    }
  }

  const byOrder = (a, b) => a.order[0] - b.order[0] || String(a.order[1]).localeCompare(String(b.order[1]));
  ready.sort(byOrder);
  waiting.sort(byOrder);
  return { ready, waiting };
}

// Intro carousel tasks: the tasks that must be done today (closing today or
// passed, overdue, due today) plus high-priority tasks closing within 7 days.
// Falls back to all ready tasks when none match.
export function carouselTasks(tasks) {
  const priority = tasks.filter((task) => typeof task.rank === 'number' && task.rank <= 3);
  return priority.length ? priority : tasks;
}

// Numbers for the first-visit briefing: tasks that must be done today (closing
// today or passed, overdue, due today), high-priority closings within 7 days,
// and up to three top tasks to show as rows.
export function todayBriefing(tasks, limit = 3) {
  const mustDo = tasks.filter((task) => typeof task.rank === 'number' && task.rank <= 2).length;
  const highPriority = tasks.filter((task) => task.rank === 3).length;
  return { mustDo, highPriority, topTasks: carouselTasks(tasks).slice(0, limit) };
}

// One-line summary for the Daily briefing. Uses the restored checkpoint wording.
export function briefingSummary(mustDo, highPriority, readyCount = 0) {
  const parts = [];
  if (mustDo > 0) parts.push(`${mustDo} must do today`);
  if (highPriority > 0) parts.push(`${highPriority} closing within 7 days`);
  if (parts.length) return parts.join(' · ');
  return readyCount ? `All clear for today · ${readyCount} ready to review` : 'All caught up for today';
}

const ordinalSuffix = (value) => {
  const mod100 = value % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][value % 10] || 'th';
};

const visitRepeatLabel = (count) => `${count}${ordinalSuffix(count)} time`;

function stageChangeReason(body = '') {
  const match = String(body).match(/Reason:\s*(.+)$/);
  return match ? match[1].trim().replace(/\.$/, '') : null;
}

// Deal history grouped by stage visit. Visits come from the existing stage
// change notes (and the creation note as the first visit), so old history is
// never rewritten. Every stage move, forward or back, starts a new visit;
// repeated stages get "1st time", "2nd time", and so on.
export function buildStageVisits(deal) {
  const notes = deal.notes || [];
  const visits = [];
  const counts = {};
  let current = null;
  const startVisit = (note) => {
    const stage = note.stage || deal.stage;
    counts[stage] = (counts[stage] || 0) + 1;
    current = {
      index: visits.length,
      stage,
      repeat: counts[stage],
      repeatLabel: visitRepeatLabel(counts[stage]),
      startAt: note.createdAt || null,
      reason: stageChangeReason(note.body),
      entries: []
    };
    visits.push(current);
  };
  for (const note of notes) {
    const startsVisit = note.type === 'stage' || (!visits.length && note.type === 'system');
    if (startsVisit) startVisit(note);
    if (current) current.entries.push(note);
  }
  if (!visits.length) {
    visits.push({ index: 0, stage: deal.stage, repeat: 1, repeatLabel: visitRepeatLabel(1), startAt: deal.createdAt || null, reason: null, entries: [] });
  }
  visits.forEach((visit, index) => {
    visit.endAt = index < visits.length - 1 ? visits[index + 1].startAt : null;
    visit.isCurrent = index === visits.length - 1;
    visit.noteCount = visit.entries.filter((entry) => entry.type === 'note' || entry.type === 'contact').length;
  });
  return visits;
}

// How long live deals have been sitting in their current stage, stage by stage.
// The clock starts at the latest stage move, or at creation if it never moved.
export function stageAges(deals, today) {
  return liveStages.map((stage) => {
    const aged = deals.filter((deal) => deal.stage === stage).map((deal) => {
      const since = buildStageVisits(deal).at(-1).startAt || deal.createdAt;
      // Timestamps are read in local time; plain dates are already local.
      const date = since.length > 10 ? localDate(new Date(since)) : since;
      return Math.max(0, daysBetween(date, today));
    });
    const average = aged.length ? Math.round(aged.reduce((sum, days) => sum + days, 0) / aged.length) : null;
    return { stage, count: aged.length, average };
  });
}

// Next up is always the first item in the Today checklist.
export function nextUp(deals, today) {
  const { ready, waiting } = actionTasks(deals, today);
  return ready[0] || waiting[0] || null;
}

// Calendar items for one date: closings first, then next steps.
function eventsOn(deals, date) {
  const closings = deals
    .filter((deal) => isLive(deal) && deal.closingDate === date)
    .map((deal) => ({ deal, type: 'closing', label: 'Closing' }));
  const steps = deals
    .filter((deal) => isLive(deal) && deal.nextStepDate === date && deal.closingDate !== date && !isWaiting(deal))
    .map((deal) => ({ deal, type: 'step', label: nextStepText(deal) }));
  return [...closings, ...steps];
}

// Coming up agenda: the next 5 days starting tomorrow, grouped by date.
// Closings come first each day.
export function comingUp(deals, today, days = 5) {
  return Array.from({ length: days }, (_, offset) => {
    const date = addDays(today, offset + 1);
    return { date, items: eventsOn(deals, date) };
  });
}

// Calendar month: weeks of 7 days, Sunday first. Each cell carries its items.
// Month is 0-based like Date; 12 rolls over to January of the next year.
export function calendarMonth(deals, year, month) {
  const first = new Date(year, month, 1);
  const firstDate = localDate(first);
  const prefix = firstDate.slice(0, 7);
  const offset = first.getDay();
  const start = addDays(firstDate, -offset);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((offset + daysInMonth) / 7) * 7;
  const weeks = [];
  for (let index = 0; index < total; index += 7) {
    const week = [];
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(start, index + day);
      week.push({ date, day: Number(date.slice(8, 10)), inMonth: date.slice(0, 7) === prefix, items: eventsOn(deals, date) });
    }
    weeks.push(week);
  }
  return weeks;
}

export function rankToday(deals, today) {
  return deals
    .filter((deal) => attentionReasons(deal, today).length)
    .sort((a, b) => priorityRank(a, today) - priorityRank(b, today) || byNextStepDate(a, b));
}

// Today intro shows once per local day per account. The stored value is the
// last local date the intro opened or was skipped for that account.
export function shouldShowTodayIntro(lastSeenDay, today) {
  return lastSeenDay !== today;
}

export function todayIntroStorageKey(accountId) {
  return `porchlight:today-intro:${accountId || 'guest'}`;
}

// Free-text search over a deal's name, place, stage and investor. 'needle' is already lower case.
export function matchesSearch(deal, needle) {
  return !needle || `${deal.homeowner} ${deal.address} ${deal.city} ${deal.stage} ${deal.investor || ''}`.toLowerCase().includes(needle);
}
