import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

function getStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '' }
  let s = 0
  if (pw.length >= 6)  s++
  if (pw.length >= 10) s++
  if (/[A-Z]/.test(pw)) s++
  if (/[0-9]/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  const labels = ['', 'Too short', 'Weak', 'Fair', 'Strong', 'Very strong']
  const colors = ['', '#f87171', '#fcd34d', '#fcd34d', '#86efac', '#c084fc']
  return { score: s, label: labels[s], color: colors[s], pct: `${s * 20}%` }
}

export default function Register() {
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()

  const [form, setForm]     = useState({ username: '', email: '', password: '', phone: '' })
  const [showPw, setShowPw] = useState(false)
  const [errors, setErrors] = useState({})
  const [apiErr, setApiErr] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  usePageTitle('Register')
  if (isLoggedIn) { navigate('/'); return null }

  const strength = getStrength(form.password)
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  function validate() {
    const e = {}
    if (!form.username.trim()) e.username = 'Username is required.'
    if (!form.email || !form.email.includes('@')) e.email = 'Valid email required.'
    if (!form.password || form.password.length < 6) e.password = 'Password must be at least 6 characters.'
    if (!form.phone.trim()) e.phone = 'Phone number is required.'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({}); setApiErr(''); setLoading(true)

    const res = await api.register(form)
    setLoading(false)

    if (!res.ok) { setApiErr(res.error || 'Registration failed. Please try again.'); return }

    setSuccess(true)
    setTimeout(() => navigate('/login'), 1800)
  }

  return (
    <div className="min-h-screen grid grid-cols-2">
      {/* Left panel */}
      <div className="bg-bg-2 border-r border-[rgba(192,132,252,0.08)] p-12 flex flex-col relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full
          border border-[rgba(192,132,252,0.15)] pointer-events-none" />
        <div className="absolute -top-16 -right-16 w-[340px] h-[340px] rounded-full
          border border-[rgba(192,132,252,0.08)] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.08) 0%, transparent 70%)' }} />

        <Link to="/" className="font-display font-bold text-xl tracking-[0.06em]
          text-pu-bright no-underline mb-auto relative z-10"
          style={{ textShadow: '0 0 24px rgba(192,132,252,0.25)' }}>
          QUANTIX
        </Link>

        <div className="mb-14 relative z-10">
          <h2 className="font-display font-bold leading-tight text-ink mb-4"
            style={{ fontSize: 'clamp(30px, 3.5vw, 44px)', letterSpacing: '-0.02em' }}>
            Start measuring<br />smarter today.
          </h2>
          <p className="text-[15px] text-ink-2 leading-relaxed mb-8 max-w-[320px]">
            Create your free account and unlock full history tracking across all categories.
          </p>
          <div className="flex flex-col gap-3.5">
            {['Free forever', 'Instant access', 'No credit card'].map(p => (
              <div key={p} className="flex items-center gap-3.5 text-[14px] text-ink-2">
                <div className="w-2 h-2 rounded-full bg-pu shrink-0"
                  style={{ boxShadow: '0 0 8px rgba(192,132,252,0.4)' }} />
                {p}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-12 bg-bg overflow-y-auto">
        <div className="w-full max-w-[420px]">
          <h1 className="font-display text-[34px] font-bold text-ink mb-2 tracking-tight">
            Create account
          </h1>
          <p className="text-[14px] text-ink-2 mb-9">
            Already have one?{' '}
            <Link to="/login" className="text-pu font-medium hover:text-pu-bright">Sign in</Link>
          </p>

          {apiErr && (
            <div className="px-4 py-3 rounded-[9px] text-[13px] text-red-400
              bg-red-400/5 border border-red-400/20 mb-5 animate-fade-up">
              {apiErr}
            </div>
          )}
          {success && (
            <div className="px-4 py-3 rounded-[9px] text-[13px] text-green-400
              bg-green-400/5 border border-green-400/20 mb-5 animate-fade-up">
              ✓ Account created! Redirecting to sign in…
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className={success ? 'opacity-50 pointer-events-none' : ''}>
            {/* Row: username + phone */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <label className="block text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3 mb-2">Username</label>
                <input type="text" value={form.username} onChange={set('username')}
                  placeholder="johndoe" autoComplete="username"
                  className={`input-pu w-full px-4 py-3 rounded-[9px] text-[14px] ${errors.username ? 'error' : ''}`} />
                {errors.username && <span className="text-[12px] text-red-400 mt-1 block">{errors.username}</span>}
              </div>
              <div>
                <label className="block text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3 mb-2">Phone</label>
                <input type="tel" value={form.phone} onChange={set('phone')}
                  placeholder="+91 9876543210" autoComplete="tel"
                  className={`input-pu w-full px-4 py-3 rounded-[9px] text-[14px] ${errors.phone ? 'error' : ''}`} />
                {errors.phone && <span className="text-[12px] text-red-400 mt-1 block">{errors.phone}</span>}
              </div>
            </div>

            {/* Email */}
            <div className="mb-5">
              <label className="block text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3 mb-2">Email</label>
              <input type="email" value={form.email} onChange={set('email')}
                placeholder="you@example.com" autoComplete="email"
                className={`input-pu w-full px-4 py-3 rounded-[9px] text-[14px] ${errors.email ? 'error' : ''}`} />
              {errors.email && <span className="text-[12px] text-red-400 mt-1 block">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="mb-6">
              <label className="block text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3 mb-2">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={form.password} onChange={set('password')}
                  placeholder="Min 6 characters" autoComplete="new-password"
                  className={`input-pu w-full px-4 py-3 pr-12 rounded-[9px] text-[14px] ${errors.password ? 'error' : ''}`} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-pu transition-colors">
                  {showPw
                    ? <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    : <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
              {/* Strength bar */}
              {form.password && (
                <div className="mt-2">
                  <div className="h-[3px] bg-bg-4 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-300"
                      style={{ width: strength.pct, backgroundColor: strength.color }} />
                  </div>
                  <span className="text-[11px] mt-1 block" style={{ color: strength.color }}>{strength.label}</span>
                </div>
              )}
              {errors.password && <span className="text-[12px] text-red-400 mt-1 block">{errors.password}</span>}
            </div>

            <button type="submit" disabled={loading}
              className="btn-pu w-full py-4 rounded-[14px] text-[15px] flex items-center justify-center gap-2.5
                disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg,#9333ea,#a855f7,#c084fc)', boxShadow: '0 4px 24px rgba(147,51,234,0.3)' }}>
              {loading
                ? <><span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />Creating account…</>
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}