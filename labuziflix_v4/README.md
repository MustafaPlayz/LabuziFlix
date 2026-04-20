# LabuziFlix 🎬

**A sleek, minimalist movie streaming website for educational purposes.**

---

## 📁 Project Structure

```
labuziflix/
├── index.html          ← Homepage (Hero, Trending, Continue Watching)
├── player.html         ← Movie/Show detail + video player
├── browse.html         ← Discover movies & series with genre filters
├── favorites.html      ← My List / Continue Watching hub
├── css/
│   └── style.css       ← All styles (dark theme, responsive)
├── js/
│   ├── api.js          ← TMDB API wrapper
│   ├── storage.js      ← localStorage (Continue Watching, Favorites)
│   ├── ui.js           ← Shared UI helpers (cards, search, toast)
│   ├── app.js          ← Homepage logic + Hero carousel
│   ├── player.js       ← Player page + episode selector + server switching
│   └── browse.js       ← Browse page + genre filtering + infinite scroll
└── assets/
    ├── icon-placeholder.svg  ← Replace with your logo/icon
    └── no-image.svg          ← Fallback for missing posters
```

---

## 🚀 How to Run

### Option 1 — Live Server (Recommended)
1. Open the `labuziflix/` folder in VS Code
2. Install the "Live Server" extension
3. Right-click `index.html` → **Open with Live Server**
4. Browser opens at `http://127.0.0.1:5500`

### Option 2 — Python HTTP Server
```bash
cd labuziflix
python -m http.server 8000
# Open http://localhost:8000
```

### Option 3 — Node.js
```bash
npx serve labuziflix
```

> ⚠️ **Do NOT open `index.html` directly as a file:// URL** — TMDB API requests may be blocked by CORS. Always use a local server.

---

## 🎬 Features

| Feature | Details |
|---|---|
| **Hero Carousel** | Auto-rotating banner with top trending content |
| **Continue Watching** | Persists across sessions via localStorage |
| **Multi-Server Player** | VidSrc, VidSrc.cc, VidSrc.me, 2Embed, MultiEmbed |
| **TV Episode Browser** | Season tabs + episode list with thumbnails |
| **Browse + Filter** | Genres, trending, top rated, now playing, etc. |
| **Search** | Real-time TMDB search (Ctrl+K shortcut) |
| **My List / Favorites** | Save movies/shows to a personal list |
| **Responsive** | Works on desktop, tablet, and mobile |

---

## 🎨 Customization

### Change the Logo/Icon
Replace `assets/icon-placeholder.svg` with your own icon file.  
Update the `<link rel="icon">` in each HTML file if needed.

### Change the Accent Color
In `css/style.css`, find `:root` and change `--accent`:
```css
:root {
  --accent: #c8102e;  /* ← Change this to any color */
}
```

### Add More Video Servers
In `js/player.js`, find the `SERVERS` object and add entries:
```javascript
const SERVERS = {
  movie: [
    { name: 'MyServer', url: id => `https://example.com/embed/${id}` },
    // ...
  ],
  tv: [
    { name: 'MyServer', url: (id, s, e) => `https://example.com/embed/${id}/${s}/${e}` },
    // ...
  ],
};
```

---

## 📡 Video Servers

| Server | Status |
|---|---|
| VidSrc | ✅ Primary |
| VidSrc.cc | ✅ Fast CDN |
| VidSrc.me | ✅ Backup |
| 2Embed | ✅ Backup |
| MultiEmbed | ✅ Backup |

> If one server doesn't work, click another in the **Source** bar below the player.

---

## ⚠️ Disclaimer

This project is created **for educational purposes only** as a college assignment.  
All movie data is provided by [TMDB](https://www.themoviedb.org/).  
This product uses the TMDB API but is not endorsed or certified by TMDB.

---

*Built with ❤️ using TMDB API, vanilla HTML/CSS/JavaScript*
