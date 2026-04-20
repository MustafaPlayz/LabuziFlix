/* =====================================================
   LABUZIFLIX — Browse Page Logic (js/browse.js)
   ===================================================== */

let currentMode = 'movie'; // 'movie' | 'tv'
let currentPage = 1;
let currentFilter = 'trending';
let allGenres = {};
let isLoading = false;

async function loadGenres() {
  const [mg, tg] = await Promise.all([tmdb.movieGenres(), tmdb.tvGenres()]);
  allGenres.movie = mg.genres || [];
  allGenres.tv    = tg.genres || [];
}

function buildGenreFilters() {
  const genres = allGenres[currentMode] || [];
  const filterBar = document.getElementById('filterBar');

  const baseFilters = currentMode === 'movie'
    ? [
        { id: 'trending', label: '🔥 Trending' },
        { id: 'top_rated', label: '⭐ Top Rated' },
        { id: 'now_playing', label: '🎬 Now Playing' },
        { id: 'upcoming', label: '📅 Upcoming' },
      ]
    : [
        { id: 'trending', label: '🔥 Trending' },
        { id: 'top_rated', label: '⭐ Top Rated' },
        { id: 'airing_today', label: '📡 Airing Today' },
        { id: 'popular', label: '🌟 Popular' },
      ];

  filterBar.innerHTML = [
    ...baseFilters.map(f =>
      `<button class="filter-btn ${currentFilter === f.id ? 'active' : ''}" onclick="setFilter('${f.id}')">${f.label}</button>`
    ),
    ...genres.map(g =>
      `<button class="filter-btn" onclick="setGenre(${g.id},'${escHtml(g.name)}')">${g.name}</button>`
    ),
  ].join('');
}

async function setFilter(filter) {
  currentFilter = filter;
  currentPage = 1;
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.toLowerCase().includes(filter));
  });
  await loadContent(true);
}

async function setGenre(genreId, name) {
  currentFilter = `genre_${genreId}`;
  currentPage = 1;
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.toggle('active', b.textContent === name);
  });
  await loadContent(true);
}

async function fetchPage() {
  const p = currentPage;
  if (currentFilter.startsWith('genre_')) {
    const gid = currentFilter.replace('genre_', '');
    return currentMode === 'movie'
      ? tmdb.discoverMovies({ with_genres: gid, page: p, sort_by: 'popularity.desc' })
      : tmdb.discoverTV({ with_genres: gid, page: p, sort_by: 'popularity.desc' });
  }
  const map = {
    trending:    () => tmdb.trending(currentMode, 'week'),
    top_rated:   () => currentMode === 'movie' ? tmdb.topRatedMovies(p) : tmdb.topRatedTV(p),
    now_playing: () => tmdb.nowPlaying(p),
    upcoming:    () => tmdb.upcoming(p),
    airing_today:() => tmdb.airingToday(p),
    popular:     () => currentMode === 'movie' ? tmdb.popularMovies(p) : tmdb.popularTV(p),
  };
  return (map[currentFilter] || map.trending)();
}

async function loadContent(reset = false) {
  if (isLoading) return;
  isLoading = true;
  const grid = document.getElementById('browseGrid');

  if (reset) {
    grid.innerHTML = Array(12).fill(0).map(() => `
      <div class="card"><div class="skel skel-poster" style="aspect-ratio:2/3"></div>
      <div class="skel skel-text"></div><div class="skel skel-text2"></div></div>
    `).join('');
  }

  const data  = await fetchPage();
  const items = data.results || [];
  const type  = currentMode;

  if (reset) grid.innerHTML = '';

  grid.innerHTML += items.map(item => buildCard(item, { type })).join('');
  currentPage++;
  isLoading = false;
}

function switchMode(mode) {
  currentMode   = mode;
  currentFilter = 'trending';
  currentPage   = 1;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  document.getElementById('browseTitle').textContent =
    mode === 'movie' ? '🎬 Movies' : '📺 TV Series';
  buildGenreFilters();
  loadContent(true);
}

// Infinite scroll
function initInfiniteScroll() {
  window.addEventListener('scroll', () => {
    if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 600) {
      loadContent(false);
    }
  }, { passive: true });
}

document.addEventListener('DOMContentLoaded', async () => {
  initNavScroll();
  setActiveNav('browse');
  initSearch();

  // Mode buttons
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  await loadGenres();
  buildGenreFilters();
  loadContent(true);
  initInfiniteScroll();
});
