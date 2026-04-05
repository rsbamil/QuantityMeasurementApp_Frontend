/* api.js — all HTTP calls to the backend */

const API_BASE = 'http://localhost:5246/api'; // Change to your backend URL

const Api = {

  /* ── AUTH ─────────────────────────────────────── */
  async register(data) {
    return _post('/auth/register', data, false);
  },

  async login(data) {
    return _post('/auth/login', data, false);
  },

  /* ── CALCULATIONS ─────────────────────────────── */
  async compare(quantity1, quantity2) {
    return _post('/compare', { quantity1, quantity2 }, false);
  },

  async add(quantity1, quantity2) {
    return _post('/add', { quantity1, quantity2 }, false);
  },

  async subtract(quantity1, quantity2) {
    return _post('/subtract', { quantity1, quantity2 }, false);
  },

  async divide(quantity1, quantity2) {
    return _post('/divide', { quantity1, quantity2 }, false);
  },

  /* ── HISTORY (requires auth) ──────────────────── */
  async getHistory() {
    return _get('/history', true);
  }
};

/* ── Internal helpers ─────────────────────────── */

async function _post(path, body, requiresAuth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (requiresAuth) {
    const token = localStorage.getItem('qx_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    return _handleResponse(res);
  } catch (err) {
    return { ok: false, error: 'Network error — is the backend running?' };
  }
}

async function _get(path, requiresAuth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (requiresAuth) {
    const token = localStorage.getItem('qx_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, { method: 'GET', headers });
    return _handleResponse(res);
  } catch (err) {
    return { ok: false, error: 'Network error — is the backend running?' };
  }
}

async function _handleResponse(res) {
  let data;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }
  if (res.ok) return { ok: true, data };
  const msg = typeof data === 'string'
    ? data
    : data?.message || data?.title || JSON.stringify(data);
  return { ok: false, error: msg, status: res.status };
}