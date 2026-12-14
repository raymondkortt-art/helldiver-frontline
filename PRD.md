# Helldiver Frontline — Product Requirements Document (v0.5.3)

## 1. Product Vision
**Helldiver Frontline** is a portrait mobile-first (`max-width: 440px`) Carbot-chibi turn-based deck-building multi-lane base-war WebApp for iOS Safari / Home Screen PWA, companion to *Helldiver Go!*.

## 2. Core Gameplay Loop (v0.5.3)
- **Deck + Energy System:**
  - **Energy Carryover:** Start each battle with `3⚡` Energy; gain `+3⚡` (`Base Lv.1`), `+4⚡` (`Base Lv.2`), or `+5⚡` (`Base Lv.3`) per turn (plus `+1⚡` from `Comms Relay Lv.2+`). Unused Energy banks up to a **`10⚡` cap**.
  - **Cards & Hand:** Cards cost `1–4⚡`. Draw 4 cards/turn from a customizable Deck (`8–16` cards, `0–3` copies per unlocked unit/structure).
  - **Refresh (`1⚡`):** Discards current hand and draws fresh cards; Discard auto-reshuffles into Draw Pile when empty.
  - **In-Battle Upgrades:** `BASE UP` (`3⚡`/`4⚡`) increases Energy/turn & Base Turret; `MK+` (`2⚡`/`3⚡`) promotes a unit type mid-battle (`Mk.I → Mk.III`, `+3 HP / +2 ATK / +1 DEF`).
- **Compact `≤30` Stat Scale & Flat `DEF`:**
  - Unit/Enemy HP `7–30`, ATK `3–15`, Flat DEF `0–6`, Base HP `45–125` for punchy **10–18 turn** matches.
  - `Damage = max(0, ATK - DEF)`. Attacks `≤ DEF` deal **`0 BLOCK`**. Armor-Piercing skills bypass `DEF`.
- **Archetypes, Move `1–6` & Unit Skills with Cooldowns (`CD`):**
  - Heavy Tanks (`Move 1`, high HP/DEF), Standard Infantry (`Move 2–3`), Fast Raiders/Air (`Move 4–6`, high ATK/low HP).
  - Every unit has a Passive or Auto-Trigger Skill (`Burst Fire`, `AP Round`, `Napalm Jet`, `Tesla Arc`, `Rocket Salvo`, `Strafing Run`, `Stim Pack`, `Squad Shield`, `Rapid Drop`, `Interceptor`).
- **Cell Occupancy, Air Pass-Through & 3-Cell Deploy:**
  - **1 Combat Unit per cell** (Ground and Air share occupancy); **Air units fly OVER ground units** (ground units cannot block flyers).
  - **Friendly Buildings & Sentries** never block friendly unit movement or deployment.
  - **Cols 1–3 Deploy:** Combat units deploy anywhere in Columns 1–3 (`col 0–2`); Structures/Sentries deploy from Wall to Midfield (`col 0..midCol-1`).
- **Universal Combat Order:** `END TURN` resolves by `SPD 5→1` → `Lane L1→L5` → Frontmost → Player first. Units attack immediately if in range (no move); otherwise advance step-by-step up to `move`, stopping immediately to attack the moment a target enters range.
- **PvZ Wave Surges:** Telegraphed `BREACH !` / `AIR !` spawns with Wave Surges on Turns 4, 8, 12 and overflow spawning (`cols - 1 → cols - 2`).

## 3. Friendly Deploy UX (v0.5.3)
- **3 Seamless Deploy Modes:** Drag & Drop card directly onto battlefield (with live ghost sprite + cyan attack-range preview), Tap card → Tap bold `+` pad, or Tap selected card again to Quick-Deploy.
- **Inspect-First Flow:** Turns start with no card pre-selected so tapping friendly buildings immediately opens `UP` / `SELL`; `✕ CANCEL` exits placement mode cleanly.
- **Visual Card Clarity:** Emerald borders + `BLD` / `SEN` badges distinguish Structures/Sentries from Units (`Gold`) and Air (`Cyan`).

## 4. Progression & Post-War Armory
- 5 Planetary Stages (`1R × 10C` Crimsica → `5R × 14C` Super Earth Defense).
- Unlock units (`Medic`, `Pyro`, `Arc`, `APC`, `EXO Mech`, `Eagle Gunship`), upgrade unit levels (`Lv.1–10`), customize Deck copies (`0–3`), upgrade Base/Orbital Tech, and swap Orbitals (`500KG`, `Laser`, `EMS`).
