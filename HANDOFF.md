# HANDOFF.md — Helldiver_Frontline

## Latest Entries (Keep Latest 5)

### v0.2.0 — 2026-12-13
- **Status:** Major Playability, Animation Juice, Tactical UX & PWA Upgrade (pushed to GitHub Pages).
- **Implemented:**
  - **Juicy Animated Combat (`js/renderer.js`):** Smooth cell-to-cell walk hops (`visCol/visRow`), Hellpod sky-drop animations on deploy, attack lunge/recoil, flying projectiles (bullets, cyan sniper rails, arching acid globs, twin rockets, jagged Arc lightning), particle bursts, screen-shake, and glowing active-turn ring + auto-follow camera during `END TURN`.
  - **Telegraphed Breaches & Mid-Lane Supply Pods (`js/engine.js`):** Pulsing red `BREACH !` / `AIR !` next-turn spawn markers on RHS cells, plus green **Supply Pods** dropping mid-lane every 3 turns (`+160 REQ` + 2-turn `+25% ATK` Squad Overclock!).
  - **3 Selectable Orbital Stratagems:** Switch between **Eagle 500KG** (3×3 blast), **Orbital Laser** (full-row armor-piercing sweep), and **EMS Strike** (3×3 2-turn freeze) in Armory or mid-battle.
  - **1-Tap Mobile UX & PWA:** Quick-pan radar buttons (`◀LHS`, `FRONT`, `RHS▶`), smart `AUTO` deploy button, Lane Building `SELL` (+50% refund), `?` Tactical Field Manual modal, plus `manifest.json` & `sw.js` for mobile Home Screen installation.
- **Verified:** `node --check` passed on all JS modules + `sw.js`; headless combat test passed Supply Pods, 3 Orbitals, Auto-Deploy, Demolish refund, and Turn Resolution.

### v0.1.0 — 2026-12-13
- Initial playable 1–5 row turn-based grid-lane base-war prototype with 36 Carbot-chibi `.webp` assets, dual-layer Ground+Air grid, cross-lane reach, 1/lane buildings, Mechs/APCs/Flyers, and Armory upgrades.
