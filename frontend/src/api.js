// One small wrapper around fetch: adds the login token, parses JSON, throws readable errors.
const TOKEN_KEY = 'bankease_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function api(path, { method = 'GET', body, params } = {}) {
  let url = `${API_BASE}/api${path}`;
  if (params) {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
    if (qs) url += `?${qs}`;
  }
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && getToken()) { setToken(null); window.location.href = '/login'; }
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

// Indian Rupee formatting, e.g. ₹1,84,000.00
export const inr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(n || 0));
export const fmtDate = (s) => (s ? String(s).slice(0, 10) : '');
export const fmtDateTime = (s) => (s ? String(s).slice(0, 16).replace('T', ' ') : '');
