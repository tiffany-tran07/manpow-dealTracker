import { useState } from 'react';
import { moveNeedsReason } from '@/lib/logic.js';
import { HOMEOWNER_NAMES, INVESTOR_NAMES } from '@/lib/demo-data.js';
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
        <label>Due date<input type="date" value={nextStepDate} onChange={(event) => setNextStepDate(event.target.value)} disabled={!editable} /></label>
      </div>
      {editable
        ? <div className="form-actions"><Button type="submit">Save next step</Button></div>
        : <div className="subhead">{readOnlyNote}</div>}
    </form>
  );
}

const NEW_CONTACT = '__new__';

function uniqueNames(values) {
  return [...new Set(values.map((value) => (typeof value === 'string' ? value.trim() : value)).filter(Boolean))];
}

export function DetailsForm({ deal, deals = [], run, setError }) {
  const [details, setDetails] = useState(() => ({
    homeowner: deal.homeowner || '',
    newHomeowner: '',
    investor: deal.investor || '',
    newInvestor: '',
    ...Object.fromEntries(DETAIL_FIELDS.map(({ key, type }) => [key, type === 'number' ? (deal[key] ?? '') : (deal[key] || '')]))
  }));
  const setDetail = (key, value) => { setDetails((current) => ({ ...current, [key]: value })); setError(''); };
  const homeownerOptions = uniqueNames([deal.homeowner, ...HOMEOWNER_NAMES, ...deals.map((item) => item.homeowner)]);
  const investorOptions = uniqueNames([...INVESTOR_NAMES, deal.investor, ...deals.map((item) => item.investor)]);
  const contactFor = (nameField, selected) => {
    if (!selected || selected === NEW_CONTACT) return { phone: '', email: '' };
    const phoneField = nameField === 'homeowner' ? 'homeownerPhone' : 'investorPhone';
    const emailField = nameField === 'homeowner' ? 'homeownerEmail' : 'investorEmail';
    const candidates = [deal, ...deals.filter((item) => item.id !== deal.id)];
    const source = candidates.find((item) => item[nameField] === selected && (item[phoneField] || item[emailField]))
      || candidates.find((item) => item[nameField] === selected);
    return source ? { phone: source[phoneField] || '', email: source[emailField] || '' } : { phone: '', email: '' };
  };
  const chosenHomeowner = details.homeowner === NEW_CONTACT ? details.newHomeowner.trim() : details.homeowner;
  const chosenInvestor = details.investor === NEW_CONTACT ? details.newInvestor.trim() : details.investor;
  const homeownerContact = contactFor('homeowner', chosenHomeowner);
  const investorContact = contactFor('investor', chosenInvestor);
  const contactHint = (selected) => selected === NEW_CONTACT
    ? 'Save details first, then open the profile under People to add contact info.'
    : 'Open the profile under People to edit.';

  const submit = (event) => {
    event.preventDefault();
    if (!chosenHomeowner) return setError(details.homeowner === NEW_CONTACT ? 'Add a new homeowner name.' : 'Add a homeowner name.');
    if (details.investor === NEW_CONTACT && !chosenInvestor) return setError('Add a new investor name.');
    const number = (key) => Number(details[key]) || 0;
    run('details', {
      homeowner: chosenHomeowner,
      homeownerPhone: homeownerContact.phone,
      homeownerEmail: homeownerContact.email,
      investor: chosenInvestor || null,
      investorPhone: investorContact.phone,
      investorEmail: investorContact.email,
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
        <label>
          Homeowner
          <select value={details.homeowner} onChange={(event) => setDetail('homeowner', event.target.value)}>
            {homeownerOptions.map((name) => <option key={name} value={name}>{name}</option>)}
            <option value={NEW_CONTACT}>＋ Add new owner…</option>
          </select>
        </label>
        {details.homeowner === NEW_CONTACT && (
          <label>New owner name<input value={details.newHomeowner} onChange={(event) => setDetail('newHomeowner', event.target.value)} placeholder="e.g. Alex Morgan" required /></label>
        )}
        <label>
          Investor
          <select value={details.investor} onChange={(event) => setDetail('investor', event.target.value)}>
            <option value="">No investor yet</option>
            {investorOptions.map((name) => <option key={name} value={name}>{name}</option>)}
            <option value={NEW_CONTACT}>＋ Add new investor…</option>
          </select>
        </label>
        {details.investor === NEW_CONTACT && (
          <label>New investor name<input value={details.newInvestor} onChange={(event) => setDetail('newInvestor', event.target.value)} placeholder="e.g. Cedar Street Capital" required /></label>
        )}
        <div className="form-contact-card">
          <div className="form-contact-head">
            <strong>Homeowner contact</strong>
            <span>{contactHint(details.homeowner)}</span>
          </div>
          <div className="form-contact-grid">
            <div><span>Phone</span><b>{homeownerContact.phone || 'Not added'}</b></div>
            <div><span>Email</span><b>{homeownerContact.email || 'Not added'}</b></div>
          </div>
        </div>
        {chosenInvestor && (
          <div className="form-contact-card">
            <div className="form-contact-head">
              <strong>Investor contact</strong>
              <span>{contactHint(details.investor)}</span>
            </div>
            <div className="form-contact-grid">
              <div><span>Phone</span><b>{investorContact.phone || 'Not added'}</b></div>
              <div><span>Email</span><b>{investorContact.email || 'Not added'}</b></div>
            </div>
          </div>
        )}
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

export function StageForm({ deal, targets, run, setError }) {
  const [target, setTarget] = useState(deal.stage);
  const [reason, setReason] = useState('');
  const targetIndex = targets.indexOf(target);
  const needsReason = moveNeedsReason(deal.stage, target);
  const choose = (index) => {
    setTarget(targets[index]);
    setReason('');
    setError('');
  };
  const submit = (event) => {
    event.preventDefault();
    if (target === deal.stage) return setError('Choose a different stage.');
    run('move-stage', { stage: target, reason: reason.trim() }, `Moved to ${target}`);
  };
  return (
    <form className="action-panel" onSubmit={submit}>
      <div className="stage-picker">
        <button type="button" disabled={targetIndex <= 0} aria-label="Previous stage" onClick={() => choose(targetIndex - 1)}>←</button>
        <div>
          <span>Selected stage</span>
          <strong>{target}</strong>
        </div>
        <button type="button" disabled={targetIndex >= targets.length - 1} aria-label="Next stage" onClick={() => choose(targetIndex + 1)}>→</button>
      </div>
      {!deal.nextStepDate && <div className="subhead">Save a due date first.</div>}
      {needsReason && (
        <label>Reason (required)<textarea required value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this deal moving back?" /></label>
      )}
      <div className="inline-actions"><Button type="submit" disabled={target === deal.stage}>Select</Button></div>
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
      <div className="form-grid">
        <label>Hold until<input type="date" value={holdUntil} min={today} onChange={(event) => setHoldUntil(event.target.value)} /></label>
        <label>Reason<input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Optional" /></label>
      </div>
      <div className="inline-actions"><Button type="submit">{onHold ? 'Save hold' : 'Put on hold'}</Button></div>
    </form>
  );
}

export function CloseForm({ deal, today, run, setError, initialOutcome = null }) {
  const [outcome, setOutcome] = useState(initialOutcome || 'Closed');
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
        {!initialOutcome && (
          <label>
            Outcome
            <select value={outcome} onChange={(event) => { setOutcome(event.target.value); setError(''); }}>
              <option value="Closed">Closed</option>
              <option value="Fell through">Fell through</option>
            </select>
          </label>
        )}
        {closed
          ? <label>Closing date<input type="date" value={closingDate} onChange={(event) => setClosingDate(event.target.value)} /></label>
          : <label>Reason (required)<textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why did this deal fall through?" /></label>}
      </div>
      <div className="inline-actions"><Button type="submit" className={closed ? 'success-button' : 'danger-button'}>{closed ? 'Mark as closed' : 'Mark as fell through'}</Button></div>
    </form>
  );
}
