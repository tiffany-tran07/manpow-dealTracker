import { attentionReasons, isLive, isOverdue, isStuck, liveStages, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency } from '@/lib/format.js';
import { EmptyState, PageHead, StatusPill } from '../ui.js';

// Priya's home: team totals, count and value by stage, agent workload, stuck deals.
export default function ManagerView({ deals, today, onOpen }) {
  const active = deals.filter(isLive);
  const stuck = active.filter((deal) => isStuck(deal, today));
  const overdue = active.filter((deal) => isOverdue(deal, today));
  const stageStats = liveStages.map((stage) => {
    const stageDeals = active.filter((deal) => deal.stage === stage);
    return { stage, count: stageDeals.length, value: totalValue(stageDeals) };
  });
  const max = Math.max(...stageStats.map((item) => item.value), 1);
  const closedCount = deals.filter((deal) => deal.stage === 'Closed').length;

  return (
    <div className="manager-dashboard">
      <PageHead title="Team overview" />

      <div className="summary-strip" aria-label="Team summary">
        <div><span>Active deals</span><b>{active.length}</b></div>
        <div><span>Value</span><b>{formatCurrency(totalValue(active))}</b></div>
        <div><span>Stuck</span><b>{stuck.length}</b></div>
        <div><span>Overdue</span><b>{overdue.length}</b></div>
        <div><span>Closed</span><b>{closedCount}</b></div>
      </div>

      <section className="panel manager-value">
        <div className="section-head">
          <div><h2>Deals by stage</h2></div>
        </div>
        <div className="manager-stage-list">
          {stageStats.map(({ stage, count, value }) => (
            <div className="bar-row" key={stage}>
              <span>{stage}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((value / max) * 100)}%` }} /></div>
              <span className="bar-count">{count}</span>
              <span className="bar-value">{formatCurrency(value)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="manager-first-grid">
        <section className="panel">
          <div className="section-head">
            <div><h2>Agents</h2></div>
            <span className="section-count">{AGENTS.length}</span>
          </div>
          <div className="agent-list">
            {AGENTS.map((agent) => <AgentRow key={agent.id} agent={agent} deals={deals} today={today} />)}
          </div>
        </section>
        <section className="panel">
          <div className="section-head">
            <div><h2>Stuck deals</h2></div>
            <span className="section-count">{stuck.length}</span>
          </div>
          <div className="stuck-list">
            {stuck.length ? stuck.slice(0, 8).map((deal) => (
              <button className="stuck-item" key={deal.id} onClick={() => onOpen(deal.id)}>
                <span>
                  <strong>{deal.homeowner}</strong><br />
                  <span className="subhead">{deal.stage} · {attentionReasons(deal, today).map((reason) => reason.label).join(', ')}</span>
                </span>
                <span className="manager-open-link">Open</span>
              </button>
            )) : <EmptyState>None.</EmptyState>}
          </div>
        </section>
      </div>
    </div>
  );
}

function AgentRow({ agent, deals, today }) {
  const owned = deals.filter((deal) => deal.ownerId === agent.id);
  const liveCount = owned.filter(isLive).length;
  const stuckCount = owned.filter((deal) => isStuck(deal, today)).length;
  const overdueCount = owned.filter((deal) => isOverdue(deal, today)).length;
  const needsAttention = stuckCount > 0 || overdueCount > 0;
  return (
    <div className="agent-row">
      <div className="contact-left">
        <span className="mini-avatar">{agent.initials}</span>
        <div>
          <strong>{agent.name}</strong>
          <div className="contact-type">{liveCount} active{stuckCount > 0 ? ` · ${stuckCount} stuck` : ''}{overdueCount > 0 ? ` · ${overdueCount} overdue` : ''}</div>
        </div>
      </div>
      <div className="agent-stats">
        <StatusPill label={needsAttention ? 'Flagged' : 'Clear'} tone={needsAttention ? 'warn' : 'ok'} />
      </div>
    </div>
  );
}
