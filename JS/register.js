/* register.js */

document.addEventListener('DOMContentLoaded', () => {
    if (Auth.isLoggedIn()) { window.location.href = 'index.html'; return; }
  
    /* Password toggle */
    const passInput = document.getElementById('password');
    const eyeBtn    = document.getElementById('eye-btn');
    const eyeOpen   = document.getElementById('eye-open');
    const eyeClosed = document.getElementById('eye-closed');
    const strengthFill  = document.getElementById('strength-fill');
    const strengthLabel = document.getElementById('strength-label');
  
    eyeBtn.addEventListener('click', () => {
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      eyeOpen.style.display   = show ? 'none' : '';
      eyeClosed.style.display = show ? ''     : 'none';
    });
  
    /* Password strength */
    passInput.addEventListener('input', () => {
      const val = passInput.value;
      let score = 0;
      if (val.length >= 6) score++;
      if (val.length >= 10) score++;
      if (/[A-Z]/.test(val)) score++;
      if (/[0-9]/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;
  
      const colors = ['', '#ff5a5a', '#f0c04a', '#f0c04a', '#4af0a0', '#c8fb4a'];
      const labels = ['', 'Too short', 'Weak', 'Fair', 'Strong', 'Very strong'];
      const widths = ['0%', '20%', '40%', '60%', '80%', '100%'];
  
      strengthFill.style.width = val.length ? widths[score] : '0%';
      strengthFill.style.backgroundColor = colors[score];
      strengthLabel.textContent = val.length ? labels[score] : '';
    });
  
    /* Form */
    const form    = document.getElementById('register-form');
    const errBox  = document.getElementById('reg-error');
    const succBox = document.getElementById('reg-success');
    const btnText = document.getElementById('reg-btn-text');
    const spinner = document.getElementById('reg-spinner');
  
    function setErr(fieldId, msg) {
      const el = document.getElementById(fieldId);
      if (el) el.textContent = msg;
      if (msg) {
        const inp = document.getElementById(fieldId.replace('-err', ''));
        if (inp) inp.classList.add('error');
      }
    }
    function clearErrs() {
      ['username-err','email-err','pass-err','phone-err'].forEach(id => setErr(id, ''));
      ['username','email','password','phone'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('error');
      });
      errBox.style.display = 'none';
    }
  
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrs();
  
      const username = document.getElementById('username').value.trim();
      const email    = document.getElementById('email').value.trim();
      const password = passInput.value;
      const phone    = document.getElementById('phone').value.trim();
  
      let valid = true;
  
      if (!username) { setErr('username-err', 'Username is required.'); valid = false; }
      if (!email || !email.includes('@')) { setErr('email-err', 'Valid email required.'); valid = false; }
      if (!password || password.length < 6) { setErr('pass-err', 'Password must be at least 6 characters.'); valid = false; }
      if (!phone) { setErr('phone-err', 'Phone number is required.'); valid = false; }
  
      if (!valid) return;
  
      btnText.textContent = 'Creating account…';
      spinner.style.display = '';
      form.querySelector('#reg-btn').disabled = true;
  
      const result = await Api.register({ username, email, password, phone });
  
      btnText.textContent = 'Create Account';
      spinner.style.display = 'none';
      form.querySelector('#reg-btn').disabled = false;
  
      if (!result.ok) {
        errBox.textContent = result.error || 'Registration failed. Please try again.';
        errBox.style.display = 'block';
        return;
      }
  
      succBox.textContent = '✓ Account created! Redirecting to sign in…';
      succBox.style.display = 'block';
      form.style.opacity = '0.5';
      form.style.pointerEvents = 'none';
  
      setTimeout(() => { window.location.href = 'login.html'; }, 1800);
    });
  });