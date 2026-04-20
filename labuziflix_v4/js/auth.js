/* =====================================================
   LABUZIFLIX — Auth Module (Supabase)
   Handles: Sign Up · Sign In · Sign Out · Session
   ===================================================== */

// ── CONFIGURE YOUR SUPABASE PROJECT HERE ─────────────
// Go to https://supabase.com → your project → Settings → API
const SUPABASE_URL  = 'YOUR_SUPABASE_URL';   // e.g. https://xyzabc.supabase.co
const SUPABASE_ANON = 'YOUR_SUPABASE_ANON_KEY'; // public anon key

// ── Auth API helpers ──────────────────────────────────
const Auth = {
  _base: () => `${SUPABASE_URL}/auth/v1`,
  _headers: {
    'Content-Type': 'application/json',
    'apikey': SUPABASE_ANON,
  },

  // Store session in localStorage
  _saveSession(data) {
    if (data?.access_token) {
      localStorage.setItem('lb_session', JSON.stringify({
        access_token:  data.access_token,
        refresh_token: data.refresh_token,
        user:          data.user,
        expires_at:    Date.now() + (data.expires_in || 3600) * 1000,
      }));
    }
  },

  getSession() {
    try {
      const s = JSON.parse(localStorage.getItem('lb_session') || 'null');
      if (!s) return null;
      if (Date.now() > s.expires_at) { this.signOut(); return null; }
      return s;
    } catch { return null; }
  },

  getUser() {
    return this.getSession()?.user || null;
  },

  isLoggedIn() {
    return !!this.getUser();
  },

  async signUp(email, password, displayName) {
    const res = await fetch(`${this._base()}/signup`, {
      method: 'POST',
      headers: this._headers,
      body: JSON.stringify({ email, password, data: { display_name: displayName || email.split('@')[0] } }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.msg || 'Sign up failed');
    this._saveSession(data);
    return data;
  },

  async signIn(email, password) {
    const res = await fetch(`${this._base()}/token?grant_type=password`, {
      method: 'POST',
      headers: this._headers,
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.msg || 'Invalid email or password');
    this._saveSession(data);
    return data;
  },


    // ── Google OAuth ──────────────────────────────────────
  // Redirects to Google login via Supabase OAuth.
  // On return, Supabase puts access_token in the URL hash.
  signInWithGoogle() {
    const redirect = encodeURIComponent(window.location.origin + '/index.html');
    window.location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${redirect}`;
  },

  // Call on every page load to capture tokens from OAuth callback URL hash
  handleOAuthCallback() {
    const hash = window.location.hash;
    if (!hash.includes('access_token')) return;
    const p = new URLSearchParams(hash.replace(/^#/, ''));
    const accessToken  = p.get('access_token');
    const refreshToken = p.get('refresh_token');
    const expiresIn    = parseInt(p.get('expires_in') || '3600', 10);
    if (!accessToken) return;
    // Fetch the user object with the new token
    fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { ...this._headers, 'Authorization': `Bearer ${accessToken}` }
    })
    .then(r => r.json())
    .then(user => {
      this._saveSession({ access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn, user });
      updateAuthUI();
      closeAuthModal();
      const name = user?.user_metadata?.full_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || '';
      showToast('Welcome ' + name + '! ✓');
    })
    .catch(() => {});
    // Clean the hash from the URL bar
    history.replaceState(null, '', window.location.pathname + window.location.search);
  },

  async signOut() {
    const session = this.getSession();
    if (session) {
      fetch(`${this._base()}/logout`, {
        method: 'POST',
        headers: { ...this._headers, 'Authorization': `Bearer ${session.access_token}` },
      }).catch(() => {});
    }
    localStorage.removeItem('lb_session');
    updateAuthUI();
  },
};

// ── Modal open/close ──────────────────────────────────
function openAuthModal(tab = 'signin') {
  document.getElementById('authModal').classList.add('open');
  switchAuthTab(tab);
  setTimeout(() => document.getElementById(tab === 'signin' ? 'siEmail' : 'suEmail')?.focus(), 120);
}

function closeAuthModal() {
  document.getElementById('authModal').classList.remove('open');
  clearAuthErrors();
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.getElementById('signinPanel').style.display = tab === 'signin' ? 'block' : 'none';
  document.getElementById('signupPanel').style.display = tab === 'signup' ? 'block' : 'none';
  clearAuthErrors();
}

function clearAuthErrors() {
  document.querySelectorAll('.auth-error').forEach(el => el.textContent = '');
  document.querySelectorAll('.auth-input').forEach(el => el.classList.remove('error'));
}

function showAuthError(panelId, msg) {
  document.getElementById(panelId + 'Err').textContent = msg;
}

function setAuthLoading(panelId, loading) {
  const btn = document.getElementById(panelId + 'Btn');
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.origText = btn.dataset.origText || btn.textContent;
  btn.textContent = loading ? 'Please wait…' : btn.dataset.origText;
}

// ── Sign In submit ────────────────────────────────────
async function handleSignIn(e) {
  e && e.preventDefault();
  clearAuthErrors();
  const email    = document.getElementById('siEmail').value.trim();
  const password = document.getElementById('siPass').value;
  if (!email || !password) { showAuthError('signin', 'Please fill in all fields.'); return; }

  setAuthLoading('signin', true);
  try {
    await Auth.signIn(email, password);
    closeAuthModal();
    updateAuthUI();
    showToast('Welcome back! ✓');
  } catch (err) {
    showAuthError('signin', err.message);
  } finally {
    setAuthLoading('signin', false);
  }
}

// ── Sign Up submit ────────────────────────────────────
async function handleSignUp(e) {
  e && e.preventDefault();
  clearAuthErrors();
  const name     = document.getElementById('suName').value.trim();
  const email    = document.getElementById('suEmail').value.trim();
  const password = document.getElementById('suPass').value;
  const confirm  = document.getElementById('suConfirm').value;

  if (!name || !email || !password || !confirm) { showAuthError('signup', 'Please fill in all fields.'); return; }
  if (password.length < 6) { showAuthError('signup', 'Password must be at least 6 characters.'); return; }
  if (password !== confirm) { showAuthError('signup', 'Passwords do not match.'); return; }

  setAuthLoading('signup', true);
  try {
    await Auth.signUp(email, password, name);
    closeAuthModal();
    updateAuthUI();
    showToast('Account created! Welcome to LabuziFlix 🎬');
  } catch (err) {
    showAuthError('signup', err.message);
  } finally {
    setAuthLoading('signup', false);
  }
}

// ── Update navbar based on login state ───────────────
function updateAuthUI() {
  const user     = Auth.getUser();
  const loggedIn = !!user;
  const name     = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'User';

  const signInBtn  = document.getElementById('navSignInBtn');
  const userMenuEl = document.getElementById('navUserMenu');
  const userNameEl = document.getElementById('navUserName');
  const avatarEl   = document.querySelector('.nav-avatar');

  if (signInBtn)  signInBtn.style.display  = loggedIn ? 'none' : 'flex';
  if (userMenuEl) userMenuEl.style.display = loggedIn ? 'flex' : 'none';
  if (userNameEl) userNameEl.textContent   = name;
  if (avatarEl)   avatarEl.textContent     = name.charAt(0).toUpperCase();
}

// ── User dropdown toggle ─────────────────────────────
function toggleUserDropdown() {
  document.getElementById('userDropdown').classList.toggle('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', e => {
  const menu = document.getElementById('navUserMenu');
  if (menu && !menu.contains(e.target)) {
    document.getElementById('userDropdown')?.classList.remove('open');
  }
});

// ── Init on load ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Auth.handleOAuthCallback();
  updateAuthUI();

  // Close modal on backdrop click
  document.getElementById('authModal')?.addEventListener('click', e => {
    if (e.target.id === 'authModal') closeAuthModal();
  });

  // Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAuthModal();
  });

  // Wire up forms
  document.getElementById('siForm')?.addEventListener('submit', handleSignIn);
  document.getElementById('suForm')?.addEventListener('submit', handleSignUp);
});
