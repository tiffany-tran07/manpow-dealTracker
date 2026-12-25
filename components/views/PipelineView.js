import { attentionReasons, dealValue, isLive, liveStages, nextStepText, totalValue } from '@/lib/logic.js';
import { formatCurrency, plural, shortDate } from '@/lib/format.js';
import { EmptyState, NewLeadButton, PageHead, SearchInput, Topline } from '../ui.js';

// Board of live deals by stage, with Closed and Fell through totals below.
// On small screens only the stage picked in the selector is shown.
export default function PipelineView({ deals, today, query, setQuery, stage, setStage, onOpen, onNewLead, editable }) {
  const active = deals.filter(isLive);
  return (
    <>
      <PageHead kicker="Deals" title="Pipeline" sub={`${active.length} live deals · ${formatCurrency(totalValue(active))} in pipeline`}>
        <div className="pipeline-actions">
          <SearchInput value={query} onChange={setQuery} />
          <label className="mobile-stage-label">
            Stage
            <select value={stage} onChange={(event) => setStage(event.target.value)}>
              {liveStages.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <NewLeadButton editable={editable} onClick={onNewLead} />
        </div>
      </PageHead>

      <PipelineLandscape deals={active} />

      <div className="pipeline-grid">
        {liveStages.map((item) => {
          const cards = active.filter((deal) => deal.stage === item);
          return (
            <section className={`pipeline-column ${item === stage ? 'mobile-visible' : ''}`} data-stage={item} key={item}>
              <div className="column-head">
                <span className="column-title">{item}</span>
                <span className="column-count">{cards.length} · {formatCurrency(totalValue(cards))}</span>
              </div>
              <div className="pipeline-cards">
                {cards.length
                  ? cards.map((deal) => <PipelineCard key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
                  : <EmptyState>No deals here</EmptyState>}
              </div>
            </section>
          );
        })}
      </div>

      <div className="pipeline-outcomes">
        {['Closed', 'Fell through'].map((item) => {
          const ended = deals.filter((deal) => deal.stage === item);
          return (
            <section className="panel" key={item}>
              <div className="section-head"><h2>{item}</h2><span className="deal-value">{formatCurrency(totalValue(ended))}</span></div>
              <div className="subhead">{ended.length} {item === 'Closed' ? 'completed' : 'ended'} deals</div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function PipelineCard({ deal, today, onOpen }) {
  return (
    <button className="pipeline-card" onClick={() => onOpen(deal.id)}>
      <div className="card-top"><strong>{deal.homeowner}</strong><span className="mini-avatar">{deal.homeowner[0]}</span></div>
      <div className="card-small">{nextStepText(deal)} · {deal.nextStepDate ? shortDate(deal.nextStepDate) : 'Date needed'}</div>
      <div className="card-price">{formatCurrency(dealValue(deal))}</div>
      <div className="card-flags">
        {attentionReasons(deal, today).slice(0, 2).map((reason) => <span className={`flag ${reason.tone}`} key={reason.key}>{reason.label}</span>)}
      </div>
    </button>
  );
}

function PipelineLandscape({ deals }) {
  const groups = liveStages.map((stage) => {
    const group = deals.filter((deal) => deal.stage === stage);
    return { stage, count: group.length, amount: totalValue(group) };
  });
  const max = Math.max(1, ...groups.map((group) => group.amount));
  return (
    <section className="landscape-panel pipeline-landscape" aria-label="Pipeline at a glance">
      <Topline label="PORCHLIGHT / PIPELINE MAP" live="LIVE DEAL FLOW" />
      <div className="landscape-intro">
        <div>
          <span className="landscape-overline">VALUE IN MOTION</span>
          <strong>{formatCurrency(totalValue(deals))}</strong>
          <p>Across {deals.length} active {plural(deals.length, 'deal')}</p>
        </div>
        <div className="landscape-index">01—05<span>ACTIVE STAGES</span></div>
      </div>
      <div className="stage-terrain">
        {groups.map(({ stage, count, amount }, index) => (
          <div className="terrain-stage" key={stage}>
            <div className="terrain-meta"><span>0{index + 1} / {stage}</span><b>{count}</b></div>
            <div className="terrain-track"><span style={{ width: `${amount ? Math.max(8, (amount / max) * 100) : 0}%` }} /></div>
            <small>{formatCurrency(amount)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
