import { dealValue } from '@/lib/logic.js';
import { formatCurrency, shortDate } from '@/lib/format.js';
import { USERS } from '@/lib/demo-data.js';
import Drawer from './Drawer.js';

export default function ContactDrawer({ contact, deals, onClose, onOpenDeal }) {
  const isHomeowner = contact.type === 'homeowner';
  const nameField = isHomeowner ? 'homeowner' : 'investor';
  const phoneField = isHomeowner ? 'homeownerPhone' : 'investorPhone';
  const emailField = isHomeowner ? 'homeownerEmail' : 'investorEmail';
  const related = deals.filter((deal) => deal[nameField] === contact.name);
  const phone = related.map((deal) => deal[phoneField]).find(Boolean);
  const email = related.map((deal) => deal[emailField]).find(Boolean);
  const lastContact = isHomeowner ? related.map((deal) => deal.lastHomeownerContact).filter(Boolean).sort().at(-1) : null;

  return (
    <Drawer eyebrow={isHomeowner ? 'Homeowner' : 'Investor'} title={contact.name} onClose={onClose}>
      <section className="drawer-section contact-detail-section">
        <h3>Contact info</h3>
        <div className="contact-info-grid">
          <div><span>Phone</span>{phone ? <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a> : <b>Not added</b>}</div>
          <div><span>Email</span>{email ? <a href={`mailto:${email}`}>{email}</a> : <b>Not added</b>}</div>
          {isHomeowner && <div><span>Last homeowner contact</span><b>{lastContact ? shortDate(lastContact) : 'Not logged'}</b></div>}
        </div>
      </section>
      <section className="drawer-section contact-detail-section">
        <h3>Related deals</h3>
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
