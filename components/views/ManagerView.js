import { attentionReasons, isLive, isOverdue, isStuck, overdueAlerts, stageAges, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency, plural, stageClass } from '@/lib/format.js';
import { EmptyState, PageHead, StatusPill } from '../ui.js';

// Priya's home: team totals, agent workload, stuck deals.
export default function ManagerView({ deals, today, onOpen, onOpenAgent }) {
  const active = deals.filter(isLive);
  const stuck = active.filter((deal) => isStuck(deal, today));
  const overdue = active.filter((deal) => isOverdue(deal, today));
  const activeValue = totalValue(active);

  return (
    <div className="manager-dashboard">
      <PageHead kicker="Manager view" title="Deals overview" />

      {overdueAlerts(deals, AGENTS, today).map(({ agent, count }) => (
        <div className="overdue-alert" role="alert" key={agent.id}>
          <span><strong>{agent.name}</strong> has {count} overdue next steps.</span>
          <button type="button" className="text-link" onClick={() => onOpenAgent(agent.id)}>Review deals</button>
        </div>
      ))}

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
            {AGENTS.map((agent) => <AgentRow key={agent.id} agent={agent} deals={deals} today={today} onOpenAgent={onOpenAgent} />)}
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

      <StageAgeChart deals={deals} today={today} />
    </div>
  );
}

function StageAgeChart({ deals, today }) {
  const rows = stageAges(deals, today);
  const max = Math.max(1, ...rows.map((row) => row.average || 0));
  return (
    <section className="panel stage-age">
      <div className="section-head">
        <div><h2>Pipeline by stage</h2></div>
        <span className="section-count">Average days in current stage</span>
      </div>
      <ul>
        {rows.map((row) => (
          <li key={row.stage} className={stageClass(row.stage)}>
            <div className="stage-age-name"><strong>{row.stage}</strong><small>{row.count} {plural(row.count, 'deal')} · {formatCurrency(totalValue(deals.filter((deal) => deal.stage === row.stage)))}</small></div>
            <div className="stage-age-bar">
              {row.count > 0 && <span style={{ width: `calc((100% - 64px) * ${row.average / max})` }} />}
              <b>{row.count ? `${row.average} ${plural(row.average, 'day')}` : 'None'}</b>
            </div>
          </li>
        ))}
      </ul>
      <dl className="stage-ended">
        {['Closed', 'Fell through'].map((stage) => {
          const ended = deals.filter((deal) => deal.stage === stage);
          return (
            <div key={stage}>
              <dt>{stage}</dt>
              <dd>{ended.length} {plural(ended.length, 'deal')} · {formatCurrency(totalValue(ended))}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

function AgentRow({ agent, deals, today, onOpenAgent }) {
  const owned = deals.filter((deal) => deal.ownerId === agent.id);
  const overdue = owned.filter((deal) => isOverdue(deal, today)).length;
  const stuck = owned.filter((deal) => isStuck(deal, today)).length;
  const needsAttention = overdue || stuck;
  const liveCount = owned.filter(isLive).length;
  return (
    <div className="agent-row">
      <div className="contact-left">
        <span className="mini-avatar">{agent.initials}</span>
        <div><button type="button" className="agent-name-link" onClick={() => onOpenAgent(agent.id)}>{agent.name}</button><div className="contact-type">{liveCount} live {plural(liveCount, 'deal')}</div></div>
      </div>
      <div className="agent-stats">
        <span>{stuck} stuck</span>
        <span>{overdue} overdue</span>
        <StatusPill label={needsAttention ? 'Needs attention' : 'On track'} tone={needsAttention ? 'warn' : 'ok'} />
      </div>
    </div>
  );
}
