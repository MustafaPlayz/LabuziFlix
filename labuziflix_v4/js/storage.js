/* =====================================================
   LABUZIFLIX — Storage Module (js/storage.js)
   Manages: Continue Watching · Favorites
   ===================================================== */
const Store = {
  CW_KEY:  'labuziflix_cw',
  FAV_KEY: 'labuziflix_fav',

  _read(key)      { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } },
  _write(key, v)  { localStorage.setItem(key, JSON.stringify(v)); },

  // ── Continue Watching ─────────────────────────────
  getCW() { return this._read(this.CW_KEY); },

  addCW(item) {
    /* item: { id, type, title, poster, backdrop, season?, episode?, progress? } */
    const existing = this.getCW().find(i => i.id === item.id && i.type === item.type);
    // Preserve the original addedAt — only set it the very first time
    const addedAt  = existing?.addedAt || Date.now();
    let list = this.getCW().filter(i => !(i.id === item.id && i.type === item.type));
    list.unshift({ ...item, addedAt, updatedAt: Date.now() });
    list = list.slice(0, 30);
    this._write(this.CW_KEY, list);
  },

  updateCW(id, type, patch) {
    const list = this.getCW();
    const i = list.findIndex(x => x.id === id && x.type === type);
    if (i !== -1) {
      list[i] = { ...list[i], ...patch, updatedAt: Date.now() };
      this._write(this.CW_KEY, list);
    }
  },

  removeCW(id, type) {
    this._write(this.CW_KEY, this.getCW().filter(i => !(i.id === id && i.type === type)));
  },

  getCWItem(id, type) {
    return this.getCW().find(i => i.id === id && i.type === type) || null;
  },

  // ── Favorites ────────────────────────────────────
  getFavs() { return this._read(this.FAV_KEY); },

  isFav(id, type) { return this.getFavs().some(i => i.id === id && i.type === type); },

  toggleFav(item) {
    let list = this.getFavs();
    const idx = list.findIndex(i => i.id === item.id && i.type === item.type);
    if (idx !== -1) { list.splice(idx, 1); this._write(this.FAV_KEY, list); return false; }
    list.unshift({ ...item, savedAt: Date.now() });
    this._write(this.FAV_KEY, list);
    return true;
  },
};
