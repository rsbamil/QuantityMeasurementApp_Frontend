import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Navbar() {
  const { isLoggedIn, logout, getUsername } = useAuth()
  const { pathname } = useLocation()
  const username = getUsername()
  const initials = username ? username.slice(0, 2).toUpperCase() : 'U'

  return (
    <nav className="sticky top-0 z-50 flex items-center gap-8 px-12 h-16
      bg-bg/80 backdrop-blur-xl border-b border-[rgba(192,132,252,0.08)]
      nav-line relative">

      {/* Logo */}
      <Link to="/" className="font-display font-bold text-xl tracking-[0.06em]
        text-pu-bright no-underline shrink-0"
        style={{ textShadow: '0 0 24px rgba(192,132,252,0.25)' }}>
        QUANTIX
      </Link>

      {/* Nav links */}
      <div className="flex gap-1 flex-1">
        {[['/', 'Calculator'], ['/history', 'History']].map(([to, label]) => (
          <Link key={to} to={to}
            className={`text-[13px] font-medium px-4 py-1.5 rounded-full transition-all duration-200 no-underline
              ${pathname === to
                ? 'text-pu-bright bg-[rgba(192,132,252,0.12)] shadow-[inset_0_0_0_1px_rgba(192,132,252,0.2)]'
                : 'text-ink-3 hover:text-ink-2 hover:bg-[rgba(192,132,252,0.06)]'}`}>
            {label}
          </Link>
        ))}
      </div>

      {/* Auth section */}
      <div className="flex items-center gap-2.5 shrink-0">
        {isLoggedIn ? (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full flex items-center justify-center
              text-white text-[12px] font-display font-bold"
              style={{
                background: 'linear-gradient(135deg, #9333ea, #d8a4ff)',
                boxShadow: '0 0 12px rgba(192,132,252,0.25)'
              }}>
              {initials}
            </div>
            <span className="text-[13px] text-ink-2">{username}</span>
            <button onClick={logout}
              className="text-[12px] text-ink-3 px-3.5 py-1 rounded-full border
                border-[rgba(192,132,252,0.08)] transition-all duration-200
                hover:text-red-400 hover:border-red-400/30 hover:bg-red-400/5">
              Sign out
            </button>
          </div>
        ) : (
          <>
            <Link to="/login"
              className="text-[13px] font-medium text-ink-2 px-4 py-1.5 rounded-full
                border border-[rgba(192,132,252,0.2)] transition-all duration-200 no-underline
                hover:text-pu-bright hover:border-[rgba(192,132,252,0.4)] hover:bg-[rgba(192,132,252,0.06)]">
              Sign In
            </Link>
            <Link to="/register"
              className="text-[13px] font-semibold text-white px-4 py-2 rounded-full
                no-underline btn-pu"
              style={{ background: 'linear-gradient(135deg,#9333ea,#a855f7,#c084fc)' }}>
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}