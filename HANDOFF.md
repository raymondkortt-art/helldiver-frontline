# HANDOFF.md — Helldiver_Frontline

## Latest Entries (Keep Latest 5)

### v0.1.0 — 2026-12-13
- **Status:** Initial Playable Turn-Based Multi-Lane Base War Prototype (English).
- **Implemented:**
  - **1–5 Row Campaign (5 Stages):** Crimsica (1×10), Malevelon Creek (2×10), Hellmire (3×12), Vernen Wells (4×12), and Super Earth Defense (5×14).
  - **Portrait Horizontal-Scroll Battlefield + Radar Minimap:** Swipe/drag with inertia or tap/drag the top radar strip to pan between LHS Super Earth Base and RHS Enemy Base.
  - **Turn-Based Speed → Lane Priority Engine:** Press `END TURN` to resolve both factions (`SPD 5 → 1`, tie-broken `Row 1 → Row 5`, Move AND Attack with individual `H-Range × V-Span` cross-lane reach).
  - **Dual-Layer Grid & 50-Unit Cap:** `1 Ground + 1 Air` unit per cell; includes SEAF, Helldiver AR, Cross-All-Lane Sniper, Medic, Pyro, Arc, M-102 APC (drops SEAF on death), EXO-45 Mech, Guard Dog Rover (Air), and Eagle Gunship (Air).
  - **Buildings & Enemy Defenses:** 1 upgradeable Lane Building per row (Sample Extractor, Supply Beacon, Shield Bunker), Wall-to-Midfield Sentries (MG/AC/Tesla), plus Enemy Turrets, Bunkers, Long-Range Bile Spewers & Rocket Devastators, and Air Shriekers.
  - **Dual Upgrade System:** Mid-battle LHS Base Upgrades (`Lv.1–6` with Base Turrets) + Unit Field Promotions (`Mk.I–III`) + Post-War Super Destroyer Armory (`Lv.1–10` + Base/Orbital Tech).
  - **36 Carbot-Chibi `.webp` Assets:** Reused 26 sprites/backdrops from *Helldiver Go!* + generated 10 new matching sprites (Super Earth Base, Bug Hive, Bot Fabricator, EXO-45 Mech, M-102 APC, Eagle Gunship, AM Sniper, Sample Extractor, Shrieker, Bile Spewer).
- **Verified:** `node --check` passed on all 6 JS modules; headless Node combat simulation verified Speed/Lane resolution, Move+Attack, cross-lane Sniper targeting, Air-layer coexistence, 1/lane building cap, Wall-to-Midfield deployment, APC SEAF drop, and post-war Armory upgrades.
- **Next Task:** Playtest `v0.1.0` in Canvas; tune turn pacing, REQ economy, and add Stage 6–8 / extra enemy defenses (Shrieker Nest, Mortar) in `v0.2.0`.
