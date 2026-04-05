/* login.js */

document.addEventListener('DOMContentLoaded', () => {
    if (Auth.isLoggedIn()) { window.location.href = 'index.html'; return; }
  
    /* Password toggle */
    const passInput = document.getElementById('password');
    const eyeBtn    = document.getElementById('eye-btn');
    const eyeOpen   = document.getElementById('eye-open');
    const eyeClosed = document.getElementById('eye-closed');
  
    eyeBtn.addEventListener('click', () => {
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      eyeOpen.style.display   = show ? 'none'  : '';
      eyeClosed.style.display = show ? ''      : 'none';
    });
  
    /* Form submit */
    const form      = document.getElementById('login-form');
    const errBox    = document.getElementById('login-error');
    const btnText   = document.getElementById('login-btn-text');
    const spinner   = document.getElementById('login-spinner');
    const emailInput = document.getElementById('email');
  
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.style.display = 'none';
  
      /* Validate */
      let valid = true;
  
      if (!emailInput.value.trim() || !emailInput.value.includes('@')) {
        document.getElementById('email-err').textContent = 'Enter a valid email.';
        emailInput.classList.add('error');
        valid = false;
      } else {
        document.getElementById('email-err').textContent = '';
        emailInput.classList.remove('error');
      }
  
      if (!passInput.value) {
        document.getElementById('pass-err').textContent = 'Password is required.';
        passInput.classList.add('error');
        valid = false;
      } else {
        document.getElementById('pass-err').textContent = '';
        passInput.classList.remove('error');
      }
  
      if (!valid) return;
  
      /* Loading */
      btnText.textContent = 'Signing in…';
      spinner.style.display = '';
      form.querySelector('#login-btn').disabled = true;
  
      const result = await Api.login({
        email:    emailInput.value.trim(),
        password: passInput.value
      });
  
      btnText.textContent = 'Sign In';
      spinner.style.display = 'none';
      form.querySelector('#login-btn').disabled = false;
  
      if (!result.ok) {
        errBox.textContent = result.error || 'Invalid email or password.';
        errBox.style.display = 'block';
        return;
      }
  
      /* Login returns a token string directly or wrapped in an object */
      const token = typeof result.data === 'string'
        ? result.data
        : result.data?.isValidUser || result.data?.token || null;
  
      if (!token) {
        errBox.textContent = 'Unexpected response from server.';
        errBox.style.display = 'block';
        return;
      }
  
      Auth.setSession(token, null);
  
      /* Redirect */
      const next = new URLSearchParams(window.location.search).get('next') || 'index.html';
      window.location.href = next;
    });
  });