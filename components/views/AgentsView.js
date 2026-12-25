import { useState } from 'react';
import { actionTasks, dealStatus, dealValue, isLive, isStuck, isWaiting, liveStages, nextStepText, rankToday, totalValue } from '@/lib/logic.js';
import { AGENTS } from '@/lib/demo-data.js';
import { formatCurrency, plural } from '@/lib/format.js';
import TaskRow from '../TaskRow.js';
import { EmptyState, PageHead, SearchInput, SortSelect } from '../ui.js';
import { DEAL_SORTS, sortBy } from '@/lib/sort.js';

const STATUS_FILTERS = [
  ['all', 'All'],
  ['attention', 'Needs attention'],
  ['waiting', 'Waiting']
];

// Priya's per-agent view: pick an agent, then search and filter their live deals.
export default function AgentsView({ deals, today, onOpen, initialAgentId }) {
  const [selectedId, setSelectedId] = useState(initialAgentId || AGENTS[0].id);
  const selected = AGENTS.find((agent) => agent.id === selectedId);
  const liveFor = (agent) => deals.filter((deal) => deal.ownerId === agent.id && isLive(deal));
  const active = liveFor(selected);
  const teamLive = deals.filter(isLive);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [stage, setStage] = useState('all');
  const [sort, setSort] = useState('default');

  const needle = query.trim().toLowerCase();
  const applyFilters = (items) => {
    const matching = items.filter((deal) => {
      if (needle && !`${deal.homeowner} ${deal.address} ${deal.city} ${deal.stage} ${deal.investor || ''}`.toLowerCase().includes(needle)) return false;
      return stage === 'all' || deal.stage === stage;
    });
    if (status === 'attention') return rankToday(matching, today);
    if (status === 'waiting') return matching.filter(isWaiting);
    return matching;
  };
  // Rows read like the agent's Today: same wording, status pill and priority order.
  const { ready, waiting } = actionTasks(active, today);
  const tasks = new Map([...ready, ...waiting].map((task) => [task.deal.id, task]));
  const priority = [...tasks.keys()];
  const place = (deal) => (tasks.has(deal.id) ? priority.indexOf(deal.id) : priority.length);
  const listed = sortBy(applyFilters([...active].sort((a, b) => place(a) - place(b))), DEAL_SORTS, sort);
  const rowFor = (deal) => {
    const task = tasks.get(deal.id);
    const [label, tone] = dealStatus(deal, today);
    return {
      key: deal.id,
      deal,
      plainAction: `${task?.plainAction || nextStepText(deal)} · ${deal.stage} · ${formatCurrency(dealValue(deal))}`,
      statusLabel: task?.statusLabel || label,
      tone: task?.tone || (tone === 'alert' || tone === 'warn' ? tone : 'neutral')
    };
  };
  const filtersOn = Boolean(query) || status !== 'all' || stage !== 'all';
  const clearFilters = () => { setQuery(''); setStatus('all'); setStage('all'); };

  return (
    <div className="agents-page">
      <PageHead kicker="Manager workspace" title="Agents" sub={`${AGENTS.length} ${plural(AGENTS.length, 'agent')}`} />

      <div className="agent-selector">
        {AGENTS.map((agent, index) => {
          const live = liveFor(agent);
          const isSelected = agent.id === selectedId;
          return (
            <div className={`agent-select-card agent-tone-${index % 2} ${isSelected ? 'active' : ''}`} key={agent.id}>
              <button type="button" className="agent-select-main" aria-pressed={isSelected} onClick={() => { setSelectedId(agent.id); clearFilters(); }}>
                <span className="agent-select-top">
                  <span className="agent-select-avatar">{agent.initials}</span>
                  <span><strong>{agent.name}</strong><small>Agent</small></span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="agent-totals">
        <div><b>{teamLive.length}</b><span>Total active deals</span></div>
        <div><b>{teamLive.filter((deal) => isStuck(deal, today)).length}</b><span>Need attention</span></div>
      </div>

      <section className={`panel agent-deals-panel agent-tone-${AGENTS.indexOf(selected) % 2}`}>
        <div className="section-head">
          <div><span className="today-section-kicker">{selected.name.toUpperCase()} / ACTIVE WORK</span><h2>Live deals</h2></div>
          <span className="section-count">{filtersOn ? `${listed.length} of ${active.length}` : active.length} deals · {formatCurrency(totalValue(listed))}</span>
        </div>
        <div className="agent-filters">
          <SearchInput value={query} onChange={setQuery} label={`Search ${selected.name}'s deals`} placeholder="Search name, address, investor" />
          <SortSelect options={DEAL_SORTS} value={sort} onChange={setSort} />
          <div className="action-tabs" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map(([value, label]) => (
              <button key={value} type="button" className={status === value ? 'active' : ''} aria-pressed={status === value} onClick={() => setStatus(value)}>
                {label}
              </button>
            ))}
          </div>
          <select aria-label="Filter by stage" value={stage} onChange={(event) => setStage(event.target.value)}>
            <option value="all">All stages</option>
            {liveStages.map((item) => <option key={item}>{item}</option>)}
          </select>
          {filtersOn && <button type="button" className="text-link" onClick={clearFilters}>Clear filters</button>}
        </div>
        {listed.length
          ? <ul className="task-list">{listed.map((deal) => <TaskRow key={deal.id} task={rowFor(deal)} onOpen={onOpen} />)}</ul>
          : active.length
            ? <EmptyState>No matching deals.</EmptyState>
            : <EmptyState title="No live deals assigned">New assignments will appear here.</EmptyState>}
      </section>
    </div>
  );
}
