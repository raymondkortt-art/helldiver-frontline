# PRD — Helldiver Frontline (v0.2 Draft)

**Status:** Design Discussion (Pre-`v0.1.0` Build)  
**Target Folder:** `WebApp_VibeCoding_Workspace/Helldiver_Frontline/`  
**Art Style:** Carbot-style chibi 2D cel-shaded sprites + Super Earth Tactical HUD (matching *Helldiver Go!*)  
**Orientation:** Portrait Mobile-First (`max-width: 440px` shell) with **horizontal battlefield camera scrolling** (*The Battle Cats* / 貓咪大戰爭 style)  
**Combat Model:** **Turn-Based Grid-Lane Tactical Base War** (1–5 rows × 10–14 cells, 1 ground unit per cell + Air Layer)

---

## 1. Core Concept & Turn-Based Loop

**Helldiver Frontline** blends the LHS-vs-RHS horizontal scrolling base war of *The Battle Cats* (貓咪大戰爭) with a **turn-based tactical cell grid** (1–5 rows), **cross-lane firing arcs**, **lane buildings**, **Helldiver Mechs & APCs**, and **Air-layer flyers**.

- **LHS (`Col 0`):** Your upgradable **Super Earth Forward Base**.
- **RHS (`Col N+1`):** The **Enemy Base** (Terminid Hive Spire or Automaton Command Fabricator).
- **Victory / Defeat:** Destroy the RHS Enemy Base (`0 HP`) before your LHS Base falls.

### 1.1 Turn Structure (`END TURN` Execution)
1. **Start-of-Turn Phase (Automatic):**
   - Collect passive **REQ Points** from your LHS Base + any **Econ Buildings** you built.
   - Tick down unit deployment cooldowns (`-1 Turn`) and charge the **Orbital Base Cannon**.
   - Show telegraphed red **Breach / Drop** warnings on enemy spawn cells for upcoming threats.
2. **Player Command Phase (Unlimited Planning Time):**
   - Pan left/right across the grid (swipe or tap Radar Minimap).
   - Spend REQ to:
     - **Deploy Units / Vehicles / Flyers** into open LHS spawn cells (per-unit cooldown, **max 50** friendly units).
     - **Drop Sentries / Defenses** anywhere from your **LHS Base Wall to Midfield** (`Col 1 → Col Mid`).
     - **Build / Upgrade 1 Lane Building per Row** (Econ, Troop Buff, or Defense).
     - **Upgrade LHS Base** (`Lv.1 → Lv.8`) for higher REQ/turn, max cap, HP, and Base Turrets.
     - **Field-Promote Unit Tiers** (`Mk.I → Mk.III`) mid-battle using REQ (in addition to permanent Armory upgrades).
     - **Fire Orbital Stratagem** (when charged) on any targeted cell/lane.
3. **Resolution Phase (Press `END TURN`):**
   - Both **Super Earth** and **Enemy** units & buildings resolve automatically in strict **Speed (Initiative) → Lane Priority** order:
     - **Step A — Speed Order (Highest → Lowest):**
       - `SPD 5`: Fast Flyers & Recon (Eagle Gunship, Rover, Shrieker, Scavenger)
       - `SPD 4`: Fast Ground & Transport (FRV/APC, Hunter, Jump-Pack Diver)
       - `SPD 3`: Core Infantry & Snipers (SEAF, Helldiver AR, Medic, Sniper, Bot Trooper)
       - `SPD 2`: Heavy & Armor (Pyro, Arc, EXO Mech, Bastion Tank, Charger, Bot Mech)
       - `SPD 1`: Stationary Defenses & Base Turrets (Sentries, Bunkers, Enemy Turrets, Bosses)
     - **Step B — Tie-Breaker (Same Speed):**
       - **Lane Priority:** `Row 1 → Row 5` (top to bottom).
       - **Within Same Row:** Frontmost unit (closest to opposing base) acts first; if still tied across factions, Player acts before Enemy.
   - **Unit Action Rule:** If an enemy target is within the unit's `(H-Range, V-Span)` attack zone and valid layer (Ground/Air), the unit **Attacks** (plus Ranged/Fast traits may allow Move-then-Shoot where specified); otherwise it **Advances** forward up to its `Move` cells (stopping before occupied friendly/enemy cells).
   - **Speed Controls:** `1× / 2× / 3×` resolution playback speed so turns feel crisp and never drag.

---

## 2. Battlefield Grid & Lane Length Recommendation

### 2.1 Recommended Cell Dimensions
- **1 Cell = 1 Ground Unit** (clean blocking, zero overlapping clutter, crystal-clear range previews).
- **Recommended Lane Length (Columns):**
  - **Stages 1–2 (1–2 Rows):** **`10` combat cells** (`Col 1–5` Friendly Half / Wall-to-Midfield, `Col 6–10` Enemy Half).
  - **Stages 3–6 (3–4 Rows):** **`12` combat cells** (`Col 1–6` Friendly Half, `Col 7–12` Enemy Half).
  - **Stages 7–8 (5 Rows):** **`14` combat cells** (`Col 1–7` Friendly Half, `Col 8–14` Enemy Half).
- **Why `10–14` cells works best on Portrait Mobile (`440px` width):**
  - At ~`68px` per cell, **~6 cells** fit cleanly on screen at once — big enough for sharp Carbot-chibi sprites and effortless finger taps, while `12 cells` is ~`2×` viewport width for smooth *Battle Cats*-style left/right scrolling.
  - On 5-row stages (`5 × 14 = 70` ground cells + Air layer), your **50-unit cap** has generous tactical room without crowding.

### 2.2 Portrait Screen Stack
1. **Top Tactical Bar:** Stage & Turn counter (`STAGE 3 • TURN 7`), LHS vs. RHS Base HP, `1×/2×/3×` speed, Pause/Mute.
2. **Radar Minimap Strip:** Full-width overview of all rows/columns, base HP, unit dots, and tap-to-scroll viewport frame.
3. **Scrollable Grid Canvas (~48%):** Horizontal drag-to-pan + tap any cell to inspect unit stats & **highlighted cross-lane firing zone** (blue = move, red = attack, cyan = Air layer).
4. **Command Strip:** Live REQ (`450 / 1200 • +120/turn`), **BASE UP**, **ORBITAL CANNON**, **PROMOTE**, and big yellow **`END TURN ▶`** button.
5. **Bottom Deck (2×4 Cards):** Switchable tabs for **UNITS** (8-slot battle deck) and **BUILDINGS** (3 lane structures + Sentries).

---

## 3. Cross-Lane Reach (`H-Range` × `V-Span`)

Every unit and defensive building defines both horizontal range (`H-Range` in cells) and vertical cross-lane reach (`V-Span` in rows):

| Reach Class | `V-Span` | Example Units / Buildings | Tactical Role |
|---|---|---|---|
| **Single-Lane** | `0` (Same row only) | SEAF Trooper, Pyro Diver, Charger, Flame Sentry | Frontline blockers & lane brawlers |
| **Adjacent-Lane** | `±1` (Current + 1 row up/down) | Helldiver AR, Combat Medic, APC Roof MG, MG Sentry, EXO Mech | Cross-fire support & flanking cover |
| **Wide-Arc** | `±2` (Up to 2 rows away) | Autocannon Sentry, Bastion Tank, Eagle Gunship | Midfield suppression across 3–5 rows |
| **Global Cross-Lane** | `ALL` (All 1–5 rows) | **Anti-Materiel Sniper**, **Mortar Emplacement**, **Orbital Relay** | Snipes priority threats / enemy buildings in any lane |

*UX Clarity:* Tapping any unit or hovering a deployable card immediately illuminates every cell it can shoot across all lanes.

---

## 4. Lane Buildings (1 Per Lane) & Enemy Defenses

### 4.1 Friendly Lane Buildings (1 Building Slot per Row, Buildable Wall → Midfield)
Each row (`L1`–`L5`) can hold **1 active strategic building** (can be upgraded `Lv.1 → Lv.3` or demolished/replaced):
- **Sample Extractor (Econ):** Generates `+40 / +75 / +120 REQ` at the start of every turn. Vulnerable if placed forward; safe if placed near your LHS wall.
- **Tactical Supply Beacon (Troop Buff):** Allies spawned in or passing through this lane gain `+20% ATK` and `+15% HP` (Lv.3 also grants `+1 Speed`).
- **Fortified Bunker / Shield Relay (Defense):** High-HP lane anchor that fires `V-Span ±1` suppression bursts and grants adjacent allies a damage-reduction shield.

### 4.2 Deployable Sentries (Wall to Midfield)
- **MG Sentry (`V-Span ±1`), Autocannon Sentry (`V-Span ±2`), Flame Sentry (`V-Span 0`), Tesla Tower (`V-Span ±1` stun)** can be called down via Hellpod onto any open cell from your **LHS Wall (`Col 1`) up to Midfield (`Col Mid`)**.

### 4.3 Enemy Defenses (RHS → Midfield)
The AI also builds and deploys structures on its half of the battlefield:
- **Terminids:**
  - *Bile Spitter Mound:* Ranged acid turret (`H-Range 4`, `V-Span ±1`).
  - *Spore Tower (Buff):* Cloaks/buffs nearby Terminids in its lane (`+20% Dodge/Armor`).
  - *Shrieker Nest (Air Spawner):* Periodically spawns flying Shriekers until destroyed (prime target for Snipers/Orbital!).
- **Automatons:**
  - *Laser Bunker:* Heavy armored wall + twin blaster (`H-Range 4`, `V-Span ±1`).
  - *Artillery Mortar:* Cross-lane bombardment (`V-Span ±2`, telegraphed 1 turn before impact!).
  - *Gunship Fabricator:* Spawns armored Automaton Gunships until destroyed.

---

## 5. Expanded Unit Roster: Infantry, Mechs, APCs & Flyers

### 5.1 Dual-Layer Grid Rule for Flyers
- **Ground Layer:** `1 cell = 1 ground unit` (infantry, sentries, mechs, APCs, buildings).
- **Air Layer:** `1 cell = 1 air unit` floating above the ground grid (an Air unit and a Ground unit **can** share the same `(row, col)` cell!).
- **Air Combat Rules:**
  - Flyers **ignore ground collision** (fly right over melee blockers and trenches).
  - Pure melee/short-ground units (Scavenger, Charger, Pyro, Flame Sentry) **cannot hit Air**.
  - Ranged units (Helldiver AR, Sniper, Bot Trooper, MG/AC Sentry) can hit both Ground & Air; **AA units** (e.g., **AA Flak Turret / Arc Trooper / Spear Mech**) deal **`1.5×` bonus vs. Air**.

### 5.2 Key Unit Archetypes

| Category | Unit | Move / SPD | `H-Range` / `V-Span` | Layer & Special Trait |
|---|---|---|---|---|
| **Infantry** | SEAF Trooper | 1 / SPD 3 | 1 / `0` | Ground — cheap blocker, fast 1-turn CD |
| **Infantry** | Helldiver AR | 1 / SPD 3 | 3 / `±1` | Ground — hits Ground & Air, cross-lane support |
| **Infantry** | Anti-Materiel Sniper | 1 / SPD 3 | 6 / `ALL` | Ground — shoots across **all 1–5 lanes**; bonus vs. Armor & Enemy Buildings |
| **Infantry** | Combat Medic | 1 / SPD 3 | 2 / `±1` | Ground — heals damaged allies in same or adjacent lane |
| **Infantry** | Pyro Diver | 1 / SPD 2 | 2 / `0` | Ground — piercing flame hits 2 cells in a line + Burn DoT |
| **Infantry** | Arc Trooper | 1 / SPD 2 | 3 / `±1` | Ground — chains lightning to 3 targets (Ground/Air) + 1-turn Stun |
| **Vehicle** | **M-102 APC** | 2 / SPD 4 | 2 / `±1` | Ground — armored fast transport; deploys **2 SEAF Troopers** when reaching midfield or upon destruction |
| **Mech** | **EXO-45 Patriot Mech** | 1 / SPD 2 | 4 / `±1` | Ground — high HP armor, fires Minigun (swarm) + Anti-Armor Rocket salvo |
| **Mech** | **EXO-49 Emancipator** | 1 / SPD 2 | 4 / `±2` | Ground — dual Autocannons with splash damage across adjacent lanes |
| **Flyer** | **Guard Dog Rover** | 2 / SPD 5 | 2 / `±1` | **Air** — fast cheap interceptor drone; targets Ground & Air |
| **Flyer** | **Eagle Gunship** | 2 / SPD 5 | 3 / `±1` | **Air** — heavy strafing flyer; ignores ground walls, shreds enemy buildings |
| **Enemy Flyer** | **Shrieker / Bot Gunship** | 2 / SPD 5 | 1–3 / `0–±1` | **Air** — bypasses ground frontline; forces AA & Sniper coverage |

---

## 6. Dual Upgrade System (Both Permanent & In-Battle)

1. **Permanent Upgrades (Super Destroyer Armory — Between Stages):**
   - Spend post-stage **Requisition Slips & Samples** to permanently level up units (`Lv.1 → Lv.10`), unlock Mechs/APCs/Flyers/Snipers, and upgrade Base Engineering (Base HP, Starting REQ, Orbital Cannon CD).
2. **In-Battle Upgrades (During Match — Using Turn REQ):**
   - **LHS Base Upgrade (`Lv.1 → Lv.8`):** Raises REQ/turn, max REQ cap, heals Base HP, and unlocks visual Base Turrets (Lv.2 MG → Lv.4 Autocannon → Lv.6 Energy Shield → Lv.8 Orbital Relay).
   - **Field Promotion (`Mk.I → Mk.III`):** Spend REQ mid-battle to promote a unit class in your deck (`+20% ATK/HP` for all deployed and newly spawned units of that type during the current stage).
   - **Lane Building Upgrade (`Lv.1 → Lv.3`):** Boosts your per-lane Econ, Buff, or Defense structure on the fly.

---

## 7. Art Asset Plan (Carbot-Chibi Continuity)

- **Reused directly from Helldiver Go! (38 `.webp` files):** Helldiver, Medic, Pyro, Arc, SEAF, Rover, 4 Sentries, all 8 Terminid/Automaton enemies & bosses, and all 8 planetary backdrops.
- **New Carbot-Chibi Sprites to Generate:**
  1. **Bases (5):** Super Earth Base (`Lv.1`, `Lv.2–4`, `Lv.6–8`), Terminid Hive Base, Automaton Fabricator Base.
  2. **Vehicles & New Units (5):** EXO-45 Patriot Mech, M-102 APC, Anti-Materiel Sniper, Eagle Gunship, plus Enemy Flyers (Shrieker & Automaton Gunship).
  3. **Buildings (3–4):** Sample Extractor, Supply Beacon, Enemy Turret/Nest.

---

## 8. Final Tuning Questions Before Building `v0.1.0`

1. **Movement & Attack in One Turn:** In the Resolution Phase, should units **Move AND Attack** in the same turn (faster, snappier pace — if an enemy is within range after moving, they shoot), or **Move OR Attack** (more deliberate chess-like positioning)?
2. **First Playable `v0.1.0` Scope:** To make sure `v0.1.0` feels super polished and bug-free right away, I recommend shipping **Stages 1–4 (1, 2, 3, and 4 rows)** + **full Turn-Based Speed/Lane Engine** + **Horizontal Scroll & Minimap** + **LHS Base Upgrades** + **1 Building/Lane** + **8 Core Units (including Sniper, APC, Mech, Rover/Gunship)** + **Enemy Defenses**, then expanding to Stages 5–8 (5 rows) and extra Mechs/Buildings in `v0.2.0`. Does that roadmap feel right?
