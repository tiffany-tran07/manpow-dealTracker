import { useState } from 'react';
import { canEdit, canMove, dealStatus, dealValue, hasContactInfo, isLive, isOnHold, isWaiting, liveStages, missingContactInfo } from '@/lib/logic.js';
import { userByName } from '@/lib/demo-data.js';
import { formatCurrency, shortDate } from '@/lib/format.js';
import { StatusPill } from '../ui.js';
import { DealHistory, NoteComposer } from '../DealHistory.js';
import { CloseForm, DetailsForm, HoldForm, NextStepForm, StageForm } from './DealForms.js';
import Drawer from './Drawer.js';

// Deal detail: controls live beside the information or state they affect.
// `onSave(action, payload, toast)` calls the API and resolves to { ok, error }.
export default function DealDrawer({ deal, deals, userName, today, onClose, onSave, onOpenContact }) {
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState('');
  const [closeOutcome, setCloseOutcome] = useState('Closed');
  const [pendingDealState, setPendingDealState] = useState(null);

  const live = isLive(deal);
  const onHold = isOnHold(deal, today);
  const waiting = live && isWaiting(deal);
  const canNote = canEdit(userName, deal, userByName(userName).id);
  const editable = canNote && deal.stage !== 'Closed';
  const [status, tone] = dealStatus(deal, today);
  const stageChoices = deal.stage === 'Fell through'
    ? ['Fell through', 'New lead']
    : liveStages.filter((stage) => stage === deal.stage || canMove(deal.stage, stage));
  const readOnlyNote = deal.stage === 'Closed' ? 'This deal is closed.' : 'Priya has read-only access.';

  const togglePanel = (name) => { setPanel(panel === name ? null : name); setError(''); };

  const toggleWaiting = () => {
    setPanel('waiting');
    setError('');
    return waiting
      ? run('response-received', {}, 'Response received')
      : run('wait-for-response', { waitingCheckBack: null }, 'Waiting for response');
  };

  // Runs an action; on success closes the open panel, on failure shows the error.
  const run = async (action, payload, message, { keepPanel = false } = {}) => {
    const result = await onSave(action, payload, message);
    if (!result.ok) { setError(result.error); return false; }
    setPendingDealState(null);
    if (!keepPanel) setPanel(null);
    return true;
  };

  const panelError = (name) => panel === name && error && <div className="form-error" role="alert">{error}</div>;

  const dealState = onHold ? 'hold' : deal.stage === 'Closed' ? 'closed' : deal.stage === 'Fell through' ? 'fell-through' : 'active';
  const changeDealState = (event) => {
    const next = event.target.value;
    setError('');
    setPendingDealState(next === dealState ? null : next);
    if (next === 'active') {
      if (onHold) {
        setPanel('hold');
        run('remove-hold', {}, 'Deal resumed');
      } else {
        setPanel(null);
      }
      return;
    }
    if (next === 'hold') {
      setPanel('hold');
      return;
    }
    setCloseOutcome(next === 'closed' ? 'Closed' : 'Fell through');
    setPanel('close');
  };

  return (
    <Drawer eyebrow="Deal" title={deal.homeowner} subtitle={`${deal.address}, ${deal.city}, ${deal.state} ${deal.zip}`} onClose={onClose}>
      <div className="deal-stage-row">
        <div className="deal-stage-copy">
          <span>Stage</span>
          <strong>{deal.stage}</strong>
        </div>
        {editable && stageChoices.length > 1 && (
          <button type="button" className={`action-btn ${panel === 'stage' ? 'active' : ''}`} onClick={() => togglePanel('stage')}>
            {panel === 'stage' ? 'Cancel' : 'Change'}
          </button>
        )}
      </div>
      {panel === 'stage' && <StageForm key={deal.stage} deal={deal} targets={stageChoices} run={run} setError={setError} />}
      {panelError('stage')}

      <div className="drawer-status">
        <StatusPill label={status} tone={tone} />
      </div>
      <div className="detail-value">{formatCurrency(dealValue(deal))}</div>

      <div className="drawer-section">
        <h3>Next step</h3>
        <NextStepForm deal={deal} editable={editable} readOnlyNote={readOnlyNote} run={run} />
        {live && (
          <div className={`responsibility-row ${waiting ? 'is-waiting' : 'is-ours'}`}>
            <div>
              <span className="state-label">Next move</span>
              <strong>{waiting ? 'Waiting for response' : 'Prepare request'}</strong>
            </div>
            {editable && (
              <div className="responsibility-controls">
                <button
                  type="button"
                  className="waiting-switch"
                  role="switch"
                  aria-checked={waiting}
                  aria-label={waiting ? 'Mark response received' : 'Mark as waiting for response'}
                  onClick={toggleWaiting}
                >
                  <span className="waiting-switch-knob" />
                </button>
              </div>
            )}
          </div>
        )}
        {panelError('waiting')}
      </div>

      <div className="drawer-section">
        <h3>Note</h3>
        <NoteComposer deal={deal} canNote={canNote} run={run} />
      </div>

      <div className="drawer-section">
        <div className="drawer-section-head">
          <h3>People &amp; property</h3>
          {editable && (
            <button type="button" className={`text-link section-control ${panel === 'details' ? 'active' : ''}`} onClick={() => togglePanel('details')}>
              Edit details
              {missingContactInfo(deal) && <span className="need-dot" role="img" aria-label="No phone or email" title="No phone or email" />}
            </button>
          )}
        </div>
        <PeopleBlock deal={deal} onOpenContact={onOpenContact} />
        <div className="detail-grid">
          <div className="detail-stat"><span>Property</span><b>{deal.property_type}</b></div>
          <div className="detail-stat"><span>Size</span><b>{deal.beds} bd · {deal.baths} ba</b></div>
          <div className="detail-stat"><span>ARV</span><b>{formatCurrency(deal.arv_estimate)}</b></div>
        </div>
        {panel === 'details' && <DetailsForm deal={deal} deals={deals} run={run} setError={setError} />}
        {panelError('details')}
      </div>

      <div className="drawer-section">
        <h3>Deal status</h3>
        <div className="deal-status-field">
          <select aria-label="Deal status" value={pendingDealState || dealState} onChange={changeDealState} disabled={!editable || !live}>
            <option value="active">Active</option>
            <option value="hold">On hold</option>
            <option value="closed">Closed — successful</option>
            <option value="fell-through">Fell through</option>
          </select>
        </div>
        {onHold && (
          <div className="hold-status-detail">
            <div>
              <strong>On hold until {shortDate(deal.holdUntil)}</strong>
              {deal.holdReason && <small>{deal.holdReason}</small>}
            </div>
            {editable && <button type="button" className={`text-link section-control ${panel === 'hold' ? 'active' : ''}`} onClick={() => togglePanel('hold')}>Edit hold</button>}
          </div>
        )}
        {!live && (
          <div className="terminal-status-detail">
            <span className="state-label">Final outcome</span>
            <strong>{deal.stage}</strong>
          </div>
        )}
        {panel === 'hold' && <HoldForm deal={deal} onHold={onHold} today={today} run={run} />}
        {panelError('hold')}
        {panel === 'close' && <CloseForm key={closeOutcome} deal={deal} today={today} run={run} setError={setError} initialOutcome={closeOutcome} />}
        {panelError('close')}
      </div>

      <DealHistory deal={deal} />
    </Drawer>
  );
}

function PersonLine({ label, name, phone, email, onOpen }) {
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
    </div>
  );
}

function PeopleBlock({ deal, onOpenContact }) {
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
      />
    </div>
  );
}
