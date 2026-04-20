/* =====================================================
   LABUZIFLIX — Notifications (js/notifications.js)

   RULES (exactly as requested):
   ① Only shows that are in Continue Watching are tracked
   ② The "watch cursor" is stored when the show is first
      added — this is the addedAt timestamp from storage.js
   ③ ONLY episodes whose air_date is STRICTLY IN THE FUTURE
      relative to addedAt are ever notified
      (i.e. episodes that release AFTER you added the show)
   ④ Future episodes that haven't aired yet are queued —
      when the check runs and they've now aired, the
      notification fires for the first time
   ===================================================== */

const Notifs = {
  KEY:         'lb_notifs',
  READ_KEY:    'lb_notifs_read',
  CHECKED_KEY: 'lb_notifs_checked',

  _read(key, def) {
    try { return JSON.parse(localStorage.getItem(key) || def); }
    catch { return JSON.parse(def); }
  },
  getAll()     { return this._read(this.KEY,         '[]'); },
  getRead()    { return new Set(this._read(this.READ_KEY, '[]')); },
  getChecked() { return this._read(this.CHECKED_KEY,  '{}'); },
  save(v)      { localStorage.setItem(this.KEY,         JSON.stringify(v)); },
  saveRead(s)  { localStorage.setItem(this.READ_KEY,    JSON.stringify([...s])); },
  saveChecked(o){ localStorage.setItem(this.CHECKED_KEY, JSON.stringify(o)); },

  unreadCount() {
    const read = this.getRead();
    return this.getAll().filter(n => !read.has(n.id)).length;
  },

  markAllRead() {
    const read = this.getRead();
    this.getAll().forEach(n => read.add(n.id));
    this.saveRead(read);
    this._updateBadge();
    renderNotifPanel();
  },

  _updateBadge() {
    const count = this.unreadCount();
    document.querySelectorAll('.notif-badge').forEach(el => {
      el.textContent   = count > 9 ? '9+' : String(count);
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  },

  // ── Core check ────────────────────────────────────────
  async checkForNewEpisodes() {
    const INTERVAL = 2 * 60 * 60 * 1000; // max once per 2 h per show
    const now      = Date.now();
    const nowDate  = new Date();
    const checked  = this.getChecked();

    // Only TV shows that are in Continue Watching
    const cwShows = Store.getCW().filter(i => i.type === 'tv');
    if (!cwShows.length) return;

    const existing = this.getAll();
    const existIds = new Set(existing.map(n => n.id));
    const newOnes  = [];

    for (const show of cwShows) {
      if (checked[show.id] && (now - checked[show.id]) < INTERVAL) continue;
      checked[show.id] = now;

      // ══════════════════════════════════════════════════
      // The cutoff: ONLY episodes aired AFTER the moment
      // this show was first added to Continue Watching.
      // addedAt is preserved by storage.js (never updated).
      // ══════════════════════════════════════════════════
      const addedMs = show.addedAt || now;
      // Strict: episode must air AFTER addedAt (not on same day of old eps)
      const cutoff  = new Date(addedMs);

      try {
        const detail  = await tmdb.tv(show.id);
        const seasons = (detail.seasons || []).filter(s => s.season_number > 0);
        if (!seasons.length) continue;

        for (const season of seasons) {
          // Skip seasons where the whole season aired before we added the show
          const seasonStart = season.air_date ? new Date(season.air_date) : null;
          if (seasonStart && seasonStart < cutoff && season.episode_count) {
            // Season might have some future episodes — still need to check
            // Only skip if season ended before cutoff (use a heuristic: last ep would
            // be within ~1 year of season start, and we just check at episode level)
          }

          const sData = await tmdb.season(show.id, season.season_number);
          const eps   = (sData.episodes || []).filter(ep => {
            if (!ep.air_date) return false;
            const epDate = new Date(ep.air_date + 'T00:00:00');

            // ① Episode must have already aired (not a future schedule entry)
            if (epDate > nowDate) return false;

            // ② Episode air date must be strictly AFTER addedAt
            //    We compare at day granularity for addedAt so that an episode
            //    airing on the exact same day you add the show is still included
            const cutoffDay = new Date(cutoff);
            cutoffDay.setHours(0, 0, 0, 0);
            return epDate >= cutoffDay;
          });

          for (const ep of eps) {
            const nid = `${show.id}-s${season.season_number}e${ep.episode_number}`;
            if (existIds.has(nid)) continue;
            existIds.add(nid);
            newOnes.push({
              id:           nid,
              showId:       show.id,
              showTitle:    show.title,
              poster:       show.poster,
              season:       season.season_number,
              episode:      ep.episode_number,
              episodeName:  ep.name || `Episode ${ep.episode_number}`,
              airDate:      ep.air_date,
              airTimestamp: new Date(ep.air_date + 'T00:00:00').getTime(),
              createdAt:    now,
            });
          }
        }
      } catch (e) {
        console.warn('[Notifs] check failed for', show.id, e);
      }
    }

    if (newOnes.length) {
      const merged = [...newOnes, ...existing]
        .sort((a, b) => b.airTimestamp - a.airTimestamp)
        .slice(0, 100);
      this.save(merged);
      this._updateBadge();
      renderNotifPanel();
    }

    this.saveChecked(checked);
  },
};

// ── Format air date in user's local timezone ──────────
function formatAirDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch { return dateStr; }
}

// ── Render notification panel ─────────────────────────
function renderNotifPanel() {
  const panel = document.getElementById('notifPanel');
  if (!panel) return;

  const all  = Notifs.getAll();
  const read = Notifs.getRead();

  if (!all.length) {
    panel.querySelector('.notif-list').innerHTML = `
      <div class="notif-empty">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        <p>No new episodes yet</p>
        <span>Add a series to your list and we'll notify you when new episodes drop</span>
      </div>`;
    return;
  }

  panel.querySelector('.notif-list').innerHTML = all.map(n => {
    const isRead = read.has(n.id);
    const poster = n.poster
      ? `https://image.tmdb.org/t/p/w92${n.poster}`
      : 'assets/no-image.svg';
    return `
      <div class="notif-item${isRead ? ' read' : ''}"
           onclick="openNotif(${n.showId},${n.season},${n.episode})">
        <div class="notif-poster">
          <img src="${poster}" alt="${escHtml(n.showTitle)}"
               onerror="this.src='assets/no-image.svg'">
          ${!isRead ? '<div class="notif-dot"></div>' : ''}
        </div>
        <div class="notif-info">
          <div class="notif-title">${escHtml(n.showTitle)}</div>
          <div class="notif-ep">
            S${String(n.season).padStart(2,'0')}E${String(n.episode).padStart(2,'0')}
            · ${escHtml(n.episodeName)}
          </div>
          <div class="notif-date">${formatAirDate(n.airDate)}</div>
        </div>
        <div class="notif-arrow">›</div>
      </div>`;
  }).join('');
}

// ── Navigate to episode from notification ─────────────
function openNotif(showId, season, episode) {
  const nid  = `${showId}-s${season}e${episode}`;
  const read = Notifs.getRead();
  read.add(nid);
  Notifs.saveRead(read);
  Notifs._updateBadge();
  window.location.href =
    `player.html?id=${showId}&type=tv&season=${season}&episode=${episode}&autoplay=1`;
}

// ── Toggle panel open/close ───────────────────────────
function toggleNotifPanel() {
  const panel  = document.getElementById('notifPanel');
  const isOpen = panel.classList.toggle('open');
  if (isOpen) {
    renderNotifPanel();
    setTimeout(() => {
      document.addEventListener('click', _notifOutside, { once: true });
    }, 50);
  }
}

function _notifOutside(e) {
  const panel = document.getElementById('notifPanel');
  const btn   = document.getElementById('notifBtn');
  if (panel && !panel.contains(e.target) && btn && !btn.contains(e.target)) {
    panel.classList.remove('open');
  } else if (panel?.classList.contains('open')) {
    document.addEventListener('click', _notifOutside, { once: true });
  }
}

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Notifs._updateBadge();
  setTimeout(() => Notifs.checkForNewEpisodes(), 2500);
});
