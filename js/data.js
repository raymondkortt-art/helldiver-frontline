/* Helldiver Frontline — Static Game Data Catalog (v0.2.0) */
window.HF_DATA = (function () {
  const UNITS = [
    {
      id: 'seaf', name: 'SEAF Trooper', short: 'SEAF', sprite: 'ally_seaf',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 55, cd: 1, hp: 120, atk: 26, move: 1, spd: 3, hRange: 1, vSpan: 0,
      canHitAir: false, aaBonus: 1, armor: 0,
      desc: 'Cheap frontline blocker. Fast 1-turn cooldown.',
      unlockCost: 0
    },
    {
      id: 'helldiver', name: 'Helldiver AR', short: 'AR DIVER', sprite: 'helldiver',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 100, cd: 1, hp: 155, atk: 38, move: 1, spd: 3, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1.1, armor: 0.08,
      desc: 'Core rifleman. Cross-fires ±1 lane & hits Air.',
      unlockCost: 0
    },
    {
      id: 'sniper', name: 'AM Sniper', short: 'SNIPER', sprite: 'unit_sniper',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 165, cd: 2, hp: 115, atk: 76, move: 1, spd: 3, hRange: 6, vSpan: 5,
      canHitAir: true, aaBonus: 1.3, armor: 0, vsArmorBonus: 1.4,
      desc: 'Range 6 across ALL 1–5 lanes! Melts Armor, Buildings & Air.',
      unlockCost: 0
    },
    {
      id: 'medic', name: 'Combat Medic', short: 'MEDIC', sprite: 'skin_medic',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 130, cd: 2, hp: 145, atk: 22, move: 1, spd: 3, hRange: 2, vSpan: 1,
      canHitAir: false, aaBonus: 1, armor: 0.05, healAmt: 52,
      desc: 'Heals injured allies within 2 cells (±1 lane) every turn.',
      unlockCost: 160
    },
    {
      id: 'pyro', name: 'Pyro Diver', short: 'PYRO', sprite: 'skin_pyro',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 165, cd: 2, hp: 215, atk: 48, move: 1, spd: 2, hRange: 2, vSpan: 0,
      canHitAir: false, aaBonus: 1, armor: 0.14, pierceLine: true,
      desc: 'Flamethrower pierces 2 cells straight ahead. Melts bug swarms.',
      unlockCost: 200
    },
    {
      id: 'arc', name: 'Arc Trooper', short: 'ARC', sprite: 'skin_arc',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 195, cd: 2, hp: 175, atk: 46, move: 1, spd: 2, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1.55, armor: 0.1, chainCount: 2, stunChance: 0.5,
      desc: 'Chains lightning to 2 targets (±1 lane). 1.55× AA & Stun.',
      unlockCost: 240
    },
    {
      id: 'apc', name: 'M-102 APC', short: 'APC', sprite: 'unit_apc',
      category: 'vehicle', layer: 'ground', deployZone: 'spawn',
      cost: 230, cd: 3, hp: 390, atk: 42, move: 2, spd: 4, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1.1, armor: 0.25, dropSeafOnDeath: 2,
      desc: 'Fast armored transport (Move 2). Drops 2 SEAF Troopers on death.',
      unlockCost: 0
    },
    {
      id: 'mech', name: 'EXO-45 Mech', short: 'EXO MECH', sprite: 'unit_mech',
      category: 'vehicle', layer: 'ground', deployZone: 'spawn',
      cost: 320, cd: 4, hp: 580, atk: 90, move: 1, spd: 2, hRange: 4, vSpan: 1,
      canHitAir: true, aaBonus: 1.25, armor: 0.32, splash: true,
      desc: 'Heavy armored walker. Minigun + rocket splash (±1 lane).',
      unlockCost: 0
    },
    {
      id: 'rover', name: 'Guard Dog', short: 'ROVER', sprite: 'ally_rover',
      category: 'air', layer: 'air', deployZone: 'spawn',
      cost: 125, cd: 2, hp: 125, atk: 40, move: 2, spd: 5, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1.45, armor: 0,
      desc: 'AIR unit (SPD 5). Flies over ground blockers; intercepts flyers.',
      unlockCost: 0
    },
    {
      id: 'gunship', name: 'Eagle Gunship', short: 'GUNSHIP', sprite: 'unit_gunship',
      category: 'air', layer: 'air', deployZone: 'spawn',
      cost: 290, cd: 4, hp: 340, atk: 86, move: 2, spd: 5, hRange: 3, vSpan: 2,
      canHitAir: true, aaBonus: 1.3, armor: 0.2, splash: true,
      desc: 'Heavy AIR strafer (SPD 5, ±2 lanes). Shreds enemy defenses.',
      unlockCost: 300
    }
  ];

  const STRUCTURES = [
    {
      id: 'bld_econ', name: 'Sample Extractor', short: 'EXTRACTOR', sprite: 'bld_econ',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 120, cd: 2, hp: 240, atk: 0, move: 0, spd: 1, hRange: 0, vSpan: 0,
      canHitAir: false, armor: 0.12, reqPerTurn: 60,
      desc: '1/Lane Building: +60 REQ/turn (+60/lv). Protect it!'
    },
    {
      id: 'bld_buff', name: 'Supply Beacon', short: 'BEACON', sprite: 'bld_buff',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 140, cd: 2, hp: 260, atk: 0, move: 0, spd: 1, hRange: 0, vSpan: 0,
      canHitAir: false, armor: 0.14, laneAtkBuff: 0.25, laneHpBuff: 0.15,
      desc: '1/Lane Building: Allies in this row gain +25% ATK (+25%/lv).'
    },
    {
      id: 'bld_bunker', name: 'Shield Bunker', short: 'BUNKER', sprite: 'bld_bunker',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 160, cd: 2, hp: 460, atk: 38, move: 0, spd: 1, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1.2, armor: 0.28,
      desc: '1/Lane Building: Armored blocker + ±1 lane defense turret.'
    },
    {
      id: 'sentry_mg', name: 'MG Sentry', short: 'MG SENTRY', sprite: 'ally_sentry',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 135, cd: 2, hp: 200, atk: 40, move: 0, spd: 1, hRange: 4, vSpan: 1,
      canHitAir: true, aaBonus: 1.35, armor: 0.1,
      desc: 'Wall–Midfield Sentry: Range 4 (±1 lane), strong Anti-Air.'
    },
    {
      id: 'sentry_ac', name: 'AC Sentry', short: 'AC SENTRY', sprite: 'sentry_ac',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 210, cd: 3, hp: 260, atk: 70, move: 0, spd: 1, hRange: 5, vSpan: 2,
      canHitAir: true, aaBonus: 1.25, armor: 0.2, vsArmorBonus: 1.35,
      desc: 'Wall–Midfield Sentry: Range 5 (±2 lanes), heavy Anti-Armor.'
    },
    {
      id: 'sentry_tesla', name: 'Tesla Tower', short: 'TESLA', sprite: 'sentry_tesla',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 185, cd: 3, hp: 250, atk: 52, move: 0, spd: 1, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1.45, armor: 0.16, chainCount: 2, stunChance: 0.55,
      desc: 'Wall–Midfield Sentry: Short-range AoE stun arc.'
    }
  ];

  const ORBITALS = [
    { id: '500kg', name: 'Eagle 500KG', short: '500KG', desc: 'Massive 3×3 blast across adjacent lanes.', color: '#ff9e1b' },
    { id: 'laser', name: 'Orbital Laser', short: 'LASER', desc: 'Sweeps an entire row from LHS to RHS, melting armor.', color: '#ffe81f' },
    { id: 'ems', name: 'EMS Strike', short: 'EMS', desc: 'Freezes all enemies in a 3×3 zone for 2 full turns.', color: '#2de2e6' }
  ];

  const ENEMIES = {
    bug_scavenger: {
      id: 'bug_scavenger', name: 'Scavenger', sprite: 'bug_scavenger', layer: 'ground',
      hp: 85, atk: 20, move: 2, spd: 5, hRange: 1, vSpan: 0, canHitAir: false, armor: 0, bounty: 32
    },
    bug_hunter: {
      id: 'bug_hunter', name: 'Hunter', sprite: 'bug_hunter', layer: 'ground',
      hp: 130, atk: 34, move: 2, spd: 4, hRange: 1, vSpan: 0, canHitAir: false, armor: 0.05, bounty: 48
    },
    enemy_spewer: {
      id: 'enemy_spewer', name: 'Bile Spewer', sprite: 'enemy_spewer', layer: 'ground',
      hp: 170, atk: 42, move: 1, spd: 2, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.1, bounty: 68
    },
    enemy_shrieker: {
      id: 'enemy_shrieker', name: 'Shrieker', sprite: 'enemy_shrieker', layer: 'air',
      hp: 105, atk: 30, move: 2, spd: 5, hRange: 1, vSpan: 0, canHitAir: true, armor: 0, bounty: 58
    },
    bug_heavy: {
      id: 'bug_heavy', name: 'Charger', sprite: 'bug_heavy', layer: 'ground',
      hp: 340, atk: 54, move: 1, spd: 2, hRange: 1, vSpan: 0, canHitAir: false, armor: 0.28, bounty: 95
    },
    bug_titan: {
      id: 'bug_titan', name: 'Bile Titan', sprite: 'bug_titan', layer: 'ground',
      hp: 860, atk: 90, move: 1, spd: 1, hRange: 3, vSpan: 1, canHitAir: true, armor: 0.28, bounty: 240, isBoss: true
    },
    bot_trooper: {
      id: 'bot_trooper', name: 'Bot Trooper', sprite: 'bot_trooper', layer: 'ground',
      hp: 115, atk: 26, move: 1, spd: 3, hRange: 3, vSpan: 1, canHitAir: true, armor: 0.08, bounty: 42
    },
    bot_mech: {
      id: 'bot_mech', name: 'Bot Mech', sprite: 'bot_mech', layer: 'ground',
      hp: 285, atk: 50, move: 1, spd: 2, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.22, bounty: 88
    },
    bot_heavy: {
      id: 'bot_heavy', name: 'Rocket Devastator', sprite: 'bot_heavy', layer: 'ground',
      hp: 350, atk: 64, move: 1, spd: 2, hRange: 5, vSpan: 2, canHitAir: true, armor: 0.28, bounty: 115
    },
    boss_strider: {
      id: 'boss_strider', name: 'Factory Strider', sprite: 'boss_strider', layer: 'ground',
      hp: 1020, atk: 100, move: 1, spd: 1, hRange: 4, vSpan: 2, canHitAir: true, armor: 0.34, bounty: 280, isBoss: true
    },
    enemy_bug_turret: {
      id: 'enemy_bug_turret', name: 'Spitter Mound', sprite: 'enemy_spewer', layer: 'ground',
      isStructure: true, hp: 250, atk: 34, move: 0, spd: 1, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.15, bounty: 80
    },
    enemy_bot_bunker: {
      id: 'enemy_bot_bunker', name: 'Laser Bunker', sprite: 'base_bot_fab', layer: 'ground',
      isStructure: true, hp: 320, atk: 42, move: 0, spd: 1, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.24, bounty: 100
    }
  };

  const STAGES = [
    {
      id: 1, name: 'Crimsica Outskirts', planet: 'CRIMSICA', bg: 'bg_crimsica',
      faction: 'terminids', enemyBaseSprite: 'base_bug_hive',
      rows: 1, cols: 10, enemyBaseHp: 820, startReq: 260,
      rewardReq: 280, rewardSamples: 14,
      pool: ['bug_scavenger', 'bug_hunter', 'enemy_spewer'],
      defenses: ['enemy_bug_turret'],
      boss: 'bug_heavy', spawnRate: 1.0, scale: 0.95,
      desc: '1-Row Op. Learn turn speed, Supply Pods, Base Upgrades & Bile Spewers.'
    },
    {
      id: 2, name: 'Malevelon Creek', planet: 'MALEVELON', bg: 'bg_malevelon',
      faction: 'automatons', enemyBaseSprite: 'base_bot_fab',
      rows: 2, cols: 10, enemyBaseHp: 1280, startReq: 300,
      rewardReq: 380, rewardSamples: 20,
      pool: ['bot_trooper', 'bot_mech', 'bot_heavy'],
      defenses: ['enemy_bot_bunker'],
      boss: 'bot_heavy', spawnRate: 1.35, scale: 1.1,
      desc: '2-Row Automaton Line. Cross-lane firefights & enemy Laser Bunkers.'
    },
    {
      id: 3, name: 'Hellmire Front', planet: 'HELLMIRE', bg: 'bg_hellmire',
      faction: 'terminids', enemyBaseSprite: 'base_bug_hive',
      rows: 3, cols: 12, enemyBaseHp: 1850, startReq: 340,
      rewardReq: 520, rewardSamples: 28,
      pool: ['bug_scavenger', 'bug_hunter', 'enemy_spewer', 'enemy_shrieker', 'bug_heavy'],
      defenses: ['enemy_bug_turret'],
      boss: 'bug_titan', spawnRate: 1.75, scale: 1.22,
      desc: '3-Row Swarm Siege. Air Shriekers & long-range Spewers — bring AA & Snipers!'
    },
    {
      id: 4, name: 'Vernen Wells', planet: 'VERNEN WELLS', bg: 'bg_vernen',
      faction: 'automatons', enemyBaseSprite: 'base_bot_fab',
      rows: 4, cols: 12, enemyBaseHp: 2450, startReq: 390,
      rewardReq: 680, rewardSamples: 40,
      pool: ['bot_trooper', 'bot_mech', 'bot_heavy', 'enemy_shrieker'],
      defenses: ['enemy_bot_bunker'],
      boss: 'boss_strider', spawnRate: 2.1, scale: 1.34,
      desc: '4-Row Armored Corridor. Rocket Devastators & Factory Strider.'
    },
    {
      id: 5, name: 'Super Earth Defense', planet: 'SUPER EARTH', bg: 'bg_superearth',
      faction: 'combined', enemyBaseSprite: 'base_bot_fab',
      rows: 5, cols: 14, enemyBaseHp: 3300, startReq: 450,
      rewardReq: 980, rewardSamples: 60,
      pool: ['bug_hunter', 'enemy_spewer', 'enemy_shrieker', 'bug_heavy', 'bot_trooper', 'bot_mech', 'bot_heavy'],
      defenses: ['enemy_bug_turret', 'enemy_bot_bunker'],
      boss: 'boss_strider', spawnRate: 2.45, scale: 1.48,
      desc: '5-Row Full Galactic Frontline (14 cells wide). Maximum tactical chaos!'
    }
  ];

  const BASE_LEVELS = [
    { lv: 1, name: 'Drop Outpost', reqPerTurn: 105, maxReq: 700, hpBonus: 0, turretAtk: 0, turretRange: 0, cost: 0 },
    { lv: 2, name: 'MG Bunker', reqPerTurn: 145, maxReq: 950, hpBonus: 260, turretAtk: 38, turretRange: 3, cost: 150 },
    { lv: 3, name: 'Reinforced Wall', reqPerTurn: 190, maxReq: 1250, hpBonus: 580, turretAtk: 54, turretRange: 4, cost: 230 },
    { lv: 4, name: 'AC Bastion', reqPerTurn: 245, maxReq: 1650, hpBonus: 960, turretAtk: 74, turretRange: 4, cost: 330 },
    { lv: 5, name: 'Shield Citadel', reqPerTurn: 310, maxReq: 2100, hpBonus: 1450, turretAtk: 96, turretRange: 5, cost: 450 },
    { lv: 6, name: 'Orbital Fortress', reqPerTurn: 400, maxReq: 2700, hpBonus: 2050, turretAtk: 125, turretRange: 5, cost: 600 }
  ];

  const DEFAULT_SAVE = {
    reqSlips: 320,
    samples: 18,
    maxStageUnlocked: 1,
    stageStars: {},
    unlockedUnits: ['seaf', 'helldiver', 'sniper', 'apc', 'mech', 'rover'],
    unitLevels: {
      seaf: 1, helldiver: 1, sniper: 1, medic: 1, pyro: 1,
      arc: 1, apc: 1, mech: 1, rover: 1, gunship: 1
    },
    deck: ['seaf', 'helldiver', 'sniper', 'apc', 'mech', 'rover'],
    orbitalType: '500kg',
    baseTechLv: 1,
    orbitalTechLv: 1,
    muted: false
  };

  function getUnitById(id) {
    return UNITS.find(u => u.id === id) || STRUCTURES.find(s => s.id === id) || null;
  }

  return { UNITS, STRUCTURES, ORBITALS, ENEMIES, STAGES, BASE_LEVELS, DEFAULT_SAVE, getUnitById };
})();
