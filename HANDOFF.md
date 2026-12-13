# HANDOFF.md — Helldiver_Frontline

## Latest Entries (Keep Latest 5)

### v0.4.0 — 2026-12-13
- **Status:** PvZ 2 3/4 Aerial Top-Down Battlefield Overhaul (5 New Hand-Painted Carbot Aerial Planet Maps, pushed to GitHub Pages).
- **Implemented:**
  - **5 Brand-New 3/4 Aerial Planet Maps (`assets/bg_*.webp`, `js/assets.js`):** Replaced old side-view sky backdrops with 5 hand-painted Carbot-style PvZ 2 aerial top-down ground maps (Crimsica desert canyon, Malevelon twilight jungle, Hellmire volcanic basalt, Vernen snowy trenches, Super Earth utopian plaza) with zero sky and rich top/bottom border props.
  - **Unbroken 1:1 Aerial Renderer (`js/renderer.js`):** Removed split-draw completely (zero horizontal seam/tear); maps now scroll 1:1 with the world camera while 1–5 centered `68×68px` beveled translucent PvZ 2 checkerboard tiles sit seamlessly in the open center with bases and units grounded on the floor.
- **Verified:** `node --check` passed on all JS modules + `sw.js`; rebuilt Canvas preview & ZIP.

### v0.3.3 — 2026-12-13
- **Status:** iOS Home Screen PWA Auto-Update Engine (pushed to GitHub Pages).
- **Implemented:**
  - **Zero-Stale Service Worker (`sw.js`):** Switched fetches & install precache to `{ cache: 'no-store' }` network-first with `skipWaiting()` + `clients.claim()`, falling back to offline cache only when disconnected.
  - **Automatic Resume Checks & Safe Reload (`js/ui.js`):** Registers `./sw.js` with `{ updateViaCache: 'none' }`, triggers `reg.update()` on launch, `visibilitychange`, and `pageshow`, and auto-reloads cleanly on `controllerchange` (deferring reload if mid-battle until returning to War Map/Armory so active fights are never lost).
- **Verified:** `node --check` passed on all JS modules + `sw.js`.

### v0.3.2 — 2026-12-13
- **Status:** True Ground-Plane Background Fusion + Full `.md` Spec Sync (GitHub & Google Drive).
- **Implemented:**
  - **Dynamic Horizon-Aligned Ground Fusion (`js/renderer.js`):** Split-renders `bg_*.webp` so the sky/cliffs (top 56%) always sit cleanly ABOVE Row 1 with 0.28× parallax, while the illustrated planetary ground floor (bottom 44%) locks 1:1 with the world scroll directly UNDER every lane.
  - **Zero Floating Boxes:** Removed rectangular grey LHS / purple RHS base pad boxes, hard top/bottom lane lines, and floating black `MIDFIELD` pill—bases and units now stand directly on the planetary dirt with contact shadows and whisper-soft ground-embedded cell shading.
  - **`.md` Documentation Sync:** Updated `PRD.md` (v0.3), `DESIGN.md` (v0.3), and `HANDOFF.md` (`v0.3.2`) and synced to both GitHub and Google Drive.
- **Verified:** `node --check` passed on all JS modules + `sw.js`; headless combat verified.

### v0.3.1 — 2026-12-13
- **Status:** Network-First PWA Cache Fix + Tight 68px 1-Lane Height + Non-Blocking Friendly Structures (pushed to GitHub Pages).
- **Implemented:**
  - **Network-First `sw.js` + `?v=0.3.1` Cache Busting (`index.html`, `sw.js`):** Fixed stale iOS Safari cache serving old builds; mobile browsers now always pull the newest version when online.
  - **Compact 68px Square 1-Lane Height (`js/renderer.js`):** Lowered `MAX_ROW_H` to `68px` (matching `CELL_W = 68px`) so 1-lane stages are crisp one-unit height with full illustrated sky/ground framing.
  - **Friendly Buildings/Sentries Don't Block Friendly Units (`js/engine.js`, `js/renderer.js`):** Allies walk freely through/onto friendly Extractors, Beacons, Bunkers, and Sentries (with subtle vertical depth offset when sharing a cell), while enemies still collide with and attack structures.
- **Verified:** `node --check` passed; unit test confirmed ally moves through friendly Bunker while enemy is blocked by it.

### v0.3.0 — 2026-12-13
- **Status:** AAA 公主連結 Art & Polish Overhaul (Illustrated Battlefield Ground + 2 New Dedicated Sprites + Alive Chibi Animation + Weather + UB Cut-In, pushed to GitHub Pages).
- **Implemented:**
  - **Illustrated Hand-Drawn Battlefield (`js/renderer.js`):** Removed opaque flat ground rectangles; full hand-painted `bg_*.webp` artwork now extends seamlessly across the entire battlefield with translucent PvZ checkerboard lane shading and alpha-feathered outpost pads.
  - **2 New Dedicated Carbot Sprites (`assets/bld_buff.webp`, `assets/bld_bunker.webp`):** Generated custom Supply Beacon & Shield Bunker sprites (38 embedded WebP assets total in `js/assets.js`; zero reused structure art).
  - **公主連結 Typography & Glossy Portrait Chrome (`css/style.css`, `js/ui.js`):** Replaced monospace font with clean bold anime-game UI typography, added glossy top-sheen portrait frames, golden `★`–`★★★` field promotion stars, and pulsing ready shimmer.
  - **Alive Chibi Motion, Planetary Weather & Orbital UB Cut-In (`js/renderer.js`, `js/engine.js`):** Added squash-and-stretch idle breathing, walk lean, recoil tilt + bright muzzle flashes, outlined bounce-scale damage popups, per-planet ambient weather (dust, rain, embers, ash, motes), and a dramatic Priconne-style Orbital "Union Burst" cut-in banner.
- **Verified:** `node --check` passed on all JS modules + `sw.js`; headless combat & Orbital UB Cut-In tests passed.

### v0.2.2 — 2026-12-13
- **Status:** Proportional 1–2 Lane Height (PvZ 1-Lane Framing) + Universal Attack-First & Step-by-Step Move-Check Turn Logic (pushed to GitHub Pages).
- **Implemented:**
  - **Proportional Row Height (`js/renderer.js`, `js/ui.js`):** Capped `MAX_ROW_H = 84px`, vertically centered active lane strips in planetary terrain with natural ground framing above/below on 1–2 lane stages, hid redundant `L1` pill on 1-lane stages, and aligned multi-lane pills directly to active rows.
  - **Attack-First & Step-by-Step Move Check (`js/engine.js`):** Every unit now checks attack first (attacking immediately & ending turn without moving); if no target is in range, advances 1 cell at a time and re-checks attack after **every step** (stopping immediately on step 1/2/3 when a target enters range, attacking, and ending its turn).
- **Verified:** `node --check` passed; unit tests passed Attack-First (no move) and Step-1 Stop-and-Attack (`move: 3`, stopped at `col + 1` to attack).

### v0.2.1 — 2026-12-13
- **Status:** PvZ Integrated Terrain Blending + Princess Connect! Re:Dive (公主連結) UI Layout Overhaul (Super Earth palette preserved).
- **Implemented:**
  - **PvZ-Style Blended Planetary Terrain (`js/renderer.js`):** Parallax planetary horizon (`bg_*.webp`) flows organically into a procedural ridge/berm edge and planet-matched alternating checkerboard terrain rows across all 5 planets (Crimsica clay, Malevelon twilight moss, Hellmire volcanic ash/embers, Vernen highland rock, Super Earth urban lawn) with deterministic pebbles, tufts, and zero harsh gridlines.
  - **Grounded Bases & Soft Tactical Indicators:** LHS Super Earth concrete pad with hazard curb, RHS Terminid organic creep / Automaton steel edge, soft glowing rounded ground pads for deployable cells, and ground-painted midfield stripe.
  - **Priconne-Style UI Layout (`index.html`, `css/style.css`, `js/ui.js`):** Hides main app header during battle; floats top-left Stage/Turn/Unit Cap pill, top-right `AUTO`/`1×`/`?`/`EXIT` controls, and slim translucent Radar strip over the sky band; floats the tactical inspector pill over the bottom canvas edge; upgrades the bottom deck into a horizontal scrollable **Priconne portrait dock** with large framed Chibi portraits, corner cost/role tags, ready glow rims, slim REQ energy meter, UB-style glowing Orbital button, and bold `END TURN` trigger.
- **Verified:** `node --check` passed on all JS modules + `sw.js`; headless combat verification passed; Canvas preview & ZIP built.

### v0.2.0 — 2026-12-13
- **Status:** Major Playability, Animation Juice, Tactical UX & PWA Upgrade (pushed to GitHub Pages).
- **Implemented:**
  - **Juicy Animated Combat (`js/renderer.js`):** Smooth cell-to-cell walk hops (`visCol/visRow`), Hellpod sky-drop animations on deploy, attack lunge/recoil, flying projectiles, particle bursts, screen-shake, and glowing active-turn ring + auto-follow camera during `END TURN`.
  - **Telegraphed Breaches & Mid-Lane Supply Pods (`js/engine.js`):** Pulsing `BREACH !` / `AIR !` markers and mid-lane Supply Pods (`+160 REQ` + 2-turn `+25% ATK`).
  - **3 Selectable Orbital Stratagems & PWA:** Eagle 500KG, Orbital Laser, EMS Strike, quick-pan radar, `AUTO` deploy, Building `SELL`, `?` Field Manual, `manifest.json`, `sw.js`.

### v0.1.0 — 2026-12-13
- Initial playable 1–5 row turn-based grid-lane base-war prototype with 36 Carbot-chibi `.webp` assets, dual-layer Ground+Air grid, cross-lane reach, 1/lane buildings, Mechs/APCs/Flyers, and Armory upgrades.
