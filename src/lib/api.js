export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://oishiicloud-lge1.onrender.com'
).replace(/\/+$/, '');

export const GOOGLE_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
).trim();

export const OWNER_PIN = String(import.meta.env.VITE_OWNER_PIN || '1234');

const OWNER_TOKEN_KEY = 'oishii_owner_token_v1';

export function getOwnerToken() {
  try {
    return localStorage.getItem(OWNER_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setOwnerToken(token) {
  try {
    if (token) {
      localStorage.setItem(OWNER_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(OWNER_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getOwnerToken();
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('Network error — checking connection to server...');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function ownerGoogleSignIn(credential) {
  return request('/api/owner/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  });
}

export function fetchOwnerMe() {
  return request('/api/owner/me');
}

export function fetchVapidPublicKey() {
  return request('/api/owner/push/public-key');
}

export function subscribeOwnerPush(subscription) {
  return request('/api/owner/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({ subscription }),
  });
}

export function unsubscribeOwnerPush(endpoint) {
  return request('/api/owner/push/unsubscribe', {
    method: 'POST',
    body: JSON.stringify({ endpoint }),
  });
}

export function sendTestPush() {
  return request('/api/owner/push/test', {
    method: 'POST',
  });
}

export function fetchBootstrap() {
  return request('/api/bootstrap');
}

export function createDish(payload) {
  return request('/api/dishes', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateDish(id, payload) {
  return request(`/api/dishes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function removeDish(id) {
  return request(`/api/dishes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function updateOrder(id, payload) {
  return request(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function updateSettings(payload) {
  return request('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function addEarning(payload) {
  return request('/api/earnings', { method: 'POST', body: JSON.stringify(payload) });
}

export function removeEarning(id) {
  return request(`/api/earnings/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function addExpense(payload) {
  return request('/api/expenses', { method: 'POST', body: JSON.stringify(payload) });
}

export function removeExpense(id) {
  return request(`/api/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function fetchLoans() {
  return request('/api/loans');
}

export function createLoanParty(payload) {
  return request('/api/loans/parties', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateLoanParty(id, payload) {
  return request(`/api/loans/parties/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function removeLoanParty(id) {
  return request(`/api/loans/parties/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function addLoanTransaction(payload) {
  return request('/api/loans/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function removeLoanTransaction(id) {
  return request(`/api/loans/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createInventory(payload) {
  return request('/api/inventory', { method: 'POST', body: JSON.stringify(payload) });
}

export function updateInventory(id, payload) {
  return request(`/api/inventory/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function removeInventory(id) {
  return request(`/api/inventory/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
