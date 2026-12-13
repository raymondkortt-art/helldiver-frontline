# AGENTS.md — Helldiver_Frontline

## Project Overview
`Helldiver_Frontline` is a portrait mobile-first (`max-width: 440px`), Carbot-chibi 2D **turn-based multi-lane tactical base-war WebApp** (1–5 rows × 10–14 cells, horizontal scrolling camera like *The Battle Cats*, 1 ground unit per cell + separate Air layer). Players manage turn REQ, upgrade their LHS Super Earth Base (`Lv.1–6`), build 1 strategic Lane Building per row, deploy Wall-to-Midfield Sentries, field Mechs/APCs/Snipers/Flyers, promote units mid-battle (`Mk.I–III`), and upgrade permanently in the Super Destroyer Armory.

## Token-Saving Read Map
Open **only** the single file needed for your task:

| Task | File to Open | Approx. Lines |
|---|---|---|
| Layout, screens, HUD markup, result modal | `index.html` | ~110 |
| Super Earth portrait theme & responsive deck CSS | `css/style.css` | ~270 |
| Units, Sentries, Buildings, Enemies, Stages, Base Levels | `js/data.js` | ~200 |
| 8-bit Web Audio SFX | `js/audio.js` | ~55 |
| Turn-based Speed/Lane engine, Move+Attack, AI & Save | `js/engine.js` | ~450 |
| Horizontal-scroll Canvas grid, Air layer & Radar Minimap | `js/renderer.js` | ~320 |
| Hub, Armory, Deck, Inspector & Resolution Loop | `js/ui.js` | ~300 |

## DO NOT READ
- Never read `js/assets.js` (1 MB embedded base64 `.webp` atlas) unless adding or replacing sprites.
- Never read `Backup_Versions/` or `Trash_Superseded/` during normal sessions.

## Hard Engineering Invariants
1. **Zero External Dependencies:** Pure HTML/CSS/JS + Canvas 2D + Web Audio API. Runs 100% offline.
2. **Portrait Mobile-First + Horizontal Scroll:** Keep `#app-shell` max-width `440px`, zero page horizontal overflow, and smooth swipe/radar panning across the wide grid.
3. **Dual-Layer Cell Grid:** `1 Ground + 1 Air` unit may share `(row, col)`. Pure melee ground units cannot hit Air.
4. **Turn Resolution Order:** Always sort by `Speed DESC` → `Lane Priority (Row ASC)` → Frontmost → Player first.
5. **Save Schema Compatibility:** `localStorage` key `helldiver_frontline_save_v01` must safely merge with `DEFAULT_SAVE`.

## Semantic Versioning Policy (SemVer)
- Format: `vMAJOR.MINOR.PATCH` (started at `v0.1.0`).
- **PATCH (`vX.Y.Z+1`):** Bug fixes, balance tweaks, CSS/VFX polish. Increment automatically and log in `HANDOFF.md`.
- **MINOR (`vX.Y+1.0`):** New units, stages, lane hazards, enemy buildings, or localization. Increment automatically and log in `HANDOFF.md`.
- **MAJOR (`vX+1.0.0`):** Breaking save-schema changes or architectural rewrites. **Always ask the user before bumping `MAJOR`.**
