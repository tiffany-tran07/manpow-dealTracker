(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DealLogic = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const stages = ['New lead', 'Evaluating', 'Offer made', 'Negotiating', 'Under contract', 'Closed', 'Fell through'];
  const liveStages = stages.slice(0, 5);
  const staleLimits = { 'New lead': 2, Evaluating: 5, 'Offer made': 3, Negotiating: 3, 'Under contract': 7 };

  function dateOnly(value) { return new Date(`${value}T00:00:00`); }
  function daysBetween(start, end) {
    return Math.floor((dateOnly(end) - dateOnly(start)) / 86400000);
  }
  function contactDate(deal) { return deal.lastHomeownerContact || deal.createdAt; }
  function isOnHold(deal, today) { return Boolean(deal.holdUntil && deal.holdUntil >= today); }
  function isLive(deal) { return liveStages.includes(deal.stage); }
  function isStale(deal, today) {
    if (!isLive(deal) || isOnHold(deal, today)) return false;
    const limit = staleLimits[deal.stage];
    return limit !== undefined && daysBetween(contactDate(deal), today) >= limit;
  }
  function isOverdue(deal, today) { return Boolean(deal.nextStepDate && deal.nextStepDate < today && isLive(deal)); }
  function isClosingSoon(deal, today) {
    if (!deal.closingDate || !isLive(deal)) return false;
    return daysBetween(today, deal.closingDate) <= 7;
  }
  function isPastClosing(deal, today) { return Boolean(deal.closingDate && deal.closingDate < today && isLive(deal)); }
  function isStuck(deal, today) { return isLive(deal) && (isStale(deal, today) || isOverdue(deal, today) || isPastClosing(deal, today)); }
  function attentionReasons(deal, today) {
    if (!isLive(deal)) return [];
    const reasons = [];
    if (isClosingSoon(deal, today)) reasons.push({ label: `Closing ${deal.closingDate < today ? 'past due' : 'by ' + deal.closingDate}`, tone: 'info', key: 'closing' });
    if (isOverdue(deal, today)) reasons.push({ label: 'Overdue next step', tone: 'alert', key: 'overdue' });
    if (!deal.nextStepDate) reasons.push({ label: 'Missing next step', tone: 'warn', key: 'missing' });
    else if (deal.nextStepDate === today) reasons.push({ label: 'Due today', tone: 'warn', key: 'due' });
    if (isStale(deal, today)) reasons.push({ label: 'Stale', tone: 'warn', key: 'stale' });
    return reasons;
  }
  function dealValue(deal) { return Number(deal.offerAmount || deal.list_price || 0); }
  function formatCurrency(value) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0); }
  function canEdit(role, deal, userId) { return role !== 'Priya' && deal.ownerId === userId; }
  function canMove(from, to) {
    if (from === to || from === 'Closed' || (from === 'Fell through' && to !== 'New lead')) return false;
    if (to === 'Fell through' && liveStages.includes(from)) return true;
    if (to === 'Closed' && liveStages.includes(from)) return true;
    if (from === 'Fell through' && to === 'New lead') return true;
    const fromIndex = liveStages.indexOf(from); const toIndex = liveStages.indexOf(to);
    return fromIndex >= 0 && toIndex >= 0 && (toIndex === fromIndex + 1 || (from === 'Offer made' && to === 'Under contract') || toIndex === fromIndex - 1 || (toIndex === 1 && fromIndex > 1));
  }
  function moveNeedsReason(from, to) {
    if (from === 'Fell through' && to === 'New lead') return false;
    if (to === 'Fell through') return true;
    const fromIndex = liveStages.indexOf(from); const toIndex = liveStages.indexOf(to);
    return fromIndex >= 0 && toIndex >= 0 && toIndex < fromIndex;
  }
  function rankToday(deals, today) {
    const priority = (deal) => { const keys = attentionReasons(deal, today).map((reason) => reason.key); if (keys.includes('closing')) return 0; if (keys.includes('overdue')) return 1; if (keys.includes('due') || keys.includes('missing')) return 2; if (keys.includes('stale')) return 3; return 4; };
    return deals.filter((deal) => attentionReasons(deal, today).length).slice().sort((a, b) => priority(a) - priority(b) || String(a.nextStepDate || '9999').localeCompare(String(b.nextStepDate || '9999')));
  }
  function pipelineMetrics(deals, today) {
    const live = deals.filter(isLive);
    const byStage = stages.reduce((result, stage) => {
      result[stage] = live.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + dealValue(deal), 0);
      return result;
    }, {});
    const overdueByOwner = deals.filter((deal) => isOverdue(deal, today)).reduce((result, deal) => {
      result[deal.ownerId] = (result[deal.ownerId] || 0) + 1; return result;
    }, {});
    return {
      byStage,
      stuck: live.filter((deal) => isStuck(deal, today)),
      overdueByOwner,
      closedValue: deals.filter((deal) => deal.stage === 'Closed').reduce((sum, deal) => sum + dealValue(deal), 0),
      fellThroughValue: deals.filter((deal) => deal.stage === 'Fell through').reduce((sum, deal) => sum + dealValue(deal), 0)
    };
  }
  return { stages, liveStages, staleLimits, daysBetween, isOnHold, isLive, isStale, isOverdue, isClosingSoon, isPastClosing, isStuck, attentionReasons, dealValue, formatCurrency, canEdit, canMove, moveNeedsReason, rankToday, pipelineMetrics };
});
