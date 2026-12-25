import { NewLeadButton, PageHead, Topline } from '../ui.js';

// Unique contacts by name, with how many deals each appears on.
function contactsFrom(deals, field, type) {
  const counts = new Map();
  for (const deal of deals) {
    const name = deal[field];
    if (name) counts.set(name, (counts.get(name) || 0) + 1);
  }
  return [...counts].map(([name, count]) => ({ name, type, deals: count }));
}

export default function ContactsView({ deals, tab, setTab, onNewLead, editable }) {
  const homeowners = contactsFrom(deals, 'homeowner', 'Homeowner');
  const investors = contactsFrom(deals, 'investor', 'Investor');
  const contacts = tab === 'homeowners' ? homeowners : investors;
  return (
    <>
      <PageHead kicker="Contacts" title="People around the deals" sub="Linked contacts, kept close to the work.">
        <NewLeadButton editable={editable} onClick={onNewLead} />
      </PageHead>
      <ContactLandscape homeowners={homeowners} investors={investors} tab={tab} onTab={setTab} />
      <div className="contact-tabs">
        <button className={tab === 'homeowners' ? 'active' : ''} onClick={() => setTab('homeowners')}>Homeowners <span>{homeowners.length}</span></button>
        <button className={tab === 'investors' ? 'active' : ''} onClick={() => setTab('investors')}>Investors <span>{investors.length}</span></button>
      </div>
      <section className="panel contacts-table">
        <div className="contact-table-head"><span>Name</span><span>Type</span><span>Linked deals</span></div>
        <div className="contacts-scroll">
          {contacts.map((contact) => (
            <div className="contact-table-row" key={`${contact.type}-${contact.name}`}>
              <div className="contact-left"><span className="mini-avatar">{contact.name[0]}</span><strong>{contact.name}</strong></div>
              <span className="contact-type">{contact.type}</span>
              <span className="contact-deals">{contact.deals}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function ContactLandscape({ homeowners, investors, tab, onTab }) {
  return (
    <section className="landscape-panel contact-landscape" aria-label="Contact network at a glance">
      <Topline label="PORCHLIGHT / RELATIONSHIP MAP" live="CONNECTED TO DEALS" />
      <div className="contact-landscape-body">
        <div className="contact-landscape-copy">
          <span className="landscape-overline">THE PEOPLE BEHIND THE PIPELINE</span>
          <strong>Every deal starts with a conversation.</strong>
          <p>Move between homeowners and investors to see who is connected to your work.</p>
          <div className="contact-landscape-actions">
            <button className={tab === 'homeowners' ? 'active' : ''} onClick={() => onTab('homeowners')}><b>{homeowners.length}</b><span>Homeowners ↗</span></button>
            <button className={tab === 'investors' ? 'active' : ''} onClick={() => onTab('investors')}><b>{investors.length}</b><span>Investors ↗</span></button>
          </div>
        </div>
        <div className="network-art" aria-hidden="true">
          <span className="network-ring ring-one" />
          <span className="network-ring ring-two" />
          <span className="network-center">PL</span>
          <span className="network-node node-one">H</span>
          <span className="network-node node-two">I</span>
          <span className="network-node node-three">H</span>
          <span className="network-node node-four">I</span>
        </div>
      </div>
    </section>
  );
}
