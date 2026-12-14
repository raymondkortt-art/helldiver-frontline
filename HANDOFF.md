# Helldiver Frontline — Session Handoff (v0.5.3)

## Current Status
- **Version:** `v0.5.3` (Deck + Energy Rework, Compact <=30 Stats, Flat DEF, Air Pass-Through, Skills & CD, 3-Cell Deploy)
- **Live GitHub Pages:** https://raymondkortt-art.github.io/helldiver-frontline/
- **GitHub Repo:** `raymondkortt-art/helldiver-frontline` (branch `main`)
- **PWA Auto-Update:** Network-first `cache: 'no-store'` `sw.js` (`v0.5.3`) with `visibilitychange` / `pageshow` checks and safe `controllerchange` auto-reload.

## Major Changes in v0.5.3
1. **Deck + Energy Loop (Replaces REQ Economy):**
   - `3–5` Energy per turn (`Base Lv.1 = 3 EN`, `Lv.2 = 4 EN`, `Lv.3 = 5 EN`; `Comms Relay Lv.2+` adds `+1 EN`, max `6`).
   - Cards cost `1–4 EN`. Draw 4 cards/turn from customizable Deck (`8–16` cards, `0–3` copies per unlocked unit/structure).
   - **`REFRESH` (`1 EN`):** Discards current hand and draws fresh cards, auto-reshuffling Discard into Draw Pile when empty.
   - **Deck & Armory Upgrades:** Upgrade units (`Lv.1–10`) and edit deck copy counts (`−`/`+`) in the Armory; promote unit types mid-battle (`MK+`: `2 EN` / `3 EN`) for `+3 HP / +2 ATK / +1 DEF`.
2. **Compact <=30 Stat Scale & Flat DEF (`0 BLOCK`):**
   - Rescaled all HP (`7–30`), ATK (`3–15`), DEF (`0–6`), Heal (`8`), and Base HP (`45–125`) for crisp, readable numbers and punchier battles.
   - `Damage = max(0, ATK - DEF)`. Attacks `<= DEF` deal **`0 BLOCK`** damage; Armor-Piercing skills bypass `DEF`.
3. **Unit Archetypes, Move 1–6 & Skills with Cooldowns (`CD`):**
   - Slow Tanks (`Move 1`, high DEF/HP like EXO-45 Mech `HP 30 / DEF 6`), Standard Infantry (`Move 2–3`), and Fast Raiders/Air (`Move 4–6`, high ATK / low HP like Guard Dog `MV 5`, Eagle Gunship `MV 6`, APC `MV 4`).
   - AM Sniper rebalanced to `hRange: 5, vSpan: 2` (`AP Round` `2T CD` ignores DEF).
   - Every unit has a Passive or Auto-Trigger Skill (`Burst Fire`, `AP Round`, `Napalm Jet`, `Tesla Arc`, `Rocket Salvo`, `Strafing Run`, `Stim Pack`) with turn CDs.
4. **1 Combat Unit/Cell, Air Pass-Through & 3-Cell Deploy:**
   - Ground and Air share the 1-combat-unit-per-cell limit (friendly structures remain non-blocking for friendly units).
   - **Air Pass-Through:** Flying units fly OVER ground units (both friendly & enemy ground units cannot block flyers).
   - Combat units deploy anywhere in **Cols 1–3** (`col 0–2`).
5. **PvZ Wave Surges:** Telegraphed surge waves on Turns 4, 8, 12 with overflow spawning (`cols - 1` -> `cols - 2`).

## Architecture Files
- `index.html`, `css/style.css`, `manifest.json`, `sw.js`
- `js/assets.js` (38 embedded Carbot `.webp` sprites & 5 PvZ 2 aerial planetary maps)
- `js/data.js` (v0.5.3 compact <=30 unit/structure/enemy/stage/deck catalog)
- `js/engine.js` (Deck/Energy/Refresh, Flat DEF, Air Pass-Through, Skills/CD, Wave Surges)
- `js/renderer.js` (Unbroken 1:1 aerial terrain, `68x68` checkerboard, DEF/Skill badges, Wave Surge banner)
- `js/ui.js` (Priconne HUD, Hand/Energy dock, Armory Deck Builder)
- `js/audio.js` (Procedural Web Audio SFX)

## v0.5.1 – v0.5.3 Polish
- **v0.5.1:** Energy carries over between turns (`+3` to `+5 EN/T`, up to `10⚡` stored cap).
- **v0.5.3:** Added 5 custom Carbot 2-frame action/firing sprites (`ally_seaf_act`, `helldiver_act`, `unit_sniper_act`, `ally_rover_act`, `unit_mech_act` — 43 total `.webp` assets) wired into `renderer.js` for attack recoil & walk stride animation.
- **v0.5.3 (Friendly Deploy Overhaul):** Added Drag-and-Drop deploy with live ghost sprite & attack-range preview, bold color-coded `+` deploy pads (Gold=Units, Cyan=Air, Emerald=Buildings/Sentries), Tap-Again Quick-Deploy, clean Inspect vs. Deploy Mode (no auto-selected card on turn start + `✕ CANCEL` button so tapping Buildings cleanly shows `UP`/`SELL`), and distinct emerald Building/Sentry hand cards.
