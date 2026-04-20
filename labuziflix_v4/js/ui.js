/* =====================================================
   LABUZIFLIX — UI Utilities (js/ui.js)
   ===================================================== */

// ── Toast ─────────────────────────────────────────────
function showToast(msg, duration = 3000) {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.animation = 'toastIn 0.3s ease reverse'; setTimeout(() => t.remove(), 300); }, duration);
}

// ── Skeleton loader ───────────────────────────────────
function skeletonCards(n = 6, cw = false) {
  return Array.from({ length: n }, () => `
    <div class="card ${cw ? 'card-cw' : ''}">
      <div class="skel ${cw ? '' : 'skel-poster'}${cw ? 'card-thumb' : ''}"></div>
      <div class="skel skel-text"></div>
      <div class="skel skel-text2"></div>
    </div>
  `).join('');
}

// ── Card HTML builder ─────────────────────────────────
function buildCard(item, opts = {}) {
  const type    = opts.type || getMediaType(item);
  const title   = getTitle(item);
  const year    = getYear(item);
  const rating  = getRating(item);
  const poster  = tmdb.img(item.poster_path, 'w342');
  const id      = item.id;
  const isCW    = opts.isCW || false;
  const prog    = opts.progress !== undefined ? opts.progress : 0;

  const progressHTML = isCW
    ? `<div class="prog-bar"><div class="prog-fill" style="width:${Math.round(prog * 100)}%"></div></div>`
    : '';

  const typeLabel = type === 'tv' ? 'SERIES' : type === 'person' ? 'PERSON' : 'MOVIE';

  return `
    <div class="card ${isCW ? 'card-cw' : ''}" onclick="navigate('player.html?id=${id}&type=${type}')">
      <div class="card-thumb">
        <img src="${poster}" alt="${escHtml(title)}" loading="lazy" onerror="this.src='assets/no-image.svg'">
        <div class="card-hover-overlay">
          <div class="play-circle">▶</div>
        </div>
        <div class="card-rating">★ ${rating}</div>
        <div class="card-type">${typeLabel}</div>
        ${progressHTML}
      </div>
      <div class="card-info">
        <div class="card-name" title="${escHtml(title)}">${escHtml(title)}</div>
        <div class="card-year">${year}</div>
      </div>
    </div>
  `;
}

// ── Scroll row arrows ────────────────────────────────
function bindArrows(wrapper) {
  const row = wrapper.querySelector('.scroll-row');
  if (!row) return;
  wrapper.querySelectorAll('.arrow-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const dir = btn.classList.contains('left') ? -1 : 1;
      row.scrollBy({ left: dir * 620, behavior: 'smooth' });
    });
  });
}

// ── Navigate helper ──────────────────────────────────
function navigate(path) {
  window.location.href = path;
}

// ── HTML escape ──────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Nav scroll ───────────────────────────────────────
function initNavScroll() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const update = () => nav.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

// ── Active nav link ──────────────────────────────────
function setActiveNav(page) {
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });
}

// ── Search overlay ───────────────────────────────────
function initSearch() {
  const overlay     = document.getElementById('searchOverlay');
  const input       = document.getElementById('searchInput');
  const closeBtn    = document.getElementById('searchClose');
  const resultsEl   = document.getElementById('searchResults');
  const searchBtn   = document.getElementById('navSearchBtn');
  if (!overlay || !input) return;

  const open  = () => { overlay.classList.add('open'); input.focus(); };
  const close = () => { overlay.classList.remove('open'); input.value = ''; resultsEl.innerHTML = '<p class="search-hint">Start typing to search…</p>'; };

  searchBtn?.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); open(); } });

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (!q) { resultsEl.innerHTML = '<p class="search-hint">Start typing to search…</p>'; return; }
    resultsEl.innerHTML = '<p class="search-hint">Searching…</p>';
    timer = setTimeout(async () => {
      const data = await tmdb.search(q);
      const items = (data.results || []).filter(x => x.media_type !== 'person').slice(0, 10);
      if (!items.length) { resultsEl.innerHTML = '<p class="search-hint">No results found.</p>'; return; }
      resultsEl.innerHTML = items.map(x => buildCard(x)).join('');
    }, 380);
  });
}
