/* =====================================================
   LABUZIFLIX — Player / Detail (js/player.js)
   ===================================================== */

// ── Video Servers ─────────────────────────────────────
// VidKing = primary player (index 0 = default)
const SERVERS = {
  movie: [
    { name: 'VidKing',   url: id       => `https://vidking.net/embed/movie/${id}` },
    { name: 'VidSrc',    url: id       => `https://vidsrc.xyz/embed/movie?tmdb=${id}` },
    { name: 'VidSrc.me', url: id       => `https://vidsrc.me/embed/movie?tmdb=${id}` },
    { name: 'Embed.su',  url: id       => `https://embed.su/embed/movie/${id}` },
    { name: '2Embed',    url: id       => `https://2embed.skin/embed/${id}` },
    { name: 'AutoEmbed', url: id       => `https://player.autoembed.cc/embed/movie/${id}` },
  ],
  tv: [
    // VidKing: path-based URL is required — query params cause the promo page to show
    { name: 'VidKing',   url: (id,s,e) => `https://vidking.net/embed/tv/${id}/${s}/${e}` },
    { name: 'VidSrc',    url: (id,s,e) => `https://vidsrc.xyz/embed/tv?tmdb=${id}&season=${s}&episode=${e}` },
    { name: 'VidSrc.me', url: (id,s,e) => `https://vidsrc.me/embed/tv?tmdb=${id}&season=${s}&episode=${e}` },
    { name: 'Embed.su',  url: (id,s,e) => `https://embed.su/embed/tv/${id}/${s}/${e}` },
    { name: '2Embed',    url: (id,s,e) => `https://2embed.skin/embedtv/${id}&s=${s}&e=${e}` },
    { name: 'AutoEmbed', url: (id,s,e) => `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}` },
  ],
};

// ── URL State ─────────────────────────────────────────
const params     = new URLSearchParams(location.search);
const MEDIA_ID   = parseInt(params.get('id'), 10);
const MEDIA_TYPE = params.get('type') || 'movie';

// ╔══════════════════════════════════════════════════════╗
// ║  BUG FIX: Season/episode ALWAYS come from URL       ║
// ║  params. CW data is ONLY used when the Resume       ║
// ║  button is explicitly clicked (data-resume="1").    ║
// ╚══════════════════════════════════════════════════════╝
let currentSeason  = parseInt(params.get('season'), 10) || 1;
let currentEpisode = parseInt(params.get('episode'), 10) || 1;
let currentServer  = 0;
let mediaData      = null;
let seasonData     = null;   // data for the currently-displayed season
let panelSeasonData = null;  // data loaded into the episodes side panel
let epPanelOpen    = false;

// ── Load iframe ───────────────────────────────────────
function loadPlayer(serverIdx) {
  currentServer = serverIdx;
  const frame = document.getElementById('playerFrame');
  if (!frame) return;

  let src;
  if (MEDIA_TYPE === 'tv') {
    src = SERVERS.tv[serverIdx].url(MEDIA_ID, currentSeason, currentEpisode);
  } else {
    src = SERVERS.movie[serverIdx].url(MEDIA_ID);
  }

  frame.src = src;

  // Re-add popup blocker shield on every new load
  const wrap = frame.parentElement;
  const oldShield = document.getElementById('iframeShield');
  if (oldShield) oldShield.remove();
  const shield = document.createElement('div');
  shield.className = 'iframe-click-shield';
  shield.id = 'iframeShield';
  shield.onclick = () => shield.remove();
  wrap.insertBefore(shield, frame);
}

// ── Build server dropdown bar ─────────────────────────
function buildServerBar() {
  const bar  = document.getElementById('serverBar');
  const srvs = MEDIA_TYPE === 'tv' ? SERVERS.tv : SERVERS.movie;
  bar.innerHTML = `
    <div class="srv-dropdown-wrap">
      <button class="srv-toggle-btn" onclick="toggleSrvDropdown()">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
        </svg>
        <span id="srvCurrentName">${srvs[currentServer].name}</span>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="srv-dropdown" id="srvDropdown">
        <div class="srv-dropdown-hdr">Select Source</div>
        ${srvs.map((s, i) => `
          <button class="srv-dropdown-item${i === currentServer ? ' active' : ''}" onclick="pickServer(${i})">
            <span class="srv-dot"></span>${s.name}${i === currentServer ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
          </button>`).join('')}
      </div>
    </div>
    <span style="font-size:11px;color:var(--txt3);margin-left:8px">If video doesn't load, try another source</span>
    <button class="srv-fullscreen-btn" onclick="goFullscreen()" title="Fullscreen">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
        <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
      </svg>
    </button>
  `;
}

function toggleSrvDropdown() {
  document.getElementById('srvDropdown')?.classList.toggle('open');
}

function pickServer(idx) {
  currentServer = idx;
  const srvs = MEDIA_TYPE === 'tv' ? SERVERS.tv : SERVERS.movie;
  const name = document.getElementById('srvCurrentName');
  if (name) name.textContent = srvs[idx].name;
  document.querySelectorAll('.srv-dropdown-item').forEach((el, i) => {
    const check = i === idx ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : '';
    el.innerHTML = `<span class="srv-dot"></span>${srvs[i].name}${check}`;
    el.classList.toggle('active', i === idx);
  });
  document.getElementById('srvDropdown')?.classList.remove('open');
  loadPlayer(idx);
}

document.addEventListener('click', e => {
  if (!e.target.closest('.srv-dropdown-wrap')) {
    document.getElementById('srvDropdown')?.classList.remove('open');
  }
});

// ── Fullscreen ───────────────────────────────────────
// Strategy: request fullscreen on the IFRAME element itself.
// browsers allow this when allowfullscreen + allow="fullscreen" are set.
// This lets VidKing's own fullscreen button work inside it too.
function goFullscreen() {
  const frame = document.getElementById('playerFrame');
  if (!frame) return;
  const req = frame.requestFullscreen
    || frame.webkitRequestFullscreen
    || frame.mozRequestFullScreen
    || frame.msRequestFullscreen;
  if (req) {
    req.call(frame);
  } else {
    // Fallback: put the entire overlay into fullscreen
    const ov = document.getElementById('playerOverlay');
    if (ov) {
      (ov.requestFullscreen || ov.webkitRequestFullscreen || (() => {})).call(ov);
    }
  }
}

// Listen for fullscreen changes — if VidKing exits fullscreen via ESC,
// we don't need to do anything extra
document.addEventListener('fullscreenchange',       () => {});
document.addEventListener('webkitfullscreenchange', () => {});

function exitFullscreenIfActive() {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
  }
}

// ── Open player overlay ───────────────────────────────
function openPlayer(season, episode) {
  // Apply season/episode overrides only when explicitly passed
  if (season  !== undefined) currentSeason  = season;
  if (episode !== undefined) currentEpisode = episode;

  const overlay = document.getElementById('playerOverlay');
  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  updatePovTitle();
  buildServerBar();
  loadPlayer(currentServer);
  saveCW();

  // Show TV navigation controls
  if (MEDIA_TYPE === 'tv') {
    document.getElementById('prevEpBtn').style.display   = 'flex';
    document.getElementById('nextEpBtn').style.display   = 'flex';
    document.getElementById('epsToggleBtn').style.display = 'flex';
    updateNavBtns();
    // Pre-load episodes panel data
    if (!panelSeasonData || panelSeasonData._season !== currentSeason) {
      loadPanelSeason(currentSeason);
    }
  }
}

// ── Close player overlay ──────────────────────────────
function closePlayer() {
  exitFullscreenIfActive();
  document.getElementById('playerOverlay').classList.add('hidden');
  document.body.style.overflow = '';
  const frame = document.getElementById('playerFrame');
  if (frame) frame.src = '';
  if (epPanelOpen) toggleEpPanel();
}

// ── Update title in player top bar ───────────────────
function updatePovTitle() {
  const el = document.getElementById('povTitle');
  if (!el || !mediaData) return;
  const title = getTitle(mediaData);
  if (MEDIA_TYPE === 'tv') {
    const s = String(currentSeason).padStart(2, '0');
    const e = String(currentEpisode).padStart(2, '0');
    el.textContent = `${title}  S${s}E${e}`;
  } else {
    el.textContent = title;
  }
}

// ── Navigate prev / next episode ─────────────────────
async function navigateEpisode(dir) {
  if (!seasonData) return;
  const eps = seasonData.episodes || [];
  const idx = eps.findIndex(ep => ep.episode_number === currentEpisode);

  if (dir === 1) {
    if (idx < eps.length - 1) {
      // Next episode in same season
      currentEpisode = eps[idx + 1].episode_number;
      afterEpChange();
    } else {
      // Try next season
      const seasons = validSeasons();
      const sIdx    = seasons.findIndex(s => s.season_number === currentSeason);
      if (sIdx < seasons.length - 1) {
        const nextSNum = seasons[sIdx + 1].season_number;
        showToast(`Loading Season ${nextSNum}…`);
        await loadSeason(nextSNum);
        await loadPanelSeason(nextSNum);
        currentEpisode = (seasonData.episodes?.[0]?.episode_number) || 1;
        afterEpChange();
        showToast(`▶ Season ${nextSNum}, Episode ${currentEpisode}`);
      } else {
        showToast('🎉 You\'ve reached the last episode!');
      }
    }
  } else {
    if (idx > 0) {
      // Prev episode in same season
      currentEpisode = eps[idx - 1].episode_number;
      afterEpChange();
    } else {
      // Try prev season
      const seasons = validSeasons();
      const sIdx    = seasons.findIndex(s => s.season_number === currentSeason);
      if (sIdx > 0) {
        const prevSNum = seasons[sIdx - 1].season_number;
        const prevData = await tmdb.season(MEDIA_ID, prevSNum);
        await loadSeason(prevSNum);
        await loadPanelSeason(prevSNum);
        const lastEp = seasonData.episodes?.slice(-1)?.[0]?.episode_number || 1;
        currentEpisode = lastEp;
        afterEpChange();
      }
    }
  }
}

function afterEpChange() {
  loadPlayer(currentServer);
  updatePovTitle();
  saveCW();
  updateNavBtns();
  syncActiveEpRow();
  syncActiveEpPanel();
}

function validSeasons() {
  return (mediaData?.seasons || []).filter(s => s.season_number > 0);
}

function updateNavBtns() {
  const eps     = seasonData?.episodes || [];
  const idx     = eps.findIndex(ep => ep.episode_number === currentEpisode);
  const seasons = validSeasons();
  const sIdx    = seasons.findIndex(s => s.season_number === currentSeason);

  const prev = document.getElementById('prevEpBtn');
  const next = document.getElementById('nextEpBtn');
  if (prev) prev.disabled = (idx <= 0 && sIdx <= 0);
  if (next) next.disabled = (idx >= eps.length - 1 && sIdx >= seasons.length - 1);
}

// ── Toggle episodes side panel ────────────────────────
function toggleEpPanel() {
  epPanelOpen = !epPanelOpen;
  const panel  = document.getElementById('epPanel');
  const btn    = document.getElementById('epsToggleBtn');
  panel.classList.toggle('open', epPanelOpen);
  btn.classList.toggle('ep-active', epPanelOpen);
}

// ── Load season (main episode list on detail page) ────
async function loadSeason(num) {
  currentSeason = num;

  // Sync the season dropdown
  const sel = document.getElementById('seasonSelect');
  if (sel) sel.value = num;

  const epList = document.getElementById('epList');
  epList.innerHTML = '<div style="padding:40px;text-align:center;color:var(--txt2)">Loading episodes…</div>';

  const data   = await tmdb.season(MEDIA_ID, num);
  seasonData   = data;
  const eps    = data.episodes || [];

  epList.innerHTML = eps.map(ep => `
    <div class="ep-row ${ep.episode_number === currentEpisode && num === currentSeason ? 'active' : ''}"
         onclick="playEp(${num}, ${ep.episode_number})"
         id="eprow-${num}-${ep.episode_number}">
      <div class="ep-row-num">${ep.episode_number}</div>
      <div class="ep-row-thumb">
        <img src="${tmdb.img(ep.still_path, 'w300')}" alt=""
             onerror="this.src='assets/no-image.svg'" loading="lazy">
        <div class="ep-row-play">▶</div>
      </div>
      <div class="ep-row-info">
        <div class="ep-row-title">${escHtml(ep.name || 'Episode ' + ep.episode_number)}</div>
        <div class="ep-row-date">${ep.air_date || ''}</div>
        <div class="ep-row-desc">${escHtml(ep.overview || 'No description available.')}</div>
      </div>
      <div class="ep-row-right">
        <span class="ep-row-dur">${ep.runtime ? ep.runtime + 'm' : '—'}</span>
        <span class="ep-row-dl" title="Download unavailable">↓</span>
      </div>
    </div>
  `).join('') || '<p class="empty-msg">No episodes found.</p>';
}

// ── Load season for the overlay episodes panel ────────
async function loadPanelSeason(num) {
  const sel = document.getElementById('panelSeasonSelect');
  if (sel) sel.value = num;

  const listEl = document.getElementById('epPanelList');
  listEl.innerHTML = '<div style="padding:20px;text-align:center;color:var(--txt2);font-size:13px">Loading…</div>';

  const data  = await tmdb.season(MEDIA_ID, num);
  panelSeasonData = data;
  panelSeasonData._season = num;

  // If same season, also update the main seasonData reference
  if (num === currentSeason) seasonData = data;

  const eps = data.episodes || [];
  listEl.innerHTML = eps.map(ep => `
    <div class="pov-ep-item ${ep.episode_number === currentEpisode && num === currentSeason ? 'active' : ''}"
         onclick="playEpFromPanel(${num}, ${ep.episode_number})"
         id="pep-${num}-${ep.episode_number}">
      <div class="pov-ep-thumb">
        <img src="${tmdb.img(ep.still_path, 'w185')}" alt=""
             onerror="this.src='assets/no-image.svg'" loading="lazy">
      </div>
      <div class="pov-ep-info">
        <div class="pov-ep-num">E${ep.episode_number}</div>
        <div class="pov-ep-title">${escHtml(ep.name || 'Episode ' + ep.episode_number)}</div>
        <div class="pov-ep-dur">${ep.runtime ? ep.runtime + 'm' : ''}</div>
      </div>
    </div>
  `).join('') || '<p style="padding:20px;color:var(--txt2);font-size:13px">No episodes found.</p>';
}

// ── Play episode (from detail page list) ─────────────
function playEp(season, episode) {
  openPlayer(season, episode);
}

// ── Play episode (from overlay panel) ────────────────
async function playEpFromPanel(season, episode) {
  if (season !== currentSeason) {
    // Switching seasons — update main list too
    currentSeason = season;
    seasonData    = panelSeasonData;
    const sel = document.getElementById('seasonSelect');
    if (sel) sel.value = season;
    // Rebuild main ep list with new season (async, fire and forget)
    loadSeason(season);
  }
  currentEpisode = episode;
  loadPlayer(currentServer);
  updatePovTitle();
  saveCW();
  updateNavBtns();
  syncActiveEpRow();
  syncActiveEpPanel();
}

// Highlight currently-playing episode in detail page list
function syncActiveEpRow() {
  document.querySelectorAll('.ep-row').forEach(el => el.classList.remove('active'));
  document.getElementById(`eprow-${currentSeason}-${currentEpisode}`)?.classList.add('active');
}

// Highlight currently-playing episode in the overlay panel
function syncActiveEpPanel() {
  document.querySelectorAll('.pov-ep-item').forEach(el => el.classList.remove('active'));
  document.getElementById(`pep-${currentSeason}-${currentEpisode}`)?.classList.add('active');
}

// ── Handle "Play" button — always plays from S1E1 (fresh) ─────────
function handlePlayBtn() {
  // Reset to S1E1 always when user explicitly clicks Play
  currentSeason  = 1;
  currentEpisode = 1;
  openPlayer(1, 1);
}

// ── Handle "Resume" button — resumes from saved CW position ────────
function handleResumeBtn(btn) {
  const s = parseInt(btn.dataset.season,  10) || 1;
  const e = parseInt(btn.dataset.episode, 10) || 1;
  openPlayer(s, e);
}

// ── Open trailer in overlay ───────────────────────────
function openTrailer() {
  const videos  = mediaData?.videos?.results || [];
  const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube')
               || videos.find(v => v.site === 'YouTube');
  if (!trailer) { showToast('No trailer available'); return; }

  const frame   = document.getElementById('playerFrame');
  frame.src     = `https://www.youtube.com/embed/${trailer.key}?autoplay=1&rel=0`;

  document.getElementById('povTitle').textContent = getTitle(mediaData) + ' — Official Trailer';

  // Hide TV navigation for trailer view
  ['prevEpBtn','nextEpBtn','epsToggleBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  document.getElementById('playerOverlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

// ── Save to Continue Watching ─────────────────────────
function saveCW() {
  if (!mediaData) return;
  const item = {
    id:       MEDIA_ID,
    type:     MEDIA_TYPE,
    title:    getTitle(mediaData),
    poster:   mediaData.poster_path,
    backdrop: mediaData.backdrop_path,
    year:     getYear(mediaData),
    progress: 0.1,
  };
  if (MEDIA_TYPE === 'tv') {
    item.season  = currentSeason;
    item.episode = currentEpisode;
  }
  Store.addCW(item);
}

// ── Favorite toggle ───────────────────────────────────
function toggleFav() {
  if (!mediaData) return;
  const item = {
    id:     MEDIA_ID,
    type:   MEDIA_TYPE,
    title:  getTitle(mediaData),
    poster: mediaData.poster_path,
    year:   getYear(mediaData),
  };
  const added = Store.toggleFav(item);
  const btn   = document.getElementById('favBtn');
  if (btn) {
    btn.textContent = added ? '♥' : '+';
    btn.title       = added ? 'Remove from My List' : 'Add to My List';
    btn.classList.toggle('fav-active', added);
  }
  showToast(added ? 'Added to My List ♥' : 'Removed from My List');
}

// ── Render detail page ────────────────────────────────
function renderDetail(data) {
  mediaData       = data;
  const title     = getTitle(data);
  const year      = getYear(data);
  const rating    = getRating(data);
  const isFav     = Store.isFav(MEDIA_ID, MEDIA_TYPE);
  const cwItem    = Store.getCWItem(MEDIA_ID, MEDIA_TYPE);

  // Runtime / seasons text
  const runtimeText = MEDIA_TYPE === 'movie'
    ? (data.runtime ? `${data.runtime}m` : '')
    : (data.number_of_seasons ? `${data.number_of_seasons} Season${data.number_of_seasons !== 1 ? 's' : ''}` : '');

  // Backdrop + basic text
  document.getElementById('detailBg').src              = tmdb.img(data.backdrop_path, 'original');
  document.getElementById('detailTitle').textContent    = title;
  document.getElementById('detailOverview').textContent = data.overview || '';
  document.getElementById('detailTagline').textContent  = data.tagline  || '';
  document.getElementById('detailRating').textContent   = `★ ${rating}`;
  document.getElementById('detailYear').textContent     = year;

  // Runtime / seasons chip
  const rtEl = document.getElementById('detailRuntime');
  if (runtimeText) rtEl.textContent = runtimeText;
  else rtEl.style.display = 'none';

  // Content rating chip (TV: content_ratings, Movie: release_dates)
  const crEl  = document.getElementById('detailContentRating');
  let   cert  = '';
  if (MEDIA_TYPE === 'tv') {
    const usRating = (data.content_ratings?.results || []).find(r => r.iso_3166_1 === 'US');
    cert = usRating?.rating || '';
  } else {
    const usRel = (data.release_dates?.results || []).find(r => r.iso_3166_1 === 'US');
    cert = usRel?.release_dates?.[0]?.certification || '';
  }
  if (cert) { crEl.textContent = cert; crEl.style.display = 'inline-flex'; }

  // Genres
  const genresEl = document.getElementById('detailGenres');
  genresEl.innerHTML = (data.genres || []).slice(0, 3)
    .map(g => `<span class="dhv2-genre-pill">${g.name}</span>`).join('');

  // Play / Resume button
  const playBtn   = document.getElementById('playBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const isResume  = MEDIA_TYPE === 'tv' && cwItem?.season && cwItem.season > 1;
  if (isResume && resumeBtn) {
    // Show a separate Resume button alongside the Play button
    resumeBtn.innerHTML = `<svg width="13" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg> Resume S${cwItem.season}E${cwItem.episode || 1}`;
    resumeBtn.style.display = 'inline-flex';
    resumeBtn.dataset.season  = cwItem.season;
    resumeBtn.dataset.episode = cwItem.episode || 1;
  } else if (resumeBtn) {
    resumeBtn.style.display = 'none';
  }
  // Main play button ALWAYS plays from S1E1 (or whatever season/ep is in URL)
  playBtn.innerHTML = `<svg width="13" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg> Play`;
  playBtn.dataset.resume = '0';

  // Favorite button
  const favBtn = document.getElementById('favBtn');
  if (isFav) { favBtn.textContent = '♥'; favBtn.classList.add('fav-active'); favBtn.title = 'Remove from My List'; }

  // Page title
  document.title = `${title} — LabuziFlix`;

  // ── TV specific ──────────────────────────────────
  if (MEDIA_TYPE === 'tv') {
    document.getElementById('episodesSection').style.display = 'block';

    const seasons    = validSeasons();
    const seasonSel  = document.getElementById('seasonSelect');
    const panelSel   = document.getElementById('panelSeasonSelect');
    const optionsHtml = seasons.map(s =>
      `<option value="${s.season_number}"${s.season_number === currentSeason ? ' selected' : ''}>Season ${s.season_number}</option>`
    ).join('');
    seasonSel.innerHTML  = optionsHtml;
    panelSel.innerHTML   = optionsHtml;

    loadSeason(currentSeason);
  }

  // ── Cast ────────────────────────────────────────
  const cast   = (data.credits?.cast || []).slice(0, 16);
  const castEl = document.getElementById('castRow');
  if (castEl && cast.length) {
    document.getElementById('castSection').style.display = 'block';
    castEl.innerHTML = cast.map(p => `
      <div class="cast-card">
        <div class="cast-photo">
          <img src="${tmdb.img(p.profile_path, 'w185')}" alt="${escHtml(p.name)}"
               onerror="this.src='assets/no-image.svg'" loading="lazy">
        </div>
        <div class="cast-name">${escHtml(p.name)}</div>
        <div class="cast-role">${escHtml(p.character || '')}</div>
      </div>
    `).join('');
  }

  // ── Recommendations ─────────────────────────────
  const recs   = (data.recommendations?.results || data.similar?.results || []).slice(0, 14);
  const recsEl = document.getElementById('recsRow');
  if (recsEl && recs.length) {
    document.getElementById('recsSection').style.display = 'block';
    recsEl.innerHTML = recs.map(item => buildCard(item)).join('');
  }
}

// ── Main Init ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  if (!MEDIA_ID) { alert('No media ID specified.'); return; }

  initNavScroll();
  initSearch();

  try {
    const data = MEDIA_TYPE === 'tv'
      ? await tmdb.tv(MEDIA_ID)
      : await tmdb.movie(MEDIA_ID);

    renderDetail(data);

    // Auto-open player ONLY when ?autoplay=1 is explicitly set
    if (params.get('autoplay') === '1') {
      setTimeout(() => openPlayer(currentSeason, currentEpisode), 350);
    }

    document.querySelectorAll('.row-wrap').forEach(bindArrows);
  } catch (err) {
    console.error('[player] Load failed:', err);
  }
});
