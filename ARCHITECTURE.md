# ARCHITECTURE.md — Helldiver_Frontline

## Folder Tree
```text
Helldiver_Frontline/
├── index.html          # Portrait app shell (War Map, Armory, Battle, Result Modal)
├── css/
│   └── style.css       # Super Earth tactical portrait theme
├── js/
│   ├── assets.js       # Embedded Carbot-chibi WebP base64 atlas (36 assets)
│   ├── data.js         # Units, Sentries, Lane Buildings, Enemies, Stages (HF_DATA)
│   ├── audio.js        # Web Audio SFX (HF_AUDIO)
│   ├── engine.js       # Turn-based Speed/Lane combat & Save state (HF_ENGINE)
│   ├── renderer.js     # Scrollable Canvas grid, Air layer & Radar Minimap (HF_RENDERER)
│   └── ui.js           # DOM controller & rAF / turn resolution loop (HF_UI)
├── assets/             # Raw .webp Carbot-chibi sprites & 7 planetary backdrops
├── PRD.md
├── AGENTS.md
├── ARCHITECTURE.md
├── DESIGN.md
└── HANDOFF.md
```

## Runtime Assembly Flow
1. `index.html` loads `css/style.css` and scripts in strict order: `assets.js` → `data.js` → `audio.js` → `engine.js` → `renderer.js` → `ui.js`.
2. `HF_ENGINE` restores `localStorage` (`helldiver_frontline_save_v01`) merged with `DEFAULT_SAVE`.
3. `HF_UI.init()` initializes `HF_RENDERER` on `#battle-canvas` and `#radar-canvas`, renders the Galactic War Hub, and starts the `requestAnimationFrame` render loop.
4. For Canvas live previews, a build step inlines `css/style.css` and all 6 `js/*.js` files into a single standalone `Helldiver_Frontline_vX.Y.Z_preview.html`.

## Verification
```bash
node --check js/data.js js/audio.js js/engine.js js/renderer.js js/ui.js
```
