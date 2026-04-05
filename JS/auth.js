/* auth.js — session management & nav rendering */

const Auth = {
    TOKEN_KEY: 'qx_token',
    USER_KEY:  'qx_user',
  
    isLoggedIn() {
      return !!localStorage.getItem(this.TOKEN_KEY);
    },
  
    getToken() {
      return localStorage.getItem(this.TOKEN_KEY);
    },
  
    getUser() {
      try {
        return JSON.parse(localStorage.getItem(this.USER_KEY) || 'null');
      } catch { return null; }
    },
  
    setSession(token, user) {
      localStorage.setItem(this.TOKEN_KEY, token);
      if (user) localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    },
  
    clearSession() {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
    },
  
    logout() {
      this.clearSession();
      window.location.href = 'index.html';
    },
  
    /* Extract username from JWT payload (no lib needed) */
    getUsernameFromToken() {
      const token = this.getToken();
      if (!token) return null;
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name']
            || payload.name
            || payload.sub
            || null;
      } catch { return null; }
    }
  };
  
  /* ── Render nav auth section ─────────────────────── */
  function renderNav() {
    const authEl = document.getElementById('nav-auth');
    if (!authEl) return;
  
    if (Auth.isLoggedIn()) {
      const name = Auth.getUsernameFromToken() || 'User';
      const initials = name.slice(0, 2).toUpperCase();
      authEl.innerHTML = `
        <div class="user-chip">
          <div class="user-avatar">${initials}</div>
          <span class="user-name">${name}</span>
          <button class="btn-logout" onclick="Auth.logout()">Sign out</button>
        </div>`;
    } else {
      authEl.innerHTML = `
        <a href="login.html" class="btn-ghost">Sign In</a>
        <a href="register.html" class="btn-primary-sm">Register</a>`;
    }
  }
  
  /* Run on every page load */
  document.addEventListener('DOMContentLoaded', renderNav);