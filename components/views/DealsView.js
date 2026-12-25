import { rankToday } from '@/lib/logic.js';
import DealRow from '../DealRow.js';
import { EmptyState, NewLeadButton, PageHead, SearchInput } from '../ui.js';
import PipelineView from './PipelineView.js';

// Agent's Deals screen: a List / Pipeline toggle over the same deals.
export default function DealsView({ deals, today, query, setQuery, mode, setMode, attentionOnly, setAttentionOnly, stage, setStage, onOpen, onNewLead, editable }) {
  return (
    <>
      <div className="view-tabs" role="tablist" aria-label="Deals view">
        {['list', 'pipeline'].map((item) => (
          <button key={item} role="tab" aria-selected={mode === item} className={mode === item ? 'active' : ''} onClick={() => setMode(item)}>
            {item === 'list' ? 'List' : 'Pipeline'}
          </button>
        ))}
      </div>
      {mode === 'pipeline'
        ? <PipelineView deals={deals} today={today} query={query} setQuery={setQuery} stage={stage} setStage={setStage} onOpen={onOpen} onNewLead={onNewLead} editable={editable} />
        : <DealList deals={deals} today={today} query={query} setQuery={setQuery} attentionOnly={attentionOnly} setAttentionOnly={setAttentionOnly} onOpen={onOpen} onNewLead={onNewLead} editable={editable} />}
    </>
  );
}

function DealList({ deals, today, query, setQuery, attentionOnly, setAttentionOnly, onOpen, onNewLead, editable }) {
  const shown = attentionOnly ? rankToday(deals, today) : deals;
  return (
    <>
      <PageHead kicker="Deals" title={attentionOnly ? 'Needs attention' : 'All deals'} sub={`${shown.length} ${shown.length === 1 ? 'deal' : 'deals'}`}>
        <div className="today-actions">
          <SearchInput value={query} onChange={setQuery} />
          <NewLeadButton editable={editable} onClick={onNewLead} />
        </div>
      </PageHead>
      <div className="filter-row">
        <button className={attentionOnly ? 'filter-chip' : 'filter-chip active'} onClick={() => setAttentionOnly(false)}>All</button>
        <button className={attentionOnly ? 'filter-chip active' : 'filter-chip'} onClick={() => setAttentionOnly(true)}>Needs attention</button>
      </div>
      <div className="queue-panel">
        <div className="attention-list">
          {shown.length
            ? shown.map((deal) => <DealRow key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
            : <EmptyState>No matching deals.</EmptyState>}
        </div>
      </div>
    </>
  );
}
