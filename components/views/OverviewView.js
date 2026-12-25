import { attentionReasons, byNextStepDate, isLive, isOverdue, nextStepText, rankToday } from '@/lib/logic.js';
import { daysBetween, longWeekday, shortDate } from '@/lib/format.js';
import { EmptyState, NewLeadButton, PageHead, StatusPill, Topline } from '../ui.js';

// Agent home: priority actions, upcoming closings, and quiet deals.
export default function OverviewView({ deals, today, onOpen, onSeeAll, onNewLead, editable }) {
  const priority = rankToday(deals, today);
  const closings = deals.filter((deal) => isLive(deal) && deal.closingDate).sort((a, b) => a.closingDate.localeCompare(b.closingDate));
  const quiet = deals.filter((deal) => isLive(deal) && !attentionReasons(deal, today).length).sort(byNextStepDate);
  const overdue = priority.filter((deal) => isOverdue(deal, today)).length;
  const missing = priority.filter((deal) => !deal.nextStepDate).length;
  const count = (predicate) => deals.filter(predicate).length;

  return (
    <>
      <PageHead kicker={longWeekday(today)} title="Overview" sub="What needs a decision or follow-up today.">
        <NewLeadButton editable={editable} onClick={onNewLead} />
      </PageHead>

      <section className="field-overview" aria-label="Deal flow overview">
        <Topline label="PORCHLIGHT / LIVE WORKSPACE" live="FIELD VIEW" className="field-topline" liveClass="field-live" />
        <div className="field-center">
          <span className="field-pin field-pin-one">New leads <b>{count((deal) => deal.stage === 'New lead')}</b></span>
          <span className="field-pin field-pin-two">In progress <b>{count((deal) => ['Evaluating', 'Offer made', 'Negotiating'].includes(deal.stage))}</b></span>
          <span className="field-pin field-pin-three">Closing <b>{closings.length}</b></span>
          <span className="field-orbit" aria-hidden="true" />
        </div>
        <div className="field-metrics">
          <div><b>{priority.length}</b><span>needs attention</span></div>
          <div><b>{closings.length}</b><span>closing</span></div>
          <div><b>{overdue}</b><span>overdue</span></div>
          <div><b>{missing}</b><span>no next step</span></div>
        </div>
      </section>

      <section className="overview-section" aria-labelledby="priority-heading">
        <div className="section-head">
          <div>
            <h2 id="priority-heading">Priority actions</h2>
            <p className="section-caption">Closings first, then overdue, due or missing, and stale.</p>
          </div>
          <a className="text-link" href="#deals" onClick={(event) => { event.preventDefault(); onSeeAll(); }}>See all {priority.length} →</a>
        </div>
        <div className="overview-list">
          {priority.length
            ? priority.slice(0, 5).map((deal) => <OverviewItem key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
            : <EmptyState title="Nothing urgent right now">Upcoming work is in Deals.</EmptyState>}
        </div>
      </section>

      <div className="overview-lower">
        <section className="overview-section" aria-labelledby="closing-heading">
          <div className="section-head"><h2 id="closing-heading">Closings</h2><span className="section-count">{closings.length}</span></div>
          <div className="overview-list compact-list">
            {closings.length
              ? closings.slice(0, 4).map((deal) => <CompactDealItem key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
              : <EmptyState>No closings scheduled.</EmptyState>}
          </div>
        </section>
        <section className="overview-section" aria-labelledby="quiet-heading">
          <div className="section-head"><h2 id="quiet-heading">Quiet deals</h2><span className="section-count">{quiet.length}</span></div>
          <div className="overview-list compact-list">
            {quiet.length
              ? quiet.slice(0, 4).map((deal) => <CompactDealItem key={deal.id} deal={deal} today={today} onOpen={onOpen} quiet />)
              : <EmptyState>Every active deal has a flag.</EmptyState>}
          </div>
        </section>
      </div>
    </>
  );
}

function OverviewItem({ deal, today, onOpen }) {
  const reason = attentionReasons(deal, today)[0];
  const isClosing = reason?.key === 'closing';
  const closingPast = isClosing && deal.closingDate < today;
  const date = isClosing ? deal.closingDate : deal.nextStepDate;
  const label = isClosing ? (closingPast ? 'Closing past due' : 'Closing soon') : reason?.label;
  const tone = closingPast ? 'alert' : reason?.tone;
  return (
    <button className="overview-item" onClick={() => onOpen(deal.id)}>
      <span className="overview-action">{nextStepText(deal)}</span>
      <span className="overview-person">{deal.homeowner}<small>{deal.address}, {deal.city}</small></span>
      <span className="overview-urgency">
        <StatusPill label={label} tone={tone} />
        <small>{date ? shortDate(date) : 'Date needed'}</small>
      </span>
    </button>
  );
}

function closingStatus(deal, today) {
  if (deal.closingDate < today) return ['Closing past due', 'alert'];
  return [daysBetween(today, deal.closingDate) <= 7 ? 'Closing soon' : 'Closing scheduled', 'info'];
}

function CompactDealItem({ deal, today, onOpen, quiet = false }) {
  const date = quiet ? deal.nextStepDate : deal.closingDate;
  const [status, tone] = quiet ? ['On track', 'ok'] : closingStatus(deal, today);
  return (
    <button className="compact-item" onClick={() => onOpen(deal.id)}>
      <span className="compact-copy">
        <strong>{nextStepText(deal)}</strong>
        <span>{deal.homeowner}</span>
        <small>{deal.address}, {deal.city}</small>
      </span>
      <span className="compact-status">
        <StatusPill label={status} tone={tone} />
        <span className="compact-date">{date ? shortDate(date) : 'Date needed'}</span>
      </span>
    </button>
  );
}
