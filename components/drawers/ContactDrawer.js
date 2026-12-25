import { useState } from 'react';
import { dealValue } from '@/lib/logic.js';
import { formatCurrency, shortDate } from '@/lib/format.js';
import { USERS } from '@/lib/demo-data.js';
import { Button } from '../ui.js';
import Drawer from './Drawer.js';

export default function ContactDrawer({ contact, deals, editable = false, onClose, onOpenDeal, onSave }) {
  const [editing, setEditing] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isHomeowner = contact.type === 'homeowner';
  const nameField = isHomeowner ? 'homeowner' : 'investor';
  const phoneField = isHomeowner ? 'homeownerPhone' : 'investorPhone';
  const emailField = isHomeowner ? 'homeownerEmail' : 'investorEmail';
  const related = deals.filter((deal) => deal[nameField] === contact.name);
  const phone = related.map((deal) => deal[phoneField]).find(Boolean);
  const email = related.map((deal) => deal[emailField]).find(Boolean);
  const lastContact = isHomeowner ? related.map((deal) => deal.lastHomeownerContact).filter(Boolean).sort().at(-1) : null;

  const startEdit = () => {
    setPhoneInput(phone || '');
    setEmailInput(email || '');
    setError('');
    setEditing(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!onSave || saving) return;
    setSaving(true);
    setError('');
    const result = await onSave({
      contactType: contact.type,
      name: contact.name,
      phone: phoneInput.trim(),
      email: emailInput.trim()
    });
    setSaving(false);
    if (result.ok) setEditing(false);
    else setError(result.error || 'Could not save contact info.');
  };

  return (
    <Drawer eyebrow={isHomeowner ? 'Homeowner' : 'Investor'} title={contact.name} onClose={onClose}>
      <section className="drawer-section contact-detail-section">
        <div className="contact-section-head">
          <h3>Contact info</h3>
          {editable && onSave && !editing && (
            <button type="button" className="text-link contact-edit-btn" onClick={startEdit}>Edit contact info</button>
          )}
        </div>
        {editing ? (
          <form className="action-panel contact-edit-form" onSubmit={submit}>
            <div className="form-grid">
              <label>Phone<input type="tel" value={phoneInput} onChange={(event) => setPhoneInput(event.target.value)} placeholder="Optional" /></label>
              <label>Email<input type="email" value={emailInput} onChange={(event) => setEmailInput(event.target.value)} placeholder="Optional" /></label>
            </div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="inline-actions">
              <button type="button" className="action-btn" onClick={() => { setEditing(false); setError(''); }}>Cancel</button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save contact'}</Button>
            </div>
          </form>
        ) : (
          <div className="contact-info-grid">
            <div><span>Phone</span>{phone ? <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a> : <b>Not added</b>}</div>
            <div><span>Email</span>{email ? <a href={`mailto:${email}`}>{email}</a> : <b>Not added</b>}</div>
            {isHomeowner && <div><span>Last homeowner contact</span><b>{lastContact ? shortDate(lastContact) : 'Not logged'}</b></div>}
          </div>
        )}
      </section>
      <section className="drawer-section contact-detail-section">
        <h3>Related deals{related.length > 0 && !isHomeowner && <>{' '}<span className="section-count">{related.length}</span></>}</h3>
        <div className="contact-related-list">
          {related.length ? related.map((deal) => (
            <button type="button" className="contact-related-deal" key={deal.id} onClick={() => onOpenDeal(deal.id)}>
              <span><strong>{deal.address || 'No address'}</strong><small>{deal.city}{deal.city && deal.state ? ', ' : ''}{deal.state} · {USERS.find((user) => user.id === deal.ownerId)?.name || 'Agent'}</small></span>
              <span><b>{formatCurrency(dealValue(deal))}</b><small>{deal.stage}</small></span>
            </button>
          )) : <div className="empty-state">No related deals.</div>}
        </div>
      </section>
    </Drawer>
  );
}
