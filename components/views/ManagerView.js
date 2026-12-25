import { attentionReasons, isLive, isOverdue, isStuck, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency, plural } from '@/lib/format.js';
import { EmptyState, PageHead, StatusPill } from '../ui.js';

// Priya's home: team totals, agent workload, stuck deals.
export default function ManagerView({ deals, today, onOpen }) {
  const active = deals.filter(isLive);
  const stuck = active.filter((deal) => isStuck(deal, today));
  const overdue = active.filter((deal) => isOverdue(deal, today));
  const activeValue = totalValue(active);

  return (
    <div className="manager-dashboard">
      <PageHead kicker="Manager view" title="Deals overview" />

      <section className="landscape-panel manager-landscape" aria-label="Team outlook at a glance">
        <div className="manager-landscape-main">
          <div className="manager-headline">
            <div>
              <span className="landscape-overline">AGENTS</span>
              <strong>{AGENTS.length}</strong>
              <p>On your team</p>
            </div>
            <div>
              <span className="landscape-overline">ACTIVE DEALS</span>
              <strong>{active.length}</strong>
              <p>Across the team</p>
            </div>
          </div>
        </div>
        <div className="manager-kpis">
          <div><b>{formatCurrency(activeValue)}</b><span>total active value</span></div>
          <div><b>{stuck.length}</b><span>need intervention</span></div>
          <div><b>{overdue.length}</b><span>overdue next steps</span></div>
          <div><b>{deals.filter((deal) => deal.stage === 'Closed').length}</b><span>closed deals</span></div>
        </div>
      </section>

      <div className="manager-first-grid">
        <section className="panel">
          <div className="section-head">
            <div><h2>Agents under your wing</h2></div>
            <span className="section-count">{AGENTS.length} agents</span>
          </div>
          <div className="agent-list">
            {AGENTS.map((agent) => <AgentRow key={agent.id} agent={agent} deals={deals} today={today} />)}
          </div>
        </section>
        <section className="panel">
          <div className="section-head">
            <div><h2>Stuck deals</h2></div>
            <span className="section-count">{stuck.length} to review</span>
          </div>
          <div className="stuck-list" tabIndex={0} role="region" aria-label="Stuck deals list">
            {stuck.length ? stuck.map((deal) => (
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
