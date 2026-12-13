/* Helldiver Frontline — Static Game Data Catalog (v0.1.0) */
window.HF_DATA = (function () {
  const UNITS = [
    {
      id: 'seaf', name: 'SEAF Trooper', short: 'SEAF', sprite: 'ally_seaf',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 60, cd: 1, hp: 110, atk: 24, move: 1, spd: 3, hRange: 1, vSpan: 0,
      canHitAir: false, aaBonus: 1, armor: 0,
      desc: 'Cheap frontline blocker. Fast 1-turn cooldown.',
      unlockCost: 0
    },
    {
      id: 'helldiver', name: 'Helldiver AR', short: 'AR DIVER', sprite: 'helldiver',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 110, cd: 1, hp: 145, atk: 34, move: 1, spd: 3, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1, armor: 0.08,
      desc: 'Core rifleman. Cross-fires ±1 lane & hits Air.',
      unlockCost: 0
    },
    {
      id: 'sniper', name: 'AM Sniper', short: 'SNIPER', sprite: 'unit_sniper',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 180, cd: 2, hp: 105, atk: 68, move: 1, spd: 3, hRange: 6, vSpan: 5,
      canHitAir: true, aaBonus: 1.25, armor: 0, vsArmorBonus: 1.35,
      desc: 'Long-range (6 cells) across ALL 1–5 lanes. Anti-armor & AA.',
      unlockCost: 0
    },
    {
      id: 'medic', name: 'Combat Medic', short: 'MEDIC', sprite: 'skin_medic',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 140, cd: 2, hp: 135, atk: 20, move: 1, spd: 3, hRange: 2, vSpan: 1,
      canHitAir: false, aaBonus: 1, armor: 0.05, healAmt: 42,
      desc: 'Heals injured allies within 2 cells (±1 lane) each turn.',
      unlockCost: 180
    },
    {
      id: 'pyro', name: 'Pyro Diver', short: 'PYRO', sprite: 'skin_pyro',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 175, cd: 2, hp: 195, atk: 44, move: 1, spd: 2, hRange: 2, vSpan: 0,
      canHitAir: false, aaBonus: 1, armor: 0.12, pierceLine: true,
      desc: 'Flamethrower pierces 2 cells straight ahead. Melts swarms.',
      unlockCost: 220
    },
    {
      id: 'arc', name: 'Arc Trooper', short: 'ARC', sprite: 'skin_arc',
      category: 'infantry', layer: 'ground', deployZone: 'spawn',
      cost: 210, cd: 2, hp: 165, atk: 42, move: 1, spd: 2, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1.5, armor: 0.1, chainCount: 2, stunChance: 0.45,
      desc: 'Chains to 2 targets (±1 lane). 1.5× AA bonus & stun.',
      unlockCost: 260
    },
    {
      id: 'apc', name: 'M-102 APC', short: 'APC', sprite: 'unit_apc',
      category: 'vehicle', layer: 'ground', deployZone: 'spawn',
      cost: 250, cd: 3, hp: 360, atk: 38, move: 2, spd: 4, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1, armor: 0.25, dropSeafOnDeath: 2,
      desc: 'Fast armored transport (Move 2). Drops SEAF squad on death.',
      unlockCost: 0
    },
    {
      id: 'mech', name: 'EXO-45 Mech', short: 'EXO MECH', sprite: 'unit_mech',
      category: 'vehicle', layer: 'ground', deployZone: 'spawn',
      cost: 340, cd: 4, hp: 520, atk: 82, move: 1, spd: 2, hRange: 4, vSpan: 1,
      canHitAir: true, aaBonus: 1.2, armor: 0.3, splash: true,
      desc: 'Heavy armored walker. Minigun + rocket splash (±1 lane).',
      unlockCost: 0
    },
    {
      id: 'rover', name: 'Guard Dog', short: 'ROVER', sprite: 'ally_rover',
      category: 'air', layer: 'air', deployZone: 'spawn',
      cost: 135, cd: 2, hp: 115, atk: 36, move: 2, spd: 5, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1.4, armor: 0,
      desc: 'AIR unit (SPD 5). Flies over ground blockers; intercepts flyers.',
      unlockCost: 0
    },
    {
      id: 'gunship', name: 'Eagle Gunship', short: 'GUNSHIP', sprite: 'unit_gunship',
      category: 'air', layer: 'air', deployZone: 'spawn',
      cost: 310, cd: 4, hp: 310, atk: 78, move: 2, spd: 5, hRange: 3, vSpan: 2,
      canHitAir: true, aaBonus: 1.25, armor: 0.18, splash: true,
      desc: 'Heavy AIR strafer (SPD 5, ±2 lanes). Ignores ground walls.',
      unlockCost: 350
    }
  ];

  const STRUCTURES = [
    {
      id: 'bld_econ', name: 'Sample Extractor', short: 'EXTRACTOR', sprite: 'bld_econ',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 130, cd: 2, hp: 220, atk: 0, move: 0, spd: 1, hRange: 0, vSpan: 0,
      canHitAir: false, armor: 0.1, reqPerTurn: 55,
      desc: '1/Lane Building: +55 REQ every turn. Protect it!'
    },
    {
      id: 'bld_buff', name: 'Supply Beacon', short: 'BEACON', sprite: 'prop_pod',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 150, cd: 2, hp: 240, atk: 0, move: 0, spd: 1, hRange: 0, vSpan: 0,
      canHitAir: false, armor: 0.12, laneAtkBuff: 0.25, laneHpBuff: 0.15,
      desc: '1/Lane Building: Allies in this row gain +25% ATK.'
    },
    {
      id: 'bld_bunker', name: 'Shield Bunker', short: 'BUNKER', sprite: 'base_se',
      type: 'lane_building', layer: 'ground', deployZone: 'midfield',
      cost: 170, cd: 2, hp: 420, atk: 34, move: 0, spd: 1, hRange: 3, vSpan: 1,
      canHitAir: true, aaBonus: 1.15, armor: 0.25,
      desc: '1/Lane Building: Armored blocker + ±1 lane defense turret.'
    },
    {
      id: 'sentry_mg', name: 'MG Sentry', short: 'MG SENTRY', sprite: 'ally_sentry',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 145, cd: 2, hp: 190, atk: 36, move: 0, spd: 1, hRange: 4, vSpan: 1,
      canHitAir: true, aaBonus: 1.35, armor: 0.1,
      desc: 'Wall-to-Midfield Sentry: Range 4 (±1 lane), strong AA.'
    },
    {
      id: 'sentry_ac', name: 'AC Sentry', short: 'AC SENTRY', sprite: 'sentry_ac',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 225, cd: 3, hp: 240, atk: 64, move: 0, spd: 1, hRange: 5, vSpan: 2,
      canHitAir: true, aaBonus: 1.25, armor: 0.18, vsArmorBonus: 1.3,
      desc: 'Wall-to-Midfield Sentry: Range 5 (±2 lanes), anti-armor.'
    },
    {
      id: 'sentry_tesla', name: 'Tesla Tower', short: 'TESLA', sprite: 'sentry_tesla',
      type: 'sentry', layer: 'ground', deployZone: 'midfield',
      cost: 195, cd: 3, hp: 230, atk: 48, move: 0, spd: 1, hRange: 2, vSpan: 1,
      canHitAir: true, aaBonus: 1.4, armor: 0.15, chainCount: 2, stunChance: 0.5,
      desc: 'Wall-to-Midfield Sentry: Short-range AoE stun arc.'
    }
  ];

  const ENEMIES = {
    bug_scavenger: {
      id: 'bug_scavenger', name: 'Scavenger', sprite: 'bug_scavenger', layer: 'ground',
      hp: 85, atk: 20, move: 2, spd: 5, hRange: 1, vSpan: 0, canHitAir: false, armor: 0, bounty: 30
    },
    bug_hunter: {
      id: 'bug_hunter', name: 'Hunter', sprite: 'bug_hunter', layer: 'ground',
      hp: 130, atk: 34, move: 2, spd: 4, hRange: 1, vSpan: 0, canHitAir: false, armor: 0.05, bounty: 45
    },
    enemy_spewer: {
      id: 'enemy_spewer', name: 'Bile Spewer', sprite: 'enemy_spewer', layer: 'ground',
      hp: 175, atk: 44, move: 1, spd: 2, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.1, bounty: 65
    },
    enemy_shrieker: {
      id: 'enemy_shrieker', name: 'Shrieker', sprite: 'enemy_shrieker', layer: 'air',
      hp: 110, atk: 32, move: 2, spd: 5, hRange: 1, vSpan: 0, canHitAir: true, armor: 0, bounty: 55
    },
    bug_heavy: {
      id: 'bug_heavy', name: 'Charger', sprite: 'bug_heavy', layer: 'ground',
      hp: 340, atk: 54, move: 1, spd: 2, hRange: 1, vSpan: 0, canHitAir: false, armor: 0.28, bounty: 90
    },
    bug_titan: {
      id: 'bug_titan', name: 'Bile Titan', sprite: 'bug_titan', layer: 'ground',
      hp: 880, atk: 92, move: 1, spd: 1, hRange: 3, vSpan: 1, canHitAir: true, armor: 0.3, bounty: 220, isBoss: true
    },
    bot_trooper: {
      id: 'bot_trooper', name: 'Bot Trooper', sprite: 'bot_trooper', layer: 'ground',
      hp: 115, atk: 26, move: 1, spd: 3, hRange: 3, vSpan: 1, canHitAir: true, armor: 0.08, bounty: 40
    },
    bot_mech: {
      id: 'bot_mech', name: 'Bot Mech', sprite: 'bot_mech', layer: 'ground',
      hp: 290, atk: 52, move: 1, spd: 2, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.22, bounty: 85
    },
    bot_heavy: {
      id: 'bot_heavy', name: 'Rocket Devastator', sprite: 'bot_heavy', layer: 'ground',
      hp: 360, atk: 66, move: 1, spd: 2, hRange: 5, vSpan: 2, canHitAir: true, armor: 0.28, bounty: 110
    },
    boss_strider: {
      id: 'boss_strider', name: 'Factory Strider', sprite: 'boss_strider', layer: 'ground',
      hp: 1050, atk: 105, move: 1, spd: 1, hRange: 4, vSpan: 2, canHitAir: true, armor: 0.35, bounty: 260, isBoss: true
    },
    enemy_bug_turret: {
      id: 'enemy_bug_turret', name: 'Spitter Mound', sprite: 'enemy_spewer', layer: 'ground',
      isStructure: true, hp: 260, atk: 36, move: 0, spd: 1, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.15, bounty: 75
    },
    enemy_bot_bunker: {
      id: 'enemy_bot_bunker', name: 'Laser Bunker', sprite: 'base_bot_fab', layer: 'ground',
      isStructure: true, hp: 340, atk: 44, move: 0, spd: 1, hRange: 4, vSpan: 1, canHitAir: true, armor: 0.25, bounty: 95
    }
  };

  const STAGES = [
    {
      id: 1, name: 'Crimsica Outskirts', planet: 'CRIMSICA', bg: 'bg_crimsica',
      faction: 'terminids', enemyBaseSprite: 'base_bug_hive',
      rows: 1, cols: 10, enemyBaseHp: 900, startReq: 240,
      rewardReq: 260, rewardSamples: 12,
      pool: ['bug_scavenger', 'bug_hunter', 'enemy_spewer'],
      defenses: ['enemy_bug_turret'],
      boss: 'bug_heavy', spawnRate: 1, scale: 1.0,
      desc: '1-Row Tactical Op. Learn turn speed, base upgrades & Bile Spewer range.'
    },
    {
      id: 2, name: 'Malevelon Creek', planet: 'MALEVELON', bg: 'bg_malevelon',
      faction: 'automatons', enemyBaseSprite: 'base_bot_fab',
      rows: 2, cols: 10, enemyBaseHp: 1350, startReq: 280,
      rewardReq: 360, rewardSamples: 18,
      pool: ['bot_trooper', 'bot_mech', 'bot_heavy'],
      defenses: ['enemy_bot_bunker'],
      boss: 'bot_heavy', spawnRate: 1.35, scale: 1.12,
      desc: '2-Row Automaton Line. Cross-lane firefights & enemy Laser Bunkers.'
    },
    {
      id: 3, name: 'Hellmire Front', planet: 'HELLMIRE', bg: 'bg_hellmire',
      faction: 'terminids', enemyBaseSprite: 'base_bug_hive',
      rows: 3, cols: 12, enemyBaseHp: 1950, startReq: 320,
      rewardReq: 480, rewardSamples: 26,
      pool: ['bug_scavenger', 'bug_hunter', 'enemy_spewer', 'enemy_shrieker', 'bug_heavy'],
      defenses: ['enemy_bug_turret'],
      boss: 'bug_titan', spawnRate: 1.75, scale: 1.24,
      desc: '3-Row Swarm Siege. Air Shriekers & long-range Spewers — bring AA & Snipers!'
    },
    {
      id: 4, name: 'Vernen Wells', planet: 'VERNEN WELLS', bg: 'bg_vernen',
      faction: 'automatons', enemyBaseSprite: 'base_bot_fab',
      rows: 4, cols: 12, enemyBaseHp: 2550, startReq: 360,
      rewardReq: 620, rewardSamples: 36,
      pool: ['bot_trooper', 'bot_mech', 'bot_heavy', 'enemy_shrieker'],
      defenses: ['enemy_bot_bunker'],
      boss: 'boss_strider', spawnRate: 2.1, scale: 1.36,
      desc: '4-Row Armored Corridor. Long-range Rocket Devastators & Factory Strider.'
    },
    {
      id: 5, name: 'Super Earth Defense', planet: 'SUPER EARTH', bg: 'bg_superearth',
      faction: 'combined', enemyBaseSprite: 'base_bot_fab',
      rows: 5, cols: 14, enemyBaseHp: 3400, startReq: 420,
      rewardReq: 900, rewardSamples: 55,
      pool: ['bug_hunter', 'enemy_spewer', 'enemy_shrieker', 'bug_heavy', 'bot_trooper', 'bot_mech', 'bot_heavy'],
      defenses: ['enemy_bug_turret', 'enemy_bot_bunker'],
      boss: 'boss_strider', spawnRate: 2.5, scale: 1.5,
      desc: '5-Row Full Galactic Frontline (14 cells wide). Maximum tactical chaos!'
    }
  ];

  const BASE_LEVELS = [
    { lv: 1, name: 'Drop Outpost', reqPerTurn: 95, maxReq: 650, hpBonus: 0, turretAtk: 0, turretRange: 0, cost: 0 },
    { lv: 2, name: 'MG Bunker', reqPerTurn: 130, maxReq: 900, hpBonus: 250, turretAtk: 34, turretRange: 3, cost: 160 },
    { lv: 3, name: 'Reinforced Wall', reqPerTurn: 170, maxReq: 1200, hpBonus: 550, turretAtk: 48, turretRange: 4, cost: 240 },
    { lv: 4, name: 'AC Bastion', reqPerTurn: 220, maxReq: 1550, hpBonus: 900, turretAtk: 68, turretRange: 4, cost: 340 },
    { lv: 5, name: 'Shield Citadel', reqPerTurn: 280, maxReq: 1950, hpBonus: 1350, turretAtk: 88, turretRange: 5, cost: 460 },
    { lv: 6, name: 'Orbital Fortress', reqPerTurn: 360, maxReq: 2500, hpBonus: 1900, turretAtk: 115, turretRange: 5, cost: 620 }
  ];

  const DEFAULT_SAVE = {
    reqSlips: 300,
    samples: 15,
    maxStageUnlocked: 1,
    stageStars: {},
    unlockedUnits: ['seaf', 'helldiver', 'sniper', 'apc', 'mech', 'rover'],
    unitLevels: {
      seaf: 1, helldiver: 1, sniper: 1, medic: 1, pyro: 1,
      arc: 1, apc: 1, mech: 1, rover: 1, gunship: 1
    },
    deck: ['seaf', 'helldiver', 'sniper', 'apc', 'mech', 'rover'],
    baseTechLv: 1,
    orbitalTechLv: 1,
    muted: false
  };

  function getUnitById(id) {
    return UNITS.find(u => u.id === id) || STRUCTURES.find(s => s.id === id) || null;
  }

  return { UNITS, STRUCTURES, ENEMIES, STAGES, BASE_LEVELS, DEFAULT_SAVE, getUnitById };
})();
