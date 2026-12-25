import { useState } from 'react';
import { isLive, isStuck, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency } from '@/lib/format.js';
import DealRow from '../DealRow.js';
import { EmptyState, PageHead, Topline } from '../ui.js';

// Priya's per-agent view: pick an agent, see their live deals.
export default function AgentsView({ deals, today, onOpen }) {
  const [selectedId, setSelectedId] = useState(AGENTS[0].id);
  const selected = AGENTS.find((agent) => agent.id === selectedId);
  const liveFor = (agent) => deals.filter((deal) => deal.ownerId === agent.id && isLive(deal));
  const active = liveFor(selected);

  return (
    <div className="agents-page">
      <PageHead kicker="Manager workspace" title="Agents" sub="See each agent's workload and the deals that need follow-through." />

      <section className="landscape-panel agents-landscape" aria-label="Team at a glance">
        <Topline label="PORCHLIGHT / THE PEOPLE BEHIND THE DEALS" live="TEAM VIEW" />
        <div className="agents-landscape-copy">
          <span className="landscape-overline">TEAM ROSTER</span>
          <strong>{AGENTS.length} agents. One clear view of their work.</strong>
          <p>Select an agent to review active deals and open any deal for detail.</p>
        </div>
      </section>

      <div className="agent-selector" role="tablist" aria-label="Agents">
        {AGENTS.map((agent) => {
          const live = liveFor(agent);
          const flagged = live.filter((deal) => isStuck(deal, today));
          const isSelected = agent.id === selectedId;
          return (
            <button className={`agent-select-card ${isSelected ? 'active' : ''}`} role="tab" aria-selected={isSelected} key={agent.id} onClick={() => setSelectedId(agent.id)}>
              <span className="agent-select-top">
                <span className="agent-select-avatar">{agent.initials}</span>
                <span><strong>{agent.name}</strong><small>Agent</small></span>
                <span className="agent-select-arrow">↗</span>
              </span>
              <span className="agent-select-metrics">
                <span><b>{live.length}</b> live deals</span>
                <span><b>{flagged.length}</b> need attention</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="panel agent-deals-panel">
        <div className="section-head">
          <div><span className="section-kicker">{selected.name.toUpperCase()} / ACTIVE WORK</span><h2>Live deals</h2></div>
          <span className="section-count">{active.length} deals · {formatCurrency(totalValue(active))}</span>
        </div>
        <div className="attention-list">
          {active.length
            ? active.map((deal) => <DealRow key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
            : <EmptyState title="No live deals assigned">New assignments will appear here.</EmptyState>}
        </div>
      </section>
    </div>
  );
}
