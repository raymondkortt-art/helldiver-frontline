# Helldiver Frontline — Art & UI Design Specification (v0.5.3)

## 1. Visual Identity
- **Style:** Carbot-inspired 2D chibi cartoon sprites with thick black ink outlines, crisp cel-shading, and grounded contact shadows over hand-painted 3/4 aerial top-down planetary battlefields (*Plants vs. Zombies 2* style).
- **UI Architecture:** *Princess Connect! Re:Dive* floating battle HUD & glossy bottom hand dock styled in Super Earth charcoal, tactical yellow (`#ffe81f`), cyan (`#2de2e6`), and emerald (`#38e54d`).

## 2. Battlefield & Camera
- **5 Unbroken 1:1 Aerial Maps:** `bg_crimsica`, `bg_malevelon`, `bg_hellmire`, `bg_vernen`, `bg_superearth` (`960×540` `.webp`), scrolled 1:1 with `camX` (mirrored seamless tiling, zero split-draw tear).
- **Checkerboard Grid:** Centered square `68×68px` (`MAX_ROW_H = 68px`, `CELL_W = 68px`) beveled translucent PvZ 2 tiles.
- **Deploy Pads:** Color-coded animated `+` pads — Gold (`Units`, Cols 1–3), Cyan (`Air`, Cols 1–3), Emerald (`Buildings & Sentries`, Wall to Midfield) — plus live ghost sprite & cyan attack-range preview while dragging.

## 3. Sprite & Animation Pipeline (43 Embedded `.webp` Assets)
- **2-Frame Walk/Attack Animation (v0.5.2):** 5 core units (`ally_seaf`, `helldiver`, `unit_sniper`, `ally_rover`, `unit_mech`) include custom transparent `*_act.webp` firing/stride frames swapped automatically during attack recoil and walk stride apexes.
- **Procedural Motion:** Squash-and-stretch breathing, walk lean, recoil tilt, comic muzzle flashes, bounce-scale outlined damage numbers (`-6`, `0 BLOCK`, `AP SHOT!`, `BURST ×2!`), per-planet ambient weather, Orbital UB cut-in banner, and Wave Surge banner.
- **Readability Badges:** Compact HP bars, `D4`/`D6` Flat DEF badges, `★` Skill Ready indicators, `AIR` / `LV.X` tags, and `⚡` Stun icons.

## 4. Portrait Mobile HUD & PWA
- **Battle Chrome:** App header & bottom nav hidden during battle; floating top-left Stage/Turn/Unit pill, top-right `AUTO / 1× / ? / EXIT`, slim Radar strip (`◀ / FRONT / ▶`), floating Inspector pill (`UP` / `SELL` / `✕ CANCEL`), and bottom Hand dock (`⚡ X/10 (+3/T)`, `DECK/DISC`, `REFRESH 1⚡`, `BASE UP`, `MK+`, `ORBITAL`, `END TURN`).
- **Auto-Updating PWA (`sw.js` v0.5.3):** Network-first `cache: 'no-store'` Service Worker with `updateViaCache: 'none'`, `visibilitychange`/`pageshow` update checks, and safe `controllerchange` auto-reload.
