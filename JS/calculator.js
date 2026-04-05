/* calculator.js */

const UNITS = {
    length:      ['Feet', 'Inch', 'Yard', 'Centimeter'],
    weight:      ['Kilogram', 'Gram', 'Pound'],
    volume:      ['Litre', 'Millilitre', 'Gallon'],
    temperature: ['Celsius', 'Fahrenheit', 'Kelvin']
  };
  
  const OP_SYMBOLS = {
    compare:  '≟',
    add:      '+',
    subtract: '−',
    divide:   '÷'
  };
  
  const OP_LABELS = {
    compare:  'Comparing',
    add:      'Adding',
    subtract: 'Subtracting',
    divide:   'Dividing'
  };
  
  const CAT_ICONS = {
    length:      '📏',
    weight:      '⚖️',
    volume:      '🧪',
    temperature: '🌡️'
  };
  
  let currentCat = 'length';
  let currentOp  = 'compare';
  
  document.addEventListener('DOMContentLoaded', () => {
    /* Tab clicks */
    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        currentCat = btn.dataset.cat;
        populateUnits();
        updateTempNotice();
        hideResult();
      });
    });
  
    /* Op clicks */
    document.querySelectorAll('.op').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.op').forEach(o => o.classList.remove('active'));
        btn.classList.add('active');
        currentOp = btn.dataset.op;
        document.getElementById('op-symbol').textContent = OP_SYMBOLS[currentOp];
        updateTempNotice();
        hideResult();
      });
    });
  
    /* Calculate */
    document.getElementById('calc-btn').addEventListener('click', calculate);
  
    /* Allow enter in inputs */
    ['val1','val2'].forEach(id => {
      document.getElementById(id).addEventListener('keydown', e => {
        if (e.key === 'Enter') calculate();
      });
    });
  
    /* Init */
    populateUnits();
  });
  
  function populateUnits() {
    const units = UNITS[currentCat];
    ['unit1', 'unit2'].forEach(id => {
      const sel = document.getElementById(id);
      const prev = sel.value;
      sel.innerHTML = units.map(u => `<option value="${u}">${u}</option>`).join('');
      if (units.includes(prev)) sel.value = prev;
    });
  }
  
  function updateTempNotice() {
    const notice = document.getElementById('temp-notice');
    const isTemp = currentCat === 'temperature';
    const isBad  = isTemp && currentOp !== 'compare';
    notice.style.display = isTemp ? 'block' : 'none';
  
    document.querySelectorAll('.op').forEach(o => {
      const op = o.dataset.op;
      if (isTemp && op !== 'compare') {
        o.style.opacity = '0.35';
        o.style.pointerEvents = 'none';
      } else {
        o.style.opacity = '';
        o.style.pointerEvents = '';
      }
    });
  
    /* Force compare when switching to temperature */
    if (isTemp && currentOp !== 'compare') {
      document.querySelectorAll('.op').forEach(o => o.classList.remove('active'));
      document.querySelector('.op[data-op="compare"]').classList.add('active');
      currentOp = 'compare';
      document.getElementById('op-symbol').textContent = OP_SYMBOLS['compare'];
    }
  }
  
  function hideResult() {
    document.getElementById('result-card').style.display = 'none';
  }
  
  async function calculate() {
    const v1 = parseFloat(document.getElementById('val1').value);
    const v2 = parseFloat(document.getElementById('val2').value);
    const u1 = document.getElementById('unit1').value;
    const u2 = document.getElementById('unit2').value;
  
    if (isNaN(v1) || isNaN(v2)) {
      showResult('error', 'Please enter both values.', '');
      return;
    }
  
    const q1 = { value: v1, unit: u1, category: currentCat };
    const q2 = { value: v2, unit: u2, category: currentCat };
  
    /* Button loading state */
    const btn = document.getElementById('calc-btn');
    btn.disabled = true;
    btn.querySelector('.calc-btn-text').textContent = 'Calculating…';
  
    let result;
    try {
      switch (currentOp) {
        case 'compare':  result = await Api.compare(q1, q2);  break;
        case 'add':      result = await Api.add(q1, q2);      break;
        case 'subtract': result = await Api.subtract(q1, q2); break;
        case 'divide':   result = await Api.divide(q1, q2);   break;
      }
    } finally {
      btn.disabled = false;
      btn.querySelector('.calc-btn-text').textContent = 'Calculate';
    }
  
    if (!result.ok) {
      showResult('error', result.error || 'Something went wrong.', '');
      return;
    }
  
    renderResult(result.data, q1, q2);
  }
  
  function renderResult(data, q1, q2) {
    const card  = document.getElementById('result-card');
    const label = document.getElementById('result-label');
    const value = document.getElementById('result-value');
    const sub   = document.getElementById('result-sub');
    const note  = document.getElementById('result-history-note');
  
    label.textContent = `${OP_LABELS[currentOp]} · ${currentCat.charAt(0).toUpperCase()+currentCat.slice(1)}`;
  
    if (currentOp === 'compare') {
      const equal = data === true || data === 'true';
      value.style.color = equal ? 'var(--success)' : 'var(--danger)';
      value.textContent = equal ? '= Equal' : '≠ Not Equal';
      sub.textContent = `${q1.value} ${q1.unit}  vs  ${q2.value} ${q2.unit}`;
    } else {
      value.style.color = 'var(--accent)';
      const num = typeof data === 'object' ? data.value : data;
      value.textContent = formatNum(num) + ' ' + getBaseUnit(currentCat);
      sub.textContent = `${q1.value} ${q1.unit}  ${OP_SYMBOLS[currentOp]}  ${q2.value} ${q2.unit}`;
    }
  
    /* History note */
    if (Auth.isLoggedIn()) {
      note.textContent = '✓ Saved to your history';
      note.style.color = 'var(--success)';
    } else {
      note.innerHTML = 'Want to save this? <a href="login.html">Sign in</a> or <a href="register.html">register free</a>.';
    }
  
    card.style.display = 'block';
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  
  function showResult(type, msg, sub) {
    const card  = document.getElementById('result-card');
    const value = document.getElementById('result-value');
    const label = document.getElementById('result-label');
    const subEl = document.getElementById('result-sub');
    const note  = document.getElementById('result-history-note');
  
    label.textContent = type === 'error' ? 'Error' : 'Result';
    value.style.color = type === 'error' ? 'var(--danger)' : 'var(--accent)';
    value.textContent = msg;
    subEl.textContent = sub || '';
    note.textContent  = '';
    card.style.display = 'block';
  }
  
  function formatNum(n) {
    if (n === undefined || n === null) return '—';
    const num = parseFloat(n);
    if (isNaN(num)) return String(n);
    /* Up to 6 significant decimal places, remove trailing zeros */
    return parseFloat(num.toFixed(6)).toString();
  }
  
  function getBaseUnit(cat) {
    const map = { length:'Inch', weight:'Gram', volume:'Millilitre', temperature:'Celsius' };
    return map[cat] || '';
  }