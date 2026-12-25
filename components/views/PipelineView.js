import { attentionReasons, dealValue, isLive, liveStages, nextStepText, totalValue } from '@/lib/logic.js';
import { formatCurrency, plural, shortDate } from '@/lib/format.js';
import { ContactDot, EmptyState, Topline } from '../ui.js';

// Class that gives a stage its colour, shared by the banner and the columns.
const stageClass = (stage) => `stage-tone-${stage.toLowerCase().replace(/\s+/g, '-')}`;

// Deals grouped into stage columns (stacked on small screens), followed by Closed and Fell through totals.
// Deal count leads; money is quiet secondary text for the agent.
export default function ByStageView({ deals, today, onOpen }) {
  const active = deals.filter(isLive);
  return (
    <>
      <ByStageBanner deals={active} />

      <div className="stages-heading">
        <h2>Stages</h2>
      </div>
      <div className="pipeline-grid">
        {liveStages.map((item) => {
          const cards = active.filter((deal) => deal.stage === item);
          return (
            <section className={`pipeline-column ${stageClass(item)}`} key={item}>
              <div className="column-head">
                <span className="column-title">{item}</span>
              </div>
              <div className="pipeline-cards">
                {cards.length
                  ? cards.map((deal) => <StageCard key={deal.id} deal={deal} today={today} onOpen={onOpen} />)
                  : <EmptyState>None</EmptyState>}
              </div>
            </section>
          );
        })}
      </div>

      <div className="pipeline-outcomes">
        {['Closed', 'Fell through'].map((item) => {
          const ended = deals.filter((deal) => deal.stage === item);
          return (
            <section className={`panel stage-outcome ${stageClass(item)}`} key={item}>
              <div className="section-head"><h2>{item}</h2><span className="deal-value">{formatCurrency(totalValue(ended))}</span></div>
              <div className="subhead">{ended.length} {item === 'Closed' ? 'completed' : 'ended'} {plural(ended.length, 'deal')}</div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function StageCard({ deal, today, onOpen }) {
  return (
    <button className="pipeline-card" onClick={() => onOpen(deal.id)}>
      <div className="card-top"><strong>{deal.homeowner}<ContactDot deal={deal} /></strong><span className="mini-avatar">{deal.homeowner[0]}</span></div>
      <div className="card-small">{nextStepText(deal)} · {deal.nextStepDate ? shortDate(deal.nextStepDate) : 'No date'}</div>
      <div className="card-price">{formatCurrency(dealValue(deal))}</div>
      <div className="card-flags">
        {attentionReasons(deal, today).slice(0, 2).map((reason) => <span className={`flag ${reason.tone}`} key={reason.key}>{reason.label}</span>)}
      </div>
    </button>
  );
}

function ByStageBanner({ deals }) {
  return (
    <section className="landscape-panel pipeline-landscape" aria-label="Deals by stage at a glance">
      <Topline label="PORCHLIGHT / DEALS BY STAGE" live="ACTIVE DEALS" />
      <div className="landscape-intro">
        <div>
          <span className="landscape-overline">ACTIVE DEALS</span>
          <strong>{deals.length}</strong>
          <p>{formatCurrency(totalValue(deals))} total value</p>
        </div>
        <div className="landscape-index">01—05<span>ACTIVE STAGES</span></div>
      </div>
    </section>
  );
}
