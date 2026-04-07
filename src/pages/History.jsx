import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import { api } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'

const PAGE_SIZE = 10
const CAT_ICONS = { length:'📏', weight:'⚖️', volume:'🧪', temperature:'🌡️' }
const OP_ICONS  = { compare:'≟', addition:'+', subtract:'−', division:'÷' }
const CAT_COLORS = {
  length:      'bg-blue-400/10 text-blue-300 border-blue-400/20',
  weight:      'bg-purple-400/10 text-purple-300 border-purple-400/20',
  volume:      'bg-emerald-400/10 text-emerald-300 border-emerald-400/20',
  temperature: 'bg-orange-400/10 text-orange-300 border-orange-400/20',
}

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : '' }
function fmt(n) { return n != null ? parseFloat(parseFloat(n).toFixed(6)).toString() : '—' }

export default function History() {
  const { isLoggedIn, getUsername } = useAuth()
  const navigate = useNavigate()

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')

  const [search, setSearch]   = useState('')
  const [catFil, setCatFil]   = useState('')
  const [opFil, setOpFil]     = useState('')
  const [sortCol, setSortCol] = useState('id')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage]       = useState(1)

  usePageTitle('History')
  const username = getUsername()

  useEffect(() => {
    if (!isLoggedIn) return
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

  /* ── Stats ── */
  const stats = useMemo(() => {
    if (!records.length) return { total: 0, topCat: '—', topOp: '—', lastCat: '—' }
    const catCount = {}, opCount = {}
    records.forEach(r => {
      catCount[r.category] = (catCount[r.category] || 0) + 1
      opCount[r.operation] = (opCount[r.operation] || 0) + 1
    })
    const topCat = Object.entries(catCount).sort((a,b)=>b[1]-a[1])[0]?.[0]
    const topOp  = Object.entries(opCount).sort((a,b)=>b[1]-a[1])[0]?.[0]
    const last   = records[records.length - 1]
    return { total: records.length, topCat: cap(topCat), topOp: cap(topOp), lastCat: cap(last?.category) }
  }, [records])

  /* ── Chart data ── */
  const chartData = useMemo(() => {
    const cats = ['length','weight','volume','temperature']
    const counts = Object.fromEntries(cats.map(c => [c, 0]))
    records.forEach(r => { if (counts[r.category?.toLowerCase()] !== undefined) counts[r.category.toLowerCase()]++ })
    const max = Math.max(...Object.values(counts), 1)
    return cats.map(c => ({ cat: c, count: counts[c], pct: (counts[c]/max)*100 }))
  }, [records])

  /* ── Filtered + sorted ── */
  const filtered = useMemo(() => {
    let r = records.filter(row => {
      const mc = !catFil || row.category?.toLowerCase() === catFil
      const mo = !opFil  || row.operation?.toLowerCase() === opFil
      const ms = !search || [row.category, row.operation, row.unit1, row.unit2, row.result]
        .some(v => String(v||'').toLowerCase().includes(search.toLowerCase()))
      return mc && mo && ms
    })
    r = [...r].sort((a,b) => {
      let va = a[sortCol], vb = b[sortCol]
      if (typeof va === 'string') { va = va.toLowerCase(); vb = vb.toLowerCase() }
      if (va < vb) return sortDir === 'asc' ? -1 : 1
      if (va > vb) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return r
  }, [records, search, catFil, opFil, sortCol, sortDir])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageRows   = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)

  function handleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('desc') }
  }
  function clearFilters() { setSearch(''); setCatFil(''); setOpFil(''); setPage(1) }

  /* ── Auth gate ── */
  if (!isLoggedIn) return (
    <div className="min-h-screen">
      <Navbar />
      <div className="fixed inset-0 bg-bg/90 backdrop-blur-xl flex items-center justify-center z-50">
        <div className="bg-bg-2 border border-[rgba(192,132,252,0.2)] rounded-[32px] p-14
          max-w-[420px] w-[90%] text-center relative overflow-hidden animate-fade-up"
          style={{ boxShadow: '0 0 80px rgba(147,51,234,0.15)' }}>
          <div className="absolute top-0 left-0 right-0 h-[2px] rounded-t-full"
            style={{ background: 'linear-gradient(90deg,transparent,#c084fc,#d8a4ff,#c084fc,transparent)' }} />
          <div className="text-5xl mb-6">🔒</div>
          <h2 className="font-display text-[26px] font-bold text-ink mb-3">Sign in to view history</h2>
          <p className="text-[14px] text-ink-2 mb-8 leading-relaxed">
            History is available to registered users. The calculator is free for everyone!
          </p>
          <div className="flex flex-col gap-3 mb-5">
            <Link to="/login" className="btn-pu py-4 rounded-[14px] text-[15px] text-center no-underline
              flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#9333ea,#a855f7,#c084fc)', boxShadow: '0 4px 24px rgba(147,51,234,0.3)' }}>
              Sign In
            </Link>
            <Link to="/register" className="py-3 rounded-[14px] border border-[rgba(192,132,252,0.18)]
              text-[14px] text-ink-2 text-center no-underline transition-all duration-200
              hover:text-pu-bright hover:border-[rgba(192,132,252,0.35)] hover:bg-[rgba(192,132,252,0.06)]">
              Register Free
            </Link>
          </div>
          <Link to="/" className="text-[13px] text-ink-3 hover:text-ink-2">← Back to Calculator</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Header */}
      <div className="bg-bg-2 border-b border-[rgba(192,132,252,0.08)] px-12 py-11 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.08) 0%, transparent 65%)' }} />
        <div className="max-w-[1200px] mx-auto flex items-center justify-between relative z-10">
          <div>
            <p className="text-[13px] font-medium text-pu mb-1 tracking-[0.02em]">
              Hello, {username || 'User'} —
            </p>
            <h1 className="font-display text-[30px] font-bold text-ink tracking-tight">
              Your Calculation History
            </h1>
          </div>
          <Link to="/" className="btn-pu px-5 py-2.5 rounded-full text-[13px] font-semibold text-white no-underline"
            style={{ background: 'linear-gradient(135deg,#9333ea,#a855f7,#c084fc)', boxShadow: '0 0 20px rgba(147,51,234,0.35)' }}>
            + New Calculation
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 divide-x divide-[rgba(192,132,252,0.08)]
        border-b border-[rgba(192,132,252,0.08)]">
        {[
          { num: stats.total,   label: 'Total Calculations' },
          { num: stats.topCat,  label: 'Top Category' },
          { num: stats.topOp,   label: 'Top Operation' },
          { num: stats.lastCat, label: 'Last Calculation' },
        ].map((s, i) => (
          <div key={i} className="bg-bg-2 px-10 py-8 transition-all duration-200
            hover:bg-bg-3 hover:-translate-y-0.5 group relative overflow-hidden">
            <div className="absolute bottom-0 left-0 right-0 h-[2px] scale-x-0 group-hover:scale-x-100
              transition-transform duration-300"
              style={{ background: 'linear-gradient(90deg,transparent,rgba(192,132,252,0.2),transparent)' }} />
            <p className="font-display font-bold text-[34px] leading-none mb-1.5 text-pu-gradient"
              style={{ background: 'linear-gradient(135deg, #d8a4ff, #e879f9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              {s.num || '—'}
            </p>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-ink-3">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="max-w-[1200px] mx-auto px-12 py-9">

        {/* Filter bar */}
        <div className="flex gap-2.5 mb-6 flex-wrap items-center">
          <div className="flex-1 min-w-[200px] flex items-center gap-2.5 bg-bg-2
            border border-[rgba(192,132,252,0.08)] rounded-[9px] px-4 py-2.5
            focus-within:border-pu focus-within:shadow-[0_0_0_3px_rgba(192,132,252,0.12)]
            transition-all duration-200">
            <svg width="16" height="16" className="text-ink-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search category, operation, units…"
              className="bg-transparent border-none outline-none text-[14px] text-ink
                placeholder:text-ink-3 w-full" />
          </div>

          {[
            { val: catFil, set: v => { setCatFil(v); setPage(1) },
              opts: [['','All Categories'],['length','Length'],['weight','Weight'],['volume','Volume'],['temperature','Temperature']] },
            { val: opFil, set: v => { setOpFil(v); setPage(1) },
              opts: [['','All Operations'],['compare','Compare'],['addition','Addition'],['subtract','Subtract'],['division','Division']] },
          ].map((sel, i) => (
            <select key={i} value={sel.val} onChange={e => sel.set(e.target.value)}
              className="bg-bg-2 border border-[rgba(192,132,252,0.08)] text-ink
                text-[13px] px-4 py-2.5 rounded-[9px] outline-none cursor-pointer
                focus:border-pu focus:shadow-[0_0_0_3px_rgba(192,132,252,0.12)]
                transition-all duration-200 appearance-none"
              style={{ paddingRight: '36px', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%235c5476' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}>
              {sel.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ))}

          <button onClick={clearFilters}
            className="px-4 py-2.5 border border-[rgba(192,132,252,0.18)] rounded-[9px]
              text-[13px] text-ink-2 font-medium transition-all duration-200
              hover:text-pu hover:border-[rgba(192,132,252,0.35)] hover:bg-[rgba(192,132,252,0.06)]">
            Clear
          </button>
        </div>

        {/* Chart */}
        {records.length > 0 && (
          <div className="bg-bg-2 border border-[rgba(192,132,252,0.08)] rounded-[14px] p-7 mb-6">
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-ink-3 mb-5">
              Breakdown by category
            </p>
            <div className="flex flex-col gap-3">
              {chartData.map(({ cat, count, pct }) => (
                <div key={cat} className="flex items-center gap-3.5">
                  <span className="text-[13px] text-ink-2 w-28 shrink-0">
                    {CAT_ICONS[cat]} {cap(cat)}
                  </span>
                  <div className="flex-1 h-1.5 bg-bg-4 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #9333ea, #d8a4ff)',
                        boxShadow: '0 0 8px rgba(192,132,252,0.4)'
                      }} />
                  </div>
                  <span className="text-[13px] text-ink-3 w-7 text-right shrink-0">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-bg-2 border border-[rgba(192,132,252,0.08)] rounded-[14px] overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="w-9 h-9 rounded-full border-2 border-[rgba(192,132,252,0.2)] border-t-pu animate-spin"
                style={{ boxShadow: '0 0 12px rgba(192,132,252,0.2)' }} />
              <span className="text-ink-2">Loading history…</span>
            </div>
          ) : loadErr ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="text-4xl">⚠️</div>
              <p className="text-ink-2">Could not load history. Make sure the backend is running.</p>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="text-4xl">📭</div>
              <p className="text-ink-2">No calculations yet. <Link to="/" className="text-pu hover:text-pu-bright">Make your first one!</Link></p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="text-4xl">🔍</div>
              <p className="text-ink-2">No results match your filters.</p>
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
                    <th key={i}
                      onClick={() => h.col && handleSort(h.col)}
                      className={`px-5 py-3.5 text-left text-[11px] font-bold tracking-[0.12em]
                        uppercase text-ink-3 border-b border-[rgba(192,132,252,0.08)]
                        bg-bg-2 whitespace-nowrap
                        ${h.col ? 'cursor-pointer hover:text-pu select-none' : ''}`}>
                      {h.label}
                      {h.col && (
                        <span className="ml-1 text-[10px]">
                          {sortCol === h.col ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r, i) => (
                  <tr key={r.id}
                    className="transition-colors duration-150 hover:bg-bg-3 animate-fade-up"
                    style={{ animationDelay: `${i * 30}ms` }}>
                    <td className="px-5 py-3.5 text-[12px] text-ink-3 border-b border-[rgba(192,132,252,0.08)]">
                      {r.id}
                    </td>
                    <td className="px-5 py-3.5 border-b border-[rgba(192,132,252,0.08)]">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                        text-[12px] font-semibold border ${CAT_COLORS[r.category?.toLowerCase()] || 'text-ink-2 border-[rgba(192,132,252,0.18)]'}`}>
                        {CAT_ICONS[r.category?.toLowerCase()]} {cap(r.category)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 border-b border-[rgba(192,132,252,0.08)]">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full
                        text-[12px] font-medium border border-[rgba(192,132,252,0.18)] text-ink-2">
                        {OP_ICONS[r.operation?.toLowerCase()]} {cap(r.operation)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[14px] text-ink-2 border-b border-[rgba(192,132,252,0.08)]">
                      {fmt(r.value1)} <span className="text-[12px] text-ink-3">{r.unit1}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[14px] text-ink-2 border-b border-[rgba(192,132,252,0.08)]">
                      {fmt(r.value2)} <span className="text-[12px] text-ink-3">{r.unit2}</span>
                    </td>
                    <td className="px-5 py-3.5 border-b border-[rgba(192,132,252,0.08)]">
                      <span className="font-display font-bold text-[15px]"
                        style={{ background: 'linear-gradient(135deg,#d8a4ff,#e879f9)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>
                        {fmt(r.result)}
                      </span>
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
            <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
              className="w-9 h-9 rounded-[9px] border border-[rgba(192,132,252,0.08)] bg-bg-2
                text-ink-2 text-[13px] flex items-center justify-center transition-all duration-200
                hover:border-[rgba(192,132,252,0.35)] hover:text-pu hover:bg-[rgba(192,132,252,0.06)]
                disabled:opacity-25 disabled:cursor-not-allowed">
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i+1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
              .reduce((acc, p, idx, arr) => {
                if (idx > 0 && arr[idx-1] !== p - 1) acc.push('…')
                acc.push(p); return acc
              }, [])
              .map((p, i) => p === '…'
                ? <span key={`e${i}`} className="px-1 text-ink-3">…</span>
                : (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-[9px] text-[13px] font-medium flex items-center justify-center
                      transition-all duration-200 border
                      ${page === p
                        ? 'text-white border-transparent font-bold'
                        : 'border-[rgba(192,132,252,0.08)] bg-bg-2 text-ink-2 hover:border-[rgba(192,132,252,0.35)] hover:text-pu hover:bg-[rgba(192,132,252,0.06)]'}`}
                    style={page === p ? {
                      background: 'linear-gradient(135deg,#9333ea,#c084fc)',
                      boxShadow: '0 0 16px rgba(147,51,234,0.4)'
                    } : {}}>
                    {p}
                  </button>
                )
              )}
            <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}
              className="w-9 h-9 rounded-[9px] border border-[rgba(192,132,252,0.08)] bg-bg-2
                text-ink-2 text-[13px] flex items-center justify-center transition-all duration-200
                hover:border-[rgba(192,132,252,0.35)] hover:text-pu hover:bg-[rgba(192,132,252,0.06)]
                disabled:opacity-25 disabled:cursor-not-allowed">
              ›
            </button>
          </div>
        )}
      </div>
    </div>
  )
}