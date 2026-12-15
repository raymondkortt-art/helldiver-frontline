/* Helldiver Frontline — Static Game Data Catalog (v0.5.0 — Deck, Compact <=30 Scale, Flat DEF, Skills & CD) */
window.HF_DATA = (function () {
  const UNITS = [
    {
      id: 'seaf', name: 'SEAF Trooper', short: 'SEAF', sprite: 'ally_seaf',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 1, hp: 10, atk: 4, def: 2, move: 2, spd: 3, hRange: 1, vSpan: 0,
      canHitAir: false, aaBonus: 0,
      skillName: 'Squad Shield', skillType: 'passive', skillCd: 0,
      skillDesc: 'Passive: +2 DEF when adjacent to an ally.',
      desc: '1-EN frontline blocker. +2 DEF beside allies.',
      unlockCost: 0
    },
    {
      id: 'helldiver', name: 'Helldiver AR', short: 'AR DIVER', sprite: 'helldiver',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 2, hp: 12, atk: 5, def: 1, move: 2, spd: 3, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1,
      skillName: 'Burst Fire', skillType: 'burst', skillCd: 2,
      skillDesc: 'CD 2T: Fires 2 rapid shots on attack.',
      desc: '2-EN versatile rifleman. Burst Fire (2T CD), hits Air.',
      unlockCost: 0
    },
    {
      id: 'sniper', name: 'AM Sniper', short: 'SNIPER', sprite: 'unit_sniper',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 2, hp: 8, atk: 9, def: 0, move: 2, spd: 3, hRange: 5, vSpan: 2,
      canHitAir: true, aaBonus: 2,
      skillName: 'AP Round', skillType: 'ap', skillCd: 2,
      skillDesc: 'CD 2T: Ignores all enemy DEF (+2 vs Armor/Air).',
      desc: '2-EN glass cannon (Range 5, ±2 lanes). Cracks high DEF.',
      unlockCost: 0
    },
    {
      id: 'rover', name: 'Guard Dog', short: 'ROVER', sprite: 'ally_rover',
      category: 'air', layer: 'air', deployZone: 'spawn',
      cost: 2, hp: 9, atk: 8, def: 0, move: 5, spd: 5, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 4,
      skillName: 'Interceptor', skillType: 'passive', skillCd: 0,
      skillDesc: 'AIR (MV 5): Flies over ground units. +4 ATK vs Air.',
      desc: '2-EN fast Air raider (MV 5, SPD 5). Flies over ground blockers.',
      unlockCost: 0
    },
    {
      id: 'medic', name: 'Combat Medic', short: 'MEDIC', sprite: 'skin_medic',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 2, hp: 11, atk: 3, def: 1, move: 2, spd: 3, hRange: 2, vSpan: 1,
      canHitAir: false, aaBonus: 0, healAmt: 8,
      skillName: 'Stim Pack', skillType: 'heal', skillCd: 2,
      skillDesc: 'CD 2T: Heals an injured ally within 2 cells for +8 HP.',
      desc: '2-EN field healer. Restores +8 HP (2T CD).',
      unlockCost: 140
    },
    {
      id: 'pyro', name: 'Pyro Diver', short: 'PYRO', sprite: 'skin_pyro',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 2, hp: 16, atk: 6, def: 2, move: 2, spd: 2, hRange: 2, vSpan: 0,
      canHitAir: false, aaBonus: 0, pierceLine: true,
      skillName: 'Napalm Jet', skillType: 'burn', skillCd: 2,
      skillDesc: 'CD 2T: Pierces 2 cells & deals 4 true burn (ignores DEF).',
      desc: '2-EN armored flamer. Melts swarms & burns through DEF.',
      unlockCost: 180
    },
    {
      id: 'arc', name: 'Arc Trooper', short: 'ARC', sprite: 'skin_arc',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 3, hp: 14, atk: 6, def: 1, move: 2, spd: 2, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 3, chainCount: 2,
      skillName: 'Tesla Arc', skillType: 'arc_stun', skillCd: 2,
      skillDesc: 'CD 2T: Chains lightning to 2 foes & Stuns 1T.',
      desc: '3-EN crowd-control gunner. Chains & Stuns (2T CD).',
      unlockCost: 220
    },
    {
      id: 'apc', name: 'M-102 APC', short: 'APC', sprite: 'unit_apc',
      category: 'vehicle', layer: 'ground', deployZone: 'spawn',
      cost: 3, hp: 22, atk: 7, def: 4, move: 4, spd: 4, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1, dropSeafOnDeath: 2,
      skillName: 'Rapid Drop', skillType: 'passive', skillCd: 0,
      skillDesc: 'Passive: MV 4 blitz transport, DEF 4. Drops 2 SEAF on death.',
      desc: '3-EN fast armored transport (MV 4, DEF 4).',
      unlockCost: 240
    },
    {
      id: 'mech', name: 'EXO-45 Mech', short: 'EXO MECH', sprite: 'unit_mech',
      category: 'vehicle', layer: 'ground', deployZone: 'spawn',
      cost: 4, hp: 30, atk: 11, def: 6, move: 1, spd: 1, hRange: 4, vSpan: 1,
      canHitAir: true, aaBonus: 2,
      skillName: 'Rocket Salvo', skillType: 'splash', skillCd: 3,
      skillDesc: 'Passive DEF 6 + CD 3T: Splash rockets hit ±1 lane for 6 dmg.',
      desc: '4-EN heavy fortress tank (HP 30, DEF 6, MV 1).',
      unlockCost: 280
    },
    {
      id: 'gunship', name: 'Eagle Gunship', short: 'GUNSHIP', sprite: 'unit_gunship',
      category: 'air', layer: 'air', deployZone: 'spawn',
      cost: 4, hp: 18, atk: 13, def: 2, move: 6, spd: 5, hRange: 3, vSpan: 2,
      canHitAir: true, aaBonus: 3,
      skillName: 'Strafing Run', skillType: 'splash', skillCd: 3,
      skillDesc: 'AIR (MV 6): Flies over ground. CD 3T: ±1 lane bomb splash (7 dmg).',
      desc: '4-EN high-speed Air striker (MV 6, ATK 13).',
      unlockCost: 320
    }
  ];

  const STRUCTURES = [
    {
      id: 'bld_econ', name: 'Comms Relay', short: 'RELAY', sprite: 'bld_econ',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 2, hp: 16, atk: 0, def: 2, move: 0, spd: 1, hRange: 0, vSpan: 0,
      canHitAir: false,
      skillName: 'Supply Link', skillType: 'passive', skillCd: 0,
      skillDesc: '1/Lane: +1 Card Draw/T (Lv.2: +1 EN, Lv.3: +1 Draw & +1 EN).',
      desc: '2-EN Lane Building: Boosts hand draw & Energy per turn.'
    },
    {
      id: 'bld_buff', name: 'Supply Beacon', short: 'BEACON', sprite: 'bld_buff',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 2, hp: 18, atk: 0, def: 2, move: 0, spd: 1, hRange: 0, vSpan: 0,
      canHitAir: false, laneAtkFlat: 2,
      skillName: 'Fire Support', skillType: 'passive', skillCd: 0,
      skillDesc: '1/Lane: Allies in this row gain +2 ATK (+2/lv).',
      desc: '2-EN Lane Building: Grants +2 ATK to allies in this lane.'
    },
    {
      id: 'bld_bunker', name: 'Shield Bunker', short: 'BUNKER', sprite: 'bld_bunker',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 2, hp: 28, atk: 5, def: 5, move: 0, spd: 1, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1,
      skillName: 'Armor Wall', skillType: 'passive', skillCd: 0,
      skillDesc: '1/Lane: DEF 5 armored turret. Friendly units walk right through.',
      desc: '2-EN Lane Building: DEF 5 fortress wall + ±1 lane turret.'
    },
    {
      id: 'sentry_mg', name: 'MG Sentry', short: 'MG SENTRY', sprite: 'ally_sentry',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 1, hp: 12, atk: 5, def: 1, move: 0, spd: 1, hRange: 4, vSpan: 1,
      canHitAir: true, aaBonus: 3,
      skillName: 'Flak Rounds', skillType: 'passive', skillCd: 0,
      skillDesc: 'Sentry: Range 4 (±1 lane), +3 ATK vs Air.',
      desc: '1-EN cheap Anti-Air sentry (Range 4, ±1 lane).'
    },
    {
      id: 'sentry_ac', name: 'AC Sentry', short: 'AC SENTRY', sprite: 'sentry_ac',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 3, hp: 16, atk: 9, def: 3, move: 0, spd: 1, hRange: 5, vSpan: 2,
      canHitAir: true, aaBonus: 2,
      skillName: 'AP Shell', skillType: 'ap', skillCd: 2,
      skillDesc: 'CD 2T: Armor-piercing shell ignores enemy DEF.',
      desc: '3-EN long-range Anti-Armor turret (Range 5, ±2 lanes).'
    },
    {
      id: 'sentry_tesla', name: 'Tesla Tower', short: 'TESLA', sprite: 'sentry_tesla',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 2, hp: 16, atk: 6, def: 2, move: 0, spd: 1, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 2, chainCount: 2,
      skillName: 'Static Arc', skillType: 'arc_stun', skillCd: 2,
      skillDesc: 'CD 2T: Chains to 2 enemies & Stuns 1T.',
      desc: '2-EN close-range stun defense tower.'
    }
  ];

  const ORBITALS = [
    { id: '500kg', name: 'Eagle 500KG', short: '500KG', desc: 'Massive 3×3 blast (ignores half DEF) across adjacent lanes.', color: '#ff9e1b' },
    { id: 'laser', name: 'Orbital Laser', short: 'LASER', desc: 'Sweeps an entire row, melting all DEF completely.', color: '#ffe81f' },
    { id: 'ems', name: 'EMS Strike', short: 'EMS', desc: 'Freezes all enemies in a 3×3 zone for 2 full turns.', color: '#2de2e6' }
  ];

  const ENEMIES = {
    bug_scavenger: {
      id: 'bug_scavenger', name: 'Scavenger', sprite: 'bug_scavenger', layer: 'ground',
      hp: 7, atk: 3, def: 0, move: 3, spd: 5, hRange: 1, vSpan: 0, canHitAir: false,
      skillName: 'Swarm Rush', skillDesc: 'Fast MV 3 swarmer. Blocked by DEF 3+.'
    },
    bug_hunter: {
      id: 'bug_hunter', name: 'Hunter', sprite: 'bug_hunter', layer: 'ground',
      hp: 10, atk: 7, def: 0, move: 4, spd: 4, hRange: 1, vSpan: 0, canHitAir: false,
      skillName: 'Pounce', skillDesc: 'High-speed MV 4 glass-cannon raider.'
    },
    enemy_spewer: {
      id: 'enemy_spewer', name: 'Bile Spewer', sprite: 'enemy_spewer', layer: 'ground',
      hp: 15, atk: 7, def: 1, move: 1, spd: 2, hRange: 4, vSpan: 1, canHitAir: true,
      skillName: 'Acid Lob', skillType: 'ap', skillCd: 3, skillDesc: 'CD 3T: Corrosive shot ignores DEF.'
    },
    enemy_shrieker: {
      id: 'enemy_shrieker', name: 'Shrieker', sprite: 'enemy_shrieker', layer: 'air',
      hp: 8, atk: 6, def: 0, move: 5, spd: 5, hRange: 1, vSpan: 0, canHitAir: true,
      skillName: 'Dive Bomb', skillDesc: 'AIR (MV 5): Flies straight over ground blockers!'
    },
    bug_heavy: {
      id: 'bug_heavy', name: 'Charger', sprite: 'bug_heavy', layer: 'ground',
      hp: 26, atk: 9, def: 5, move: 2, spd: 2, hRange: 1, vSpan: 0, canHitAir: false,
      skillName: 'Carapace', skillDesc: 'DEF 5 tank: attacks <=5 deal 0 damage!'
    },
    bug_titan: {
      id: 'bug_titan', name: 'Bile Titan', sprite: 'bug_titan', layer: 'ground',
      hp: 30, atk: 14, def: 4, move: 1, spd: 1, hRange: 3, vSpan: 1, canHitAir: true, isBoss: true,
      skillName: 'Bile Beam', skillType: 'ap', skillCd: 2, skillDesc: 'BOSS (DEF 4). CD 2T: Acid ignores DEF.'
    },
    bot_trooper: {
      id: 'bot_trooper', name: 'Bot Trooper', sprite: 'bot_trooper', layer: 'ground',
      hp: 10, atk: 5, def: 1, move: 2, spd: 3, hRange: 3, vSpan: 1, canHitAir: true,
      skillName: 'Laser Rifle', skillDesc: 'Ranged automaton infantry.'
    },
    bot_mech: {
      id: 'bot_mech', name: 'Bot Mech', sprite: 'bot_mech', layer: 'ground',
      hp: 22, atk: 8, def: 4, move: 1, spd: 2, hRange: 4, vSpan: 1, canHitAir: true,
      skillName: 'Heavy Chassis', skillDesc: 'DEF 4 armored walker.'
    },
    bot_heavy: {
      id: 'bot_heavy', name: 'Rocket Devastator', sprite: 'bot_heavy', layer: 'ground',
      hp: 25, atk: 11, def: 4, move: 1, spd: 2, hRange: 5, vSpan: 2, canHitAir: true,
      skillName: 'Rocket Pod', skillType: 'splash', skillCd: 3, skillDesc: 'DEF 4, Range 5. CD 3T: Splash rockets.'
    },
    boss_strider: {
      id: 'boss_strider', name: 'Factory Strider', sprite: 'boss_strider', layer: 'ground',
      hp: 30, atk: 15, def: 6, move: 1, spd: 1, hRange: 4, vSpan: 2, canHitAir: true, isBoss: true,
      skillName: 'Cannon Barrage', skillType: 'splash', skillCd: 2, skillDesc: 'BOSS (DEF 6). CD 2T: Heavy splash.'
    },
    enemy_bug_turret: {
      id: 'enemy_bug_turret', name: 'Spitter Mound', sprite: 'enemy_spewer', layer: 'ground',
      isStructure: true, hp: 18, atk: 6, def: 2, move: 0, spd: 1, hRange: 4, vSpan: 1, canHitAir: true,
      skillName: 'Hive Turret', skillDesc: 'Static bug defense (DEF 2).'
    },
    enemy_bot_bunker: {
      id: 'enemy_bot_bunker', name: 'Laser Bunker', sprite: 'base_bot_fab', layer: 'ground',
      isStructure: true, hp: 22, atk: 7, def: 4, move: 0, spd: 1, hRange: 4, vSpan: 1, canHitAir: true,
      skillName: 'Fortified', skillDesc: 'Static bot bunker (DEF 4).'
    }
  };

  const STAGES = [
    {
      id: 1, name: 'Crimsica Outskirts', planet: 'CRIMSICA', bg: 'bg_crimsica',
      faction: 'terminids', enemyBaseSprite: 'base_bug_hive',
      rows: 1, cols: 10, enemyBaseHp: 45,
      rewardReq: 220, rewardSamples: 14,
      pool: ['bug_scavenger', 'bug_hunter', 'enemy_spewer'],
      defenses: ['enemy_bug_turret'],
      boss: 'bug_heavy', spawnRate: 1.2, surgeTurns: [4, 8], scale: 1.0,
      desc: '1-Row Op. Master your Deck, 3-Cell Deploy, Flat DEF & Wave Surges.'
    },
    {
      id: 2, name: 'Malevelon Creek', planet: 'MALEVELON', bg: 'bg_malevelon',
      faction: 'automatons', enemyBaseSprite: 'base_bot_fab',
      rows: 2, cols: 10, enemyBaseHp: 65,
      rewardReq: 320, rewardSamples: 20,
      pool: ['bot_trooper', 'bot_mech', 'bot_heavy'],
      defenses: ['enemy_bot_bunker'],
      boss: 'bot_heavy', spawnRate: 1.5, surgeTurns: [4, 8], scale: 1.05,
      desc: '2-Row Automaton Line. Bring AP Sniper to crack DEF 4 Bot Mechs.'
    },
    {
      id: 3, name: 'Hellmire Front', planet: 'HELLMIRE', bg: 'bg_hellmire',
      faction: 'terminids', enemyBaseSprite: 'base_bug_hive',
      rows: 3, cols: 12, enemyBaseHp: 85,
      rewardReq: 460, rewardSamples: 28,
      pool: ['bug_scavenger', 'bug_hunter', 'enemy_spewer', 'enemy_shrieker', 'bug_heavy'],
      defenses: ['enemy_bug_turret'],
      boss: 'bug_titan', spawnRate: 2.0, surgeTurns: [4, 8, 12], scale: 1.12,
      desc: '3-Row Swarm Siege. Air Shriekers fly OVER ground lines — bring AA!'
    },
    {
      id: 4, name: 'Vernen Wells', planet: 'VERNEN WELLS', bg: 'bg_vernen',
      faction: 'automatons', enemyBaseSprite: 'base_bot_fab',
      rows: 4, cols: 12, enemyBaseHp: 105,
      rewardReq: 620, rewardSamples: 40,
      pool: ['bot_trooper', 'bot_mech', 'bot_heavy', 'enemy_shrieker'],
      defenses: ['enemy_bot_bunker'],
      boss: 'boss_strider', spawnRate: 2.4, surgeTurns: [4, 8, 12], scale: 1.2,
      desc: '4-Row Armored Corridor. Heavy DEF 4–6 bots & Factory Strider.'
    },
    {
      id: 5, name: 'Super Earth Defense', planet: 'SUPER EARTH', bg: 'bg_superearth',
      faction: 'combined', enemyBaseSprite: 'base_bot_fab',
      rows: 5, cols: 14, enemyBaseHp: 125,
      rewardReq: 900, rewardSamples: 60,
      pool: ['bug_hunter', 'enemy_spewer', 'enemy_shrieker', 'bug_heavy', 'bot_trooper', 'bot_mech', 'bot_heavy'],
      defenses: ['enemy_bug_turret', 'enemy_bot_bunker'],
      boss: 'boss_strider', spawnRate: 2.8, surgeTurns: [4, 8, 12], scale: 1.3,
      desc: '5-Row Galactic Frontline (14 cells). Full combined-arms siege!'
    }
  ];

  // Energy scales 3 -> 4 -> 5 per turn via in-battle Base Upgrades
  const BASE_LEVELS = [
    { lv: 1, name: 'Drop Outpost', energyPerTurn: 3, hpBonus: 0, turretAtk: 0, turretRange: 0, cost: 0 },
    { lv: 2, name: 'MG Bunker', energyPerTurn: 4, hpBonus: 20, turretAtk: 5, turretRange: 3, cost: 3 },
    { lv: 3, name: 'Orbital Fortress', energyPerTurn: 5, hpBonus: 45, turretAtk: 8, turretRange: 4, cost: 4 }
  ];

  const DIFFICULTIES = {
    normal: {
      id: 'normal',
      label: 'NORMAL',
      baseHpMult: 1.0,
      enemyHpMult: 1.0,
      enemyAtkBonus: 0,
      heavyDefBonus: 0,
      surgeExtra: 0,
      rewardMult: 1.0,
      desc: 'Standard Super Earth deployment • Baseline enemy threat & rewards.'
    },
    helldive: {
      id: 'helldive',
      label: 'HELLDIVE',
      baseHpMult: 1.3,
      enemyHpMult: 1.25,
      enemyAtkBonus: 1,
      heavyDefBonus: 1,
      surgeExtra: 1,
      rewardMult: 1.5,
      desc: 'Enemy +25% HP, +1 ATK, +1 Heavy DEF, +30% Base HP, +1 Surge • +50% Rewards!'
    }
  };

  const DEFAULT_SAVE = {
    reqSlips: 260,
    samples: 16,
    maxStageUnlocked: 1,
    stageStars: {},
    stageStarsHelldive: {},
    difficulty: 'normal',
    unlockedUnits: ['seaf', 'helldiver', 'sniper', 'rover'],
    unitLevels: {
      seaf: 1, helldiver: 1, sniper: 1, rover: 1,
      medic: 1, pyro: 1, arc: 1, apc: 1, mech: 1, gunship: 1
    },
    // Customizable battle deck (cardId -> copy count, 0–3 per card, 8–16 total cards)
    deckCopies: {
      seaf: 2,
      helldiver: 2,
      sniper: 2,
      rover: 2,
      bld_bunker: 1,
      bld_econ: 1,
      sentry_mg: 1
    },
    orbitalType: '500kg',
    baseTechLv: 1,
    orbitalTechLv: 1,
    muted: false
  };

  function getUnitById(id) {
    return UNITS.find(u => u.id === id) || STRUCTURES.find(s => s.id === id) || null;
  }

  return { UNITS, STRUCTURES, ORBITALS, ENEMIES, STAGES, BASE_LEVELS, DIFFICULTIES, DEFAULT_SAVE, getUnitById };
})();
