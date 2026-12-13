# DESIGN.md — Helldiver Frontline (v0.3)

## 1. Visual Identity & Color Palette (Locked)
- **Art Style:** Carbot Animations–inspired 2D chibi cel-shaded sprites with thick black outlines (38 embedded base64 `.webp` assets in `js/assets.js`; zero reused structure sprites).
- **Super Earth Tactical Palette:**
  - Chassis Dark Slate: `#0b0d10`, `#151921`, `#1d232e`, `#252d3b`
  - Primary Accent (Super Earth Yellow): `#ffe81f` / Amber `#ff9e1b`
  - Tactical Cyan (Air / Info): `#2de2e6`
  - Friendly / Econ Green: `#38e54d`
  - Enemy / Orbital Red: `#ff3b3b`

## 2. Battlefield Ground-Plane Fusion (PvZ Standard)
- **Dynamic Horizon Alignment:** Each planetary illustration (`bg_*.webp`, `660×372`) has its natural horizon at ~56% height. `js/renderer.js` splits and maps the sky/horizon region strictly **above** Row 1 and maps the illustrated planetary ground floor cleanly **under** all active lanes down to the bottom of the canvas—so units and bases always stand on the illustrated ground, never floating across canyon cliffs or sky.
- **No Floating Boxes:** Zero opaque rectangular terrain strips, zero rectangular grey/purple base pads, and zero hard horizontal lane borders. Bases (`base_se`, `base_bug_hive`, `base_bot_fab`) sit directly on the planet floor with soft elliptical contact shadows.
- **Proportional Square Lanes:** `CELL_W = 68px`, `MAX_ROW_H = 68px`. On 1–2 lane stages, the road sits naturally on the ground plane with full sky and planetary foreground around it.
- **Visual Clarity:** Subtle translucent checkerboard shading (`rgba(255,255,255,0.04)` / `rgba(0,0,0,0.09)`), ground-painted deploy pads, worn dashed midfield paint line, and vertical stack offset (`±7px`) when a friendly unit shares a cell with a friendly structure.

## 3. UI Layout & Chrome (公主連結 / Priconne Standard)
- **Typography:** Clean bold anime-game UI sans-serif (`Segoe UI`, `PingFang TC`, `Noto Sans TC`, `system-ui`) with `tabular-nums` and crisp dark text outlines (no monospace terminal font).
- **Battle Screen:** Full-bleed battlefield (app header hidden during battle); translucent floating top-left Stage/Turn/Cap pill, top-right `AUTO / 1× / ? / EXIT` controls, slim floating Radar strip over the sky band, and floating bottom tactical inspector pill.
- **Bottom Portrait Dock:** Slim beveled REQ energy bar + `UNITS / BUILD` switcher above a horizontally scrollable row of glossy double-bevel Chibi portrait cards (`76×86px`) with top glass sheen, corner cost/role badges, `★`–`★★★` promotion stars, ready-shimmer glow, UB-style Orbital trigger, and bold `END TURN` button.

## 4. Animation, Weather & VFX
- **Alive Chibi Motion:** Foot-anchored squash-and-stretch idle breathing, forward walk lean + hop, attack recoil tilt + bright muzzle flash, and bounce-scale outlined damage popups.
- **Per-Planet Weather:** Crimsica desert dust, Malevelon twilight rain, Hellmire rising embers, Vernen ash, Super Earth sunlit motes.
- **Orbital Union Burst Cut-In:** 0.55s horizontal speed-line banner (`★ EAGLE 500KG ★`) on Orbital launch.
