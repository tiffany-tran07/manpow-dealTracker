import { useState } from 'react';
import { moveNeedsReason } from '@/lib/logic.js';
import { INVESTOR_NAMES } from '@/lib/demo-data.js';
import { addDays, shortDate } from '@/lib/format.js';
import { Button } from '../ui.js';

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

export function NextStepForm({ deal, editable, readOnlyNote, run }) {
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

export function DetailsForm({ deal, run, setError }) {
  const [details, setDetails] = useState(() => ({
    homeowner: deal.homeowner || '',
    homeownerPhone: deal.homeownerPhone || '',
    homeownerEmail: deal.homeownerEmail || '',
    investor: deal.investor || '',
    investorPhone: deal.investorPhone || '',
    investorEmail: deal.investorEmail || '',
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
      homeownerPhone: details.homeownerPhone.trim(),
      homeownerEmail: details.homeownerEmail.trim(),
      investor: details.investor || null,
      investorPhone: details.investorPhone.trim(),
      investorEmail: details.investorEmail.trim(),
      address: details.address.trim() || 'No address',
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
        <label>Homeowner phone<input type="tel" value={details.homeownerPhone} onChange={(event) => setDetail('homeownerPhone', event.target.value)} placeholder="Optional" /></label>
        <label>Homeowner email<input type="email" value={details.homeownerEmail} onChange={(event) => setDetail('homeownerEmail', event.target.value)} placeholder="Optional" /></label>
        <label>
          Investor
          <select value={details.investor} onChange={(event) => setDetail('investor', event.target.value)}>
            <option value="">No investor yet</option>
            {investorOptions.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>Investor phone<input type="tel" value={details.investorPhone} onChange={(event) => setDetail('investorPhone', event.target.value)} placeholder="Optional" /></label>
        <label>Investor email<input type="email" value={details.investorEmail} onChange={(event) => setDetail('investorEmail', event.target.value)} placeholder="Optional" /></label>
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

export function ContactForm({ run }) {
  const [note, setNote] = useState('');
  const submit = (event) => {
    event.preventDefault();
    run('log-contact', { note: note.trim() }, 'Contact logged');
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      <label>Contact note<textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="What did you discuss?" /></label>
      <div className="inline-actions"><Button type="submit">Log contact</Button></div>
    </form>
  );
}

export function StageForm({ deal, targets, run, setError }) {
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
      {!deal.nextStepDate && <div className="subhead">Save a next-step date first.</div>}
      {target && moveNeedsReason(deal.stage, target) && (
        <label>Reason (required)<textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this deal moving back?" /></label>
      )}
      <div className="inline-actions"><Button type="submit">{target ? `Move to ${target}` : 'Move'}</Button></div>
    </form>
  );
}

export function WaitingForm({ deal, waiting, today, run }) {
  const [checkBack, setCheckBack] = useState(deal.waitingCheckBack || addDays(today, 3));
  const submit = (event) => {
    event.preventDefault();
    run('wait-for-response', { waitingCheckBack: checkBack || null }, waiting ? 'Check-back date saved' : 'Waiting on them');
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      <div className="form-grid">
        <label>Check back date<input type="date" value={checkBack} min={today} onChange={(event) => setCheckBack(event.target.value)} required /></label>
      </div>
      <div className="inline-actions">
        {waiting && <button type="button" className="action-btn" onClick={() => run('response-received', {}, 'Response received')}>Response received</button>}
        <Button type="submit">{waiting ? 'Save date' : 'Mark waiting'}</Button>
      </div>
    </form>
  );
}

export function HoldForm({ deal, onHold, today, run }) {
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

export function CloseForm({ deal, today, run, setError }) {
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
