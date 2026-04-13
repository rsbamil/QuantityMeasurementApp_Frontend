import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

const PAGE_SIZE = 10
const CAT_ICONS = { length: '📏', weight: '⚖️', volume: '🧪', temperature: '🌡️' }
const OP_ICONS  = { compare: '≟', addition: '+', subtract: '−', division: '÷', convert: '→' }
const SELECT_ARROW = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%235c5476' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : '' }
function fmt(n) { return n != null ? parseFloat(parseFloat(n).toFixed(6)).toString() : '—' }

function AuthGate() {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(7,7,9,0.9)', backdropFilter: 'blur(16px)' }}
    >
      <div
        className="top-accent-line max-w-[420px] w-[90%] rounded-[32px] p-14 text-center relative overflow-hidden animate-fade-up"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--accent-border)',
          boxShadow: '0 0 80px rgba(147,51,234,0.15)',
        }}
      >
        <div className="text-5xl mb-6">🔒</div>
        <h2 className="font-display text-[26px] font-bold mb-3" style={{ color: 'var(--text)' }}>
          Sign in to view history
        </h2>
        <p className="text-[14px] mb-8 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          History is available to registered users. The calculator is free for everyone!
        </p>
        <div className="flex flex-col gap-3 mb-5">
          <Link to="/login" className="btn-purple py-4 rounded-[14px] text-[15px] text-center no-underline">
            Sign In
          </Link>
          <Link
            to="/register"
            className="btn-outline py-3 rounded-[14px] text-[14px] text-center no-underline"
          >
            Register Free
          </Link>
        </div>
        <Link to="/" className="text-[13px]" style={{ color: 'var(--text-faint)' }}>
          ← Back to Calculator
        </Link>
      </div>
    </div>
  )
}

export default function History() {
  usePageTitle('History')
  const { isLoggedIn, getUsername } = useAuth()
  const navigate = useNavigate()
  const username = getUsername()

  const [records, setRecords]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [loadErr, setLoadErr]   = useState('')
  const [search, setSearch]     = useState('')
  const [catFil, setCatFil]     = useState('')
  const [opFil, setOpFil]       = useState('')
  const [sortCol, setSortCol]   = useState('id')
  const [sortDir, setSortDir]   = useState('desc')
  const [page, setPage]         = useState(1)

  useEffect(() => {
    if (!isLoggedIn) { setLoading(false); return }
    ;(async () => {
      const res = await api.history()
      setLoading(false)
      if (!res.ok) {
        if (res.status === 401) { navigate('/login?next=/history'); return }
        setLoadErr(res.error || 'Failed to load history.')
        return
      }
      setRecords(Array.isArray(res.data) ? res.data : [])
    })()
  }, [isLoggedIn])

  /* ── Computed stats ── */
  const stats = useMemo(() => {
    if (!records.length) return { total: 0, topCat: '—', topOp: '—', lastCat: '—' }
    const catCount = {}, opCount = {}
    records.forEach(r => {
      catCount[r.category] = (catCount[r.category] || 0) + 1
      opCount[r.operation] = (opCount[r.operation] || 0) + 1
    })
    const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0]?.[0]
    const topOp  = Object.entries(opCount).sort((a, b) => b[1] - a[1])[0]?.[0]
    const last   = records[records.length - 1]
    return { total: records.length, topCat: cap(topCat), topOp: cap(topOp), lastCat: cap(last?.category) }
  }, [records])

  /* ── Chart data ── */
  const chartData = useMemo(() => {
    const cats = ['length', 'weight', 'volume', 'temperature']
    const counts = Object.fromEntries(cats.map(c => [c, 0]))
    records.forEach(r => { if (r.category?.toLowerCase() in counts) counts[r.category.toLowerCase()]++ })
    const max = Math.max(...Object.values(counts), 1)
    return cats.map(c => ({ cat: c, count: counts[c], pct: (counts[c] / max) * 100 }))
  }, [records])

  /* ── Filtered + sorted ── */
  const filtered = useMemo(() => {
    let r = records.filter(row => {
      const mc = !catFil || row.category?.toLowerCase() === catFil
      const mo = !opFil  || row.operation?.toLowerCase() === opFil
      const ms = !search || [row.category, row.operation, row.unit1, row.unit2, row.result]
        .some(v => String(v || '').toLowerCase().includes(search.toLowerCase()))
      return mc && mo && ms
    })
    return [...r].sort((a, b) => {
      let va = a[sortCol], vb = b[sortCol]
      if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase() }
      if (va < vb) return sortDir === 'asc' ? -1 : 1
      if (va > vb) return sortDir === 'asc' ? 1 : -1
      return 0
    })
  }, [records, search, catFil, opFil, sortCol, sortDir])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageRows   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('desc') }
    setPage(1)
  }

  const inputStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-subtle)',
    color: 'var(--text)',
    outline: 'none',
    fontFamily: 'inherit',
  }

  const catBadgeClass = cat => {
    const map = { length: 'cat-length', weight: 'cat-weight', volume: 'cat-volume', temperature: 'cat-temperature' }
    return map[cat?.toLowerCase()] || ''
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <Navbar />

      {/* Auth gate */}
      {!isLoggedIn && !loading && <AuthGate />}

      {/* ── Dashboard header ── */}
      <div
        className="px-10 py-11 relative overflow-hidden"
        style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div
          className="absolute -right-24 -top-24 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.08) 0%, transparent 65%)' }}
        />
        <div className="max-w-[1200px] mx-auto flex items-center justify-between relative z-10">
          <div>
            <p className="text-[13px] font-medium mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.02em' }}>
              Hello, {username || 'User'} —
            </p>
            <h1 className="font-display text-[30px] font-bold" style={{ color: 'var(--text)', letterSpacing: '-0.02em' }}>
              Your Calculation History
            </h1>
          </div>
          <Link
            to="/"
            className="btn-purple px-5 py-2.5 rounded-full text-[13px] font-semibold text-white no-underline"
          >
            + New Calculation
          </Link>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div
        className="grid"
        style={{
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '1px',
          background: 'var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        {[
          { num: loading ? '…' : stats.total,   label: 'Total Calculations' },
          { num: loading ? '…' : stats.topCat,  label: 'Top Category' },
          { num: loading ? '…' : stats.topOp,   label: 'Top Operation' },
          { num: loading ? '…' : stats.lastCat, label: 'Last Calculation' },
        ].map((s, i) => (
          <div
            key={i}
            className="relative overflow-hidden px-10 py-8 transition-all duration-200 group"
            style={{ background: 'var(--bg-card)', cursor: 'default' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-input)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.transform = '' }}
          >
            {/* Bottom shine on hover */}
            <div
              className="absolute bottom-0 left-0 right-0 h-[2px] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(192,132,252,0.2), transparent)' }}
            />
            <p className="stat-num text-[34px] mb-1.5">{s.num || '—'}</p>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase" style={{ color: 'var(--text-faint)' }}>
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* ── Main content ── */}
      <div className="max-w-[1200px] mx-auto px-10 py-9">

        {/* Filter bar */}
        <div className="flex gap-2.5 mb-6 flex-wrap items-center">
          {/* Search */}
          <div
            className="flex-1 min-w-[200px] flex items-center gap-2.5 px-4 py-2.5 rounded-[9px] transition-all duration-200"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
            onFocusCapture={e => e.currentTarget.style.borderColor = 'var(--accent)'}
            onBlurCapture={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{ color: 'var(--text-faint)', flexShrink: 0 }}>
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search category, operation, units…"
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text)', fontFamily: 'inherit', fontSize: '14px', width: '100%' }}
            />
          </div>

          {/* Category filter */}
          <select
            value={catFil}
            onChange={e => { setCatFil(e.target.value); setPage(1) }}
            className="px-4 py-2.5 rounded-[9px] text-[13px] cursor-pointer appearance-none transition-all duration-200"
            style={{ ...inputStyle, paddingRight: '36px', backgroundImage: SELECT_ARROW, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
            onFocus={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px rgba(192,132,252,0.12)' }}
            onBlur={e => { e.target.style.borderColor = 'var(--border-subtle)'; e.target.style.boxShadow = '' }}
          >
            <option value="">All Categories</option>
            {['length','weight','volume','temperature'].map(c => <option key={c} value={c}>{cap(c)}</option>)}
          </select>

          {/* Operation filter */}
          <select
            value={opFil}
            onChange={e => { setOpFil(e.target.value); setPage(1) }}
            className="px-4 py-2.5 rounded-[9px] text-[13px] cursor-pointer appearance-none transition-all duration-200"
            style={{ ...inputStyle, paddingRight: '36px', backgroundImage: SELECT_ARROW, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
            onFocus={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px rgba(192,132,252,0.12)' }}
            onBlur={e => { e.target.style.borderColor = 'var(--border-subtle)'; e.target.style.boxShadow = '' }}
          >
            <option value="">All Operations</option>
            {[['compare','Compare'],['addition','Addition'],['subtract','Subtract'],['division','Division'],['convert','Convert']].map(([v,l]) =>
              <option key={v} value={v}>{l}</option>
            )}
          </select>

          <button
            onClick={() => { setSearch(''); setCatFil(''); setOpFil(''); setPage(1) }}
            className="px-4 py-2.5 rounded-[9px] text-[13px] font-medium transition-all duration-200"
            style={{ border: '1px solid var(--border-mid)', color: 'var(--text-muted)' }}
            onMouseEnter={e => { e.target.style.color = 'var(--accent)'; e.target.style.borderColor = 'var(--accent-border)'; e.target.style.background = 'var(--accent-dim2)' }}
            onMouseLeave={e => { e.target.style.color = 'var(--text-muted)'; e.target.style.borderColor = 'var(--border-mid)'; e.target.style.background = '' }}
          >
            Clear
          </button>
        </div>

        {/* Category chart */}
        {records.length > 0 && (
          <div
            className="rounded-[14px] p-7 mb-6"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
          >
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase mb-5" style={{ color: 'var(--text-faint)' }}>
              Breakdown by category
            </p>
            <div className="flex flex-col gap-3">
              {chartData.map(({ cat, count, pct }) => (
                <div key={cat} className="flex items-center gap-3.5">
                  <span className="text-[13px] w-28 shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {CAT_ICONS[cat]} {cap(cat)}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-hover)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #9333ea, #d8a4ff)',
                        boxShadow: '0 0 8px rgba(192,132,252,0.4)',
                      }}
                    />
                  </div>
                  <span className="text-[13px] w-7 text-right shrink-0" style={{ color: 'var(--text-faint)' }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="rounded-[14px] overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div
                className="w-9 h-9 rounded-full border-2 animate-spin"
                style={{ borderColor: 'var(--border-mid)', borderTopColor: 'var(--accent)', boxShadow: '0 0 12px rgba(192,132,252,0.2)' }}
              />
              <span style={{ color: 'var(--text-muted)' }}>Loading history…</span>
            </div>
          ) : loadErr ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="text-4xl">⚠️</div>
              <p style={{ color: 'var(--text-muted)' }}>Could not load history. Make sure the backend is running.</p>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="text-4xl">📭</div>
              <p style={{ color: 'var(--text-muted)' }}>
                No calculations yet.{' '}
                <Link to="/" style={{ color: 'var(--accent)' }}>Make your first one!</Link>
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="text-4xl">🔍</div>
              <p style={{ color: 'var(--text-muted)' }}>No results match your filters.</p>
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {[
                    { col: 'id',        label: '#' },
                    { col: 'category',  label: 'Category' },
                    { col: 'operation', label: 'Operation' },
                    { col: null,        label: 'Value 1' },
                    { col: null,        label: 'Value 2' },
                    { col: 'result',    label: 'Result' },
                  ].map((h, i) => (
                    <th
                      key={i}
                      onClick={() => h.col && handleSort(h.col)}
                      className="px-5 py-3.5 text-left whitespace-nowrap transition-colors duration-200"
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: 'var(--text-faint)',
                        borderBottom: '1px solid var(--border-subtle)',
                        background: 'var(--bg-card)',
                        cursor: h.col ? 'pointer' : 'default',
                        userSelect: 'none',
                      }}
                      onMouseEnter={e => { if (h.col) e.currentTarget.style.color = 'var(--accent)' }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-faint)' }}
                    >
                      {h.label}
                      {h.col && (
                        <span className="ml-1 text-[10px]" style={{ color: 'var(--text-faint)' }}>
                          {sortCol === h.col ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r, i) => (
                  <tr
                    key={r.id}
                    className="animate-fade-in transition-colors duration-150"
                    style={{ animationDelay: `${i * 25}ms` }}
                    onMouseEnter={e => e.currentTarget.querySelectorAll('td').forEach(td => td.style.background = 'var(--bg-input)')}
                    onMouseLeave={e => e.currentTarget.querySelectorAll('td').forEach(td => td.style.background = '')}
                  >
                    <td className="px-5 py-3.5 text-[12px]" style={{ color: 'var(--text-faint)', borderBottom: '1px solid var(--border-subtle)' }}>
                      {r.id}
                    </td>
                    <td className="px-5 py-3.5" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${catBadgeClass(r.category)}`}>
                        {CAT_ICONS[r.category?.toLowerCase()]} {cap(r.category)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <span
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[12px] font-medium"
                        style={{ border: '1px solid var(--border-mid)', color: 'var(--text-muted)' }}
                      >
                        {OP_ICONS[r.operation?.toLowerCase()]} {cap(r.operation)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[14px]" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                      {fmt(r.value1)}{' '}
                      <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>{r.unit1}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[14px]" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                      {fmt(r.value2)}{' '}
                      <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>{r.unit2}</span>
                    </td>
                    <td className="px-5 py-3.5" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <span className="result-cell">{fmt(r.result)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-8">
            <PageBtn onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</PageBtn>
            {getPaginationItems(page, totalPages).map((p, i) =>
              p === '…'
                ? <span key={`e${i}`} className="px-1" style={{ color: 'var(--text-faint)' }}>…</span>
                : <PageBtn key={p} active={p === page} onClick={() => setPage(p)}>{p}</PageBtn>
            )}
            <PageBtn onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</PageBtn>
          </div>
        )}

      </div>
    </div>
  )
}

/* ── Helpers ── */
function getPaginationItems(current, total) {
  return Array.from({ length: total }, (_, i) => i + 1)
    .filter(p => p === 1 || p === total || Math.abs(p - current) <= 2)
    .reduce((acc, p, idx, arr) => {
      if (idx > 0 && arr[idx - 1] !== p - 1) acc.push('…')
      acc.push(p)
      return acc
    }, [])
}

function PageBtn({ children, onClick, disabled, active }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-9 h-9 rounded-[9px] text-[13px] font-medium flex items-center justify-center transition-all duration-200 disabled:opacity-25 disabled:cursor-not-allowed"
      style={
        active
          ? { background: 'linear-gradient(135deg,#9333ea,#c084fc)', color: '#fff', fontWeight: 700, border: 'none', boxShadow: '0 0 16px rgba(147,51,234,0.4)' }
          : { background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }
      }
      onMouseEnter={e => {
        if (!active && !disabled) {
          e.currentTarget.style.borderColor = 'var(--accent-border)'
          e.currentTarget.style.color = 'var(--accent)'
          e.currentTarget.style.background = 'var(--accent-dim2)'
        }
      }}
      onMouseLeave={e => {
        if (!active) {
          e.currentTarget.style.borderColor = 'var(--border-subtle)'
          e.currentTarget.style.color = 'var(--text-muted)'
          e.currentTarget.style.background = 'var(--bg-card)'
        }
      }}
    >
      {children}
    </button>
  )
}