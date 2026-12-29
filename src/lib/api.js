export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://oishiicloud-lge1.onrender.com'
).replace(/\/+$/, '');

export const OWNER_PIN = String(import.meta.env.VITE_OWNER_PIN || '1234');

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('Network error — checking connection to server...');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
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
