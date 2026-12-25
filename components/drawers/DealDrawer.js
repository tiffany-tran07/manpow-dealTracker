import { useState } from 'react';
import { canEdit, canMove, dealStatus, dealValue, hasContactInfo, isLive, isOnHold, isWaiting, liveStages, missingContactInfo } from '@/lib/logic.js';
import { userByName } from '@/lib/demo-data.js';
import { formatCurrency, plural, shortDate } from '@/lib/format.js';
import { StatusPill } from '../ui.js';
import { DealHistory, NoteComposer } from '../DealHistory.js';
import { CloseForm, ContactForm, DetailsForm, HoldForm, NextStepForm, StageForm, WaitingForm } from './DealForms.js';
import Drawer from './Drawer.js';

// Deal detail: status, next step, people, workflow actions, history.
// `onSave(action, payload, toast)` calls the API and resolves to { ok, error }.
export default function DealDrawer({ deal, deals, userName, today, onClose, onSave, onOpenContact }) {
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState('');

  const live = isLive(deal);
  const onHold = isOnHold(deal, today);
  const waiting = live && isWaiting(deal);
  const canNote = canEdit(userName, deal, userByName(userName).id);
  const editable = canNote && deal.stage !== 'Closed';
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
    { key: 'details', label: 'Edit details', show: true, dot: missingContactInfo(deal) },
    { key: 'contact', label: 'Log contact', show: live },
    { key: 'stage', label: 'Move stage', show: moveTargets.length > 0 },
    { key: 'waiting', label: 'Waiting on them', show: live },
    { key: 'hold', label: 'Hold', show: live },
    { key: 'close', label: 'Close', show: live }
  ];

  return (
    <Drawer eyebrow={deal.stage} title={deal.homeowner} subtitle={`${deal.address}, ${deal.city}, ${deal.state} ${deal.zip}`} onClose={onClose}>
      <div className="drawer-status">
        <StatusPill label={status} tone={tone} />
        {waiting && deal.waitingCheckBack && <span className="subhead">Check back {shortDate(deal.waitingCheckBack)}</span>}
        {onHold && deal.holdReason && <span className="subhead">Hold reason: {deal.holdReason}</span>}
      </div>
      <div className="detail-value">{formatCurrency(dealValue(deal))}</div>

      <NoteComposer deal={deal} canNote={canNote} run={run} />

      <div className="drawer-section">
        <h3>Next step</h3>
        <NextStepForm deal={deal} editable={editable} readOnlyNote={readOnlyNote} run={run} />
      </div>

      <div className="drawer-section">
        <h3>People</h3>
        <PeopleBlock deal={deal} deals={deals} onOpenContact={onOpenContact} />
      </div>

      {editable && (
        <div className="drawer-section">
          <h3>Actions</h3>
          <>
            <div className="action-row">
              {actions.filter((action) => action.show).map((action) => (
                <button key={action.key} type="button" className={`action-btn ${panel === action.key ? 'active' : ''}`} onClick={() => togglePanel(action.key)}>
                  {action.label}
                  {action.dot && <span className="need-dot" role="img" aria-label="No phone or email" title="No phone or email" />}
                </button>
              ))}
            </div>
            {panel === 'details' && <DetailsForm deal={deal} run={run} setError={setError} />}
            {panel === 'contact' && <ContactForm run={run} />}
            {panel === 'stage' && <StageForm deal={deal} targets={moveTargets} run={run} setError={setError} />}
            {panel === 'waiting' && <WaitingForm deal={deal} waiting={waiting} today={today} run={run} />}
            {panel === 'hold' && <HoldForm deal={deal} onHold={onHold} today={today} run={run} />}
            {panel === 'close' && <CloseForm deal={deal} today={today} run={run} setError={setError} />}
            {error && <div className="form-error" role="alert">{error}</div>}
          </>
        </div>
      )}

      <div className="drawer-section">
        <div className="detail-grid">
          <div className="detail-stat"><span>Property</span><b>{deal.property_type}</b></div>
          <div className="detail-stat"><span>Size</span><b>{deal.beds} bd · {deal.baths} ba</b></div>
          <div className="detail-stat"><span>ARV</span><b>{formatCurrency(deal.arv_estimate)}</b></div>
        </div>
      </div>

      <DealHistory deal={deal} />
    </Drawer>
  );
}

function PersonLine({ label, name, phone, email, onOpen, children }) {
  const hasContact = hasContactInfo(phone, email);
  return (
    <div className="detail-person">
      <span>{label}</span>
      {name ? (
        <>
          <button type="button" className="contact-inline-link" onClick={onOpen}>{name}</button>
          {hasContact
            ? <small>{phone || email}</small>
            : <small className="contact-missing"><span className="need-dot" role="img" aria-label="No phone or email" />No phone or email</small>}
        </>
      ) : <span className="subhead">No investor yet</span>}
      {children}
    </div>
  );
}

function PeopleBlock({ deal, deals, onOpenContact }) {
  const otherDeals = deal.investor ? deals.filter((item) => item.id !== deal.id && item.investor === deal.investor).length : 0;
  return (
    <div className="people-block">
      <PersonLine
        label="Homeowner"
        name={deal.homeowner}
        phone={deal.homeownerPhone}
        email={deal.homeownerEmail}
        onOpen={() => onOpenContact('homeowner', deal.homeowner)}
      />
      <PersonLine
        label="Investor"
        name={deal.investor}
        phone={deal.investorPhone}
        email={deal.investorEmail}
        onOpen={() => onOpenContact('investor', deal.investor)}
      >
        {otherDeals > 0 && <small>Also on {otherDeals} other {plural(otherDeals, 'deal')}</small>}
      </PersonLine>
    </div>
  );
}
