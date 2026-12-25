'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '@/lib/api-client.js';
import { localDate } from '@/lib/format.js';
import { useDeals } from '@/lib/use-deals.js';
import { useIntroAnimation } from '@/lib/use-intro-animation.js';
import { Sidebar, Topbar } from '@/components/Shell.js';
import LoginScreen from '@/components/LoginScreen.js';
import DealDrawer from '@/components/drawers/DealDrawer.js';
import NewLeadDrawer from '@/components/drawers/NewLeadDrawer.js';
import AgentsView from '@/components/views/AgentsView.js';
import ContactsView from '@/components/views/ContactsView.js';
import DealsView from '@/components/views/DealsView.js';
import HomesView from '@/components/views/HomesView.js';
import ManagerView from '@/components/views/ManagerView.js';
import OverviewView from '@/components/views/OverviewView.js';

export default function Page() {
  const pageRef = useRef(null);
  const today = useMemo(() => localDate(), []);
  // undefined while checking the cookie, null when signed out.
  const [session, setSession] = useState(undefined);
  const [loginEmail, setLoginEmail] = useState('');
  const role = session?.name;
  const [view, setView] = useState('overview');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState('');
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [pipelineStage, setPipelineStage] = useState('New lead');
  const [dealsMode, setDealsMode] = useState('list');
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [contactTab, setContactTab] = useState('homeowners');
  const { deals, updateDeal, createDeal } = useDeals(session?.id, { onError: setToast, onUnauthorized: () => setSession(null) });

  const editable = role !== 'Priya';
  const selectedDeal = deals.find((deal) => deal.id === selectedId);
  const searchedDeals = useMemo(() => {
    const needle = query.toLowerCase();
    if (!needle) return deals;
    return deals.filter((deal) => `${deal.homeowner} ${deal.address} ${deal.city} ${deal.stage}`.toLowerCase().includes(needle));
  }, [deals, query]);

  useIntroAnimation(pageRef, [view, dealsMode, contactTab, role]);

  useEffect(() => {
    apiRequest('/api/session').then((data) => setSession(data.user)).catch(() => setSession(null));
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const resetView = () => { setView('overview'); setQuery(''); setSelectedId(null); setNewLeadOpen(false); };
  const signIn = (user) => { resetView(); setSession(user); };
  const signOut = async (nextEmail = '') => {
    await apiRequest('/api/session', { method: 'DELETE' }).catch(() => {});
    setLoginEmail(nextEmail);
    setSession(null);
  };
  const handleSignOut = () => signOut(session?.email || '');
  const navigate = (item) => { setView(item); setQuery(''); if (item === 'deals') setAttentionOnly(false); };
  const openNewLead = () => { if (editable) setNewLeadOpen(true); };
  const seeAllAttention = () => { setView('deals'); setDealsMode('list'); setAttentionOnly(true); setQuery(''); };

  const saveDeal = async (action, payload, message) => {
    const result = await updateDeal(selectedId, action, payload);
    if (result.ok) setToast(message);
    return result;
  };

  const createLead = async (fields) => {
    const result = await createDeal(fields);
    if (!result.ok) return setToast(result.error);
    setNewLeadOpen(false);
    setToast('New lead created');
  };

  if (session === undefined) return <div className="login-loading">Loading…</div>;
  if (!session) return <LoginScreen key={loginEmail} initialEmail={loginEmail} onSignedIn={signIn} />;

  const shared = { today, onOpen: setSelectedId };
  let content;
  if (view === 'overview') {
    content = role === 'Priya'
      ? <ManagerView deals={deals} {...shared} />
      : <OverviewView deals={deals} {...shared} onSeeAll={seeAllAttention} onNewLead={openNewLead} editable={editable} />;
  } else if (view === 'agents' && role === 'Priya') {
    content = <AgentsView deals={deals} {...shared} />;
  } else if (view === 'deals') {
    content = (
      <DealsView
        deals={searchedDeals} {...shared}
        query={query} setQuery={setQuery}
        mode={dealsMode} setMode={setDealsMode}
        attentionOnly={attentionOnly} setAttentionOnly={setAttentionOnly}
        stage={pipelineStage} setStage={setPipelineStage}
        onNewLead={openNewLead} editable={editable}
      />
    );
  } else if (view === 'homes') {
    content = <HomesView deals={deals} onOpen={setSelectedId} />;
  } else {
    content = <ContactsView deals={deals} tab={contactTab} setTab={setContactTab} onNewLead={openNewLead} editable={editable} />;
  }

  return (
    <div className="app-shell">
      <Sidebar user={session} view={view} onNavigate={navigate} onSignOut={handleSignOut} />
      <main className="main-content">
        <Topbar user={session} onSignOut={handleSignOut} />
        <section className="page" ref={pageRef}>{content}</section>
      </main>
      {selectedDeal && (
        <DealDrawer key={selectedDeal.id} deal={selectedDeal} deals={deals} role={role} today={today} onClose={() => setSelectedId(null)} onSave={saveDeal} />
      )}
      {newLeadOpen && editable && <NewLeadDrawer onClose={() => setNewLeadOpen(false)} onCreate={createLead} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
