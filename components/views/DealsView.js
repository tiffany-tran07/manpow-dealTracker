import { useEffect, useState } from 'react';
import { isLive, isWaiting, rankToday, stages } from '@/lib/logic.js';
import { plural } from '@/lib/format.js';
import DealRow from '../DealRow.js';
import { EmptyState, NewLeadButton, PageHead, SearchInput } from '../ui.js';
import ByStageView from './PipelineView.js';

// Agent's Deals screen: filter bar on top, then All deals or By stage.
const DATE_FIELDS = [
  { key: 'nextStepDate', label: 'Due date' },
  { key: 'closingDate', label: 'Closing date' },
  { key: 'createdAt', label: 'Created date' },
  { key: 'lastHomeownerContact', label: 'Last contact' }
];

const STATUS_FILTERS = [
  ['all', 'All'],
  ['attention', 'Needs attention'],
  ['waiting', 'Waiting'],
  ['closed', 'Closed']
];

export default function DealsView({ deals, today, query, setQuery, mode, setMode, preset, onOpen, onNewLead, editable }) {
  const [status, setStatus] = useState('all');
  const [stage, setStage] = useState('all');
  const [dateField, setDateField] = useState('nextStepDate');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Today's "Later closings" link sets a closing-date filter here.
  useEffect(() => {
    if (!preset) return;
    setStatus('all');
    setStage('all');
    setDateField(preset.dateField || 'closingDate');
    setFrom(preset.from || '');
    setTo(preset.to || '');
    if (query) setQuery('');
  }, [preset, query, setQuery]);

  const dateActive = Boolean(from || to);
  const needle = query.trim().toLowerCase();
  const filtered = deals.filter((deal) => {
    if (needle && !`${deal.homeowner} ${deal.address} ${deal.city} ${deal.stage} ${deal.investor || ''}`.toLowerCase().includes(needle)) return false;
    if (stage !== 'all' && deal.stage !== stage) return false;
    if (!dateActive) return true;
    const value = deal[dateField];
    if (!value) return false;
    if (from && value < from) return false;
    if (to && value > to) return false;
    return true;
  });

  let listed = filtered;
  if (status === 'attention') listed = rankToday(filtered, today);
  else if (status === 'waiting') listed = filtered.filter((deal) => isLive(deal) && isWaiting(deal));
  else if (status === 'closed') listed = filtered.filter((deal) => deal.stage === 'Closed');

  const filtersOn = status !== 'all' || stage !== 'all' || dateActive || Boolean(query);
  // Filters and search apply to All deals only. By stage always shows every deal.
  const listing = mode === 'list';
  const activeCount = (listing ? filtered : deals).filter(isLive).length;

  const clearFilters = () => {
    setStatus('all');
    setStage('all');
    setDateField('nextStepDate');
    setFrom('');
    setTo('');
    if (query) setQuery('');
  };

  return (
    <>
      <PageHead
        kicker="Deals"
        title="Deals"
        sub={`${activeCount} active ${plural(activeCount, 'deal')}${listing && filtersOn ? ` · ${listed.length} shown` : ''}`}
      >
        <div className="today-actions"><NewLeadButton editable={editable} onClick={onNewLead} /></div>
      </PageHead>

      <section className="deals-filterbar" aria-label="Filter deals">
        <div className="deals-filter-row">
          <div className="view-tabs" role="tablist" aria-label="Deals view">
            {[['stage', 'By stage'], ['list', 'All deals']].map(([item, label]) => (
              <button key={item} role="tab" aria-selected={mode === item} className={mode === item ? 'active' : ''} onClick={() => setMode(item)}>
                {label}
              </button>
            ))}
          </div>
          {listing && <SearchInput value={query} onChange={setQuery} label="Search deals" placeholder="Search name, address, investor" />}
        </div>
        {listing && (
          <div className="deals-filter-row deals-filter-controls">
            <div className="filter-row" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map(([value, label]) => (
                <button key={value} type="button" className={status === value ? 'filter-chip active' : 'filter-chip'} aria-pressed={status === value} onClick={() => setStatus(value)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="deals-filter-fields">
              <label>
                Stage
                <select value={stage} onChange={(event) => setStage(event.target.value)}>
                  <option value="all">All stages</option>
                  {stages.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label>
                Date
                <select value={dateField} onChange={(event) => setDateField(event.target.value)}>
                  {DATE_FIELDS.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label>From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
              <label>To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
              {filtersOn && <button type="button" className="text-link clear-filters" onClick={clearFilters}>Clear filters</button>}
            </div>
          </div>
        )}
      </section>

      {!listing
        ? <ByStageView deals={deals} today={today} onOpen={onOpen} />
        : (
          <div className="queue-panel">
            <div className="attention-list">
              {listed.length
                ? listed.map((deal) => <DealRow key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
                : <EmptyState>No matching deals.</EmptyState>}
            </div>
          </div>
        )}
    </>
  );
}
