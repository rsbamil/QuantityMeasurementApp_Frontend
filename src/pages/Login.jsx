import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

export default function Login() {
  const { login, isLoggedIn } = useAuth()
  const navigate = useNavigate()
  const { search } = useLocation()
  const next = new URLSearchParams(search).get('next') || '/'

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [errors, setErrors]     = useState({})
  const [apiErr, setApiErr]     = useState('')
  const [loading, setLoading]   = useState(false)

  usePageTitle('Sign In')
  if (isLoggedIn) { navigate('/'); return null }

  function validate() {
    const e = {}
    if (!email || !email.includes('@')) e.email = 'Enter a valid email.'
    if (!password) e.password = 'Password is required.'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({}); setApiErr(''); setLoading(true)

    const res = await api.login({ email: email.trim(), password })
    setLoading(false)

    if (!res.ok) { setApiErr(res.error || 'Invalid email or password.'); return }

    const token = typeof res.data === 'string'
      ? res.data
      : res.data?.isValidUser || res.data?.token || null
    if (!token) { setApiErr('Unexpected response from server.'); return }

    login(token)
    navigate(next, { replace: true })
  }

  return (
    <div className="min-h-screen grid grid-cols-2">
      {/* Left panel */}
      <div className="bg-bg-2 border-r border-[rgba(192,132,252,0.08)] p-12 flex flex-col relative overflow-hidden">
        {/* Orbital rings */}
        <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full
          border border-[rgba(192,132,252,0.15)] pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-[340px] h-[340px] rounded-full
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
            Your measurements.<br />Your history.
          </h2>
          <p className="text-[15px] text-ink-2 leading-relaxed mb-8 max-w-[320px]">
            Sign in to access your full calculation history and saved conversions.
          </p>
          <div className="flex flex-col gap-3.5">
            {['Unlimited calculation history', 'All four operation types', 'All unit categories'].map(p => (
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
      <div className="flex items-center justify-center p-12 bg-bg">
        <div className="w-full max-w-[420px]">
          <h1 className="font-display text-[34px] font-bold text-ink mb-2 tracking-tight">
            Welcome back
          </h1>
          <p className="text-[14px] text-ink-2 mb-9">
            Don't have an account?{' '}
            <Link to="/register" className="text-pu font-medium hover:text-pu-bright">Register free</Link>
          </p>

          {apiErr && (
            <div className="px-4 py-3 rounded-[9px] text-[13px] text-red-400
              bg-red-400/5 border border-red-400/20 mb-5 animate-fade-up">
              {apiErr}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div className="mb-5">
              <label className="block text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3 mb-2">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com" autoComplete="email"
                className={`input-pu w-full px-4 py-3 rounded-[9px] text-[14px] ${errors.email ? 'error' : ''}`} />
              {errors.email && <span className="text-[12px] text-red-400 mt-1 block">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="mb-6">
              <label className="block text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3 mb-2">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" autoComplete="current-password"
                  className={`input-pu w-full px-4 py-3 pr-12 rounded-[9px] text-[14px] ${errors.password ? 'error' : ''}`} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-pu transition-colors">
                  {showPw
                    ? <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    : <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
              {errors.password && <span className="text-[12px] text-red-400 mt-1 block">{errors.password}</span>}
            </div>

            <button type="submit" disabled={loading}
              className="btn-pu w-full py-4 rounded-[14px] text-[15px] flex items-center justify-center gap-2.5
                disabled:opacity-60 disabled:cursor-not-allowed mb-4"
              style={{ background: 'linear-gradient(135deg,#9333ea,#a855f7,#c084fc)', boxShadow: '0 4px 24px rgba(147,51,234,0.3)' }}>
              {loading
                ? <><span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />Signing in…</>
                : 'Sign In'}
            </button>
          </form>

          <div className="relative my-6 text-center">
            <div className="absolute left-0 right-0 top-1/2 border-t border-[rgba(192,132,252,0.08)]" />
            <span className="relative px-4 bg-bg text-[12px] text-ink-3">or continue without account</span>
          </div>

          <Link to="/" className="flex items-center justify-center w-full py-3 rounded-[14px]
            border border-[rgba(192,132,252,0.18)] text-[14px] font-medium text-ink-2
            transition-all duration-200 hover:text-pu-bright hover:border-[rgba(192,132,252,0.35)]
            hover:bg-[rgba(192,132,252,0.06)] no-underline">
            Use Calculator as Guest
          </Link>
        </div>
      </div>
    </div>
  )
}