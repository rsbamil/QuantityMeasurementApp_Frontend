import { Link } from 'react-router-dom'
import Navbar from './Navbar.jsx'

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="flex flex-col items-center justify-center min-h-[80vh] px-6 text-center">
        {/* Decorative glow */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
          w-[500px] h-[500px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.08) 0%, transparent 70%)' }} />

        <p className="font-display font-bold text-[120px] leading-none tracking-tight
          mb-4 animate-fade-up"
          style={{
            background: 'linear-gradient(135deg, #d8a4ff 0%, #e879f9 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 40px rgba(192,132,252,0.3))',
          }}>
          404
        </p>

        <h1 className="font-display text-[28px] font-bold text-ink mb-3 animate-fade-up delay-100">
          Page not found
        </h1>
        <p className="text-[15px] text-ink-2 mb-10 max-w-sm leading-relaxed animate-fade-up delay-200">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex gap-3 animate-fade-up delay-300">
          <Link to="/"
            className="btn-pu px-6 py-3 rounded-full text-[14px] font-semibold text-white no-underline"
            style={{
              background: 'linear-gradient(135deg,#9333ea,#a855f7,#c084fc)',
              boxShadow: '0 0 20px rgba(147,51,234,0.35)',
            }}>
            Back to Calculator
          </Link>
          <Link to="/history"
            className="px-6 py-3 rounded-full text-[14px] font-medium text-ink-2 no-underline
              border border-[rgba(192,132,252,0.2)] transition-all duration-200
              hover:text-pu-bright hover:border-[rgba(192,132,252,0.4)]
              hover:bg-[rgba(192,132,252,0.06)]">
            View History
          </Link>
        </div>
      </div>
    </div>
  )
}