// tiny fetch wrapper — token lives in localStorage
const TOKEN_KEY = 'pakpay_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (body) => request('/api/auth/register', { method: 'POST', body }),
  login: (body) => request('/api/auth/login', { method: 'POST', body }),
  me: () => request('/api/me'),
  dashboard: () => request('/api/dashboard'),
  addMoney: (body) => request('/api/wallet/add-money', { method: 'POST', body }),
  sendMoney: (body) => request('/api/wallet/send', { method: 'POST', body }),
  mobileLoad: (body) => request('/api/services/mobile-load', { method: 'POST', body }),
  billPay: (body) => request('/api/services/bill-pay', { method: 'POST', body }),
  bankTransfer: (body) => request('/api/services/bank-transfer', { method: 'POST', body }),
  transactions: (type = 'all') => request(`/api/transactions?type=${encodeURIComponent(type)}`),
  changePassword: (body) => request('/api/profile/change-password', { method: 'POST', body }),
  changePin: (body) => request('/api/profile/change-pin', { method: 'POST', body }),
  adminStats: () => request('/api/admin/stats'),
  adminUsers: () => request('/api/admin/users'),
  adminTransactions: () => request('/api/admin/transactions'),
  adminBlock: (id, blocked) => request(`/api/admin/users/${id}/block`, { method: 'POST', body: { blocked } }),
  adminAdjust: (id, body) => request(`/api/admin/users/${id}/adjust`, { method: 'POST', body }),
  adminSettings: () => request('/api/admin/settings'),
  adminSaveSettings: (body) => request('/api/admin/settings', { method: 'PUT', body }),
};
