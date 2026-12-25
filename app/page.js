'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '@/lib/api-client.js';
import { addDays, localDate } from '@/lib/format.js';
import { missingContactInfo } from '@/lib/logic.js';
import { useDeals } from '@/lib/use-deals.js';
import { useIntroAnimation } from '@/lib/use-intro-animation.js';
import Topbar from '@/components/Topbar.js';
import LoginScreen from '@/components/LoginScreen.js';
import DealDrawer from '@/components/drawers/DealDrawer.js';
import ContactDrawer from '@/components/drawers/ContactDrawer.js';
import NewLeadDrawer from '@/components/drawers/NewLeadDrawer.js';
import AgentsView from '@/components/views/AgentsView.js';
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
  const [view, setView] = useState('overview');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);
  const [toast, setToast] = useState('');
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [dealsMode, setDealsMode] = useState('stage');
  const [dealsPreset, setDealsPreset] = useState(null);
  const { deals, updateDeal, updateContact, createDeal } = useDeals(session?.id, { onError: setToast, onUnauthorized: () => setSession(null) });

  const userName = session?.name;
  const isManager = userName === 'Priya';
  const editable = !isManager;
  const selectedDeal = deals.find((deal) => deal.id === selectedId);

  useIntroAnimation(pageRef, [view, dealsMode, userName]);

  useEffect(() => {
    apiRequest('/api/session').then((data) => setSession(data.user)).catch(() => setSession(null));
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const resetView = () => {
    setView('overview');
    setDealsMode('stage');
    setDealsPreset(null);
    setQuery('');
    setSelectedId(null);
    setSelectedContact(null);
    setNewLeadOpen(false);
  };

  const signIn = (user) => { resetView(); setSession(user); };

  const signOut = async (nextEmail = '') => {
    await apiRequest('/api/session', { method: 'DELETE' }).catch(() => {});
    setLoginEmail(nextEmail);
    setSession(null);
  };

  const navigate = (item) => {
    setView(item);
    setQuery('');
    setDealsPreset(null);
    window.scrollTo(0, 0);
  };

  const openLaterClosings = () => {
    setDealsMode('list');
    setQuery('');
    setDealsPreset({ dateField: 'closingDate', from: addDays(today, 8), to: '', nonce: Date.now() });
    setView('deals');
    window.scrollTo(0, 0);
  };

  const openNewLead = () => { if (editable) setNewLeadOpen(true); };
  const openContact = (type, name) => { setSelectedContact({ type, name, originDealId: selectedId }); setSelectedId(null); };

  const saveDeal = async (action, payload, message) => {
    const result = await updateDeal(selectedId, action, payload);
    if (result.ok) setToast(message);
    return result;
  };

  const saveContact = async (payload) => {
    const id = selectedContact?.originDealId || deals.find((deal) => deal[payload.contactType === 'homeowner' ? 'homeowner' : 'investor'] === payload.name)?.id;
    if (!id) return { ok: false, error: 'Related deal not found.' };
    const result = await updateContact(id, payload);
    if (result.ok) setToast('Contact info saved');
    return result;
  };

  const createLead = async (fields) => {
    const result = await createDeal(fields);
    if (!result.ok) return setToast(result.error);
    setNewLeadOpen(false);
    if (missingContactInfo(result.deal)) {
      setSelectedId(result.deal.id);
      setToast('New lead created. Add a phone or email.');
    } else {
      setToast('New lead created');
    }
  };

  if (session === undefined) return <div className="login-loading">Loading…</div>;
  if (!session) return <LoginScreen key={loginEmail} initialEmail={loginEmail} onSignedIn={signIn} />;

  const shared = { today, onOpen: setSelectedId };
  let content;
  if (view === 'homes') {
    content = <HomesView deals={deals} onOpen={setSelectedId} />;
  } else if (view === 'agents' && isManager) {
    content = <AgentsView deals={deals} {...shared} />;
  } else if (view === 'deals' && !isManager) {
    content = (
      <DealsView
        deals={deals}
        {...shared}
        query={query}
        setQuery={setQuery}
        mode={dealsMode}
        setMode={setDealsMode}
        preset={dealsPreset}
        onNewLead={openNewLead}
        editable={editable}
      />
    );
  } else if (isManager) {
    content = <ManagerView deals={deals} {...shared} />;
  } else {
    content = (
      <OverviewView
        deals={deals}
        {...shared}
        onNewLead={openNewLead}
        editable={editable}
        userName={userName}
        accountId={session.id}
        detailOpen={Boolean(selectedDeal)}
        onLaterClosings={openLaterClosings}
      />
    );
  }

  return (
    <div className="app-shell">
      <Topbar user={session} view={view} onNavigate={navigate} onSignOut={() => signOut(session.email || '')} />
      <main className="main-content">
        <section className="page" ref={pageRef}>{content}</section>
      </main>
      {selectedDeal && (
        <DealDrawer
          key={selectedDeal.id}
          deal={selectedDeal}
          deals={deals}
          userName={userName}
          today={today}
          onClose={() => setSelectedId(null)}
          onSave={saveDeal}
          onOpenContact={openContact}
        />
      )}
      {selectedContact && (
        <ContactDrawer
          contact={selectedContact}
          deals={deals}
          editable={editable}
          onClose={() => { setSelectedId(selectedContact.originDealId); setSelectedContact(null); }}
          onOpenDeal={(id) => { setSelectedContact(null); setSelectedId(id); }}
          onSave={saveContact}
        />
      )}
      {newLeadOpen && editable && <NewLeadDrawer onClose={() => setNewLeadOpen(false)} onCreate={createLead} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
