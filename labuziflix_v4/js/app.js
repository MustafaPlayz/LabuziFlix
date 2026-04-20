/* =====================================================
   LABUZIFLIX — Homepage Logic (js/app.js)
   ===================================================== */

// ── Hero Carousel ─────────────────────────────────────
let heroItems  = [];
let heroIdx    = 0;
let heroTimer  = null;

function buildHero(items) {
  heroItems = items.filter(i => i.backdrop_path);
  const container = document.getElementById('heroSlides');
  const dotsEl    = document.getElementById('heroDots');
  if (!container || !heroItems.length) return;

  container.innerHTML = heroItems.map((item, idx) => {
    const type  = getMediaType(item);
    const title = getTitle(item);
    const year  = getYear(item);
    const desc  = item.overview || '';
    const rating = getRating(item);
    const bg    = tmdb.img(item.backdrop_path, 'original');
    const poster = tmdb.img(item.poster_path);
    return `
      <div class="hero-slide ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
        <img class="hero-bg" src="${bg}" alt="${escHtml(title)}" loading="${idx === 0 ? 'eager' : 'lazy'}">
        <div class="hero-overlay"></div>
        <div class="hero-content">
          <div class="hero-badge">🔥 ${idx === 0 ? 'NOW TRENDING' : 'POPULAR'}</div>
          <h1 class="hero-title">${escHtml(title)}</h1>
          <div class="hero-meta">
            <span class="rating">★ ${rating}</span>
            <span>${year}</span>
            <span>${type === 'tv' ? 'TV Series' : 'Movie'}</span>
          </div>
          <p class="hero-desc">${escHtml(desc)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="player.html?id=${item.id}&type=${type}&autoplay=1">▶ &nbsp;Play Now</a>
            <button class="btn btn-ghost" onclick="openInfo(${item.id},'${type}')">ⓘ &nbsp;More Info</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  dotsEl.innerHTML = heroItems.map((_, i) =>
    `<div class="hero-dot ${i === 0 ? 'active' : ''}" onclick="goHero(${i})"></div>`
  ).join('');

  startHeroTimer();
}

function goHero(idx) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots   = document.querySelectorAll('.hero-dot');
  slides[heroIdx]?.classList.remove('active');
  dots[heroIdx]?.classList.remove('active');
  heroIdx = (idx + heroItems.length) % heroItems.length;
  slides[heroIdx]?.classList.add('active');
  dots[heroIdx]?.classList.add('active');
  resetHeroTimer();
}

function startHeroTimer() {
  heroTimer = setInterval(() => goHero(heroIdx + 1), 6000);
}
function resetHeroTimer() {
  clearInterval(heroTimer);
  startHeroTimer();
}

function openInfo(id, type) {
  window.location.href = `player.html?id=${id}&type=${type}`;
}

// ── Section Renderer ─────────────────────────────────
function renderSection(containerId, items, typeOverride) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items || !items.length) { el.innerHTML = '<p class="empty-msg">Nothing to show right now.</p>'; return; }
  el.innerHTML = items.slice(0, 20).map(item => buildCard(item, { type: typeOverride || getMediaType(item) })).join('');
}

// ── Continue Watching ─────────────────────────────────
function renderContinueWatching() {
  const list = Store.getCW();
  const section = document.getElementById('cwSection');
  const container = document.getElementById('cwRow');
  if (!section || !container) return;

  if (!list.length) {
    section.style.display = 'none';
    return;
  }
  section.style.display = 'block';
  container.innerHTML = list.map(item => {
    const prog = item.progress || 0;
    const sub  = item.type === 'tv' && item.season
      ? `S${item.season}E${item.episode || 1}`
      : item.year || '';
    return `
      <div class="card card-cw" onclick="navigate('player.html?id=${item.id}&type=${item.type}${item.type==='tv'?'&season='+(item.season||1)+'&episode='+(item.episode||1):''}')">
        <div class="card-thumb">
          <img src="${tmdb.img(item.backdrop || item.poster, 'w500')}" alt="${escHtml(item.title)}" onerror="this.src='assets/no-image.svg'" loading="lazy">
          <div class="card-hover-overlay"><div class="play-circle">▶</div></div>
          <div class="prog-bar"><div class="prog-fill" style="width:${Math.round(prog*100)}%"></div></div>
          <div class="card-type">${item.type === 'tv' ? 'SERIES' : 'MOVIE'}</div>
        </div>
        <div class="card-info">
          <div class="card-name" title="${escHtml(item.title)}">${escHtml(item.title)}</div>
          <div class="card-year">${sub}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Main Init ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  initNavScroll();
  setActiveNav('home');
  initSearch();
  renderContinueWatching();

  // Skeletons
  ['moviesRow','tvRow','topRow','nowRow'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = skeletonCards(8);
  });

  try {
    const [heroData, movData, tvData, topData, nowData] = await Promise.all([
      tmdb.trending('all', 'week'),
      tmdb.trending('movie', 'week'),
      tmdb.trending('tv', 'week'),
      tmdb.topRatedMovies(),
      tmdb.nowPlaying(),
    ]);

    buildHero(heroData.results.slice(0, 6));
    renderSection('moviesRow', movData.results, 'movie');
    renderSection('tvRow',     tvData.results,  'tv');
    renderSection('topRow',    topData.results, 'movie');
    renderSection('nowRow',    nowData.results, 'movie');
  } catch (err) {
    console.error('[app] Load failed:', err);
  }

  // Bind all scroll arrows
  document.querySelectorAll('.row-wrap').forEach(bindArrows);
});
