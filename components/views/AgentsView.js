import { useState } from 'react';
import { isLive, isStuck, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency } from '@/lib/format.js';
import DealRow from '../DealRow.js';
import { EmptyState, PageHead } from '../ui.js';

// Priya's per-agent view: pick an agent, see their live deals.
export default function AgentsView({ deals, today, onOpen }) {
  const [selectedId, setSelectedId] = useState(AGENTS[0].id);
  const selected = AGENTS.find((agent) => agent.id === selectedId);
  const liveFor = (agent) => deals.filter((deal) => deal.ownerId === agent.id && isLive(deal));
  const active = liveFor(selected);

  return (
    <div className="agents-page">
      <PageHead title="Agents" />

      <div className="agent-selector" role="tablist" aria-label="Agents">
        {AGENTS.map((agent) => {
          const live = liveFor(agent);
          const flagged = live.filter((deal) => isStuck(deal, today));
          const isSelected = agent.id === selectedId;
          return (
            <button className={`agent-select-card ${isSelected ? 'active' : ''}`} role="tab" aria-selected={isSelected} key={agent.id} onClick={() => setSelectedId(agent.id)}>
              <span className="agent-select-top">
                <span className="agent-select-avatar">{agent.initials}</span>
                <span><strong>{agent.name}</strong></span>
              </span>
              <span className="agent-select-metrics">
                <span><b>{live.length}</b> active</span>
                <span><b>{flagged.length}</b> flagged</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="panel agent-deals-panel">
        <div className="section-head">
          <div><h2>Assigned deals</h2></div>
          <span className="section-count">{active.length} · {formatCurrency(totalValue(active))}</span>
        </div>
        <div className="attention-list">
          {active.length
            ? active.map((deal) => <DealRow key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
            : <EmptyState>No deals assigned.</EmptyState>}
        </div>
      </section>
    </div>
  );
}
