# Helldiver Frontline — Session Handoff (v0.6.0)

## Current Status
- **Version:** `v0.6.0` (Full 10-Unit 2-Frame Carbot Animations + Normal / Helldive Difficulty Toggle)
- **Live GitHub Pages:** https://raymondkortt-art.github.io/helldiver-frontline/
- **GitHub Repo:** `raymondkortt-art/helldiver-frontline` (branch `main`)
- **PWA Auto-Update:** Network-first `cache: 'no-store'` `sw.js` (`v0.6.0`) with `visibilitychange` / `pageshow` checks and safe `controllerchange` auto-reload.

## Major Changes in v0.6.0
1. **Full 10-Unit 2-Frame Walk/Attack Animations (48 Embedded `.webp` Assets):**
   - Added 5 custom Carbot-chibi transparent `*_act.webp` firing/stride frames for the remaining combat units: `skin_medic_act.webp` (Stim Rifle heal burst), `skin_pyro_act.webp` (Flamethrower jet lunge), `skin_arc_act.webp` (Tesla Arc discharge), `unit_apc_act.webp` (Roof autocannon recoil & rolling bounce), and `unit_gunship_act.webp` (Banked VTOL strafing cannon flash).
   - Embedded all 48 `.webp` assets into `js/assets.js`; `js/renderer.js` automatically swaps `ent.sprite + '_act'` during attack recoil and walk stride apexes across all 10 player combat units.
2. **Normal / Helldive Difficulty Toggle:**
   - Added a War Map segmented `NORMAL` / `☠ HELLDIVE` toggle (`index.html`, `css/style.css`, `js/ui.js`) that live-updates every stage card's Enemy Base HP, reward preview (`R` / `S`), and clear stars.
   - **Helldive Modifiers (`js/data.js`, `js/engine.js`):** Enemy Base HP `+30%`, enemy units `+25% HP` & `+1 ATK`, Heavy/Boss enemies `+1 Flat DEF`, `+1` extra enemy during PvZ Wave Surges, and **`+50%` Requisition Slips & Samples** on victory.
   - **HUD & Save Compatibility:** Crimson `HELLDIVE` badge on the battle stage pill and Result Modal; Helldive stars saved separately in `stageStarsHelldive` (100% backward-compatible with `helldiver_frontline_save_v05`).

## Previous v0.5.x Highlights
- **v0.5.3:** Friendly Deploy Overhaul (Drag & Drop with live ghost + attack-range preview, bold color-coded `+` pads, Tap-Again Quick-Deploy, Inspect Mode with `✕ CANCEL`, emerald Building/Sentry cards) + first 5 `*_act.webp` sprites (`ally_seaf`, `helldiver`, `unit_sniper`, `ally_rover`, `unit_mech`).
- **v0.5.1:** Energy carryover (`+3` to `+5 EN/T`, up to `10⚡` stored cap).
- **v0.5.0:** Deck + Energy loop (`8–16` cards, `REFRESH 1⚡`), compact `≤30` stats, Flat `DEF` (`0 BLOCK`), 1 combat unit/cell + Air Pass-Through, Cols 1–3 deploy, Unit Skills/CDs, PvZ Wave Surges (Turns 4/8/12).

## Architecture Files
- `index.html`, `css/style.css`, `manifest.json`, `sw.js`
- `js/assets.js` (48 embedded Carbot `.webp` sprites & 5 PvZ 2 aerial planetary maps)
- `js/data.js` (`v0.6.0` units, structures, enemies, stages, `DIFFICULTIES`, `DEFAULT_SAVE`)
- `js/engine.js` (Deck/Energy/Refresh, Flat DEF, Air Pass-Through, Skills/CD, Wave Surges, Normal/Helldive scaling)
- `js/renderer.js` (Unbroken 1:1 aerial terrain, `68x68` checkerboard, 2-frame `_act` swap, DEF/Skill badges)
- `js/ui.js` (Priconne HUD, Hand/Energy dock, Armory Deck Builder, War Map Difficulty Toggle)
- `js/audio.js` (Procedural Web Audio SFX)
