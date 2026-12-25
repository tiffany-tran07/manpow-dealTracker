import { attentionReasons, isLive, isOverdue, isStuck, liveStages, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency, plural } from '@/lib/format.js';
import { EmptyState, PageHead, StatusPill, Topline } from '../ui.js';

// Priya's home: team totals, count and value by stage (equal weight),
// agent workload, stuck deals.
export default function ManagerView({ deals, today, onOpen }) {
  const active = deals.filter(isLive);
  const stuck = active.filter((deal) => isStuck(deal, today));
  const overdue = active.filter((deal) => isOverdue(deal, today));
  const activeValue = totalValue(active);
  const byStage = Object.fromEntries(liveStages.map((stage) => [stage, totalValue(active.filter((deal) => deal.stage === stage))]));
  const countByStage = Object.fromEntries(liveStages.map((stage) => [stage, active.filter((deal) => deal.stage === stage).length]));
  const max = Math.max(...Object.values(byStage), 1);

  return (
    <div className="manager-dashboard">
      <PageHead kicker="Manager view" title="Deals overview" sub="The team, the risks, and the value in motion." />

      <section className="landscape-panel manager-landscape" aria-label="Team outlook at a glance">
        <Topline label="PORCHLIGHT / TEAM OUTLOOK" live="LIVE WORKSPACE" />
        <div className="manager-landscape-main">
          <div className="manager-landscape-stats">
            <div>
              <span className="landscape-overline">ACTIVE DEALS</span>
              <strong>{active.length}</strong>
              <p>Across {AGENTS.length} agents</p>
            </div>
            <div>
              <span className="landscape-overline">TOTAL VALUE</span>
              <strong>{formatCurrency(activeValue)}</strong>
              <p>Offer amount, else list price</p>
            </div>
          </div>
        </div>
        <div className="manager-kpis">
          <div><b>{active.length}</b><span>live deals</span></div>
          <div><b>{stuck.length}</b><span>need intervention</span></div>
          <div><b>{overdue.length}</b><span>overdue next steps</span></div>
          <div><b>{deals.filter((deal) => deal.stage === 'Closed').length}</b><span>closed deals</span></div>
        </div>
      </section>

      <section className="panel manager-value">
        <div className="section-head">
          <div><span className="section-kicker">THE DEAL LANDSCAPE</span><h2>Deals by stage</h2></div>
          <span className="subhead">Deal count and value per stage</span>
        </div>
        <div className="manager-stage-list">
          {liveStages.map((stage, index) => (
            <div className="bar-row" key={stage}>
              <span><em>0{index + 1}</em>{stage}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((byStage[stage] / max) * 100)}%` }} /></div>
              <span className="bar-count">{countByStage[stage]}</span>
              <span className="bar-value">{formatCurrency(byStage[stage])}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="manager-first-grid">
        <section className="panel">
          <div className="section-head">
            <div><span className="section-kicker">TEAM PULSE</span><h2>Agents under your wing</h2></div>
            <span className="section-count">{AGENTS.length} agents</span>
          </div>
          <div className="agent-list">
            {AGENTS.map((agent) => <AgentRow key={agent.id} agent={agent} deals={deals} today={today} />)}
          </div>
        </section>
        <section className="panel">
          <div className="section-head">
            <div><span className="section-kicker">FOLLOW THROUGH</span><h2>Stuck deals</h2></div>
            <span className="section-count">{stuck.length} to review</span>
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
            )) : <EmptyState>No stuck deals.</EmptyState>}
          </div>
        </section>
      </div>
    </div>
  );
}

function AgentRow({ agent, deals, today }) {
  const owned = deals.filter((deal) => deal.ownerId === agent.id);
  const overdue = owned.filter((deal) => isOverdue(deal, today)).length;
  const stuck = owned.filter((deal) => isStuck(deal, today)).length;
  const needsAttention = overdue || stuck;
  const liveCount = owned.filter(isLive).length;
  return (
    <div className="agent-row">
      <div className="contact-left">
        <span className="mini-avatar">{agent.initials}</span>
        <div><strong>{agent.name}</strong><div className="contact-type">{liveCount} live {plural(liveCount, 'deal')}</div></div>
      </div>
      <div className="agent-stats">
        <span>{stuck} stuck</span>
        <span>{overdue} overdue</span>
        <StatusPill label={needsAttention ? 'Needs attention' : 'On track'} tone={needsAttention ? 'warn' : 'ok'} />
      </div>
    </div>
  );
}
