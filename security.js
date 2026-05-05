// ════════════════════════════════════════════════════════
//  security.js — Admin security: hashing, brute-force, session
// ════════════════════════════════════════════════════════

const SEC = {
  MAX_ATTEMPTS: 5,
  LOCKOUT_MS: 15 * 60 * 1000,   // 15 minutes
  SESSION_MS: 30 * 60 * 1000,   // 30 minutes inactivity
  _sessionTimer: null,

  // SHA-256 via SubtleCrypto
  async hash(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
  },

  // Store hashed password (migrate from plain text on first load)
  async init(plainPassword) {
    const stored = localStorage.getItem('mg_pw_hash');
    if (!stored) {
      // First time: hash the default or existing password
      const h = await this.hash(plainPassword);
      localStorage.setItem('mg_pw_hash', h);
    }
  },

  async hashAndStore(plainPassword) {
    const h = await this.hash(plainPassword);
    localStorage.setItem('mg_pw_hash', h);
    return h;
  },

  async checkPassword(plain) {
    const stored = localStorage.getItem('mg_pw_hash');
    if (!stored) return false;
    const h = await this.hash(plain);
    return h === stored;
  },

  // ── Brute force protection ──────────────────────────
  getAttempts() {
    return JSON.parse(localStorage.getItem('mg_login_attempts') || '{"count":0,"lockUntil":0}');
  },
  setAttempts(obj) {
    localStorage.setItem('mg_login_attempts', JSON.stringify(obj));
  },
  isLockedOut() {
    const a = this.getAttempts();
    if (a.lockUntil && Date.now() < a.lockUntil) return a.lockUntil;
    return false;
  },
  recordFailure() {
    const a = this.getAttempts();
    a.count = (a.count || 0) + 1;
    if (a.count >= this.MAX_ATTEMPTS) {
      a.lockUntil = Date.now() + this.LOCKOUT_MS;
      a.count = 0;
    }
    this.setAttempts(a);
    return a;
  },
  clearAttempts() {
    localStorage.removeItem('mg_login_attempts');
  },

  // ── Session management ──────────────────────────────
  startSession() {
    localStorage.setItem('mg_session', Date.now().toString());
    this._resetTimer();
  },
  _resetTimer() {
    clearTimeout(this._sessionTimer);
    this._sessionTimer = setTimeout(() => {
      this.endSession();
      if (typeof isLoggedIn !== 'undefined') {
        isLoggedIn = false;
        if (typeof closeAdmin === 'function') closeAdmin();
        if (typeof showToast === 'function') showToast('🔒 Sesión expirada por inactividad.');
      }
    }, this.SESSION_MS);
  },
  touchSession() {
    if (this.isSessionActive()) this._resetTimer();
  },
  isSessionActive() {
    const s = localStorage.getItem('mg_session');
    if (!s) return false;
    // If the timer is running, session is active
    return !!this._sessionTimer;
  },
  endSession() {
    clearTimeout(this._sessionTimer);
    this._sessionTimer = null;
    localStorage.removeItem('mg_session');
  },

  // ── Lockout countdown UI ────────────────────────────
  startLockoutCountdown(until) {
    const msgEl = document.getElementById('lockout-msg');
    const loginBtn = document.getElementById('login-btn');
    const pwEl = document.getElementById('admin-pw');
    if (!msgEl) return;
    if (loginBtn) loginBtn.disabled = true;
    if (pwEl) pwEl.disabled = true;
    msgEl.style.display = 'block';
    const tick = () => {
      const remaining = Math.ceil((until - Date.now()) / 1000);
      if (remaining <= 0) {
        msgEl.style.display = 'none';
        if (loginBtn) loginBtn.disabled = false;
        if (pwEl) { pwEl.disabled = false; pwEl.value = ''; }
        return;
      }
      const m = Math.floor(remaining / 60), s = remaining % 60;
      msgEl.textContent = `🔒 Demasiados intentos. Espera ${m}:${s.toString().padStart(2,'0')} min.`;
      setTimeout(tick, 1000);
    };
    tick();
  }
};

// Touch session on any user interaction inside the admin
document.addEventListener('click',    () => SEC.touchSession());
document.addEventListener('keypress', () => SEC.touchSession());
