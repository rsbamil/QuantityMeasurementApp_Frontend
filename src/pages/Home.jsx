import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

/* ── Constants ──────────────────────────────────────────── */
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

// Two mode groups: calculation ops + convert
const CALC_OPS = [
  { id: 'compare',  label: 'Compare',  symbol: '≟' },
  { id: 'add',      label: 'Add',      symbol: '+' },
  { id: 'subtract', label: 'Subtract', symbol: '−' },
  { id: 'divide',   label: 'Divide',   symbol: '÷' },
]

const BASE_UNITS = {
  length: 'Inch', weight: 'Gram', volume: 'Millilitre', temperature: 'Celsius',
}

const SELECT_ARROW = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%235c5476' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`

function fmtNum(n) {
  if (n == null) return '—'
  const v = parseFloat(n)
  return isNaN(v) ? String(n) : parseFloat(v.toFixed(6)).toString()
}

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : '' }

/* ── Reusable styled select ─────────────────────────────── */
function UnitSelect({ value, onChange, units }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="input-base px-4 py-2.5 rounded-[9px] text-[14px] font-medium cursor-pointer appearance-none w-full"
      style={{
        backgroundImage: SELECT_ARROW,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 12px center',
        paddingRight: '36px',
      }}
    >
      {units.map(u => <option key={u} value={u}>{u}</option>)}
    </select>
  )
}

/* ── Result card ─────────────────────────────────────────── */
function ResultCard({ result, cat, isLoggedIn }) {
  if (!result) return null

  const { type, data, q1, q2, targetUnit } = result

  let display = '', sub = ''
  let gradColor = 'linear-gradient(135deg, #d8a4ff 0%, #e879f9 100%)'
  let opLabel = ''

  if (type === 'convert') {
    const num = typeof data === 'object' ? data?.value : data
    display  = `${fmtNum(num)} ${targetUnit}`
    sub      = `${q1.value} ${q1.unit}  →  ${targetUnit}`
    opLabel  = `Convert · ${cap(cat)}`
    gradColor = 'linear-gradient(135deg, #d8a4ff 0%, #e879f9 100%)'
  } else if (type === 'compare') {
    const eq = data === true || String(data) === 'true'
    display  = eq ? '= Equal' : '≠ Not Equal'
    gradColor = eq
      ? 'linear-gradient(135deg, #86efac 0%, #34d399 100%)'
      : 'linear-gradient(135deg, #f87171 0%, #fb7185 100%)'
    sub     = `${q1.value} ${q1.unit}  vs  ${q2.value} ${q2.unit}`
    opLabel = `Compare · ${cap(cat)}`
  } else {
    const sym = CALC_OPS.find(o => o.id === type)?.symbol || ''
    const num = typeof data === 'object' ? data?.value : data
    display  = `${fmtNum(num)} ${BASE_UNITS[cat]}`
    sub      = `${q1.value} ${q1.unit} ${sym} ${q2.value} ${q2.unit}`
    opLabel  = `${cap(type)} · ${cap(cat)}`
  }

  return (
    <div
      className="top-accent-line mt-5 rounded-[22px] p-9 text-center relative overflow-hidden animate-fade-up"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)' }}
    >
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-72 h-40 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(147,51,234,0.1) 0%, transparent 70%)' }}
      />
      <p className="text-[11px] font-bold tracking-[0.18em] uppercase mb-3" style={{ color: 'var(--text-faint)' }}>
        {opLabel}
      </p>
      <p
        className="font-display font-bold leading-none mb-3"
        style={{
          fontSize: 'clamp(36px, 5.5vw, 58px)',
          background: gradColor,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 20px rgba(192,132,252,0.25))',
        }}
      >
        {display}
      </p>
      <p className="text-[14px]" style={{ color: 'var(--text-faint)' }}>{sub}</p>
      <p className="mt-4 text-[13px]" style={{ color: 'var(--text-faint)' }}>
        {isLoggedIn ? (
          <span style={{ color: 'var(--ok)' }}>✓ Saved to your history</span>
        ) : (
          <>Want to save this?{' '}
            <Link to="/login" style={{ color: 'var(--accent)' }}>Sign in</Link> or{' '}
            <Link to="/register" style={{ color: 'var(--accent)' }}>register free</Link>.
          </>
        )}
      </p>
    </div>
  )
}

/* ── Main page ───────────────────────────────────────────── */
export default function Home() {
  usePageTitle('Calculator')
  const { isLoggedIn } = useAuth()

  // mode: 'calculate' | 'convert'
  const [mode, setMode]   = useState('calculate')
  const [cat, setCat]     = useState('length')
  const [op, setOp]       = useState('compare')

  // Calculate mode state
  const [v1, setV1]   = useState('')
  const [v2, setV2]   = useState('')
  const [u1, setU1]   = useState(UNITS.length[0])
  const [u2, setU2]   = useState(UNITS.length[0])

  // Convert mode state
  const [cv, setCv]         = useState('')          // value to convert
  const [fromUnit, setFrom] = useState(UNITS.length[0])
  const [toUnit, setTo]     = useState(UNITS.length[1])

  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const isTemp   = cat === 'temperature'
  const activeOp = isTemp ? 'compare' : op

  /* ── Handlers ── */
  function handleMode(m) {
    setMode(m); setResult(null); setError('')
  }

  function handleCat(c) {
    setCat(c)
    setU1(UNITS[c][0]); setU2(UNITS[c][0])
    setFrom(UNITS[c][0]); setTo(UNITS[c][1] || UNITS[c][0])
    setResult(null); setError('')
    if (c === 'temperature') setOp('compare')
  }

  function handleOp(o) {
    if (isTemp && o !== 'compare') return
    setOp(o); setResult(null); setError('')
  }

  /* ── Calculate action ── */
  async function calculate() {
    if (v1 === '' || v2 === '') { setError('Please enter both values.'); return }
    const q1 = { value: parseFloat(v1), unit: u1, category: cat }
    const q2 = { value: parseFloat(v2), unit: u2, category: cat }
    setLoading(true); setError(''); setResult(null)
    let res
    try {
      if (activeOp === 'compare')       res = await api.compare(q1, q2)
      else if (activeOp === 'add')      res = await api.add(q1, q2)
      else if (activeOp === 'subtract') res = await api.subtract(q1, q2)
      else                              res = await api.divide(q1, q2)
    } finally { setLoading(false) }

    if (!res.ok) { setError(res.error || 'Something went wrong.'); return }
    setResult({ type: activeOp, data: res.data, q1, q2 })
  }

  /* ── Convert action ── */
  async function convert() {
    if (cv === '') { setError('Please enter a value to convert.'); return }
    if (fromUnit === toUnit) { setError('From and To units are the same — no conversion needed.'); return }
    const q1 = { value: parseFloat(cv), unit: fromUnit, category: cat }
    setLoading(true); setError(''); setResult(null)
    let res
    try {
      res = await api.convert(q1, toUnit)
    } finally { setLoading(false) }

    if (!res.ok) { setError(res.error || 'Conversion failed.'); return }
    setResult({ type: 'convert', data: res.data, q1, targetUnit: toUnit })
  }

  /* ── Swap from/to units ── */
  function swapUnits() {
    setFrom(toUnit); setTo(fromUnit)
    setResult(null); setError('')
  }

  /* ── Render ── */
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <Navbar />

      {/* ── Hero ── */}
      <header className="max-w-[1100px] mx-auto px-10 pt-24 pb-16 relative">
        <div className="absolute right-0 top-10 w-[480px] h-[480px] rounded-full pointer-events-none orbital-ring" />
        <div
          className="absolute right-24 top-36 w-[280px] h-[280px] rounded-full pointer-events-none"
          style={{ border: '1px solid var(--accent-border)', opacity: 0.4 }}
        />

        <span className="eyebrow-badge mb-6 animate-fade-up" style={{ animationDelay: '0ms' }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: 'var(--accent)' }} />
          Precision Measurement Engine
        </span>

        <h1
          className="font-display font-bold leading-none mb-6 animate-fade-up"
          style={{ fontSize: 'clamp(52px, 7.5vw, 92px)', letterSpacing: '-0.03em', color: 'var(--text)', animationDelay: '100ms' }}
        >
          Convert.<br />Compare.<br />
          <em className="not-italic text-gradient">Calculate.</em>
        </h1>

        <p
          className="text-[18px] mb-8 max-w-[440px] leading-relaxed animate-fade-up"
          style={{ color: 'var(--text-muted)', animationDelay: '200ms' }}
        >
          Length · Weight · Volume · Temperature — all in one place.
        </p>

        <div className="flex gap-2.5 flex-wrap animate-fade-up" style={{ animationDelay: '300ms' }}>
          {['No login needed', 'Real-time results', 'History for members'].map(b => (
            <span
              key={b}
              className="text-[12px] font-medium px-4 py-1.5 rounded-full transition-all duration-200"
              style={{ color: 'var(--text-faint)', border: '1px solid var(--border-mid)', background: 'var(--bg-card)' }}
            >
              {b}
            </span>
          ))}
        </div>
      </header>

      {/* ── Calculator ── */}
      <main className="max-w-[880px] mx-auto px-10 pb-28 animate-fade-up" style={{ animationDelay: '350ms' }}>

        {/* ── Mode toggle: Calculate | Convert ── */}
        <div
          className="flex gap-1.5 rounded-[28px] p-1.5 mb-4"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
        >
          {[
            { id: 'calculate', label: 'Calculate', icon: '🔢' },
            { id: 'convert',   label: 'Convert',   icon: '🔄' },
          ].map(m => (
            <button
              key={m.id}
              onClick={() => handleMode(m.id)}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-[22px] text-[14px] font-display font-semibold transition-all duration-200"
              style={
                mode === m.id
                  ? {
                      color: 'var(--accent-bright)',
                      background: 'linear-gradient(135deg, rgba(147,51,234,0.25), rgba(192,132,252,0.15))',
                      boxShadow: 'inset 0 0 0 1px var(--accent-border), 0 2px 12px rgba(147,51,234,0.15)',
                    }
                  : { color: 'var(--text-faint)' }
              }
            >
              <span>{m.icon}</span> {m.label}
            </button>
          ))}
        </div>

        {/* ── Category tabs ── */}
        <div
          className="flex gap-1.5 rounded-[28px] p-1.5 mb-3.5"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
        >
          {CATEGORIES.map(c => (
            <button
              key={c.id}
              onClick={() => handleCat(c.id)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[22px] text-[13px] font-display font-semibold transition-all duration-200"
              style={
                cat === c.id
                  ? {
                      color: 'var(--accent-bright)',
                      background: 'linear-gradient(135deg, rgba(147,51,234,0.22), rgba(192,132,252,0.12))',
                      boxShadow: 'inset 0 0 0 1px var(--accent-border)',
                    }
                  : { color: 'var(--text-faint)' }
              }
            >
              <span className="text-base">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>

        {/* ── CALCULATE MODE ── */}
        {mode === 'calculate' && (
          <>
            {/* Operation strip */}
            <div className="flex gap-1.5 mb-5">
              {CALC_OPS.map(o => (
                <button
                  key={o.id}
                  onClick={() => handleOp(o.id)}
                  disabled={isTemp && o.id !== 'compare'}
                  className="px-5 py-2 rounded-full text-[13px] font-medium transition-all duration-200 border disabled:opacity-30 disabled:cursor-not-allowed"
                  style={
                    activeOp === o.id
                      ? { color: 'var(--accent-bright)', background: 'var(--accent-dim)', borderColor: 'var(--accent-border)', fontWeight: 600, boxShadow: '0 0 16px rgba(192,132,252,0.12)' }
                      : { color: 'var(--text-faint)', borderColor: 'transparent' }
                  }
                >
                  {o.label}
                </button>
              ))}
            </div>

            {/* Temperature warning */}
            {isTemp && (
              <div
                className="mb-5 px-4 py-3 rounded-[9px] text-[13px]"
                style={{ color: 'var(--warn)', background: 'rgba(252,211,77,0.07)', border: '1px solid rgba(252,211,77,0.2)' }}
              >
                ⚠ Temperature supports Compare only — Addition, Subtraction and Division are not applicable.
              </div>
            )}

            {/* Input panel */}
            <div
              className="rounded-[22px] p-9 relative overflow-hidden"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            >
              <div
                className="absolute -top-16 -right-16 w-48 h-48 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.12) 0%, transparent 70%)' }}
              />

              <div className="grid grid-cols-[1fr_52px_1fr] gap-4 mb-7 items-end">
                {/* Qty 1 */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-[11px] font-bold tracking-[0.14em] uppercase" style={{ color: 'var(--text-faint)' }}>
                    First Quantity
                  </label>
                  <input
                    type="number" value={v1} onChange={e => setV1(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && calculate()}
                    placeholder="0" step="any"
                    className="input-base px-4 py-4 rounded-[14px] font-display font-semibold w-full"
                    style={{ fontSize: '26px', letterSpacing: '-0.02em' }}
                  />
                  <UnitSelect value={u1} onChange={setU1} units={UNITS[cat]} />
                </div>

                {/* Operator symbol */}
                <div
                  className="text-center pb-3 font-display font-bold text-[28px] self-end"
                  style={{ color: 'var(--accent)', textShadow: '0 0 20px var(--accent-glow)' }}
                >
                  {CALC_OPS.find(o => o.id === activeOp)?.symbol}
                </div>

                {/* Qty 2 */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-[11px] font-bold tracking-[0.14em] uppercase" style={{ color: 'var(--text-faint)' }}>
                    Second Quantity
                  </label>
                  <input
                    type="number" value={v2} onChange={e => setV2(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && calculate()}
                    placeholder="0" step="any"
                    className="input-base px-4 py-4 rounded-[14px] font-display font-semibold w-full"
                    style={{ fontSize: '26px', letterSpacing: '-0.02em' }}
                  />
                  <UnitSelect value={u2} onChange={setU2} units={UNITS[cat]} />
                </div>
              </div>

              {error && (
                <div
                  className="mb-5 px-4 py-3 rounded-[9px] text-[13px] animate-fade-in"
                  style={{ color: 'var(--bad)', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.2)' }}
                >
                  {error}
                </div>
              )}

              <button
                onClick={calculate} disabled={loading}
                className="btn-purple w-full py-[18px] rounded-[14px] text-[16px]"
              >
                {loading
                  ? <><span className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin inline-block" />Calculating…</>
                  : <>Calculate <span className="text-[18px]">→</span></>
                }
              </button>
            </div>
          </>
        )}

        {/* ── CONVERT MODE ── */}
        {mode === 'convert' && (
          <div
            className="rounded-[22px] p-9 relative overflow-hidden"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
          >
            {/* Corner glow */}
            <div
              className="absolute -top-16 -right-16 w-48 h-48 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.12) 0%, transparent 70%)' }}
            />
            {/* Bottom left glow */}
            <div
              className="absolute -bottom-12 -left-12 w-36 h-36 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(192,132,252,0.08) 0%, transparent 70%)' }}
            />

            {/* Section title */}
            <div className="flex items-center gap-3 mb-7">
              <div
                className="w-8 h-8 rounded-[9px] flex items-center justify-center text-base shrink-0"
                style={{ background: 'var(--accent-dim)', border: '1px solid var(--accent-border)' }}
              >
                🔄
              </div>
              <div>
                <p className="font-display font-semibold text-[15px]" style={{ color: 'var(--text)' }}>
                  Unit Converter
                </p>
                <p className="text-[12px]" style={{ color: 'var(--text-faint)' }}>
                  Convert a single value from one unit to another
                </p>
              </div>
            </div>

            {/* Value input (full width) */}
            <div className="mb-5">
              <label className="text-[11px] font-bold tracking-[0.14em] uppercase block mb-2" style={{ color: 'var(--text-faint)' }}>
                Value to Convert
              </label>
              <input
                type="number" value={cv} onChange={e => setCv(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && convert()}
                placeholder="Enter a number…" step="any"
                className="input-base px-5 py-4 rounded-[14px] font-display font-semibold w-full"
                style={{ fontSize: '28px', letterSpacing: '-0.02em' }}
              />
            </div>

            {/* From → To unit row */}
            <div className="grid grid-cols-[1fr_auto_1fr] gap-3 mb-7 items-end">
              {/* From */}
              <div>
                <label className="text-[11px] font-bold tracking-[0.14em] uppercase block mb-2" style={{ color: 'var(--text-faint)' }}>
                  From
                </label>
                <UnitSelect value={fromUnit} onChange={v => { setFrom(v); setResult(null); setError('') }} units={UNITS[cat]} />
              </div>

              {/* Swap button */}
              <div className="flex items-end pb-0.5">
                <button
                  onClick={swapUnits}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all duration-200"
                  style={{ background: 'var(--accent-dim)', border: '1px solid var(--accent-border)', color: 'var(--accent)' }}
                  title="Swap units"
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(192,132,252,0.22)'; e.currentTarget.style.transform = 'rotate(180deg)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent-dim)'; e.currentTarget.style.transform = '' }}
                >
                  ⇄
                </button>
              </div>

              {/* To */}
              <div>
                <label className="text-[11px] font-bold tracking-[0.14em] uppercase block mb-2" style={{ color: 'var(--text-faint)' }}>
                  To
                </label>
                <UnitSelect value={toUnit} onChange={v => { setTo(v); setResult(null); setError('') }} units={UNITS[cat]} />
              </div>
            </div>

            {/* Quick conversion reference pills */}
            <div className="mb-6">
              <p className="text-[11px] font-bold tracking-[0.12em] uppercase mb-2.5" style={{ color: 'var(--text-faint)' }}>
                Quick select
              </p>
              <div className="flex gap-2 flex-wrap">
                {getQuickPairs(cat).map(([from, to]) => (
                  <button
                    key={`${from}-${to}`}
                    onClick={() => { setFrom(from); setTo(to); setResult(null); setError('') }}
                    className="text-[12px] px-3 py-1.5 rounded-full transition-all duration-200"
                    style={
                      fromUnit === from && toUnit === to
                        ? { background: 'var(--accent-dim)', border: '1px solid var(--accent-border)', color: 'var(--accent-bright)' }
                        : { background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }
                    }
                    onMouseEnter={e => {
                      if (!(fromUnit === from && toUnit === to)) {
                        e.currentTarget.style.borderColor = 'var(--accent-border)'
                        e.currentTarget.style.color = 'var(--accent)'
                      }
                    }}
                    onMouseLeave={e => {
                      if (!(fromUnit === from && toUnit === to)) {
                        e.currentTarget.style.borderColor = 'var(--border-subtle)'
                        e.currentTarget.style.color = 'var(--text-muted)'
                      }
                    }}
                  >
                    {from} → {to}
                  </button>
                ))}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div
                className="mb-5 px-4 py-3 rounded-[9px] text-[13px] animate-fade-in"
                style={{ color: 'var(--bad)', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.2)' }}
              >
                {error}
              </div>
            )}

            {/* Convert button */}
            <button
              onClick={convert} disabled={loading}
              className="btn-purple w-full py-[18px] rounded-[14px] text-[16px]"
            >
              {loading
                ? <><span className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin inline-block" />Converting…</>
                : <>Convert <span className="text-[18px]">→</span></>
              }
            </button>
          </div>
        )}

        {/* Result card (shared between both modes) */}
        <ResultCard result={result} cat={cat} isLoggedIn={isLoggedIn} />

      </main>

      {/* ── Features section ── */}
      <section
        className="py-20 px-10 relative overflow-hidden"
        style={{ background: 'var(--bg-card)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[200px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(147,51,234,0.06) 0%, transparent 70%)' }}
        />
        <div
          className="max-w-[1100px] mx-auto grid grid-cols-4 relative z-10"
          style={{
            gap: '2px',
            background: 'var(--border-subtle)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '22px',
            overflow: 'hidden',
          }}
        >
          {[
            { num: '01', title: 'Unit Converter',     desc: 'Instantly convert any value from one unit to another — feet to centimetres, litres to gallons and more.' },
            { num: '02', title: 'Compare & Calculate', desc: 'Compare equality, add, subtract, or divide quantities — with smart restrictions for temperature.' },
            { num: '03', title: 'All 4 categories',    desc: 'Length, Weight, Volume and Temperature supported in every mode.' },
            { num: '04', title: 'Saved history',        desc: 'Register free and every calculation or conversion is stored. Filter and search your past results.' },
          ].map(f => (
            <div
              key={f.num}
              className="p-8 transition-colors duration-200"
              style={{ background: 'var(--bg-card)' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-input)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-card)'}
            >
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] mb-4" style={{ color: 'var(--accent)' }}>
                {f.num}
                <div className="flex-1 h-px" style={{ background: 'var(--accent-border)' }} />
              </div>
              <h3 className="font-display text-[17px] font-semibold mb-2" style={{ color: 'var(--text)' }}>{f.title}</h3>
              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="flex items-center justify-between px-10 py-8 text-[13px]"
        style={{ color: 'var(--text-faint)', borderTop: '1px solid var(--border-subtle)' }}
      >
        <span>© 2026 Quantix</span>
        <Link to="/register" style={{ color: 'var(--accent)' }}>Create free account</Link>
      </footer>
    </div>
  )
}

/* ── Quick pair suggestions per category ── */
function getQuickPairs(cat) {
  const pairs = {
    length: [
      ['Feet', 'Inch'],
      ['Meter', 'Centimeter'],
      ['Yard', 'Feet'],
      ['Centimeter', 'Inch'],
      ['Feet', 'Centimeter'],
    ],
    weight: [
      ['Kilogram', 'Gram'],
      ['Kilogram', 'Pound'],
      ['Pound', 'Gram'],
    ],
    volume: [
      ['Litre', 'Millilitre'],
      ['Gallon', 'Litre'],
      ['Litre', 'Gallon'],
      ['Gallon', 'Millilitre'],
    ],
    temperature: [
      ['Celsius', 'Fahrenheit'],
      ['Fahrenheit', 'Celsius'],
      ['Celsius', 'Kelvin'],
      ['Kelvin', 'Celsius'],
    ],
  }
  // Filter to only units that exist for this category
  const valid = UNITS[cat]
  return (pairs[cat] || []).filter(([f, t]) => valid.includes(f) && valid.includes(t))
}