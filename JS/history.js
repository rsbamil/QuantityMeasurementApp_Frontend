/* history.js */

const PAGE_SIZE = 10;

let allRecords  = [];
let filtered    = [];
let sortCol     = 'id';
let sortDir     = 'desc';
let currentPage = 1;

const CAT_ICONS = { length:'📏', weight:'⚖️', volume:'🧪', temperature:'🌡️' };
const OP_ICONS  = { compare:'≟', addition:'+', subtract:'−', division:'÷' };

document.addEventListener('DOMContentLoaded', async () => {

  /* Check auth */
  if (!Auth.isLoggedIn()) {
    document.getElementById('auth-gate').style.display = 'flex';
    document.getElementById('table-loading').style.display = 'none';
    return;
  }

  /* Greet */
  const name = Auth.getUsernameFromToken();
  if (name) document.getElementById('dash-greeting').textContent = `Hello, ${name} —`;

  /* Load */
  await loadHistory();

  /* Filters */
  document.getElementById('search-input').addEventListener('input', applyFilters);
  document.getElementById('filter-cat').addEventListener('change', applyFilters);
  document.getElementById('filter-op').addEventListener('change', applyFilters);
  document.getElementById('filter-clear').addEventListener('click', clearFilters);

  /* Sort headers */
  document.querySelectorAll('th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (sortCol === col) {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        sortCol = col;
        sortDir = 'desc';
      }
      updateSortHeaders();
      renderPage();
    });
  });
});

async function loadHistory() {
  const result = await Api.getHistory();

  document.getElementById('table-loading').style.display = 'none';

  if (!result.ok) {
    if (result.status === 401) {
      Auth.clearSession();
      window.location.href = 'login.html?next=history.html';
      return;
    }
    showEmpty('error');
    return;
  }

  allRecords = Array.isArray(result.data) ? result.data : [];

  if (allRecords.length === 0) {
    showEmpty('empty');
    return;
  }

  computeStats();
  renderChart();
  filtered = [...allRecords];
  sortRecords();
  renderPage();
}

function computeStats() {
  const total = allRecords.length;
  document.getElementById('stat-total').textContent = total;

  /* Top category */
  const catCount = {};
  allRecords.forEach(r => catCount[r.category] = (catCount[r.category] || 0) + 1);
  const topCat = Object.entries(catCount).sort((a,b) => b[1]-a[1])[0];
  document.getElementById('stat-cat').textContent = topCat ? cap(topCat[0]) : '—';

  /* Top operation */
  const opCount = {};
  allRecords.forEach(r => opCount[r.operation] = (opCount[r.operation] || 0) + 1);
  const topOp = Object.entries(opCount).sort((a,b) => b[1]-a[1])[0];
  document.getElementById('stat-op').textContent = topOp ? cap(topOp[0]) : '—';

  /* Most recent */
  const last = allRecords[allRecords.length - 1];
  document.getElementById('stat-recent').textContent = last
    ? `${cap(last.category)}`
    : '—';
}

function renderChart() {
  const cats = ['length', 'weight', 'volume', 'temperature'];
  const counts = {};
  cats.forEach(c => counts[c] = 0);
  allRecords.forEach(r => {
    const k = (r.category || '').toLowerCase();
    if (counts[k] !== undefined) counts[k]++;
  });

  const max = Math.max(...Object.values(counts), 1);
  const wrap = document.getElementById('chart-wrap');
  const bars = document.getElementById('chart-bars');

  bars.innerHTML = cats.map(cat => `
    <div class="chart-bar-row">
      <div class="chart-bar-label">${CAT_ICONS[cat]} ${cap(cat)}</div>
      <div class="chart-bar-track">
        <div class="chart-bar-fill" style="width:${(counts[cat]/max)*100}%"></div>
      </div>
      <div class="chart-bar-count">${counts[cat]}</div>
    </div>
  `).join('');

  wrap.style.display = 'block';
}

function applyFilters() {
  const search = document.getElementById('search-input').value.toLowerCase();
  const cat    = document.getElementById('filter-cat').value.toLowerCase();
  const op     = document.getElementById('filter-op').value.toLowerCase();

  filtered = allRecords.filter(r => {
    const matchCat = !cat || (r.category || '').toLowerCase() === cat;
    const matchOp  = !op  || (r.operation || '').toLowerCase() === op;
    const matchQ   = !search || [
      r.category, r.operation, r.unit1, r.unit2, r.result
    ].some(v => String(v || '').toLowerCase().includes(search));
    return matchCat && matchOp && matchQ;
  });

  currentPage = 1;
  sortRecords();
  renderPage();
}

function clearFilters() {
  document.getElementById('search-input').value = '';
  document.getElementById('filter-cat').value = '';
  document.getElementById('filter-op').value = '';
  filtered = [...allRecords];
  currentPage = 1;
  sortRecords();
  renderPage();
}

function sortRecords() {
  filtered.sort((a, b) => {
    let va = a[sortCol], vb = b[sortCol];
    if (typeof va === 'string') va = va.toLowerCase();
    if (typeof vb === 'string') vb = vb.toLowerCase();
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });
}

function updateSortHeaders() {
  document.querySelectorAll('th.sortable').forEach(th => {
    th.classList.remove('sort-asc', 'sort-desc');
    if (th.dataset.col === sortCol) {
      th.classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
    }
  });
}

function renderPage() {
  const table  = document.getElementById('hist-table');
  const noRes  = document.getElementById('table-no-results');
  const empty  = document.getElementById('table-empty');
  const tbody  = document.getElementById('hist-tbody');

  if (filtered.length === 0) {
    table.style.display = 'none';
    noRes.style.display = 'block';
    empty.style.display = 'none';
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  noRes.style.display = 'none';
  empty.style.display = 'none';
  table.style.display = 'table';

  const start = (currentPage - 1) * PAGE_SIZE;
  const page  = filtered.slice(start, start + PAGE_SIZE);

  tbody.innerHTML = page.map((r, i) => `
    <tr style="animation-delay:${i * 0.03}s">
      <td style="color:var(--text3);font-size:12px">${r.id}</td>
      <td><span class="cat-badge cat-${(r.category||'').toLowerCase()}">${CAT_ICONS[(r.category||'').toLowerCase()] || ''} ${cap(r.category)}</span></td>
      <td><span class="op-badge">${OP_ICONS[(r.operation||'').toLowerCase()] || ''} ${cap(r.operation)}</span></td>
      <td>${fmt(r.value1)} <span style="color:var(--text3);font-size:12px">${r.unit1}</span></td>
      <td>${fmt(r.value2)} <span style="color:var(--text3);font-size:12px">${r.unit2}</span></td>
      <td><span class="result-num">${fmt(r.result)}</span></td>
    </tr>
  `).join('');

  renderPagination();
}

function renderPagination() {
  const total = Math.ceil(filtered.length / PAGE_SIZE);
  const pag   = document.getElementById('pagination');

  if (total <= 1) { pag.innerHTML = ''; return; }

  let html = `<button class="page-btn" ${currentPage===1?'disabled':''} onclick="goPage(${currentPage-1})">‹</button>`;

  for (let p = 1; p <= total; p++) {
    if (total > 7 && Math.abs(p - currentPage) > 2 && p !== 1 && p !== total) {
      if (p === currentPage - 3 || p === currentPage + 3) html += `<span style="padding:0 4px;color:var(--text3)">…</span>`;
      continue;
    }
    html += `<button class="page-btn ${p===currentPage?'active':''}" onclick="goPage(${p})">${p}</button>`;
  }

  html += `<button class="page-btn" ${currentPage===total?'disabled':''} onclick="goPage(${currentPage+1})">›</button>`;
  pag.innerHTML = html;
}

function goPage(p) {
  currentPage = p;
  renderPage();
  document.querySelector('.table-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showEmpty(type) {
  const empty  = document.getElementById('table-empty');
  const noRes  = document.getElementById('table-no-results');
  const table  = document.getElementById('hist-table');
  const chart  = document.getElementById('chart-wrap');
  const stats  = document.getElementById('stats-row');
  table.style.display  = 'none';
  noRes.style.display  = 'none';
  chart.style.display  = 'none';
  if (type === 'empty') {
    empty.style.display = 'block';
    ['stat-total','stat-cat','stat-op','stat-recent'].forEach(id => {
      document.getElementById(id).textContent = '0';
    });
  } else {
    empty.querySelector('.empty-icon').textContent = '⚠️';
    empty.querySelector('p').innerHTML = 'Could not load history. Make sure the backend is running.';
    empty.style.display = 'block';
  }
}

/* Helpers */
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function fmt(n) { return n !== undefined && n !== null ? parseFloat(parseFloat(n).toFixed(6)).toString() : '—'; }