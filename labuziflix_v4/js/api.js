/* =====================================================
   LABUZIFLIX — TMDB API Wrapper (js/api.js)
   ===================================================== */
const API_KEY  = 'fc20d0d850baec452436c3a333b57bdf';
const BASE     = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p/';

const tmdb = {

  img(path, size = 'w500') {
    if (!path) return 'assets/no-image.svg';
    return `${IMG_BASE}${size}${path}`;
  },

  async get(endpoint, params = {}) {
    try {
      const url = new URL(`${BASE}${endpoint}`);
      url.searchParams.set('api_key', API_KEY);
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) url.searchParams.set(k, v);
      }
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`TMDB ${res.status}`);
      return await res.json();
    } catch (err) {
      console.error('[TMDB]', err);
      return { results: [], total_results: 0 };
    }
  },

  // ── Trending ──────────────────────────────────────
  trending(type = 'all', window = 'week') {
    return this.get(`/trending/${type}/${window}`);
  },

  // ── Movies ────────────────────────────────────────
  popularMovies(page = 1)    { return this.get('/movie/popular',   { page }); },
  topRatedMovies(page = 1)   { return this.get('/movie/top_rated', { page }); },
  nowPlaying(page = 1)       { return this.get('/movie/now_playing', { page }); },
  upcoming(page = 1)         { return this.get('/movie/upcoming',  { page }); },
  movie(id) {
    return this.get(`/movie/${id}`, { append_to_response: 'credits,videos,similar,recommendations,release_dates' });
  },

  // ── TV ────────────────────────────────────────────
  popularTV(page = 1)        { return this.get('/tv/popular',    { page }); },
  topRatedTV(page = 1)       { return this.get('/tv/top_rated',  { page }); },
  airingToday(page = 1)      { return this.get('/tv/airing_today', { page }); },
  tv(id) {
    return this.get(`/tv/${id}`, { append_to_response: 'credits,videos,similar,recommendations,content_ratings' });
  },
  season(tvId, seasonNum)    { return this.get(`/tv/${tvId}/season/${seasonNum}`); },

  // ── Search ────────────────────────────────────────
  search(query, page = 1) {
    return this.get('/search/multi', { query, page, include_adult: false });
  },

  // ── Discover ──────────────────────────────────────
  discoverMovies(params = {}) { return this.get('/discover/movie', params); },
  discoverTV(params = {})     { return this.get('/discover/tv', params); },

  // ── Genres ────────────────────────────────────────
  movieGenres() { return this.get('/genre/movie/list'); },
  tvGenres()    { return this.get('/genre/tv/list'); },

};

// Detect media type helper
function getMediaType(item) {
  if (item.media_type) return item.media_type;
  if (item.first_air_date !== undefined) return 'tv';
  if (item.release_date !== undefined)   return 'movie';
  return 'movie';
}

function getYear(item) {
  const d = item.release_date || item.first_air_date || '';
  return d ? d.slice(0, 4) : '—';
}

function getTitle(item) {
  return item.title || item.name || 'Untitled';
}

function getRating(item) {
  return item.vote_average ? item.vote_average.toFixed(1) : '—';
}
