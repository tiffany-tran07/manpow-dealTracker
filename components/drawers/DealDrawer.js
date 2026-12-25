import { useState } from 'react';
import { canEdit, canMove, dealStatus, dealValue, isLive, isOnHold, liveStages, moveNeedsReason } from '@/lib/logic.js';
import { INVESTOR_NAMES, userByName } from '@/lib/demo-data.js';
import { formatCurrency, shortDate } from '@/lib/format.js';
import { Button, StatusPill } from '../ui.js';
import Drawer from './Drawer.js';

// Deal detail: status, next step, people, workflow actions, history.
// `onSave(action, payload, toast)` calls the API and resolves to { ok, error }.
export default function DealDrawer({ deal, deals, role, today, onClose, onSave }) {
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState('');

  const live = isLive(deal);
  const onHold = isOnHold(deal, today);
  const editable = canEdit(role, deal, userByName(role).id) && deal.stage !== 'Closed';
  const [status, tone] = dealStatus(deal, today);
  const moveTargets = liveStages.filter((stage) => canMove(deal.stage, stage));
  const readOnlyNote = deal.stage === 'Closed' ? 'This deal is closed.' : 'Priya has read-only access.';

  const togglePanel = (name) => { setPanel(panel === name ? null : name); setError(''); };

  // Runs an action; on success closes the open panel, on failure shows the error.
  const run = async (action, payload, message, { keepPanel = false } = {}) => {
    const result = await onSave(action, payload, message);
    if (!result.ok) { setError(result.error); return false; }
    if (!keepPanel) setPanel(null);
    return true;
  };

  const actions = [
    { key: 'details', label: 'Edit details', show: true },
    { key: 'contact', label: 'Log contact', show: live },
    { key: 'stage', label: 'Move stage', show: moveTargets.length > 0 },
    { key: 'hold', label: 'Hold', show: live },
    { key: 'close', label: 'Close', show: live }
  ];

  return (
    <Drawer eyebrow={deal.stage} title={deal.homeowner} subtitle={`${deal.address}, ${deal.city}, ${deal.state} ${deal.zip}`} onClose={onClose}>
      <div className="drawer-status">
        <StatusPill label={status} tone={tone} />
        {onHold && deal.holdReason && <span className="subhead">Hold reason: {deal.holdReason}</span>}
      </div>
      <div className="detail-value">{formatCurrency(dealValue(deal))}</div>

      <div className="drawer-section">
        <h3>Next step</h3>
        <NextStepForm deal={deal} editable={editable} readOnlyNote={readOnlyNote} run={run} />
      </div>

      <div className="drawer-section">
        <h3>People</h3>
        <PeopleBlock deal={deal} deals={deals} />
      </div>

      <div className="drawer-section">
        <h3>Actions</h3>
        {!editable ? <div className="subhead">{readOnlyNote}</div> : (
          <>
            <div className="action-row">
              {actions.filter((action) => action.show).map((action) => (
                <button key={action.key} type="button" className={`action-btn ${panel === action.key ? 'active' : ''}`} onClick={() => togglePanel(action.key)}>
                  {action.label}
                </button>
              ))}
            </div>
            {panel === 'details' && <DetailsForm deal={deal} run={run} setError={setError} />}
            {panel === 'contact' && <ContactForm run={run} />}
            {panel === 'stage' && <StageForm deal={deal} targets={moveTargets} run={run} setError={setError} />}
            {panel === 'hold' && <HoldForm deal={deal} onHold={onHold} today={today} run={run} />}
            {panel === 'close' && <CloseForm deal={deal} today={today} run={run} setError={setError} />}
            {error && <div className="form-error" role="alert">{error}</div>}
          </>
        )}
      </div>

      <div className="drawer-section">
        <div className="detail-grid">
          <div className="detail-stat"><span>Property</span><b>{deal.property_type}</b></div>
          <div className="detail-stat"><span>Size</span><b>{deal.beds} bd · {deal.baths} ba</b></div>
          <div className="detail-stat"><span>ARV</span><b>{formatCurrency(deal.arv_estimate)}</b></div>
        </div>
      </div>

      <div className="drawer-section">
        <h3>Deal history</h3>
        <div className="timeline">
          {[...(deal.notes || [])].reverse().map((note) => (
            <div className="timeline-item" key={note.id}>
              <span className="timeline-dot" />
              <div className="timeline-copy">
                <strong>{note.body}</strong>
                <span>{note.author} · {note.type} · {note.createdAt.slice(0, 10)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Drawer>
  );
}

function NextStepForm({ deal, editable, readOnlyNote, run }) {
  const [nextStep, setNextStep] = useState(deal.nextStep || '');
  const [nextStepDate, setNextStepDate] = useState(deal.nextStepDate || '');
  const submit = (event) => {
    event.preventDefault();
    run('next-step', { nextStep: nextStep.trim(), nextStepDate: nextStepDate || null }, 'Next step saved', { keepPanel: true });
  };
  return (
    <form onSubmit={submit}>
      <div className="form-grid">
        <label>Action<input value={nextStep} onChange={(event) => setNextStep(event.target.value)} disabled={!editable} /></label>
        <label>Date<input type="date" value={nextStepDate} onChange={(event) => setNextStepDate(event.target.value)} disabled={!editable} /></label>
      </div>
      {editable
        ? <div className="form-actions"><Button type="submit">Save next step</Button></div>
        : <div className="subhead">{readOnlyNote}</div>}
    </form>
  );
}

function PeopleBlock({ deal, deals }) {
  const otherDeals = deal.investor ? deals.filter((item) => item.id !== deal.id && item.investor === deal.investor).length : 0;
  return (
    <div className="people-block">
      <div className="detail-person"><span>Homeowner</span><b>{deal.homeowner}</b></div>
      <div className="detail-person">
        <span>Investor</span>
        {deal.investor ? <b>{deal.investor}</b> : <span className="subhead">Looking for investor</span>}
        {otherDeals > 0 && <small>Also on {otherDeals} other {otherDeals === 1 ? 'deal' : 'deals'}</small>}
      </div>
    </div>
  );
}

const DETAIL_FIELDS = [
  { key: 'address', label: 'Address' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'zip', label: 'Zip' },
  { key: 'property_type', label: 'Property type' },
  { key: 'beds', label: 'Beds', type: 'number', step: '1' },
  { key: 'baths', label: 'Baths', type: 'number', step: '0.5' },
  { key: 'sqft', label: 'Sq ft', type: 'number', step: '1' },
  { key: 'list_price', label: 'List price', type: 'number', step: 'any' },
  { key: 'offerAmount', label: 'Offer amount', type: 'number', step: 'any', placeholder: 'No offer yet' },
  { key: 'arv_estimate', label: 'ARV', type: 'number', step: 'any' },
  { key: 'closingDate', label: 'Closing date', type: 'date' }
];

function DetailsForm({ deal, run, setError }) {
  const [details, setDetails] = useState(() => ({
    homeowner: deal.homeowner || '',
    investor: deal.investor || '',
    ...Object.fromEntries(DETAIL_FIELDS.map(({ key, type }) => [key, type === 'number' ? (deal[key] ?? '') : (deal[key] || '')]))
  }));
  const setDetail = (key, value) => { setDetails((current) => ({ ...current, [key]: value })); setError(''); };
  const investorOptions = [...new Set([...INVESTOR_NAMES, deal.investor, details.investor].filter(Boolean))];

  const submit = (event) => {
    event.preventDefault();
    if (!details.homeowner.trim()) return setError('Add a homeowner name.');
    const number = (key) => Number(details[key]) || 0;
    run('details', {
      homeowner: details.homeowner.trim(),
      investor: details.investor || null,
      address: details.address.trim() || 'Address not added',
      city: details.city.trim(),
      state: details.state.trim(),
      zip: details.zip.trim(),
      property_type: details.property_type.trim() || 'Unknown',
      beds: number('beds'),
      baths: number('baths'),
      sqft: number('sqft'),
      list_price: number('list_price'),
      arv_estimate: number('arv_estimate'),
      offerAmount: details.offerAmount === '' ? null : number('offerAmount'),
      closingDate: details.closingDate || null
    }, 'Lead details saved');
  };

  return (
    <form className="action-panel" onSubmit={submit}>
      <div className="form-grid details-grid">
        <label>Homeowner name<input value={details.homeowner} onChange={(event) => setDetail('homeowner', event.target.value)} required /></label>
        <label>
          Investor
          <select value={details.investor} onChange={(event) => setDetail('investor', event.target.value)}>
            <option value="">Looking for investor</option>
            {investorOptions.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        {DETAIL_FIELDS.map(({ key, label, type, step, placeholder }) => (
          <label key={key}>
            {label}
            <input type={type} min={type === 'number' ? '0' : undefined} step={step} placeholder={placeholder} value={details[key]} onChange={(event) => setDetail(key, event.target.value)} />
          </label>
        ))}
      </div>
      <div className="inline-actions"><Button type="submit">Save details</Button></div>
    </form>
  );
}

function ContactForm({ run }) {
  const [note, setNote] = useState('');
  const submit = (event) => {
    event.preventDefault();
    run('log-contact', { note: note.trim() }, 'Contact logged');
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      <label>Contact note<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="What did you discuss with the homeowner?" /></label>
      <div className="subhead">This sets last homeowner contact to today and resets the stale clock.</div>
      <div className="inline-actions"><Button type="submit">Log contact</Button></div>
    </form>
  );
}

function StageForm({ deal, targets, run, setError }) {
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (!target) return setError('Choose a stage.');
    run('move-stage', { stage: target, reason: reason.trim() }, `Moved to ${target}`);
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      <label>
        Move to
        <select value={target} onChange={(event) => { setTarget(event.target.value); setError(''); }}>
          <option value="">Choose a stage</option>
          {targets.map((stage) => <option key={stage}>{stage}</option>)}
        </select>
      </label>
      {!deal.nextStepDate && <div className="subhead">Add and save a next-step date before moving this deal.</div>}
      {target && moveNeedsReason(deal.stage, target) && (
        <label>Reason (required)<textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this deal moving back?" /></label>
      )}
      <div className="inline-actions"><Button type="submit">Move to {target || 'stage'}</Button></div>
    </form>
  );
}

function HoldForm({ deal, onHold, today, run }) {
  const [holdUntil, setHoldUntil] = useState(deal.holdUntil || '');
  const [reason, setReason] = useState(deal.holdReason || '');
  const submit = (event) => {
    event.preventDefault();
    run('hold', { holdUntil, reason: reason.trim() }, 'Deal put on hold');
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      {onHold && (
        <div className="hold-current">
          <span>On hold until {shortDate(deal.holdUntil)}{deal.holdReason ? ` — ${deal.holdReason}` : ''}</span>
          <button type="button" className="action-btn" onClick={() => run('remove-hold', {}, 'Hold removed')}>Remove hold</button>
        </div>
      )}
      <div className="form-grid">
        <label>Hold until<input type="date" value={holdUntil} min={today} onChange={(event) => setHoldUntil(event.target.value)} /></label>
        <label>Reason<input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Optional" /></label>
      </div>
      <div className="inline-actions"><Button type="submit">Put on hold</Button></div>
    </form>
  );
}

function CloseForm({ deal, today, run, setError }) {
  const [outcome, setOutcome] = useState('Closed');
  const [closingDate, setClosingDate] = useState(deal.closingDate || today);
  const [reason, setReason] = useState('');
  const closed = outcome === 'Closed';
  const submit = (event) => {
    event.preventDefault();
    if (closed) run('close', { outcome, closingDate }, 'Deal closed');
    else run('close', { outcome, reason: reason.trim() }, 'Deal marked fell through');
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Outcome
          <select value={outcome} onChange={(event) => { setOutcome(event.target.value); setError(''); }}>
            <option value="Closed">Closed</option>
            <option value="Fell through">Fell through</option>
          </select>
        </label>
        {closed
          ? <label>Closing date<input type="date" value={closingDate} onChange={(event) => setClosingDate(event.target.value)} /></label>
          : <label>Reason (required)<textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why did this deal fall through?" /></label>}
      </div>
      <div className="inline-actions"><Button type="submit">{closed ? 'Close deal' : 'Mark as fell through'}</Button></div>
    </form>
  );
}
