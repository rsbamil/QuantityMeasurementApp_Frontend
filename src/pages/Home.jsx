import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

const UNITS = {
  length:      ['Feet', 'Inch', 'Yard', 'Centimeter'],
  weight:      ['Kilogram', 'Gram', 'Pound'],
  volume:      ['Litre', 'Millilitre', 'Gallon'],
  temperature: ['Celsius', 'Fahrenheit', 'Kelvin'],
}
const CATEGORIES = [
  { id: 'length',      label: 'Length',      icon: '📏' },
  { id: 'weight',      label: 'Weight',      icon: '⚖️' },
  { id: 'volume',      label: 'Volume',      icon: '🧪' },
  { id: 'temperature', label: 'Temperature', icon: '🌡️' },
]
const OPERATIONS = [
  { id: 'compare',  label: 'Compare',  symbol: '≟' },
  { id: 'add',      label: 'Add',      symbol: '+' },
  { id: 'subtract', label: 'Subtract', symbol: '−' },
  { id: 'divide',   label: 'Divide',   symbol: '÷' },
]
const BASE_UNITS = { length:'Inch', weight:'Gram', volume:'Millilitre', temperature:'Celsius' }

function fmtNum(n) {
  if (n == null) return '—'
  const v = parseFloat(n)
  return isNaN(v) ? String(n) : parseFloat(v.toFixed(6)).toString()
}

export default function Home() {
  usePageTitle('Calculator')
  const { isLoggedIn } = useAuth()
  const [cat, setCat] = useState('length')
  const [op, setOp]   = useState('compare')
  const [v1, setV1]   = useState('')
  const [v2, setV2]   = useState('')
  const [u1, setU1]   = useState(UNITS.length[0])
  const [u2, setU2]   = useState(UNITS.length[0])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const isTemp = cat === 'temperature'
  const activeOp = isTemp ? 'compare' : op

  function handleCat(newCat) {
    setCat(newCat)
    setU1(UNITS[newCat][0])
    setU2(UNITS[newCat][0])
    setResult(null); setError('')
    if (newCat === 'temperature') setOp('compare')
  }
  function handleOp(o) {
    if (isTemp && o !== 'compare') return
    setOp(o); setResult(null); setError('')
  }

  async function calculate() {
    if (v1 === '' || v2 === '') { setError('Please enter both values.'); return }
    const q1 = { value: parseFloat(v1), unit: u1, category: cat }
    const q2 = { value: parseFloat(v2), unit: u2, category: cat }
    setLoading(true); setError(''); setResult(null)
    let res
    try {
      switch (activeOp) {
        case 'compare':  res = await api.compare(q1, q2); break
        case 'add':      res = await api.add(q1, q2); break
        case 'subtract': res = await api.subtract(q1, q2); break
        case 'divide':   res = await api.divide(q1, q2); break
      }
    } finally { setLoading(false) }

    if (!res.ok) { setError(res.error || 'Something went wrong.'); return }
    setResult({ op: activeOp, data: res.data, q1, q2 })
  }

  function renderResult() {
    if (!result) return null
    const { op: rOp, data, q1, q2 } = result
    let display = '', sub = '', color = ''
    if (rOp === 'compare') {
      const eq = data === true || data === 'true'
      display = eq ? '= Equal' : '≠ Not Equal'
      color   = eq ? 'from-green-300 to-emerald-400' : 'from-red-300 to-pink-400'
      sub = `${q1.value} ${q1.unit}  vs  ${q2.value} ${q2.unit}`
    } else {
      const sym = OPERATIONS.find(o => o.id === rOp)?.symbol || ''
      const num = typeof data === 'object' ? data?.value : data
      display = `${fmtNum(num)} ${BASE_UNITS[cat]}`
      color   = 'from-[#d8a4ff] to-[#e879f9]'
      sub = `${q1.value} ${q1.unit} ${sym} ${q2.value} ${q2.unit}`
    }

    return (
      <div className="mt-5 bg-bg-2 rounded-[22px] p-9 text-center relative overflow-hidden
        border border-[rgba(192,132,252,0.2)] animate-fade-up top-accent">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-72 h-40 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(147,51,234,0.1) 0%, transparent 70%)' }} />
        <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-ink-3 mb-3">
          {rOp.charAt(0).toUpperCase()+rOp.slice(1)} · {cat.charAt(0).toUpperCase()+cat.slice(1)}
        </p>
        <p className={`font-display font-bold text-5xl md:text-6xl bg-gradient-to-r ${color}
          bg-clip-text text-transparent leading-none mb-3`}
          style={{ filter: 'drop-shadow(0 0 20px rgba(192,132,252,0.25))' }}>
          {display}
        </p>
        <p className="text-[14px] text-ink-3">{sub}</p>
        <p className="mt-4 text-[13px] text-ink-3">
          {isLoggedIn
            ? <span className="text-green-400">✓ Saved to your history</span>
            : <>Want to save this? <Link to="/login" className="text-pu hover:text-pu-bright">Sign in</Link> or <Link to="/register" className="text-pu hover:text-pu-bright">register free</Link>.</>
          }
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── Hero ── */}
      <header className="max-w-[1100px] mx-auto px-12 pt-24 pb-16 relative">
        {/* Orbital rings */}
        <div className="absolute right-0 top-10 w-[480px] h-[480px] rounded-full border
          border-[rgba(192,132,252,0.08)] pointer-events-none" />
        <div className="absolute right-20 top-32 w-[280px] h-[280px] rounded-full border
          border-[rgba(192,132,252,0.15)] pointer-events-none opacity-40" />

        <div className="animate-fade-up delay-0">
          <span className="badge-pu mb-6 inline-flex">
            <span className="w-1.5 h-1.5 rounded-full bg-pu animate-pulse-dot" />
            Precision Measurement Engine
          </span>
        </div>
        <h1 className="font-display font-bold leading-none tracking-tight mb-6 animate-fade-up delay-100"
          style={{ fontSize: 'clamp(54px, 7.5vw, 96px)', letterSpacing: '-0.03em' }}>
          Convert.<br />Compare.<br />
          <em className="not-italic bg-gradient-to-r from-[#d8a4ff] to-[#e879f9] bg-clip-text text-transparent">Calculate.</em>
        </h1>
        <p className="text-[18px] text-ink-2 mb-8 max-w-[440px] leading-relaxed animate-fade-up delay-200">
          Length · Weight · Volume · Temperature — all in one place.
        </p>
        <div className="flex gap-2.5 flex-wrap animate-fade-up delay-300">
          {['No login needed', 'Real-time results', 'History for members'].map(b => (
            <span key={b} className="text-[12px] font-medium text-ink-3 border
              border-[rgba(192,132,252,0.18)] px-4 py-1.5 rounded-full bg-bg-2
              transition-all duration-200 hover:text-pu hover:border-[rgba(192,132,252,0.35)]
              hover:bg-[rgba(192,132,252,0.06)]">
              {b}
            </span>
          ))}
        </div>
      </header>

      {/* ── Calculator ── */}
      <main className="max-w-[880px] mx-auto px-12 pb-28 animate-fade-up delay-400">

        {/* Category tabs */}
        <div className="flex gap-1.5 bg-bg-2 border border-[rgba(192,132,252,0.08)]
          rounded-[28px] p-1.5 mb-3.5">
          {CATEGORIES.map(c => (
            <button key={c.id} onClick={() => handleCat(c.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[22px]
                text-[13px] font-display font-semibold tracking-[0.01em]
                transition-all duration-200 ${cat === c.id
                  ? 'text-pu-bright shadow-[inset_0_0_0_1px_rgba(192,132,252,0.2),0_2px_12px_rgba(147,51,234,0.15)]'
                  : 'text-ink-3 hover:text-ink-2 hover:bg-bg-3'}`}
              style={cat === c.id ? {
                background: 'linear-gradient(135deg, rgba(147,51,234,0.25), rgba(192,132,252,0.15))'
              } : {}}>
              <span className="text-base">{c.icon}</span> {c.label}
            </button>
          ))}
        </div>

        {/* Operation strip */}
        <div className="flex gap-1.5 mb-5">
          {OPERATIONS.map(o => (
            <button key={o.id}
              onClick={() => handleOp(o.id)}
              disabled={isTemp && o.id !== 'compare'}
              className={`px-5 py-2 rounded-full text-[13px] font-medium tracking-[0.01em]
                transition-all duration-200 border
                ${activeOp === o.id
                  ? 'text-pu-bright bg-[rgba(192,132,252,0.12)] border-[rgba(192,132,252,0.2)] font-semibold shadow-[0_0_16px_rgba(192,132,252,0.12)]'
                  : 'text-ink-3 border-transparent hover:text-ink-2 hover:border-[rgba(192,132,252,0.18)] hover:bg-bg-2'}
                disabled:opacity-30 disabled:cursor-not-allowed`}>
              {o.label}
            </button>
          ))}
        </div>

        {/* Temperature notice */}
        {isTemp && (
          <div className="mb-5 px-4 py-3 rounded-[9px] text-[13px] text-yellow-300
            bg-yellow-300/5 border border-yellow-300/20">
            ⚠ Temperature supports Compare only — Addition, Subtraction and Division are not applicable.
          </div>
        )}

        {/* Input panel */}
        <div className="bg-bg-2 border border-[rgba(192,132,252,0.08)] rounded-[22px] p-9 relative overflow-hidden">
          {/* Corner glow */}
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.12) 0%, transparent 70%)' }} />

          <div className="grid grid-cols-[1fr_56px_1fr] gap-4 mb-7 items-end">
            {/* Qty 1 */}
            <div className="flex flex-col gap-2.5">
              <label className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-3">
                First Quantity
              </label>
              <input type="number" value={v1} onChange={e => setV1(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && calculate()}
                placeholder="0" step="any"
                className="input-pu w-full px-4 py-4 rounded-[14px] text-[26px]
                  font-display font-semibold tracking-tight" />
              <select value={u1} onChange={e => setU1(e.target.value)}
                className="input-pu px-4 py-2.5 rounded-[9px] text-[14px] font-medium
                  appearance-none cursor-pointer bg-no-repeat bg-[right_12px_center]"
                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%235c5476' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, paddingRight: '36px' }}>
                {UNITS[cat].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>

            {/* Symbol */}
            <div className="text-center pb-3 text-[28px] font-display font-bold text-pu self-end"
              style={{ textShadow: '0 0 20px rgba(192,132,252,0.3)' }}>
              {OPERATIONS.find(o => o.id === activeOp)?.symbol}
            </div>

            {/* Qty 2 */}
            <div className="flex flex-col gap-2.5">
              <label className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-3">
                Second Quantity
              </label>
              <input type="number" value={v2} onChange={e => setV2(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && calculate()}
                placeholder="0" step="any"
                className="input-pu w-full px-4 py-4 rounded-[14px] text-[26px]
                  font-display font-semibold tracking-tight" />
              <select value={u2} onChange={e => setU2(e.target.value)}
                className="input-pu px-4 py-2.5 rounded-[9px] text-[14px] font-medium
                  appearance-none cursor-pointer"
                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%235c5476' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, paddingRight: '36px', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}>
                {UNITS[cat].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 px-4 py-3 rounded-[9px] text-[13px] text-red-400
              bg-red-400/5 border border-red-400/20 animate-fade-up">
              {error}
            </div>
          )}

          {/* Calculate button */}
          <button onClick={calculate} disabled={loading}
            className="btn-pu w-full py-4.5 rounded-[14px] text-[16px] flex items-center
              justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              background: 'linear-gradient(135deg, #9333ea, #a855f7, #c084fc)',
              backgroundSize: '200% 200%',
              padding: '18px',
              boxShadow: '0 4px 24px rgba(147,51,234,0.35), inset 0 1px 0 rgba(255,255,255,0.05)'
            }}>
            {loading
              ? <><span className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin" />Calculating…</>
              : <><span>Calculate</span><span className="text-[18px] transition-transform duration-200 group-hover:translate-x-1">→</span></>
            }
          </button>
        </div>

        {/* Result */}
        {renderResult()}
      </main>

      {/* ── Features ── */}
      <section className="bg-bg-2 border-y border-[rgba(192,132,252,0.08)] py-20 px-12 relative overflow-hidden">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[200px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(147,51,234,0.06) 0%, transparent 70%)' }} />
        <div className="max-w-[1100px] mx-auto grid grid-cols-3 gap-px bg-[rgba(192,132,252,0.08)]
          border border-[rgba(192,132,252,0.08)] rounded-[22px] overflow-hidden relative z-10">
          {[
            { num:'01', title:'Any unit, any category', desc:'Feet to centimetres, Kelvin to Fahrenheit, gallons to millilitres — every common unit covered.' },
            { num:'02', title:'Four operations',        desc:'Compare equality, add, subtract, or divide — with smart restrictions (e.g. temperature can\'t be added).' },
            { num:'03', title:'Persistent history',     desc:'Register free and every calculation is saved. Filter, search and revisit past conversions.' },
          ].map(f => (
            <div key={f.num} className="bg-bg-2 p-10 transition-colors duration-200 hover:bg-bg-3">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-pu mb-4">
                {f.num}
                <div className="flex-1 h-px bg-[rgba(192,132,252,0.2)]" />
              </div>
              <h3 className="font-display text-[19px] font-semibold text-ink mb-3">{f.title}</h3>
              <p className="text-[14px] text-ink-2 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex items-center justify-between px-12 py-8 text-[13px] text-ink-3
        border-t border-[rgba(192,132,252,0.08)]">
        <span>© 2026 Quantix</span>
        <Link to="/register" className="text-pu hover:text-pu-bright transition-colors">Create free account</Link>
      </footer>
    </div>
  )
}