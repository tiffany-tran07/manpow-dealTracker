import { useEffect, useState } from 'react';
import { apiRequest } from './api-client.js';

// Loads the signed-in user's deals and exposes the two write calls.
// The server only returns the deals this user may see. `onUnauthorized`
// runs when the session has expired.
export function useDeals(userId, { onError, onUnauthorized }) {
  const [deals, setDeals] = useState([]);

  const handleError = (error) => {
    if (error.status === 401) onUnauthorized();
    return { ok: false, error: error.message };
  };

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    setDeals([]);
    apiRequest('/api/deals')
      .then((data) => { if (!cancelled) setDeals(data.deals); })
      .catch((error) => {
        if (cancelled) return;
        if (error.status === 401) onUnauthorized();
        else onError(error.message);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Both resolve to { ok: true } or { ok: false, error }.
  const updateDeal = async (id, action, payload) => {
    try {
      const data = await apiRequest(`/api/deals/${id}`, { method: 'PATCH', body: JSON.stringify({ action, ...payload }) });
      setDeals((current) => current.map((deal) => (deal.id === id ? data.deal : deal)));
      return { ok: true };
    } catch (error) {
      return handleError(error);
    }
  };

  const updateContact = async (dealId, payload) => {
    try {
      const data = await apiRequest(`/api/deals/${dealId}`, { method: 'PATCH', body: JSON.stringify({ action: 'update-contact', ...payload }) });
      const nameField = payload.contactType === 'homeowner' ? 'homeowner' : 'investor';
      const phoneField = payload.contactType === 'homeowner' ? 'homeownerPhone' : 'investorPhone';
      const emailField = payload.contactType === 'homeowner' ? 'homeownerEmail' : 'investorEmail';
      setDeals((current) => current.map((deal) => (
        deal[nameField] === payload.name
          ? { ...deal, [phoneField]: data.deal[phoneField], [emailField]: data.deal[emailField] }
          : deal
      )));
      return { ok: true };
    } catch (error) {
      return handleError(error);
    }
  };

  const createDeal = async (fields) => {
    try {
      const data = await apiRequest('/api/deals', { method: 'POST', body: JSON.stringify(fields) });
      setDeals((current) => [data.deal, ...current]);
      return { ok: true, deal: data.deal };
    } catch (error) {
      return handleError(error);
    }
  };

  return { deals, updateDeal, updateContact, createDeal };
}
