import { attentionReasons, isLive, isOverdue, isStuck, liveStages, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency } from '@/lib/format.js';
import { EmptyState, PageHead, StatusPill, Topline } from '../ui.js';

// Priya's home: team totals, value by stage, agent workload, stuck deals.
export default function ManagerView({ deals, today, onOpen }) {
  const active = deals.filter(isLive);
  const stuck = active.filter((deal) => isStuck(deal, today));
  const overdue = active.filter((deal) => isOverdue(deal, today));
  const byStage = Object.fromEntries(liveStages.map((stage) => [stage, totalValue(active.filter((deal) => deal.stage === stage))]));
  const max = Math.max(...Object.values(byStage), 1);

  return (
    <div className="manager-dashboard">
      <PageHead kicker="Manager view" title="Pipeline overview" sub="The team, the risks, and the value in motion." />

      <section className="landscape-panel manager-landscape" aria-label="Team outlook at a glance">
        <Topline label="PORCHLIGHT / TEAM OUTLOOK" live="LIVE WORKSPACE" />
        <div className="manager-landscape-main">
          <div>
            <span className="landscape-overline">VALUE UNDER YOUR WING</span>
            <strong>{formatCurrency(totalValue(active))}</strong>
            <p>Across {active.length} live deals and {AGENTS.length} agents</p>
          </div>
          <span className="manager-landscape-mark" aria-hidden="true">PL<span>FIELD NOTES / 01</span></span>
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
          <div><span className="section-kicker">THE DEAL LANDSCAPE</span><h2>Value by stage</h2></div>
          <span className="subhead">Offer amount, else list price</span>
        </div>
        <div className="manager-stage-list">
          {liveStages.map((stage, index) => (
            <div className="bar-row" key={stage}>
              <span><em>0{index + 1}</em>{stage}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((byStage[stage] / max) * 100)}%` }} /></div>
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
                <span className="manager-open-link">Open ↗</span>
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
  return (
    <div className="agent-row">
      <div className="contact-left">
        <span className="mini-avatar">{agent.initials}</span>
        <div><strong>{agent.name}</strong><div className="contact-type">{owned.filter(isLive).length} live deals</div></div>
      </div>
      <div className="agent-stats">
        <span>{stuck} stuck</span>
        <span>{overdue} overdue</span>
        <StatusPill label={needsAttention ? 'Needs attention' : 'On track'} tone={needsAttention ? 'warn' : 'ok'} />
      </div>
    </div>
  );
}
