/* Helldiver Frontline — Turn-Based Grid-Lane Tactical Engine (v0.2.0) */
window.HF_ENGINE = (function () {
  const SAVE_KEY = 'helldiver_frontline_save_v01';
  const MAX_PLAYER_UNITS = 50;

  let save = loadSave();
  let battle = null;
  let nextUid = 1;

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({}, window.HF_DATA.DEFAULT_SAVE, parsed, {
          unitLevels: Object.assign({}, window.HF_DATA.DEFAULT_SAVE.unitLevels, parsed.unitLevels || {}),
          stageStars: Object.assign({}, parsed.stageStars || {})
        });
      }
    } catch (e) { /* ignore storage errors */ }
    return JSON.parse(JSON.stringify(window.HF_DATA.DEFAULT_SAVE));
  }

  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  function getSave() { return save; }

  function getUnitStats(unitId, fieldRank) {
    const def = window.HF_DATA.getUnitById(unitId);
    if (!def) return null;
    const permLv = (save.unitLevels && save.unitLevels[unitId]) || 1;
    const rank = fieldRank || 1;
    const permMult = 1 + (permLv - 1) * 0.14;
    const rankMult = 1 + (rank - 1) * 0.22;
    return {
      hp: Math.round(def.hp * permMult * rankMult),
      atk: Math.round(def.atk * permMult * rankMult),
      healAmt: def.healAmt ? Math.round(def.healAmt * permMult * rankMult) : 0,
      permLv,
      rank
    };
  }

  function startStage(stageId) {
    const stage = window.HF_DATA.STAGES.find(s => s.id === stageId) || window.HF_DATA.STAGES[0];
    const baseBaseHp = 1000 + (save.baseTechLv - 1) * 180;
    const startReq = stage.startReq + (save.baseTechLv - 1) * 35;

    battle = {
      stage,
      rows: stage.rows,
      cols: stage.cols,
      midCol: Math.floor(stage.cols / 2),
      turn: 1,
      phase: 'player', // 'player' | 'resolving' | 'won' | 'lost'
      req: startReq,
      maxReq: window.HF_DATA.BASE_LEVELS[0].maxReq + (save.baseTechLv - 1) * 80,
      baseLv: 1,
      playerBaseHp: baseBaseHp,
      playerBaseMaxHp: baseBaseHp,
      enemyBaseHp: stage.enemyBaseHp,
      enemyBaseMaxHp: stage.enemyBaseHp,
      orbitalCharge: 40,
      orbitalType: save.orbitalType || '500kg',
      overclockTurns: 0,
      bossSpawned: false,
      kills: 0,
      entities: [],
      supplyPods: [], // { row, col, pulse }
      nextBreaches: [], // telegraphed next-turn enemy spawns
      cooldowns: {},
      fieldRanks: {},
      selectedRow: 0,
      selectedCardId: save.deck[0] || 'seaf',
      targetingOrbital: false,
      inspectedUid: null,
      actingUid: null,
      shake: 0,
      vfx: [],
      projectiles: [],
      particles: [],
      floats: [],
      log: [`STAGE ${stage.id}: ${stage.name.toUpperCase()} (${stage.rows} ROW${stage.rows > 1 ? 'S' : ''} × ${stage.cols} CELLS)`],
      actionQueue: [],
      speedMult: 1
    };

    if (stage.id >= 2 && stage.defenses && stage.defenses.length) {
      const defRow = Math.floor(stage.rows / 2);
      const defCol = stage.cols - 3;
      spawnEnemyEntity(stage.defenses[0], defRow, defCol);
    }
    spawnEnemyWave(true);
    rollNextBreaches();
    return battle;
  }

  function getBattle() { return battle; }

  function addLog(msg) {
    if (!battle) return;
    battle.log.unshift(msg);
    if (battle.log.length > 30) battle.log.pop();
  }

  function addFloat(row, col, text, color) {
    if (!battle) return;
    battle.floats.push({ row, col, text, color: color || '#ffe81f', life: 1.0 });
  }

  function addVfx(type, fromRow, fromCol, toRow, toCol, color) {
    if (!battle) return;
    battle.vfx.push({ type, fromRow, fromCol, toRow, toCol, color: color || '#ffe81f', life: 1.0 });
  }

  function addProjectile(kind, fromRow, fromCol, toRow, toCol, color) {
    if (!battle) return;
    battle.projectiles.push({ kind, fromRow, fromCol, toRow, toCol, color, t: 0, speed: kind === 'sniper' ? 0.22 : 0.14 });
  }

  function addParticles(row, col, color, count) {
    if (!battle) return;
    for (let i = 0; i < (count || 8); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.4;
      battle.particles.push({
        row, col, ox: 0, oy: 0,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.8,
        color, size: 2 + Math.random() * 3, life: 1.0
      });
    }
  }

  function addShake(amount) {
    if (!battle) return;
    battle.shake = Math.min(14, Math.max(battle.shake, amount));
  }

  function getEntityAt(row, col, layer) {
    if (!battle) return null;
    return battle.entities.find(e => e.hp > 0 && e.row === row && e.col === col && e.layer === layer) || null;
  }

  function countPlayerUnits() {
    if (!battle) return 0;
    return battle.entities.filter(e => e.hp > 0 && e.team === 'player').length;
  }

  function hasLaneBuilding(row) {
    if (!battle) return false;
    return battle.entities.some(e => e.hp > 0 && e.team === 'player' && e.row === row && e.isLaneBuilding);
  }

  function getLaneAtkBonus(row) {
    if (!battle) return 1;
    let mult = 1;
    const beacon = battle.entities.find(e => e.hp > 0 && e.team === 'player' && e.row === row && e.defId === 'bld_buff');
    if (beacon) mult += 0.25 * (beacon.bldLv || 1);
    if (battle.overclockTurns > 0) mult += 0.25;
    return mult;
  }

  function getTurnIncome() {
    if (!battle) return 0;
    const baseCfg = window.HF_DATA.BASE_LEVELS[battle.baseLv - 1];
    let econ = baseCfg.reqPerTurn + (save.baseTechLv - 1) * 14;
    battle.entities.forEach(e => {
      if (e.hp > 0 && e.team === 'player' && e.defId === 'bld_econ') {
        econ += 60 * (e.bldLv || 1);
      }
    });
    return econ;
  }

  function canDeployCardAt(cardId, row, col) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Wait for your turn' };
    const def = window.HF_DATA.getUnitById(cardId);
    if (!def) return { ok: false, reason: 'Invalid unit' };
    if (row < 0 || row >= battle.rows || col < 0 || col >= battle.cols) return { ok: false, reason: 'Out of bounds' };
    if ((battle.cooldowns[cardId] || 0) > 0) return { ok: false, reason: `Cooldown: ${battle.cooldowns[cardId]}T` };
    if (battle.req < def.cost) return { ok: false, reason: `Need ${def.cost} REQ` };
    if (countPlayerUnits() >= MAX_PLAYER_UNITS) return { ok: false, reason: `Max ${MAX_PLAYER_UNITS} units reached` };

    if (def.deployZone === 'spawn') {
      if (col !== 0) return { ok: false, reason: 'Deploy units in Col 1 (LHS Spawn)' };
    } else if (def.deployZone === 'midfield') {
      if (col >= battle.midCol) return { ok: false, reason: `Wall-to-Midfield only (Cols 1–${battle.midCol})` };
    }

    if (def.type === 'lane_building' && hasLaneBuilding(row)) {
      return { ok: false, reason: 'Max 1 Lane Building per row' };
    }

    const isStruct = def.type === 'lane_building' || def.type === 'sentry';
    const occ = battle.entities.find(e => {
      if (e.hp <= 0 || e.row !== row || e.col !== col || e.layer !== def.layer) return false;
      if (isStruct) return e.isStructure || e.team === 'enemy';
      return !e.isStructure || e.team === 'enemy';
    });
    if (occ) {
      return { ok: false, reason: `${def.layer.toUpperCase()} cell occupied` };
    }
    return { ok: true };
  }

  function deployCard(cardId, row, col) {
    const check = canDeployCardAt(cardId, row, col);
    if (!check.ok) return check;
    const def = window.HF_DATA.getUnitById(cardId);
    const rank = battle.fieldRanks[cardId] || 1;
    const stats = getUnitStats(cardId, rank);
    const hpBoost = (def.type !== 'lane_building' && battle.entities.some(e => e.hp > 0 && e.team === 'player' && e.row === row && e.defId === 'bld_buff')) ? 1.15 : 1;

    battle.req -= def.cost;
    battle.cooldowns[cardId] = def.cd;
    const ent = {
      uid: nextUid++,
      team: 'player',
      defId: def.id,
      name: def.name,
      sprite: def.sprite,
      layer: def.layer,
      row, col,
      visRow: row, visCol: col,
      dropAnim: 1.0,
      recoil: 0,
      hp: Math.round(stats.hp * hpBoost),
      maxHp: Math.round(stats.hp * hpBoost),
      atk: stats.atk,
      healAmt: stats.healAmt,
      move: def.move,
      spd: def.spd,
      hRange: def.hRange,
      vSpan: def.vSpan,
      canHitAir: !!def.canHitAir,
      aaBonus: def.aaBonus || 1,
      vsArmorBonus: def.vsArmorBonus || 1,
      armor: def.armor || 0,
      pierceLine: !!def.pierceLine,
      chainCount: def.chainCount || 0,
      stunChance: def.stunChance || 0,
      splash: !!def.splash,
      dropSeafOnDeath: def.dropSeafOnDeath || 0,
      isLaneBuilding: def.type === 'lane_building',
      isStructure: def.type === 'lane_building' || def.type === 'sentry',
      bldLv: def.type === 'lane_building' ? 1 : 0,
      costPaid: def.cost,
      stunTurns: 0,
      flash: 0
    };
    battle.entities.push(ent);
    addVfx('hellpod', row, col, row, col, '#ffe81f');
    addParticles(row, col, '#ffe81f', 10);
    addShake(3);
    addFloat(row, col, def.short, '#ffe81f');
    addLog(`Deployed ${def.name} at L${row + 1}·C${col + 1}`);
    window.HF_AUDIO.deploy();
    checkSupplyPickup(ent);
    return { ok: true, entity: ent };
  }

  function upgradeLaneBuilding(uid) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const bld = battle.entities.find(e => e.uid === uid && e.hp > 0 && e.isLaneBuilding);
    if (!bld) return { ok: false, reason: 'Building not found' };
    if (bld.bldLv >= 3) return { ok: false, reason: 'Max Lv.3' };
    const cost = 115 * bld.bldLv;
    if (battle.req < cost) return { ok: false, reason: `Need ${cost} REQ` };
    battle.req -= cost;
    bld.bldLv += 1;
    bld.costPaid = (bld.costPaid || 120) + cost;
    bld.maxHp = Math.round(bld.maxHp * 1.35);
    bld.hp = Math.min(bld.maxHp, bld.hp + Math.round(bld.maxHp * 0.45));
    if (bld.atk > 0) bld.atk = Math.round(bld.atk * 1.3);
    addParticles(bld.row, bld.col, '#38e54d', 10);
    addFloat(bld.row, bld.col, `LV.${bld.bldLv}!`, '#38e54d');
    addLog(`Upgraded ${bld.name} to Lv.${bld.bldLv}`);
    window.HF_AUDIO.upgrade();
    return { ok: true };
  }

  function demolishLaneBuilding(uid) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const idx = battle.entities.findIndex(e => e.uid === uid && e.hp > 0 && e.isLaneBuilding);
    if (idx < 0) return { ok: false, reason: 'Building not found' };
    const bld = battle.entities[idx];
    const refund = Math.round((bld.costPaid || 120) * 0.5);
    battle.req = Math.min(battle.maxReq, battle.req + refund);
    bld.hp = 0;
    battle.entities.splice(idx, 1);
    battle.inspectedUid = null;
    addParticles(bld.row, bld.col, '#9aa7bd', 8);
    addFloat(bld.row, bld.col, `+${refund}R`, '#38e54d');
    addLog(`Demolished ${bld.name} (+${refund} REQ refund)`);
    window.HF_AUDIO.click();
    return { ok: true };
  }

  function upgradeBase() {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    if (battle.baseLv >= window.HF_DATA.BASE_LEVELS.length) return { ok: false, reason: 'Base Maxed' };
    const nextCfg = window.HF_DATA.BASE_LEVELS[battle.baseLv];
    if (battle.req < nextCfg.cost) return { ok: false, reason: `Need ${nextCfg.cost} REQ` };
    battle.req -= nextCfg.cost;
    battle.baseLv += 1;
    battle.maxReq = nextCfg.maxReq + (save.baseTechLv - 1) * 80;
    const prevBonus = window.HF_DATA.BASE_LEVELS[battle.baseLv - 2].hpBonus;
    const hpGain = nextCfg.hpBonus - prevBonus;
    battle.playerBaseMaxHp += hpGain;
    battle.playerBaseHp = Math.min(battle.playerBaseMaxHp, battle.playerBaseHp + hpGain + Math.round(battle.playerBaseMaxHp * 0.14));
    addParticles(Math.floor(battle.rows / 2), 0, '#ffe81f', 14);
    addFloat(Math.floor(battle.rows / 2), 0, `BASE LV.${battle.baseLv}!`, '#ffe81f');
    addLog(`Base Lv.${battle.baseLv}: ${nextCfg.name} (+${nextCfg.reqPerTurn} REQ/T)`);
    window.HF_AUDIO.upgrade();
    return { ok: true };
  }

  function promoteUnitInBattle(unitId) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const def = window.HF_DATA.UNITS.find(u => u.id === unitId);
    if (!def) return { ok: false, reason: 'Select a combat unit' };
    const curRank = battle.fieldRanks[unitId] || 1;
    if (curRank >= 3) return { ok: false, reason: 'Already Mk.III' };
    const cost = Math.round(def.cost * (curRank === 1 ? 1.35 : 2.0));
    if (battle.req < cost) return { ok: false, reason: `Need ${cost} REQ` };
    battle.req -= cost;
    battle.fieldRanks[unitId] = curRank + 1;
    const newStats = getUnitStats(unitId, curRank + 1);
    battle.entities.forEach(e => {
      if (e.hp > 0 && e.team === 'player' && e.defId === unitId) {
        const ratio = e.hp / e.maxHp;
        e.maxHp = newStats.hp;
        e.hp = Math.max(1, Math.round(e.maxHp * ratio) + 30);
        e.atk = newStats.atk;
        addParticles(e.row, e.col, '#2de2e6', 8);
        addFloat(e.row, e.col, `MK.${curRank + 1}!`, '#2de2e6');
      }
    });
    addLog(`Field Promoted ${def.name} to Mk.${curRank + 1}!`);
    window.HF_AUDIO.upgrade();
    return { ok: true };
  }

  function cycleOrbitalType() {
    const list = window.HF_DATA.ORBITALS;
    const cur = save.orbitalType || '500kg';
    const idx = (list.findIndex(o => o.id === cur) + 1) % list.length;
    save.orbitalType = list[idx].id;
    persistSave();
    if (battle) battle.orbitalType = save.orbitalType;
    window.HF_AUDIO.click();
    return list[idx];
  }

  function fireOrbitalStrike(targetRow, targetCol) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    if (battle.orbitalCharge < 100) return { ok: false, reason: 'Orbital not ready' };
    battle.orbitalCharge = 0;
    battle.targetingOrbital = false;
    const type = battle.orbitalType || '500kg';
    const oDef = window.HF_DATA.ORBITALS.find(o => o.id === type) || window.HF_DATA.ORBITALS[0];
    battle.ubCutIn = { name: oDef.name.toUpperCase(), color: type === 'ems' ? '#2de2e6' : '#ffe81f', timer: 1.0 };
    const baseDmg = 175 + (save.orbitalTechLv - 1) * 50 + battle.baseLv * 25;
    let hits = 0;

    if (type === '500kg') {
      battle.entities.forEach(e => {
        if (e.hp > 0 && e.team === 'enemy') {
          const dr = Math.abs(e.row - targetRow);
          const dc = Math.abs(e.col - targetCol);
          if (dr <= 1 && dc <= 1) {
            const mult = (dr === 0 && dc === 0) ? 1.05 : 0.68;
            applyDamageToEntity(e, Math.round(baseDmg * mult), '#ff9e1b');
            hits++;
          }
        }
      });
      if (targetCol >= battle.cols - 2) damageEnemyBase(Math.round(baseDmg * 0.75));
      addVfx('orbital', targetRow, targetCol, targetRow, targetCol, '#ff9e1b');
      addParticles(targetRow, targetCol, '#ff9e1b', 22);
      addShake(11);
      addLog(`EAGLE 500KG at L${targetRow + 1}·C${targetCol + 1} (${hits} hit)`);
      window.HF_AUDIO.orbital();
    } else if (type === 'laser') {
      battle.entities.forEach(e => {
        if (e.hp > 0 && e.team === 'enemy' && e.row === targetRow) {
          applyDamageToEntity(e, Math.round(baseDmg * 1.15), '#ffe81f', true);
          hits++;
        }
      });
      damageEnemyBase(Math.round(baseDmg * 0.55));
      addVfx('laser_sweep', targetRow, 0, targetRow, battle.cols - 1, '#ffe81f');
      addShake(9);
      addLog(`ORBITAL LASER swept Row L${targetRow + 1} (${hits} hit)`);
      window.HF_AUDIO.orbital();
    } else if (type === 'ems') {
      battle.entities.forEach(e => {
        if (e.hp > 0 && e.team === 'enemy') {
          if (Math.abs(e.row - targetRow) <= 1 && Math.abs(e.col - targetCol) <= 1) {
            e.stunTurns = Math.max(e.stunTurns, 2);
            applyDamageToEntity(e, Math.round(baseDmg * 0.3), '#2de2e6');
            addFloat(e.row, e.col, 'EMS 2T!', '#2de2e6');
            hits++;
          }
        }
      });
      addVfx('ems', targetRow, targetCol, targetRow, targetCol, '#2de2e6');
      addParticles(targetRow, targetCol, '#2de2e6', 18);
      addShake(6);
      addLog(`EMS STATIC STRIKE froze ${hits} enemies for 2T!`);
      window.HF_AUDIO.ems();
    }

    checkWinLose();
    return { ok: true };
  }

  function autoDeployTurn() {
    if (!battle || battle.phase !== 'player') return 0;
    let actions = 0;
    // If base upgrade is affordable and < Lv.3 early, upgrade base first
    const nextBase = window.HF_DATA.BASE_LEVELS[battle.baseLv];
    if (nextBase && battle.baseLv < 3 && battle.req >= nextBase.cost + 80) {
      if (upgradeBase().ok) actions++;
    }
    // Score each lane by threat
    const laneOrder = [];
    for (let r = 0; r < battle.rows; r++) {
      const closestEnemy = battle.entities
        .filter(e => e.hp > 0 && e.team === 'enemy' && e.row === r)
        .reduce((m, e) => Math.min(m, e.col), battle.cols);
      const friendlies = battle.entities.filter(e => e.hp > 0 && e.team === 'player' && e.row === r).length;
      laneOrder.push({ r, score: (battle.cols - closestEnemy) * 3 - friendlies * 2 });
    }
    laneOrder.sort((a, b) => b.score - a.score);

    // Deploy best affordable deck units onto threatened lanes
    const deckDefs = save.deck.map(id => window.HF_DATA.getUnitById(id)).filter(Boolean).sort((a, b) => b.cost - a.cost);
    for (const lane of laneOrder) {
      for (const u of deckDefs) {
        if (canDeployCardAt(u.id, lane.r, 0).ok) {
          if (deployCard(u.id, lane.r, 0).ok) {
            actions++;
            break;
          }
        }
      }
    }
    return actions;
  }

  function spawnSupplyPod() {
    if (!battle || battle.supplyPods.length >= 2) return;
    const candidates = [];
    for (let r = 0; r < battle.rows; r++) {
      for (let c = Math.max(2, battle.midCol - 1); c <= Math.min(battle.cols - 3, battle.midCol + 1); c++) {
        if (!battle.supplyPods.some(p => p.row === r && p.col === c) && !getEntityAt(r, c, 'ground')) {
          candidates.push({ r, c });
        }
      }
    }
    if (!candidates.length) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    battle.supplyPods.push({ row: pick.r, col: pick.c, pulse: 0 });
    addVfx('hellpod', pick.r, pick.c, pick.r, pick.c, '#38e54d');
    addFloat(pick.r, pick.c, 'SUPPLY POD!', '#38e54d');
    addLog(`Supply Pod dropped at L${pick.r + 1}·C${pick.c + 1} (+160R & Overclock!)`);
    window.HF_AUDIO.supply();
  }

  function checkSupplyPickup(ent) {
    if (!battle || ent.team !== 'player' || ent.hp <= 0) return;
    const idx = battle.supplyPods.findIndex(p => p.row === ent.row && p.col === ent.col);
    if (idx < 0) return;
    battle.supplyPods.splice(idx, 1);
    battle.req = Math.min(battle.maxReq, battle.req + 160);
    battle.overclockTurns = Math.max(battle.overclockTurns, 2);
    addParticles(ent.row, ent.col, '#38e54d', 14);
    addFloat(ent.row, ent.col, '+160R +ATK!', '#38e54d');
    addLog(`${ent.name} secured Supply Pod! (+160 REQ & +25% ATK for 2T)`);
    window.HF_AUDIO.supply();
  }

  function spawnEnemyEntity(enemyId, row, col) {
    const def = window.HF_DATA.ENEMIES[enemyId];
    if (!def || !battle) return null;
    if (getEntityAt(row, col, def.layer)) return null;
    const sc = battle.stage.scale || 1;
    const ent = {
      uid: nextUid++,
      team: 'enemy',
      defId: def.id,
      name: def.name,
      sprite: def.sprite,
      layer: def.layer,
      row, col,
      visRow: row, visCol: col,
      dropAnim: 0.4,
      recoil: 0,
      hp: Math.round(def.hp * sc),
      maxHp: Math.round(def.hp * sc),
      atk: Math.round(def.atk * sc),
      move: def.move,
      spd: def.spd,
      hRange: def.hRange,
      vSpan: def.vSpan,
      canHitAir: !!def.canHitAir,
      armor: def.armor || 0,
      bounty: def.bounty || 35,
      isStructure: !!def.isStructure,
      isBoss: !!def.isBoss,
      stunTurns: 0,
      flash: 0
    };
    battle.entities.push(ent);
    return ent;
  }

  function rollNextBreaches() {
    if (!battle) return;
    const st = battle.stage;
    const count = Math.max(1, Math.round(st.spawnRate + (battle.turn > 5 ? 0.5 : 0)));
    const breaches = [];
    for (let i = 0; i < count; i++) {
      const pick = st.pool[Math.floor(Math.random() * st.pool.length)];
      const row = Math.floor(Math.random() * battle.rows);
      const def = window.HF_DATA.ENEMIES[pick];
      breaches.push({ row, col: battle.cols - 1, enemyId: pick, isAir: def && def.layer === 'air' });
    }
    battle.nextBreaches = breaches;
  }

  function spawnEnemyWave(isOpening) {
    if (!battle) return;
    const st = battle.stage;
    if (isOpening) {
      const count = Math.max(1, Math.min(2, st.rows));
      for (let i = 0; i < count; i++) {
        const pick = st.pool[Math.floor(Math.random() * st.pool.length)];
        spawnEnemyEntity(pick, Math.floor(Math.random() * battle.rows), battle.cols - 1);
      }
      return;
    }

    // Spawn the telegraphed breaches
    (battle.nextBreaches || []).forEach(br => {
      spawnEnemyEntity(br.enemyId, br.row, br.col);
    });

    // Enemy builds defensive structures every 4 turns
    if (battle.turn % 4 === 0 && st.defenses && st.defenses.length) {
      const curDefs = battle.entities.filter(e => e.hp > 0 && e.team === 'enemy' && e.isStructure).length;
      if (curDefs < Math.min(3, battle.rows)) {
        const defId = st.defenses[Math.floor(Math.random() * st.defenses.length)];
        const row = Math.floor(Math.random() * battle.rows);
        const col = Math.max(battle.midCol, battle.cols - 2 - Math.floor(Math.random() * 2));
        const spawned = spawnEnemyEntity(defId, row, col);
        if (spawned) addLog(`Enemy built ${spawned.name} at L${row + 1}·C${col + 1}!`);
      }
    }
  }

  function isTargetInRange(attacker, target) {
    if (attacker.team === target.team || target.hp <= 0) return false;
    if (target.layer === 'air' && !attacker.canHitAir) return false;
    const dr = Math.abs(attacker.row - target.row);
    if (dr > attacker.vSpan) return false;
    const dist = attacker.team === 'player' ? (target.col - attacker.col) : (attacker.col - target.col);
    return dist >= 0 && dist <= attacker.hRange;
  }

  function canHitEnemyBase(attacker) {
    if (attacker.hRange <= 0) return false;
    return attacker.team === 'player'
      ? (battle.cols - attacker.col) <= attacker.hRange
      : (attacker.col + 1) <= attacker.hRange;
  }

  function findBestTarget(attacker) {
    const candidates = battle.entities.filter(t => isTargetInRange(attacker, t));
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      const da = Math.abs(a.row - attacker.row) * 10 + Math.abs(a.col - attacker.col);
      const db = Math.abs(b.row - attacker.row) * 10 + Math.abs(b.col - attacker.col);
      return da - db;
    });
    return candidates[0];
  }

  function applyDamageToEntity(target, rawDmg, color, ignoreArmor) {
    const dmg = Math.max(4, Math.round(rawDmg * (ignoreArmor ? 1 : (1 - (target.armor || 0)))));
    target.hp -= dmg;
    target.flash = 1.0;
    addFloat(target.row, target.col, `-${dmg}`, color || '#ff5252');
    addParticles(target.row, target.col, color || '#ff5252', 5);
    if (target.hp <= 0) {
      target.hp = 0;
      addVfx('boom', target.row, target.col, target.row, target.col, '#ff9e1b');
      addParticles(target.row, target.col, '#ff9e1b', 14);
      addShake(target.isBoss ? 10 : 4);
      if (target.team === 'enemy') {
        battle.kills += 1;
        battle.req = Math.min(battle.maxReq, battle.req + (target.bounty || 30));
        battle.orbitalCharge = Math.min(100, battle.orbitalCharge + 7);
        addFloat(target.row, target.col, `+${target.bounty || 30}R`, '#38e54d');
      } else if (target.dropSeafOnDeath > 0) {
        let dropped = 0;
        for (const dc of [0, -1, 1]) {
          if (dropped >= target.dropSeafOnDeath) break;
          const nc = Math.max(0, Math.min(battle.cols - 1, target.col + dc));
          if (!getEntityAt(target.row, nc, 'ground') && countPlayerUnits() < MAX_PLAYER_UNITS) {
            const seafDef = window.HF_DATA.getUnitById('seaf');
            const st = getUnitStats('seaf', battle.fieldRanks.seaf || 1);
            battle.entities.push({
              uid: nextUid++, team: 'player', defId: 'seaf', name: seafDef.name, sprite: seafDef.sprite,
              layer: 'ground', row: target.row, col: nc, visRow: target.row, visCol: nc, dropAnim: 0.4, recoil: 0,
              hp: st.hp, maxHp: st.hp, atk: st.atk, move: seafDef.move, spd: seafDef.spd,
              hRange: seafDef.hRange, vSpan: seafDef.vSpan, canHitAir: false, aaBonus: 1, vsArmorBonus: 1,
              armor: 0, stunTurns: 0, flash: 0
            });
            dropped++;
          }
        }
        if (dropped > 0) addLog(`APC deployed ${dropped} SEAF Trooper${dropped > 1 ? 's' : ''}!`);
      }
    }
  }

  function damageEnemyBase(dmg) {
    battle.enemyBaseHp = Math.max(0, battle.enemyBaseHp - dmg);
    addFloat(Math.floor(battle.rows / 2), battle.cols - 1, `BASE -${dmg}`, '#ffe81f');
    addVfx('boom', Math.floor(battle.rows / 2), battle.cols - 1, Math.floor(battle.rows / 2), battle.cols - 1, '#ffe81f');
    addParticles(Math.floor(battle.rows / 2), battle.cols - 1, '#ffe81f', 12);
    addShake(6);
    if (!battle.bossSpawned && battle.enemyBaseHp > 0 && battle.enemyBaseHp <= battle.enemyBaseMaxHp * 0.55) {
      battle.bossSpawned = true;
      const bossRow = Math.floor(battle.rows / 2);
      const boss = spawnEnemyEntity(battle.stage.boss, bossRow, battle.cols - 1) ||
                   spawnEnemyEntity(battle.stage.boss, 0, battle.cols - 1);
      if (boss) {
        addShake(10);
        addLog(`EMERGENCY BREACH! ${boss.name.toUpperCase()} DEPLOYED!`);
        window.HF_AUDIO.boom();
      }
    }
  }

  function damagePlayerBase(dmg) {
    battle.playerBaseHp = Math.max(0, battle.playerBaseHp - dmg);
    addFloat(Math.floor(battle.rows / 2), 0, `BASE -${dmg}`, '#ff3b3b');
    addVfx('boom', Math.floor(battle.rows / 2), 0, Math.floor(battle.rows / 2), 0, '#ff3b3b');
    addParticles(Math.floor(battle.rows / 2), 0, '#ff3b3b', 12);
    addShake(7);
  }

  function beginEndTurn() {
    if (!battle || battle.phase !== 'player') return false;
    battle.phase = 'resolving';
    battle.targetingOrbital = false;
    battle.actingUid = null;

    const queue = battle.entities.filter(e => e.hp > 0).map(e => ({
      kind: 'entity', uid: e.uid, spd: e.spd, row: e.row, col: e.col, team: e.team
    }));
    const baseCfg = window.HF_DATA.BASE_LEVELS[battle.baseLv - 1];
    if (baseCfg.turretAtk > 0) {
      queue.push({ kind: 'base_turret', spd: 1, row: 0, col: -1, team: 'player' });
    }

    queue.sort((a, b) => {
      if (b.spd !== a.spd) return b.spd - a.spd;
      if (a.row !== b.row) return a.row - b.row;
      const aFront = a.team === 'player' ? a.col : (battle.cols - a.col);
      const bFront = b.team === 'player' ? b.col : (battle.cols - b.col);
      if (bFront !== aFront) return bFront - aFront;
      return a.team === 'player' ? -1 : 1;
    });

    battle.actionQueue = queue;
    return true;
  }

  function stepResolution() {
    if (!battle || battle.phase !== 'resolving') return false;
    while (battle.actionQueue.length > 0) {
      const item = battle.actionQueue.shift();
      if (item.kind === 'base_turret') {
        battle.actingUid = null;
        const baseCfg = window.HF_DATA.BASE_LEVELS[battle.baseLv - 1];
        const target = battle.entities
          .filter(e => e.hp > 0 && e.team === 'enemy' && e.col < baseCfg.turretRange)
          .sort((a, b) => a.col - b.col)[0];
        if (target) {
          addProjectile('bullet', Math.floor(battle.rows / 2), 0, target.row, target.col, '#ffe81f');
          applyDamageToEntity(target, baseCfg.turretAtk, '#ffe81f');
          window.HF_AUDIO.shoot();
          checkWinLose();
          return true;
        }
        continue;
      }

      const ent = battle.entities.find(e => e.uid === item.uid && e.hp > 0);
      if (!ent) continue;
      battle.actingUid = ent.uid;

      if (ent.stunTurns > 0) {
        ent.stunTurns -= 1;
        addFloat(ent.row, ent.col, 'STUNNED', '#2de2e6');
        return true;
      }

      if (ent.healAmt > 0 && ent.team === 'player') {
        const findPatient = () => battle.entities.find(a =>
          a.hp > 0 && a.hp < a.maxHp && a.team === 'player' && a.uid !== ent.uid &&
          Math.abs(a.row - ent.row) <= ent.vSpan && Math.abs(a.col - ent.col) <= ent.hRange
        );
        let patient = findPatient();
        if (!patient && ent.move > 0) {
          advanceEntity(ent, () => Boolean(findPatient()));
          patient = findPatient();
        }
        if (patient) {
          patient.hp = Math.min(patient.maxHp, patient.hp + ent.healAmt);
          addVfx('heal', ent.row, ent.col, patient.row, patient.col, '#38e54d');
          addParticles(patient.row, patient.col, '#38e54d', 6);
          addFloat(patient.row, patient.col, `+${ent.healAmt}`, '#38e54d');
          window.HF_AUDIO.heal();
        }
        return true;
      }

      // Universal rule: 1) If can attack now, attack & end turn (no move).
      // 2) Otherwise move step-by-step; after EVERY step check attack -> stop & attack -> end turn.
      let target = findBestTarget(ent);
      let hitsBase = !target && canHitEnemyBase(ent);
      let moved = false;

      if (!target && !hitsBase && ent.move > 0) {
        moved = advanceEntity(ent, () => Boolean(findBestTarget(ent) || canHitEnemyBase(ent)));
        target = findBestTarget(ent);
        hitsBase = !target && canHitEnemyBase(ent);
      }

      if (target) {
        executeAttack(ent, target);
        checkWinLose();
        return true;
      } else if (hitsBase) {
        ent.recoil = ent.team === 'player' ? 10 : -10;
        const dmg = computeAttackPower(ent, null);
        if (ent.team === 'player') {
          addProjectile('rocket', ent.row, ent.col, ent.row, battle.cols - 1, '#ffe81f');
          damageEnemyBase(dmg);
        } else {
          addProjectile('acid', ent.row, ent.col, ent.row, 0, '#ff3b3b');
          damagePlayerBase(dmg);
        }
        window.HF_AUDIO.boom();
        checkWinLose();
        return true;
      }
      if (moved) return true;
    }

    // Turn cleanup
    battle.actingUid = null;
    battle.entities = battle.entities.filter(e => e.hp > 0);
    if (checkWinLose()) return false;

    battle.turn += 1;
    if (battle.overclockTurns > 0) battle.overclockTurns -= 1;
    spawnEnemyWave(false);
    rollNextBreaches();
    if (battle.turn % 3 === 2) spawnSupplyPod();

    Object.keys(battle.cooldowns).forEach(k => {
      if (battle.cooldowns[k] > 0) battle.cooldowns[k] -= 1;
    });
    const inc = getTurnIncome();
    battle.req = Math.min(battle.maxReq, battle.req + inc);
    const orbGain = 24 + (battle.baseLv >= 6 ? 8 : 0) + (save.orbitalTechLv - 1) * 4;
    battle.orbitalCharge = Math.min(100, battle.orbitalCharge + orbGain);
    battle.phase = 'player';
    addLog(`Turn ${battle.turn} — +${inc} REQ received.`);
    return false;
  }

  function advanceEntity(ent, stopCheckFn) {
    const dir = ent.team === 'player' ? 1 : -1;
    let moved = false;
    for (let s = 0; s < ent.move; s++) {
      const nextCol = ent.col + dir;
      if (nextCol < 0 || nextCol >= battle.cols) break;
      const blocker = battle.entities.find(o => {
        if (o.hp <= 0 || o.row !== ent.row || o.col !== nextCol || o.layer !== ent.layer) return false;
        // Friendly buildings & sentries NEVER block friendly units from moving through or sharing a cell
        if (ent.team === 'player' && o.team === 'player' && o.isStructure) return false;
        return true;
      });
      if (blocker) break;
      ent.col = nextCol;
      moved = true;
      checkSupplyPickup(ent);
      if (stopCheckFn && stopCheckFn()) break;
    }
    if (moved) window.HF_AUDIO.step();
    return moved;
  }

  function computeAttackPower(attacker, target) {
    let dmg = attacker.atk;
    if (attacker.team === 'player') dmg *= getLaneAtkBonus(attacker.row);
    if (target) {
      if (target.layer === 'air' && attacker.aaBonus > 1) dmg *= attacker.aaBonus;
      if ((target.armor >= 0.2 || target.isStructure) && attacker.vsArmorBonus > 1) dmg *= attacker.vsArmorBonus;
    }
    return Math.round(dmg);
  }

  function executeAttack(attacker, target) {
    const dmg = computeAttackPower(attacker, target);
    attacker.recoil = attacker.team === 'player' ? (attacker.hRange <= 1 ? 12 : -7) : (attacker.hRange <= 1 ? -12 : 7);

    const shotColor = attacker.team === 'player'
      ? (attacker.defId === 'sniper' ? '#2de2e6' : (attacker.defId === 'arc' || attacker.defId === 'sentry_tesla') ? '#60efff' : attacker.defId === 'pyro' ? '#ff9e1b' : '#ffe81f')
      : (battle.stage.faction === 'terminids' ? '#7dff4d' : '#ff4d4d');

    const projKind = attacker.defId === 'sniper' ? 'sniper'
      : (attacker.defId === 'mech' || attacker.defId === 'gunship' || attacker.defId === 'bot_heavy') ? 'rocket'
      : (attacker.defId === 'enemy_spewer' || attacker.defId === 'enemy_bug_turret' || attacker.defId === 'bug_titan') ? 'acid'
      : (attacker.defId === 'arc' || attacker.defId === 'sentry_tesla') ? 'arc'
      : 'bullet';

    addProjectile(projKind, attacker.row, attacker.col, target.row, target.col, shotColor);
    applyDamageToEntity(target, dmg, attacker.team === 'player' ? '#ffe81f' : '#ff5252');

    if (projKind === 'sniper') { window.HF_AUDIO.sniper(); addShake(4); }
    else if (projKind === 'rocket') { window.HF_AUDIO.rocket(); addShake(5); }
    else window.HF_AUDIO.shoot();

    if (attacker.stunChance && target.hp > 0 && Math.random() < attacker.stunChance) {
      target.stunTurns = 1;
      addFloat(target.row, target.col, 'STUN!', '#2de2e6');
    }

    if (attacker.pierceLine) {
      battle.entities.forEach(other => {
        if (other.uid !== target.uid && other.hp > 0 && other.team !== attacker.team && other.row === attacker.row && isTargetInRange(attacker, other)) {
          applyDamageToEntity(other, Math.round(dmg * 0.78), '#ff9e1b');
        }
      });
    }

    if (attacker.chainCount > 1) {
      const chain = battle.entities.find(other =>
        other.uid !== target.uid && other.hp > 0 && other.team !== attacker.team &&
        Math.abs(other.row - target.row) <= 1 && Math.abs(other.col - target.col) <= 2
      );
      if (chain) {
        addProjectile('arc', target.row, target.col, chain.row, chain.col, '#60efff');
        applyDamageToEntity(chain, Math.round(dmg * 0.72), '#60efff');
      }
    }

    if (attacker.splash) {
      battle.entities.forEach(other => {
        if (other.uid !== target.uid && other.hp > 0 && other.team !== attacker.team &&
            Math.abs(other.row - target.row) <= 1 && Math.abs(other.col - target.col) <= 1) {
          applyDamageToEntity(other, Math.round(dmg * 0.48), '#ff9e1b');
        }
      });
    }
  }

  function checkWinLose() {
    if (!battle || battle.phase === 'won' || battle.phase === 'lost') return true;
    if (battle.enemyBaseHp <= 0) {
      battle.phase = 'won';
      const hpPct = battle.playerBaseHp / battle.playerBaseMaxHp;
      const stars = hpPct >= 0.75 ? 3 : hpPct >= 0.4 ? 2 : 1;
      save.stageStars[battle.stage.id] = Math.max(save.stageStars[battle.stage.id] || 0, stars);
      if (battle.stage.id >= save.maxStageUnlocked && battle.stage.id < window.HF_DATA.STAGES.length) {
        save.maxStageUnlocked = battle.stage.id + 1;
      }
      save.reqSlips += battle.stage.rewardReq;
      save.samples += battle.stage.rewardSamples;
      persistSave();
      battle.result = { won: true, stars, req: battle.stage.rewardReq, samples: battle.stage.rewardSamples };
      window.HF_AUDIO.win();
      return true;
    }
    if (battle.playerBaseHp <= 0) {
      battle.phase = 'lost';
      const consolReq = Math.round(battle.stage.rewardReq * 0.35);
      const consolSmp = Math.round(battle.stage.rewardSamples * 0.3);
      save.reqSlips += consolReq;
      save.samples += consolSmp;
      persistSave();
      battle.result = { won: false, stars: 0, req: consolReq, samples: consolSmp };
      window.HF_AUDIO.lose();
      return true;
    }
    return false;
  }

  function unlockOrUpgradeUnit(unitId) {
    const def = window.HF_DATA.UNITS.find(u => u.id === unitId);
    if (!def) return { ok: false };
    if (!save.unlockedUnits.includes(unitId)) {
      if (save.reqSlips < def.unlockCost) return { ok: false, reason: `Need ${def.unlockCost} Slips` };
      save.reqSlips -= def.unlockCost;
      save.unlockedUnits.push(unitId);
      if (save.deck.length < 8) save.deck.push(unitId);
      persistSave();
      window.HF_AUDIO.upgrade();
      return { ok: true, action: 'unlocked' };
    }
    const lv = save.unitLevels[unitId] || 1;
    if (lv >= 10) return { ok: false, reason: 'MAX LV.10' };
    const reqCost = 95 + lv * 70;
    const smpCost = 4 + lv * 3;
    if (save.reqSlips < reqCost || save.samples < smpCost) {
      return { ok: false, reason: `Need ${reqCost}R + ${smpCost}S` };
    }
    save.reqSlips -= reqCost;
    save.samples -= smpCost;
    save.unitLevels[unitId] = lv + 1;
    persistSave();
    window.HF_AUDIO.upgrade();
    return { ok: true, action: 'upgraded', lv: lv + 1 };
  }

  function toggleDeckUnit(unitId) {
    if (!save.unlockedUnits.includes(unitId)) return false;
    const idx = save.deck.indexOf(unitId);
    if (idx >= 0) {
      if (save.deck.length <= 2) return false;
      save.deck.splice(idx, 1);
    } else {
      if (save.deck.length >= 8) return false;
      save.deck.push(unitId);
    }
    persistSave();
    window.HF_AUDIO.click();
    return true;
  }

  function upgradePermanentTech(kind) {
    const key = kind === 'orbital' ? 'orbitalTechLv' : 'baseTechLv';
    const lv = save[key] || 1;
    if (lv >= 8) return { ok: false, reason: 'MAX' };
    const reqCost = 130 + lv * 90;
    const smpCost = 6 + lv * 4;
    if (save.reqSlips < reqCost || save.samples < smpCost) return { ok: false, reason: `Need ${reqCost}R + ${smpCost}S` };
    save.reqSlips -= reqCost;
    save.samples -= smpCost;
    save[key] = lv + 1;
    persistSave();
    window.HF_AUDIO.upgrade();
    return { ok: true };
  }

  function getAttackRangeCells(entityOrDef, row, col, team) {
    const cells = [];
    if (!battle || !entityOrDef || entityOrDef.hRange <= 0) return cells;
    const dir = team === 'enemy' ? -1 : 1;
    for (let r = 0; r < battle.rows; r++) {
      if (Math.abs(r - row) > entityOrDef.vSpan) continue;
      for (let d = 0; d <= entityOrDef.hRange; d++) {
        const c = col + d * dir;
        if (c >= 0 && c < battle.cols) cells.push({ r, c });
      }
    }
    return cells;
  }

  return {
    MAX_PLAYER_UNITS,
    getSave,
    persistSave,
    getUnitStats,
    startStage,
    getBattle,
    getEntityAt,
    countPlayerUnits,
    hasLaneBuilding,
    getTurnIncome,
    canDeployCardAt,
    deployCard,
    upgradeLaneBuilding,
    demolishLaneBuilding,
    upgradeBase,
    promoteUnitInBattle,
    cycleOrbitalType,
    fireOrbitalStrike,
    autoDeployTurn,
    beginEndTurn,
    stepResolution,
    unlockOrUpgradeUnit,
    toggleDeckUnit,
    upgradePermanentTech,
    getAttackRangeCells
  };
})();
