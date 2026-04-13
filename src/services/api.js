const API_BASE = import.meta.env.VITE_API_URL

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = localStorage.getItem('qx_token')
    if (token) headers['Authorization'] = `Bearer ${token}`
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
    const ct = res.headers.get('content-type') || ''
    const data = ct.includes('application/json') ? await res.json() : await res.text()
    if (res.ok) return { ok: true, data }
    const msg = typeof data === 'string'
      ? data
      : data?.message || data?.title || JSON.stringify(data)
    return { ok: false, error: msg, status: res.status }
  } catch {
    return { ok: false, error: 'Network error — is the backend running?' }
  }
}

export const api = {
  register: (data)           => request('/auth/register', { method: 'POST', body: data }),
  login:    (data)           => request('/auth/login',    { method: 'POST', body: data }),
  compare:  (q1, q2)         => request('/compare',  { method: 'POST', body: { quantity1: q1, quantity2: q2 } }),
  add:      (q1, q2)         => request('/add',       { method: 'POST', body: { quantity1: q1, quantity2: q2 } }),
  subtract: (q1, q2)         => request('/subtract',  { method: 'POST', body: { quantity1: q1, quantity2: q2 } }),
  divide:   (q1, q2)         => request('/divide',    { method: 'POST', body: { quantity1: q1, quantity2: q2 } }),
  history:  ()               => request('/history',   { auth: true }),
  convert:(q1,targetUnit)=> request('/convert',{method:'POST',body:{quantity1:q1,targetUnit}})
}