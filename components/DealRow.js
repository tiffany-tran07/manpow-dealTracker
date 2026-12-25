import { attentionReasons, dealValue, nextStepText } from '@/lib/logic.js';
import { formatCurrency, shortDate } from '@/lib/format.js';
import { ContactDot, StatusPill } from './ui.js';

// One deal in a list: who, next step, stage, value, every attention flag.
export default function DealRow({ deal, today, onOpen }) {
  const reasons = attentionReasons(deal, today);
  return (
    <button className="deal-row" onClick={() => onOpen(deal.id)}>
      <div className="deal-main">
        <div className="deal-name">{deal.homeowner}<ContactDot deal={deal} /></div>
        <div className="deal-address">{deal.address}, {deal.city}</div>
      </div>
      <div className="deal-next">
        <strong>{nextStepText(deal)}</strong>
        <span>{deal.nextStepDate ? shortDate(deal.nextStepDate) : 'No date'}</span>
      </div>
      <div className="deal-meta">{deal.stage}</div>
      <div className="deal-meta deal-value">{formatCurrency(dealValue(deal))}</div>
      <div className="deal-flags">
        {reasons.map((reason) => <StatusPill key={reason.key} label={reason.label} tone={reason.tone} />)}
      </div>
    </button>
  );
}
