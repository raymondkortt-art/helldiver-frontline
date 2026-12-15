# PRD.md — Helldiver Frontline (v0.3)

## 1. Product Vision
**Helldiver Frontline** is a portrait mobile-first (`max-width: 440px`) Carbot-chibi turn-based multi-lane base-war WebApp (companion to *Helldiver Go!*). It fuses *Plants vs. Zombies* ground-plane lane defense, *The Battle Cats* horizontal scrolling tug-of-war, and *Princess Connect! Re:Dive* (公主連結) glossy battle HUD & portrait-dock UX inside the Super Earth tactical palette.

## 2. Locked Core Gameplay Rules
1. **Orientation & Camera:** Portrait mobile-first with smooth touch drag/flick horizontal camera scrolling + slim floating Radar Minimap with `◀ / FRONT / ▶` quick-pan controls.
2. **Grid Scaling & Dual Layers:**
   - Stage 1: `1×10` (Crimsica) • Stage 2: `2×10` (Malevelon Creek) • Stage 3: `3×12` (Hellmire) • Stage 4: `4×12` (Vernen Wells) • Stage 5: `5×14` (Super Earth).
   - **1 Cell = 1 Ground Combat Unit + 1 Air Unit + 1 Friendly Structure.**
   - **Proportional 1-Unit Lane Height:** Row height is capped at `MAX_ROW_H = 68px` (matching `CELL_W = 68px`), grounded onto the illustrated planetary floor so 1-lane stages never stretch across the sky/cliffs.
3. **Turn-Based Resolution (Universal Attack-First & Step-by-Step Move Check):**
   - Pressing **END TURN** resolves all living units automatically by **Speed (`SPD 5→1`)**, tie-broken by **Lane Priority (`L1→L5`)** → Frontmost → Player first.
   - **Step 1 (Attack First):** If a valid target (or enemy base / injured ally for Medic) is in range at the start of the unit's turn, it attacks immediately and **ends its turn** (zero movement).
   - **Step 2 (Step-by-Step Advance):** Otherwise, the unit advances **1 cell at a time** up to its `move` stat, checking for in-range targets after **every single step**. The moment a target enters range (e.g., step 1 of a 3-cell move), it stops moving, attacks immediately, and **ends its turn** (unless a future special skill explicitly overrides this).
4. **Cross-Lane Reach (`H-Range × V-Span`):**
   - Units attack using individual horizontal range and vertical cross-lane span (e.g., SEAF `1L`, Helldiver AR `±1` lane, AM Sniper `ALL` 1–5 lanes, Eagle Gunship `±2` lanes).
5. **Non-Blocking Friendly Structures:**
   - **1 Lane Building per Row** (Sample Extractor Econ, Supply Beacon Buff, Shield Bunker Defense; upgradeable `Lv.1–3`, sellable for 50% REQ refund) + **Wall-to-Midfield Sentries** (`Col 1 → Col Mid`).
   - Friendly buildings & sentries **never block friendly unit movement or deployment** (allies pass right through/share cells), while **enemies still collide with and attack** them.
6. **Midfield Objectives & Orbitals:**
   - Telegraphed `BREACH !` / `AIR !` next-turn enemy spawn markers; mid-lane **Supply Pods** (`+160 REQ` + 2-turn `+25% ATK` Overclock); 3 selectable **Orbital Stratagems** (`Eagle 500KG`, `Orbital Laser`, `EMS Strike`) with Priconne-style Union Burst cut-in.
7. **Dual Upgrade Loops:**
   - **In-Battle:** LHS Base `Lv.1–6` (auto-turrets + income), Field Promotions `Mk.I–III` (`★`–`★★★`), Lane Buildings `Lv.1–3`.
   - **Post-War Armory:** Permanent Unit `Lv.1–10`, Base Tech, Orbital Tech, Deck Builder (max 8), Orbital Loadout.

## 3. Roadmap & Planning
- **v0.1.0–v0.2.2 (Done):** Core engine, 36 Carbot sprites, animated combat juice, Supply Pods, 3 Orbitals, Priconne floating HUD & portrait dock, proportional lanes, universal step-by-step attack-first logic.
- **v0.3.0–v0.3.2 (Current):** AAA 公主連結 art overhaul — true ground-plane background fusion (horizon-aligned `bg_*.webp`, zero rectangular base boxes), 2 new dedicated building sprites (38 assets), glossy portrait chrome, alive chibi breathing/muzzle flashes, planetary weather, UB cut-in, Network-First PWA cache, non-blocking friendly buildings.
- **v0.4.0 (Planned):** Enemy boss phase skills (Bile Titan acid stomp / Factory Strider salvo), special unit active perks (e.g., hit-and-run / double-tap exceptions), stage wave progress counter, and sound balance polish.
- **Normal / Helldive Difficulty Toggle (v0.6.0):** Players switch between `NORMAL` and `☠ HELLDIVE` on the War Map. Helldive scales Enemy Base HP `+30%`, enemy units `+25% HP` / `+1 ATK`, Heavy/Boss enemies `+1 Flat DEF`, and `+1` extra enemy per Wave Surge for **`+50%` Slips & Samples**, tracking Helldive stars separately (`stageStarsHelldive`).
