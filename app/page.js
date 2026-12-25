'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import properties from '../data/properties.json';
import DealLogic from '../logic.js';

const stages = ['New lead', 'Evaluating', 'Offer made', 'Negotiating', 'Under contract', 'Closed', 'Fell through'];
const liveStages = stages.slice(0, 5);
const staleLimits = { 'New lead': 2, Evaluating: 5, 'Offer made': 3, Negotiating: 3, 'Under contract': 7 };
const people = { Daniel: { id: 'daniel', initials: 'D', role: 'Agent' }, Ida: { id: 'ida', initials: 'I', role: 'Agent' }, Priya: { id: 'priya', initials: 'P', role: 'Manager' } };
const investorNames = ['Northstar Holdings', 'Cedar Street Capital', 'Juniper Partners', 'Westline Investments', 'Oak & Main LLC'];

const localDate = (date = new Date()) => { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0'); return `${y}-${m}-${d}`; };
const daysBetween = (a, b) => Math.floor((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000);
const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0);
const shortDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No date';
const valueOf = (deal) => Number(deal.offerAmount || deal.list_price || 0);
const isLive = (deal) => liveStages.includes(deal.stage);
const isOnHold = (deal, today) => Boolean(deal.holdUntil && deal.holdUntil >= today);
const isStale = (deal, today) => isLive(deal) && !isOnHold(deal, today) && daysBetween(deal.lastHomeownerContact || deal.createdAt, today) >= (staleLimits[deal.stage] || 999);
const isOverdue = (deal, today) => Boolean(deal.nextStepDate && deal.nextStepDate < today && isLive(deal));
const isClosingSoon = (deal, today) => Boolean(deal.closingDate && isLive(deal) && daysBetween(today, deal.closingDate) <= 7);
const isPastClosing = (deal, today) => Boolean(deal.closingDate && deal.closingDate < today && isLive(deal));
const isStuck = (deal, today) => isLive(deal) && (isStale(deal, today) || isOverdue(deal, today) || isPastClosing(deal, today));
const reasonsFor = (deal, today) => { if (!isLive(deal)) return []; const reasons = []; if (isClosingSoon(deal, today)) reasons.push({ key: 'closing', label: `Closing ${deal.closingDate < today ? 'past due' : `by ${shortDate(deal.closingDate)}`}`, tone: 'info' }); if (isOverdue(deal, today)) reasons.push({ key: 'overdue', label: 'Overdue next step', tone: 'alert' }); if (!deal.nextStepDate) reasons.push({ key: 'missing', label: 'Missing next step', tone: 'warn' }); else if (deal.nextStepDate === today) reasons.push({ key: 'due', label: 'Due today', tone: 'warn' }); if (isStale(deal, today)) reasons.push({ key: 'stale', label: 'Stale', tone: 'warn' }); return reasons; };
const statusFor = (deal, today) => { if (isOnHold(deal, today)) return [`On hold until ${shortDate(deal.holdUntil)}`, 'info']; if (isPastClosing(deal, today)) return ['Past closing date', 'alert']; if (isOverdue(deal, today)) return ['Overdue next step', 'alert']; if (isStale(deal, today)) return ['Stale', 'warn']; if (!deal.nextStepDate && isLive(deal)) return ['Missing next step', 'warn']; if (isClosingSoon(deal, today)) return [`Closing ${shortDate(deal.closingDate)}`, 'info']; return ['On track', 'ok']; };
const attentionRank = (deal, today) => { const keys = reasonsFor(deal, today).map((reason) => reason.key); if (keys.includes('closing')) return 0; if (keys.includes('overdue')) return 1; if (keys.includes('due') || keys.includes('missing')) return 2; if (keys.includes('stale')) return 3; return 4; };

async function apiRequest(path, role, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'content-type': 'application/json', 'x-demo-user': role, ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Request failed.');
  return payload;
}

const priorityOrder = (a, b, today) => attentionRank(a, today) - attentionRank(b, today) || String(a.nextStepDate || '9999').localeCompare(String(b.nextStepDate || '9999'));
const nextStepText = (deal) => deal.nextStep || (deal.nextStepDate ? 'Specify next action' : 'Set next step and date');

function OverviewItem({ deal, today, onOpen, quiet = false }) {
  const reason = reasonsFor(deal, today)[0];
  const action = nextStepText(deal);
  const date = reason?.key === 'closing' ? deal.closingDate : deal.nextStepDate;
  const reasonLabel = reason?.key === 'closing' ? (deal.closingDate < today ? 'Closing past due' : 'Closing soon') : reason?.label;
  const reasonTone = reason?.key === 'closing' && deal.closingDate < today ? 'alert' : reason?.tone;
  return <button className="overview-item" onClick={() => onOpen(deal.id)}>
    <span className="overview-action">{action}</span>
    <span className="overview-person">{deal.homeowner}<small>{deal.address}, {deal.city}</small></span>
    <span className="overview-urgency">{quiet ? <StatusPill label="On track" tone="ok" /> : <StatusPill label={reasonLabel} tone={reasonTone} />}{!quiet && <small>{date ? shortDate(date) : 'Date needed'}</small>}</span>
  </button>;
}

function CompactDealItem({ deal, today, onOpen, quiet = false }) {
  const date = quiet ? deal.nextStepDate : deal.closingDate;
  const status = quiet ? 'On track' : deal.closingDate < today ? 'Closing past due' : daysBetween(today, deal.closingDate) <= 7 ? 'Closing soon' : 'Closing scheduled';
  const tone = quiet ? 'ok' : deal.closingDate < today ? 'alert' : 'info';
  return <button className="compact-item" onClick={() => onOpen(deal.id)}>
    <span className="compact-copy"><strong>{nextStepText(deal)}</strong><span>{deal.homeowner}</span><small>{deal.address}, {deal.city}</small></span>
    <span className="compact-status"><StatusPill label={status} tone={tone} /><span className="compact-date">{date ? shortDate(date) : 'Date needed'}</span></span>
  </button>;
}

function OverviewView({ deals, today, onOpen, onSeeAll, onNewLead, editable }) {
  const priority = deals.filter((deal) => reasonsFor(deal, today).length).sort((a, b) => priorityOrder(a, b, today));
  const closings = deals.filter((deal) => isLive(deal) && deal.closingDate).sort((a, b) => a.closingDate.localeCompare(b.closingDate));
  const quiet = deals.filter((deal) => isLive(deal) && !reasonsFor(deal, today).length).sort((a, b) => String(a.nextStepDate || '9999').localeCompare(String(b.nextStepDate || '9999')));
  const overdue = priority.filter((deal) => isOverdue(deal, today)).length;
  const missing = priority.filter((deal) => !deal.nextStepDate).length;
  return <>
    <PageHead kicker={new Date(`${today}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} title="Overview" sub="What needs a decision or follow-up today.">{editable && <Button onClick={onNewLead}>＋ New lead</Button>}</PageHead>
    <section className="field-overview" aria-label="Deal flow overview"><div className="field-topline"><span>PORCHLIGHT / LIVE WORKSPACE</span><span className="field-live"><i /> FIELD VIEW</span></div><div className="field-center"><span className="field-pin field-pin-one">New leads <b>{deals.filter((deal) => deal.stage === 'New lead').length}</b></span><span className="field-pin field-pin-two">In progress <b>{deals.filter((deal) => ['Evaluating', 'Offer made', 'Negotiating'].includes(deal.stage)).length}</b></span><span className="field-pin field-pin-three">Closing <b>{closings.length}</b></span><span className="field-orbit" aria-hidden="true" /></div><div className="field-metrics"><div><b>{priority.length}</b><span>needs attention</span></div><div><b>{closings.length}</b><span>closing</span></div><div><b>{overdue}</b><span>overdue</span></div><div><b>{missing}</b><span>no next step</span></div></div></section>
    <section className="overview-section" aria-labelledby="priority-heading">
      <div className="section-head"><div><h2 id="priority-heading">Priority actions</h2><p className="section-caption">Closings first, then overdue, due or missing, and stale.</p></div><a className="text-link" href="#deals" onClick={(event) => { event.preventDefault(); onSeeAll(); }}>See all {priority.length} →</a></div>
      <div className="overview-list">{priority.length ? priority.slice(0, 5).map((deal) => <OverviewItem key={deal.id} deal={deal} today={today} onOpen={onOpen} />) : <div className="empty-state"><strong>Nothing urgent right now</strong>Upcoming work is in Deals.</div>}</div>
    </section>
    <div className="overview-lower">
      <section className="overview-section" aria-labelledby="closing-heading"><div className="section-head"><h2 id="closing-heading">Closings</h2><span className="section-count">{closings.length}</span></div><div className="overview-list compact-list">{closings.length ? closings.slice(0, 4).map((deal) => <CompactDealItem key={deal.id} deal={deal} today={today} onOpen={onOpen} />) : <div className="empty-state">No closings scheduled.</div>}</div></section>
      <section className="overview-section" aria-labelledby="quiet-heading"><div className="section-head"><h2 id="quiet-heading">Quiet deals</h2><span className="section-count">{quiet.length}</span></div><div className="overview-list compact-list">{quiet.length ? quiet.slice(0, 4).map((deal) => <CompactDealItem key={deal.id} deal={deal} today={today} onOpen={onOpen} quiet />) : <div className="empty-state">Every active deal has a flag.</div>}</div></section>
    </div>
  </>;
}

function DealsScreen({ deals, today, query, setQuery, mode, setMode, attentionOnly, setAttentionOnly, stage, setStage, onOpen, onNewLead, editable }) {
  const shown = attentionOnly ? deals.filter((deal) => reasonsFor(deal, today).length).sort((a, b) => priorityOrder(a, b, today)) : deals;
  return <>
    <div className="view-tabs" role="tablist" aria-label="Deals view"><button role="tab" aria-selected={mode === 'list'} className={mode === 'list' ? 'active' : ''} onClick={() => setMode('list')}>List</button><button role="tab" aria-selected={mode === 'pipeline'} className={mode === 'pipeline' ? 'active' : ''} onClick={() => setMode('pipeline')}>Pipeline</button></div>
    {mode === 'pipeline' ? <PipelineView deals={deals} today={today} query={query} setQuery={setQuery} stage={stage} setStage={setStage} onOpen={onOpen} onNewLead={onNewLead} editable={editable} /> : <><PageHead kicker="Deals" title={attentionOnly ? 'Needs attention' : 'All deals'} sub={`${shown.length} ${shown.length === 1 ? 'deal' : 'deals'}`}><div className="today-actions"><input className="search" aria-label="Search deals" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search deals" />{editable && <Button onClick={onNewLead}>＋ New lead</Button>}</div></PageHead><div className="filter-row"><button className={!attentionOnly ? 'filter-chip active' : 'filter-chip'} onClick={() => setAttentionOnly(false)}>All</button><button className={attentionOnly ? 'filter-chip active' : 'filter-chip'} onClick={() => setAttentionOnly(true)}>Needs attention</button></div><div className="queue-panel"><div className="attention-list">{shown.length ? shown.map((deal) => <DealRow key={deal.id} deal={deal} today={today} onOpen={onOpen} />) : <div className="empty-state">No matching deals.</div>}</div></div></>}
  </>;
}

function HomesView({ deals, onOpen }) {
  const [search, setSearch] = useState(''); const [type, setType] = useState('all'); const [city, setCity] = useState('all');
  const types = [...new Set(properties.map((home) => home.property_type))].sort(); const cities = [...new Set(properties.map((home) => home.city))].sort();
  const visible = properties.filter((home) => (type === 'all' || home.property_type === type) && (city === 'all' || home.city === city) && (!search || `${home.address} ${home.city} ${home.state} ${home.zip}`.toLowerCase().includes(search.toLowerCase())));
  return <><PageHead kicker="Homes" title="Properties" sub={`${visible.length} ${visible.length === 1 ? 'home' : 'homes'} · linked to your deals`} /><div className="home-filters"><input className="search" aria-label="Search homes" placeholder="Search address or city" value={search} onChange={(event) => setSearch(event.target.value)} /><label>Type<select value={type} onChange={(event) => setType(event.target.value)}><option value="all">All types</option>{types.map((item) => <option key={item}>{item}</option>)}</select></label><label>City<select value={city} onChange={(event) => setCity(event.target.value)}><option value="all">All cities</option>{cities.map((item) => <option key={item}>{item}</option>)}</select></label></div><div className="homes-list"><div className="homes-head"><span>Property</span><span>Type</span><span>List price</span><span>Linked deal</span></div>{visible.map((home) => { const linked = deals.find((deal) => deal.propertyId === home.id); return <div className="home-row" key={home.id}><div><strong>{home.address}</strong><small>{home.city}, {home.state} {home.zip}</small></div><span>{home.property_type} · {home.beds} bd</span><span>{money(home.list_price)}</span>{linked ? <button className="home-link" onClick={() => onOpen(linked.id)}>{linked.homeowner} · {linked.stage} →</button> : <span className="no-link">No visible deal</span>}</div>; })}{!visible.length && <div className="empty-state">No homes match those filters.</div>}</div></>;
}

function Button({ children, className = '', ...props }) { return <button className={`button ${className}`} {...props}>{children}</button>; }
function StatusPill({ label, tone }) { return <span className={`status-pill ${tone}`}>{label}</span>; }
function PageHead({ kicker, title, sub, children }) { return <div className="page-head"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1>{sub && <div className="subhead">{sub}</div>}</div>{children}</div>; }
function DealRow({ deal, today, onOpen }) { const reasons = reasonsFor(deal, today); return <button className="deal-row" onClick={() => onOpen(deal.id)}><div className="deal-main"><div className="deal-name">{deal.homeowner}</div><div className="deal-address">{deal.address}, {deal.city}</div></div><div className="deal-next"><strong>{nextStepText(deal)}</strong><span>{deal.nextStepDate ? shortDate(deal.nextStepDate) : 'Date needed'}</span></div><div className="deal-meta">{deal.stage}</div><div className="deal-meta deal-value">{money(valueOf(deal))}</div><div className="deal-flags">{reasons.map((reason) => <StatusPill key={reason.key} label={reason.label} tone={reason.tone} />)}</div></button>; }
function PipelineLandscape({ deals }) {
  const active = deals.filter(isLive);
  const total = active.reduce((sum, deal) => sum + valueOf(deal), 0);
  const byStage = liveStages.map((stage) => ({ stage, deals: active.filter((deal) => deal.stage === stage) }));
  const max = Math.max(1, ...byStage.map(({ deals: group }) => group.reduce((sum, deal) => sum + valueOf(deal), 0)));
  return <section className="landscape-panel pipeline-landscape" aria-label="Pipeline at a glance">
    <div className="landscape-topline"><span>PORCHLIGHT / PIPELINE MAP</span><span className="landscape-live"><i /> LIVE DEAL FLOW</span></div>
    <div className="landscape-intro"><div><span className="landscape-overline">VALUE IN MOTION</span><strong>{money(total)}</strong><p>Across {active.length} active {active.length === 1 ? 'deal' : 'deals'}</p></div><div className="landscape-index">01—05<span>ACTIVE STAGES</span></div></div>
    <div className="stage-terrain">{byStage.map(({ stage, deals: group }, index) => { const amount = group.reduce((sum, deal) => sum + valueOf(deal), 0); return <div className="terrain-stage" key={stage}><div className="terrain-meta"><span>0{index + 1} / {stage}</span><b>{group.length}</b></div><div className="terrain-track"><span style={{ width: `${amount ? Math.max(8, amount / max * 100) : 0}%` }} /></div><small>{money(amount)}</small></div>; })}</div>
  </section>;
}
function ContactLandscape({ homeowners, investors, tab, onTab }) {
  return <section className="landscape-panel contact-landscape" aria-label="Contact network at a glance">
    <div className="landscape-topline"><span>PORCHLIGHT / RELATIONSHIP MAP</span><span className="landscape-live"><i /> CONNECTED TO DEALS</span></div>
    <div className="contact-landscape-body"><div className="contact-landscape-copy"><span className="landscape-overline">THE PEOPLE BEHIND THE PIPELINE</span><strong>Every deal starts with a conversation.</strong><p>Move between homeowners and investors to see who is connected to your work.</p><div className="contact-landscape-actions"><button className={tab === 'homeowners' ? 'active' : ''} onClick={() => onTab('homeowners')}><b>{homeowners.length}</b><span>Homeowners ↗</span></button><button className={tab === 'investors' ? 'active' : ''} onClick={() => onTab('investors')}><b>{investors.length}</b><span>Investors ↗</span></button></div></div><div className="network-art" aria-hidden="true"><span className="network-ring ring-one" /><span className="network-ring ring-two" /><span className="network-center">PL</span><span className="network-node node-one">H</span><span className="network-node node-two">I</span><span className="network-node node-three">H</span><span className="network-node node-four">I</span></div></div>
  </section>;
}
function PipelineView({ deals, today, query, setQuery, stage, setStage, onOpen, onNewLead, editable }) { const active = deals.filter(isLive); return <><PageHead kicker="Deals" title="Pipeline" sub={`${active.length} live deals · ${money(active.reduce((sum, deal) => sum + valueOf(deal), 0))} in pipeline`}><div className="pipeline-actions"><input className="search" aria-label="Search deals" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search deals" /><label className="mobile-stage-label">Stage<select value={stage} onChange={(event) => setStage(event.target.value)}>{liveStages.map((item) => <option key={item}>{item}</option>)}</select></label>{editable && <Button onClick={onNewLead}>＋ New lead</Button>}</div></PageHead><PipelineLandscape deals={deals} /><div className="pipeline-grid">{liveStages.map((item) => { const cards = active.filter((deal) => deal.stage === item); return <section className={`pipeline-column ${item === stage ? 'mobile-visible' : ''}`} data-stage={item} key={item}><div className="column-head"><span className="column-title">{item}</span><span className="column-count">{cards.length} · {money(cards.reduce((sum, deal) => sum + valueOf(deal), 0))}</span></div><div className="pipeline-cards">{cards.length ? cards.map((deal) => <button className="pipeline-card" onClick={() => onOpen(deal.id)} key={deal.id}><div className="card-top"><strong>{deal.homeowner}</strong><span className="mini-avatar">{deal.homeowner[0]}</span></div><div className="card-small">{nextStepText(deal)} · {deal.nextStepDate ? shortDate(deal.nextStepDate) : 'Date needed'}</div><div className="card-price">{money(valueOf(deal))}</div><div className="card-flags">{reasonsFor(deal, today).slice(0, 2).map((reason) => <span className={`flag ${reason.tone}`} key={reason.key}>{reason.label}</span>)}</div></button>) : <div className="empty-state">No deals here</div>}</div></section>; })}</div><div className="pipeline-outcomes">{['Closed', 'Fell through'].map((item) => { const closed = deals.filter((deal) => deal.stage === item); return <section className="panel" key={item}><div className="section-head"><h2>{item}</h2><span className="deal-value">{money(closed.reduce((sum, deal) => sum + valueOf(deal), 0))}</span></div><div className="subhead">{closed.length} {item === 'Closed' ? 'completed' : 'ended'} deals</div></section>; })}</div></>; }
function ContactsView({ deals, tab, setTab, onNewLead, editable }) { const homeowners = [...new Map(deals.map((deal) => [deal.homeowner, { name: deal.homeowner, type: 'Homeowner', deals: deals.filter((item) => item.homeowner === deal.homeowner).length }])).values()]; const investors = [...new Map(deals.filter((deal) => deal.investor).map((deal) => [deal.investor, { name: deal.investor, type: 'Investor', deals: deals.filter((item) => item.investor === deal.investor).length }])).values()]; const contacts = tab === 'homeowners' ? homeowners : investors; return <><PageHead kicker="Contacts" title="People around the deals" sub="Linked contacts, kept close to the work.">{editable && <Button onClick={onNewLead}>＋ New lead</Button>}</PageHead><ContactLandscape homeowners={homeowners} investors={investors} tab={tab} onTab={setTab} /><div className="contact-tabs"><button className={tab === 'homeowners' ? 'active' : ''} onClick={() => setTab('homeowners')}>Homeowners <span>{homeowners.length}</span></button><button className={tab === 'investors' ? 'active' : ''} onClick={() => setTab('investors')}>Investors <span>{investors.length}</span></button></div><section className="panel contacts-table"><div className="contact-table-head"><span>Name</span><span>Type</span><span>Linked deals</span></div><div className="contacts-scroll">{contacts.map((contact, index) => <div className="contact-table-row" key={`${contact.type}-${contact.name}-${index}`}><div className="contact-left"><span className="mini-avatar">{contact.name[0]}</span><strong>{contact.name}</strong></div><span className="contact-type">{contact.type}</span><span className="contact-deals">{contact.deals}</span></div>)}</div></section></>; }
function ManagerView({ deals, today, onOpen }) {
  const active = deals.filter(isLive);
  const stuck = active.filter((deal) => isStuck(deal, today));
  const overdue = active.filter((deal) => isOverdue(deal, today));
  const byStage = Object.fromEntries(liveStages.map((stage) => [stage, active.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + valueOf(deal), 0)]));
  const max = Math.max(...Object.values(byStage), 1);
  const total = active.reduce((sum, deal) => sum + valueOf(deal), 0);
  return <div className="manager-dashboard">
    <PageHead kicker="Manager view" title="Pipeline overview" sub="The team, the risks, and the value in motion." />
    <section className="landscape-panel manager-landscape" aria-label="Team outlook at a glance">
      <div className="landscape-topline"><span>PORCHLIGHT / TEAM OUTLOOK</span><span className="landscape-live"><i /> LIVE WORKSPACE</span></div>
      <div className="manager-landscape-main"><div><span className="landscape-overline">VALUE UNDER YOUR WING</span><strong>{money(total)}</strong><p>Across {active.length} live deals and 2 agents</p></div><span className="manager-landscape-mark" aria-hidden="true">PL<span>FIELD NOTES / 01</span></span></div>
      <div className="manager-kpis"><div><b>{active.length}</b><span>live deals</span></div><div><b>{stuck.length}</b><span>need intervention</span></div><div><b>{overdue.length}</b><span>overdue next steps</span></div><div><b>{deals.filter((deal) => deal.stage === 'Closed').length}</b><span>closed deals</span></div></div>
    </section>
    <section className="panel manager-value"><div className="section-head"><div><span className="section-kicker">THE DEAL LANDSCAPE</span><h2>Value by stage</h2></div><span className="subhead">Offer amount, else list price</span></div><div className="manager-stage-list">{liveStages.map((stage, index) => <div className="bar-row" key={stage}><span><em>0{index + 1}</em>{stage}</span><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.round((byStage[stage] / max) * 100)}%` }} /></div><span className="bar-value">{money(byStage[stage])}</span></div>)}</div></section>
    <div className="manager-first-grid"><section className="panel"><div className="section-head"><div><span className="section-kicker">TEAM PULSE</span><h2>Agents under your wing</h2></div><span className="section-count">2 agents</span></div><div className="agent-list">{['Daniel', 'Ida'].map((name) => { const owned = deals.filter((deal) => deal.ownerId === people[name].id); const agentOverdue = owned.filter((deal) => isOverdue(deal, today)).length; const blocked = owned.filter((deal) => isStuck(deal, today)).length; return <div className="agent-row" key={name}><div className="contact-left"><span className="mini-avatar">{people[name].initials}</span><div><strong>{name}</strong><div className="contact-type">{owned.filter(isLive).length} live deals</div></div></div><div className="agent-stats"><span>{blocked} stuck</span><span>{agentOverdue} overdue</span><StatusPill label={agentOverdue || blocked ? 'Needs attention' : 'On track'} tone={agentOverdue || blocked ? 'warn' : 'ok'} /></div></div>; })}</div></section><section className="panel"><div className="section-head"><div><span className="section-kicker">FOLLOW THROUGH</span><h2>Stuck deals</h2></div><span className="section-count">{stuck.length} to review</span></div><div className="stuck-list">{stuck.length ? stuck.slice(0, 8).map((deal) => <button className="stuck-item" key={deal.id} onClick={() => onOpen(deal.id)}><span><strong>{deal.homeowner}</strong><br /><span className="subhead">{deal.stage} · {reasonsFor(deal, today).map((r) => r.label).join(', ')}</span></span><span className="manager-open-link">Open ↗</span></button>) : <div className="empty-state">No stuck deals.</div>}</div></section></div>
  </div>;
}

function AgentsView({ deals, today, onOpen }) {
  const [agent, setAgent] = useState('Daniel');
  const agents = ['Daniel', 'Ida'];
  const owned = deals.filter((deal) => deal.ownerId === people[agent].id);
  const active = owned.filter(isLive);
  return <div className="agents-page">
    <PageHead kicker="Manager workspace" title="Agents" sub="See each agent's workload and the deals that need follow-through." />
    <section className="landscape-panel agents-landscape" aria-label="Team at a glance"><div className="landscape-topline"><span>PORCHLIGHT / THE PEOPLE BEHIND THE DEALS</span><span className="landscape-live"><i /> TEAM VIEW</span></div><div className="agents-landscape-copy"><span className="landscape-overline">TEAM ROSTER</span><strong>{agents.length} agents. One clear view of their work.</strong><p>Select an agent to review active deals and open any deal for detail.</p></div></section>
    <div className="agent-selector" role="tablist" aria-label="Agents">{agents.map((name) => { const group = deals.filter((deal) => deal.ownerId === people[name].id); const live = group.filter(isLive); const flagged = live.filter((deal) => isStuck(deal, today)); return <button className={`agent-select-card ${agent === name ? 'active' : ''}`} role="tab" aria-selected={agent === name} key={name} onClick={() => setAgent(name)}><span className="agent-select-top"><span className="agent-select-avatar">{people[name].initials}</span><span><strong>{name}</strong><small>Agent</small></span><span className="agent-select-arrow">↗</span></span><span className="agent-select-metrics"><span><b>{live.length}</b> live deals</span><span><b>{flagged.length}</b> need attention</span></span></button>; })}</div>
    <section className="panel agent-deals-panel"><div className="section-head"><div><span className="section-kicker">{agent.toUpperCase()} / ACTIVE WORK</span><h2>Live deals</h2></div><span className="section-count">{active.length} deals · {money(active.reduce((sum, deal) => sum + valueOf(deal), 0))}</span></div><div className="attention-list">{active.length ? active.map((deal) => <DealRow key={deal.id} deal={deal} today={today} onOpen={onOpen} />) : <div className="empty-state"><strong>No live deals assigned</strong>New assignments will appear here.</div>}</div></section>
  </div>;
}

function DealDrawer({ deal, deals, role, today, onClose, onSave }) {
  const [nextStep, setNextStep] = useState(deal.nextStep || '');
  const [nextStepDate, setNextStepDate] = useState(deal.nextStepDate || '');
  const [panel, setPanel] = useState(null);
  const [contactNote, setContactNote] = useState('');
  const [stageTarget, setStageTarget] = useState('');
  const [stageReason, setStageReason] = useState('');
  const [outcome, setOutcome] = useState('Closed');
  const [closeDate, setCloseDate] = useState(deal.closingDate || today);
  const [closeReason, setCloseReason] = useState('');
  const [holdDate, setHoldDate] = useState(deal.holdUntil || '');
  const [holdReason, setHoldReason] = useState(deal.holdReason || '');
  const [details, setDetails] = useState({ homeowner: deal.homeowner || '', investor: deal.investor || '', address: deal.address || '', city: deal.city || '', state: deal.state || '', zip: deal.zip || '', property_type: deal.property_type || '', beds: deal.beds ?? '', baths: deal.baths ?? '', sqft: deal.sqft ?? '', list_price: deal.list_price ?? '', arv_estimate: deal.arv_estimate ?? '', offerAmount: deal.offerAmount ?? '', closingDate: deal.closingDate || '' });
  const [error, setError] = useState('');
  const live = isLive(deal);
  const onHold = isOnHold(deal, today);
  const editable = role !== 'Priya' && deal.ownerId === people[role].id && deal.stage !== 'Closed';
  const [status, tone] = statusFor(deal, today);
  const investorOtherCount = deal.investor ? deals.filter((item) => item.id !== deal.id && item.investor === deal.investor).length : 0;
  const moveTargets = stages.filter((item) => liveStages.includes(item) && DealLogic.canMove(deal.stage, item));
  const readOnlyNote = deal.stage === 'Closed' ? 'This deal is closed.' : 'Priya has read-only access.';
  const openPanel = (name) => { setPanel(panel === name ? null : name); setError(''); };
  const submitNextStep = async (event) => { event.preventDefault(); const result = await onSave('next-step', { nextStep: nextStep.trim(), nextStepDate: nextStepDate || null }, 'Next step saved'); if (!result.ok) setError(result.error); };
  const logContact = async (event) => { event.preventDefault(); const result = await onSave('log-contact', { note: contactNote.trim() }, 'Contact logged'); if (!result.ok) return setError(result.error); setContactNote(''); setPanel(null); };
  const moveStage = async (event) => { event.preventDefault(); if (!stageTarget) return setError('Choose a stage.'); const result = await onSave('move-stage', { stage: stageTarget, reason: stageReason.trim() }, `Moved to ${stageTarget}`); if (!result.ok) return setError(result.error); setStageTarget(''); setStageReason(''); setPanel(null); };
  const putOnHold = async (event) => { event.preventDefault(); const result = await onSave('hold', { holdUntil: holdDate, reason: holdReason.trim() }, 'Deal put on hold'); if (!result.ok) return setError(result.error); setPanel(null); };
  const removeHold = async () => { const result = await onSave('remove-hold', {}, 'Hold removed'); if (!result.ok) return setError(result.error); setHoldDate(''); setHoldReason(''); setPanel(null); };
  const setDetail = (key, value) => { setDetails((current) => ({ ...current, [key]: value })); setError(''); };
  const saveDetails = async (event) => { event.preventDefault(); if (!details.homeowner.trim()) return setError('Add a homeowner name.'); const result = await onSave('details', { homeowner: details.homeowner.trim(), investor: details.investor || null, address: details.address.trim() || 'Address not added', city: details.city.trim(), state: details.state.trim(), zip: details.zip.trim(), property_type: details.property_type.trim() || 'Unknown', beds: Number(details.beds) || 0, baths: Number(details.baths) || 0, sqft: Number(details.sqft) || 0, list_price: Number(details.list_price) || 0, arv_estimate: Number(details.arv_estimate) || 0, offerAmount: details.offerAmount === '' ? null : Number(details.offerAmount) || 0, closingDate: details.closingDate || null }, 'Lead details saved'); if (!result.ok) return setError(result.error); setPanel(null); };
  const closeDeal = async (event) => { event.preventDefault(); const result = outcome === 'Closed' ? await onSave('close', { outcome, closingDate: closeDate }, 'Deal closed') : await onSave('close', { outcome, reason: closeReason.trim() }, 'Deal marked fell through'); if (!result.ok) return setError(result.error); setPanel(null); };
  return <div className="modal-backdrop" onClick={onClose}>
    <aside className="drawer" onClick={(event) => event.stopPropagation()}>
      <div className="drawer-head"><div><div className="eyebrow">{deal.stage}</div><h2>{deal.homeowner}</h2><div className="detail-address">{deal.address}, {deal.city}, {deal.state} {deal.zip}</div></div><button className="close-btn" onClick={onClose}>×</button></div>
      <div className="drawer-status"><StatusPill label={status} tone={tone} />{onHold && deal.holdReason && <span className="subhead">Hold reason: {deal.holdReason}</span>}</div>
      <div className="detail-value">{money(valueOf(deal))}</div>
      <div className="drawer-section">
        <h3>Next step</h3>
        <form onSubmit={submitNextStep}>
          <div className="form-grid">
            <label>Action<input value={nextStep} onChange={(event) => setNextStep(event.target.value)} disabled={!editable} /></label>
            <label>Date<input type="date" value={nextStepDate} onChange={(event) => setNextStepDate(event.target.value)} disabled={!editable} /></label>
          </div>
          {editable ? <div className="form-actions"><Button type="submit">Save next step</Button></div> : <div className="subhead">{readOnlyNote}</div>}
        </form>
      </div>
      <div className="drawer-section">
        <h3>People</h3>
        <div className="people-block">
          <div className="detail-person"><span>Homeowner</span><b>{deal.homeowner}</b></div>
          <div className="detail-person"><span>Investor</span>{deal.investor ? <b>{deal.investor}</b> : <span className="subhead">Looking for investor</span>}{deal.investor && investorOtherCount > 0 && <small>Also on {investorOtherCount} other {investorOtherCount === 1 ? 'deal' : 'deals'}</small>}</div>
        </div>
      </div>
      <div className="drawer-section">
        <h3>Actions</h3>
        {!editable ? <div className="subhead">{readOnlyNote}</div> : <>
          <div className="action-row">
            <button type="button" className={`action-btn ${panel === 'details' ? 'active' : ''}`} onClick={() => openPanel('details')}>Edit details</button>
            {live && <button type="button" className={`action-btn ${panel === 'contact' ? 'active' : ''}`} onClick={() => openPanel('contact')}>Log contact</button>}
            {moveTargets.length > 0 && <button type="button" className={`action-btn ${panel === 'stage' ? 'active' : ''}`} onClick={() => openPanel('stage')}>Move stage</button>}
            {live && <button type="button" className={`action-btn ${panel === 'hold' ? 'active' : ''}`} onClick={() => openPanel('hold')}>Hold</button>}
            {live && <button type="button" className={`action-btn ${panel === 'close' ? 'active' : ''}`} onClick={() => openPanel('close')}>Close</button>}
          </div>
          {panel === 'details' && <form className="action-panel" onSubmit={saveDetails}>
            <div className="form-grid details-grid">
              <label>Homeowner name<input value={details.homeowner} onChange={(event) => setDetail('homeowner', event.target.value)} required /></label>
              <label>Investor<select value={details.investor} onChange={(event) => setDetail('investor', event.target.value)}><option value="">Looking for investor</option>{[...new Set([...investorNames, ...(deal.investor ? [deal.investor] : []), ...(details.investor ? [details.investor] : [])])].map((name) => <option key={name}>{name}</option>)}</select></label>
              <label>Address<input value={details.address} onChange={(event) => setDetail('address', event.target.value)} /></label>
              <label>City<input value={details.city} onChange={(event) => setDetail('city', event.target.value)} /></label>
              <label>State<input value={details.state} onChange={(event) => setDetail('state', event.target.value)} /></label>
              <label>Zip<input value={details.zip} onChange={(event) => setDetail('zip', event.target.value)} /></label>
              <label>Property type<input value={details.property_type} onChange={(event) => setDetail('property_type', event.target.value)} /></label>
              <label>Beds<input type="number" min="0" step="1" value={details.beds} onChange={(event) => setDetail('beds', event.target.value)} /></label>
              <label>Baths<input type="number" min="0" step="0.5" value={details.baths} onChange={(event) => setDetail('baths', event.target.value)} /></label>
              <label>Sq ft<input type="number" min="0" step="1" value={details.sqft} onChange={(event) => setDetail('sqft', event.target.value)} /></label>
              <label>List price<input type="number" min="0" step="any" value={details.list_price} onChange={(event) => setDetail('list_price', event.target.value)} /></label>
              <label>Offer amount<input type="number" min="0" step="any" value={details.offerAmount} placeholder="No offer yet" onChange={(event) => setDetail('offerAmount', event.target.value)} /></label>
              <label>ARV<input type="number" min="0" step="any" value={details.arv_estimate} onChange={(event) => setDetail('arv_estimate', event.target.value)} /></label>
              <label>Closing date<input type="date" value={details.closingDate} onChange={(event) => setDetail('closingDate', event.target.value)} /></label>
            </div>
            <div className="inline-actions"><Button type="submit">Save details</Button></div>
          </form>}
          {panel === 'contact' && <form className="action-panel" onSubmit={logContact}>
            <label>Contact note<textarea value={contactNote} onChange={(event) => setContactNote(event.target.value)} placeholder="What did you discuss with the homeowner?" /></label>
            <div className="subhead">This sets last homeowner contact to today and resets the stale clock.</div>
            <div className="inline-actions"><Button type="submit">Log contact</Button></div>
          </form>}
          {panel === 'stage' && <form className="action-panel" onSubmit={moveStage}>
            <label>Move to<select value={stageTarget} onChange={(event) => { setStageTarget(event.target.value); setError(''); }}><option value="">Choose a stage</option>{moveTargets.map((item) => <option key={item}>{item}</option>)}</select></label>
            {!deal.nextStepDate && <div className="subhead">Add and save a next-step date before moving this deal.</div>}
            {stageTarget && DealLogic.moveNeedsReason(deal.stage, stageTarget) && <label>Reason (required)<textarea value={stageReason} onChange={(event) => setStageReason(event.target.value)} placeholder="Why is this deal moving back?" /></label>}
            <div className="inline-actions"><Button type="submit">Move to {stageTarget || 'stage'}</Button></div>
          </form>}
          {panel === 'hold' && <form className="action-panel" onSubmit={putOnHold}>
            {onHold && <div className="hold-current"><span>On hold until {shortDate(deal.holdUntil)}{deal.holdReason ? ` — ${deal.holdReason}` : ''}</span><button type="button" className="action-btn" onClick={removeHold}>Remove hold</button></div>}
            <div className="form-grid">
              <label>Hold until<input type="date" value={holdDate} min={today} onChange={(event) => setHoldDate(event.target.value)} /></label>
              <label>Reason<input value={holdReason} onChange={(event) => setHoldReason(event.target.value)} placeholder="Optional" /></label>
            </div>
            <div className="inline-actions"><Button type="submit">Put on hold</Button></div>
          </form>}
          {panel === 'close' && <form className="action-panel" onSubmit={closeDeal}>
            <div className="form-grid">
              <label>Outcome<select value={outcome} onChange={(event) => { setOutcome(event.target.value); setError(''); }}><option value="Closed">Closed</option><option value="Fell through">Fell through</option></select></label>
              {outcome === 'Closed' ? <label>Closing date<input type="date" value={closeDate} onChange={(event) => setCloseDate(event.target.value)} /></label> : <label>Reason (required)<textarea value={closeReason} onChange={(event) => setCloseReason(event.target.value)} placeholder="Why did this deal fall through?" /></label>}
            </div>
            <div className="inline-actions"><Button type="submit">{outcome === 'Closed' ? 'Close deal' : 'Mark as fell through'}</Button></div>
          </form>}
          {error && <div className="form-error" role="alert">{error}</div>}
        </>}
      </div>
      <div className="drawer-section">
        <div className="detail-grid">
          <div className="detail-stat"><span>Property</span><b>{deal.property_type}</b></div>
          <div className="detail-stat"><span>Size</span><b>{deal.beds} bd · {deal.baths} ba</b></div>
          <div className="detail-stat"><span>ARV</span><b>{money(deal.arv_estimate)}</b></div>
        </div>
      </div>
      <div className="drawer-section">
        <h3>Deal history</h3>
        <div className="timeline">{[...(deal.notes || [])].reverse().map((note) => <div className="timeline-item" key={note.id}><span className="timeline-dot" /><div className="timeline-copy"><strong>{note.body}</strong><span>{note.author} · {note.type} · {note.createdAt.slice(0, 10)}</span></div></div>)}</div>
      </div>
    </aside>
  </div>;
}

export default function Page() { const pageRef = useRef(null); const today = useMemo(() => localDate(), []); const [role, setRole] = useState('Daniel'); const [view, setView] = useState('overview'); const [deals, setDeals] = useState([]); const [query, setQuery] = useState(''); const [selected, setSelected] = useState(null); const [toast, setToast] = useState(''); const [newLead, setNewLead] = useState(false); const [pipelineStage, setPipelineStage] = useState('New lead'); const [dealsMode, setDealsMode] = useState('list'); const [attentionOnly, setAttentionOnly] = useState(false); const [contactTab, setContactTab] = useState('homeowners'); useEffect(() => { let cancelled = false; setSelected(null); setDeals([]); apiRequest('/api/deals', role).then((data) => { if (!cancelled) setDeals(data.deals); }).catch((error) => { if (!cancelled) setToast(error.message); }); return () => { cancelled = true; }; }, [role, today]); useEffect(() => { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !pageRef.current) return; const targets = pageRef.current.querySelectorAll('.page-head, .landscape-panel, .field-overview, .overview-section'); if (!targets.length) return; const intro = animate(targets, { opacity: [0, 1], translateY: [10, 0], delay: stagger(55), duration: 410, ease: 'out(3)' }); return () => intro.revert(); }, [view, dealsMode, contactTab, role]); useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3000); return () => clearTimeout(timer); }, [toast]);  const visibleDeals = useMemo(() => deals.filter((deal) => role === 'Priya' || deal.ownerId === people[role].id).filter((deal) => !query || `${deal.homeowner} ${deal.address} ${deal.city} ${deal.stage}`.toLowerCase().includes(query.toLowerCase())), [deals, role, query]); const saveDeal = async (action, payload, message) => { try { const data = await apiRequest(`/api/deals/${selected}`, role, { method: 'PATCH', body: JSON.stringify({ action, ...payload }) }); setDeals((current) => current.map((deal) => deal.id === selected ? data.deal : deal)); setToast(message); return { ok: true }; } catch (error) { return { ok: false, error: error.message }; } }; const createLead = async (event) => { event.preventDefault(); if (role === 'Priya') return; const data = new FormData(event.currentTarget); try { const payload = await apiRequest('/api/deals', role, { method: 'POST', body: JSON.stringify({ homeowner: data.get('homeowner'), address: data.get('address'), city: data.get('city'), state: data.get('state'), investor: data.get('investor') || null, nextStepDate: data.get('nextStepDate') || null }) }); setDeals((current) => [payload.deal, ...current]); setNewLead(false); setToast('New lead created'); } catch (error) { setToast(error.message); } }; const navItems = role === 'Priya' ? ['overview', 'agents', 'homes', 'contacts'] : ['overview', 'deals', 'homes', 'contacts']; const editable = role !== 'Priya'; const allVisibleDeals = deals.filter((deal) => role === 'Priya' || deal.ownerId === people[role].id); const openNewLead = () => { if (editable) setNewLead(true); }; let content = view === 'overview' ? (role === 'Priya' ? <ManagerView deals={allVisibleDeals} today={today} onOpen={setSelected} /> : <OverviewView deals={allVisibleDeals} today={today} onOpen={setSelected} onSeeAll={() => { setView('deals'); setDealsMode('list'); setAttentionOnly(true); setQuery(''); }} onNewLead={openNewLead} editable={editable} />) : view === 'agents' && role === 'Priya' ? <AgentsView deals={allVisibleDeals} today={today} onOpen={setSelected} /> : view === 'deals' ? <DealsScreen deals={visibleDeals} today={today} query={query} setQuery={setQuery} mode={dealsMode} setMode={setDealsMode} attentionOnly={attentionOnly} setAttentionOnly={setAttentionOnly} stage={pipelineStage} setStage={setPipelineStage} onOpen={setSelected} onNewLead={openNewLead} editable={editable} /> : view === 'homes' ? <HomesView deals={allVisibleDeals} onOpen={setSelected} /> : <ContactsView deals={allVisibleDeals} tab={contactTab} setTab={setContactTab} onNewLead={openNewLead} editable={editable} />; return <div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-mark">◐</span><span>porchlight</span></div><div className="workspace-label">WORKSPACE</div><nav className="nav-list">{navItems.map((item) => <button className={`nav-item ${view === item ? 'active' : ''}`} key={item} onClick={() => { setView(item); setQuery(''); if (item === 'deals') setAttentionOnly(false); }}><span>{item === 'overview' ? '◷' : item === 'deals' ? '▥' : item === 'agents' ? '◉' : item === 'homes' ? '⌂' : '◎'}</span>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav><div className="sidebar-bottom"><div className="workspace-label">DEMO ACCOUNT</div><div className="user-switcher"><span className="avatar">{people[role].initials}</span><select value={role} onChange={(event) => { setRole(event.target.value); setView('overview'); setQuery(''); }}>{Object.keys(people).map((name) => <option key={name} value={name}>{name} — {people[name].role}</option>)}</select></div><div className="role-note">{role === 'Priya' ? 'Read-only manager view across every deal.' : 'You see and edit your own deals.'}</div></div></aside><main className="main-content"><header className="topbar"><div className="mobile-brand"><span className="brand-mark">◐</span> porchlight</div><div className="topbar-actions"><select className="mobile-role-select" aria-label="Choose demo account" value={role} onChange={(event) => { setRole(event.target.value); setView('overview'); setQuery(''); }}>{Object.keys(people).map((name) => <option key={name} value={name}>{name}</option>)}</select></div></header><section className="page" ref={pageRef}>{content}</section></main>{selected && <DealDrawer deal={deals.find((deal) => deal.id === selected)} deals={allVisibleDeals} role={role} today={today} onClose={() => setSelected(null)} onSave={saveDeal} />}{newLead && editable && <div className="modal-backdrop" onClick={() => setNewLead(false)}><aside className="drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-head"><div><div className="eyebrow">New lead</div><h2>Add a deal</h2><div className="detail-address">Start with just a homeowner name or address. Add the rest later.</div></div><button className="close-btn" onClick={() => setNewLead(false)}>×</button></div><form onSubmit={createLead}><div className="form-grid"><label>Homeowner name<input name="homeowner" required placeholder="Alex Morgan" /></label><label>Address<input name="address" placeholder="123 Main St" /></label><label>City<input name="city" placeholder="Dallas" /></label><label>State<input name="state" defaultValue="TX" /></label><label>Next step date<input name="nextStepDate" type="date" /></label><label>Investor<select name="investor"><option value="">Looking for investor</option>{investorNames.map((name) => <option key={name}>{name}</option>)}</select></label></div><div className="form-actions"><Button type="submit">Create lead</Button></div></form></aside></div>}{toast && <div className="toast">{toast}</div>}</div>; }
