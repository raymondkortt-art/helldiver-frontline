/* Helldiver Frontline — v0.5.0 Tactical Deck, Compact <=30 Scale, Flat DEF, Air Pass-Through & Skills Engine */
window.HF_ENGINE = (function () {
  const SAVE_KEY = 'helldiver_frontline_save_v05';
  const MAX_PLAYER_UNITS = 30;
  const BASE_HAND_SIZE = 4;
  const MAX_HAND_SIZE = 6;
  const MIN_DECK_SIZE = 8;
  const MAX_DECK_SIZE = 16;
  const MAX_STORED_ENERGY = 10;

  let save = loadSave();
  let battle = null;
  let nextUid = 1;
  let nextHandId = 1;

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({}, window.HF_DATA.DEFAULT_SAVE, parsed, {
          unitLevels: Object.assign({}, window.HF_DATA.DEFAULT_SAVE.unitLevels, parsed.unitLevels || {}),
          deckCopies: Object.assign({}, parsed.deckCopies || window.HF_DATA.DEFAULT_SAVE.deckCopies),
          stageStars: Object.assign({}, parsed.stageStars || {}),
          stageStarsHelldive: Object.assign({}, parsed.stageStarsHelldive || {}),
          difficulty: parsed.difficulty === 'helldive' ? 'helldive' : 'normal'
        });
      }
    } catch (e) { /* ignore storage errors */ }
    return JSON.parse(JSON.stringify(window.HF_DATA.DEFAULT_SAVE));
  }

  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  function getSave() { return save; }

  function getDifficulty() {
    return save.difficulty === 'helldive' ? 'helldive' : 'normal';
  }

  function setDifficulty(diffId) {
    save.difficulty = diffId === 'helldive' ? 'helldive' : 'normal';
    persistSave();
    window.HF_AUDIO.click();
    return save.difficulty;
  }

  function getDeckSize() {
    const copies = save.deckCopies || {};
    return Object.keys(copies).reduce((sum, k) => sum + Math.max(0, copies[k] || 0), 0);
  }

  function getDeckCardList() {
    const list = [];
    const copies = save.deckCopies || {};
    Object.keys(copies).forEach(cardId => {
      const cnt = Math.max(0, copies[cardId] || 0);
      for (let i = 0; i < cnt; i++) list.push(cardId);
    });
    return list;
  }

  function adjustDeckCopy(cardId, delta) {
    const def = window.HF_DATA.getUnitById(cardId);
    if (!def) return { ok: false, reason: 'Invalid card' };
    if (window.HF_DATA.UNITS.some(u => u.id === cardId) && !save.unlockedUnits.includes(cardId)) {
      return { ok: false, reason: 'Unlock unit first' };
    }
    const cur = (save.deckCopies && save.deckCopies[cardId]) || 0;
    const next = cur + delta;
    const total = getDeckSize();
    if (next < 0) return { ok: false, reason: 'Already 0 copies' };
    if (next > 3) return { ok: false, reason: 'Max 3 copies per card' };
    if (delta > 0 && total >= MAX_DECK_SIZE) return { ok: false, reason: `Max ${MAX_DECK_SIZE} cards in deck` };
    if (delta < 0 && total <= MIN_DECK_SIZE) return { ok: false, reason: `Min ${MIN_DECK_SIZE} cards in deck` };
    save.deckCopies[cardId] = next;
    persistSave();
    window.HF_AUDIO.click();
    return { ok: true, count: next, total: total + delta };
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Compact <=30 stat scaling: Armory Lv.1-10 + In-battle MK.I-III promotions
  function getUnitStats(unitId, fieldRank) {
    const def = window.HF_DATA.getUnitById(unitId);
    if (!def) return null;
    const permLv = (save.unitLevels && save.unitLevels[unitId]) || 1;
    const rank = fieldRank || 1;
    const lvHpBonus = Math.floor((permLv - 1) * 0.8);
    const lvAtkBonus = Math.floor((permLv - 1) * 0.5);
    const lvDefBonus = (def.def >= 2 && permLv >= 5 ? 1 : 0) + (def.def >= 4 && permLv >= 9 ? 1 : 0);
    const rankHpBonus = (rank - 1) * 3;
    const rankAtkBonus = (rank - 1) * 2;
    const rankDefBonus = (rank - 1) * 1;
    return {
      hp: Math.min(35, def.hp + lvHpBonus + rankHpBonus),
      atk: def.atk > 0 ? Math.min(24, def.atk + lvAtkBonus + rankAtkBonus) : 0,
      def: Math.min(10, (def.def || 0) + lvDefBonus + rankDefBonus),
      healAmt: def.healAmt ? Math.min(18, def.healAmt + Math.floor((permLv - 1) * 0.5) + (rank - 1) * 2) : 0,
      permLv,
      rank
    };
  }

  function getMaxEnergy() {
    if (!battle) return 3;
    const baseCfg = window.HF_DATA.BASE_LEVELS[battle.baseLv - 1] || window.HF_DATA.BASE_LEVELS[0];
    let en = baseCfg.energyPerTurn;
    // Lv.2+ Comms Relay adds +1 Energy per turn (max 6)
    battle.entities.forEach(e => {
      if (e.hp > 0 && e.team === 'player' && e.defId === 'bld_econ' && (e.bldLv || 1) >= 2) {
        en += 1;
      }
    });
    return Math.min(6, en);
  }

  function getTurnDrawCount() {
    if (!battle) return BASE_HAND_SIZE;
    let draw = BASE_HAND_SIZE;
    battle.entities.forEach(e => {
      if (e.hp > 0 && e.team === 'player' && e.defId === 'bld_econ') {
        draw += (e.bldLv >= 3 ? 2 : 1);
      }
    });
    return Math.min(MAX_HAND_SIZE, draw);
  }

  function drawCards(count) {
    if (!battle) return 0;
    let drawn = 0;
    for (let i = 0; i < count; i++) {
      if (battle.hand.length >= MAX_HAND_SIZE) break;
      if (battle.drawPile.length === 0) {
        if (battle.discardPile.length === 0) break;
        battle.drawPile = shuffleArray(battle.discardPile);
        battle.discardPile = [];
        addLog('Deck reshuffled from Discard!');
      }
      const cardId = battle.drawPile.pop();
      battle.hand.push({ handId: nextHandId++, cardId });
      drawn++;
    }
    if (!battle.hand.some(h => h.handId === battle.selectedHandId)) {
      battle.selectedHandId = null;
      battle.selectedCardId = null;
    }
    return drawn;
  }

  function refreshHand() {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    if (battle.energy < 1) return { ok: false, reason: 'Need 1 EN to Refresh' };
    battle.energy -= 1;
    while (battle.hand.length > 0) {
      const c = battle.hand.pop();
      battle.discardPile.push(c.cardId);
    }
    const targetDraw = getTurnDrawCount();
    drawCards(targetDraw);
    addLog(`Refreshed hand (-1 EN, drew ${battle.hand.length} cards)`);
    window.HF_AUDIO.click();
    return { ok: true };
  }

  function startStage(stageId, diffOverride) {
    const stage = window.HF_DATA.STAGES.find(s => s.id === stageId) || window.HF_DATA.STAGES[0];
    const diffId = (diffOverride || save.difficulty) === 'helldive' ? 'helldive' : 'normal';
    const diff = (window.HF_DATA.DIFFICULTIES && window.HF_DATA.DIFFICULTIES[diffId]) || window.HF_DATA.DIFFICULTIES.normal;
    const baseBaseHp = 60 + (save.baseTechLv - 1) * 8;
    const scaledEnemyBaseHp = Math.round(stage.enemyBaseHp * diff.baseHpMult);
    const deckList = getDeckCardList();
    const initialDraw = shuffleArray(deckList.length >= 4 ? deckList : ['seaf', 'seaf', 'helldiver', 'helldiver', 'sniper', 'sniper', 'rover', 'rover']);

    battle = {
      stage,
      difficulty: diff.id,
      diffConfig: diff,
      rows: stage.rows,
      cols: stage.cols,
      midCol: Math.floor(stage.cols / 2),
      turn: 1,
      phase: 'player',
      energy: 3,
      maxEnergy: 3,
      drawPile: initialDraw,
      hand: [],
      discardPile: [],
      baseLv: 1,
      playerBaseHp: baseBaseHp,
      playerBaseMaxHp: baseBaseHp,
      enemyBaseHp: scaledEnemyBaseHp,
      enemyBaseMaxHp: scaledEnemyBaseHp,
      orbitalCharge: 25,
      orbitalType: save.orbitalType || '500kg',
      overclockTurns: 0,
      bossSpawned: false,
      kills: 0,
      entities: [],
      supplyPods: [],
      nextBreaches: [],
      fieldRanks: {},
      selectedRow: 0,
      selectedHandId: null,
      selectedCardId: null,
      targetingOrbital: false,
      inspectedUid: null,
      actingUid: null,
      waveBanner: null,
      ubCutIn: null,
      shake: 0,
      vfx: [],
      projectiles: [],
      particles: [],
      floats: [],
      log: [`STAGE ${stage.id}: ${stage.name.toUpperCase()} (${stage.rows}R × ${stage.cols}C)`],
      actionQueue: [],
      speedMult: 1
    };

    drawCards(BASE_HAND_SIZE);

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

  // Unified combat unit lookup: Air and Ground share the 1-combat-unit-per-cell rule
  function getCombatUnitAt(row, col) {
    if (!battle) return null;
    return battle.entities.find(e => e.hp > 0 && e.row === row && e.col === col && !e.isStructure) || null;
  }

  function getEntityAt(row, col, layer) {
    if (!battle) return null;
    if (layer) {
      return battle.entities.find(e => e.hp > 0 && e.row === row && e.col === col && e.layer === layer) || null;
    }
    return battle.entities.find(e => e.hp > 0 && e.row === row && e.col === col) || null;
  }

  function countPlayerUnits() {
    if (!battle) return 0;
    return battle.entities.filter(e => e.hp > 0 && e.team === 'player').length;
  }

  function hasLaneBuilding(row) {
    if (!battle) return false;
    return battle.entities.some(e => e.hp > 0 && e.team === 'player' && e.row === row && e.isLaneBuilding);
  }

  function getLaneAtkBonusFlat(row) {
    if (!battle) return 0;
    let bonus = 0;
    const beacon = battle.entities.find(e => e.hp > 0 && e.team === 'player' && e.row === row && e.defId === 'bld_buff');
    if (beacon) bonus += 2 * (beacon.bldLv || 1);
    if (battle.overclockTurns > 0) bonus += 2;
    return bonus;
  }

  function getEffectiveDef(ent) {
    let d = ent.def || 0;
    // SEAF Squad Shield passive: +2 DEF when adjacent to an ally
    if (ent.team === 'player' && ent.defId === 'seaf' && battle) {
      const hasAdj = battle.entities.some(o =>
        o.hp > 0 && o.uid !== ent.uid && o.team === 'player' &&
        (Math.abs(o.row - ent.row) + Math.abs(o.col - ent.col)) <= 1
      );
      if (hasAdj) d += 2;
    }
    return d;
  }

  function canDeployCardAt(cardId, row, col) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Wait for your turn' };
    const def = window.HF_DATA.getUnitById(cardId);
    if (!def) return { ok: false, reason: 'Invalid card' };
    if (row < 0 || row >= battle.rows || col < 0 || col >= battle.cols) return { ok: false, reason: 'Out of bounds' };
    if (battle.energy < def.cost) return { ok: false, reason: `Need ${def.cost} EN` };
    if (countPlayerUnits() >= MAX_PLAYER_UNITS) return { ok: false, reason: `Max ${MAX_PLAYER_UNITS} units reached` };

    // Combat units deploy on first 3 cells (Cols 1-3 -> col 0, 1, 2)
    if (def.deployZone === 'spawn') {
      if (col > 2) return { ok: false, reason: 'Deploy units in Cols 1–3' };
    } else if (def.deployZone === 'midfield') {
      if (col >= battle.midCol) return { ok: false, reason: `Wall-to-Midfield only (Cols 1–${battle.midCol})` };
    }

    if (def.type === 'lane_building' && hasLaneBuilding(row)) {
      return { ok: false, reason: 'Max 1 Lane Building per row' };
    }

    const isStruct = def.type === 'lane_building' || def.type === 'sentry';
    const occ = battle.entities.find(e => {
      if (e.hp <= 0 || e.row !== row || e.col !== col) return false;
      if (isStruct) {
        // Structures cannot share with another structure or an enemy
        return e.isStructure || e.team === 'enemy';
      }
      // Combat unit (Ground OR Air): 1 combat unit per cell (Air & Ground share cell occupancy),
      // friendly buildings/sentries still NEVER block friendly combat units!
      if (e.team === 'player' && e.isStructure) return false;
      return true;
    });
    if (occ) {
      return { ok: false, reason: 'Cell occupied' };
    }
    return { ok: true };
  }

  function deployHandCard(handId, row, col) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const idx = battle.hand.findIndex(h => h.handId === handId);
    if (idx < 0) return { ok: false, reason: 'Card not in hand' };
    const cardId = battle.hand[idx].cardId;
    const check = canDeployCardAt(cardId, row, col);
    if (!check.ok) return check;

    battle.hand.splice(idx, 1);
    battle.discardPile.push(cardId);
    const res = spawnPlayerCard(cardId, row, col);
    battle.selectedHandId = null;
    battle.selectedCardId = null;
    return res;
  }


  function quickDeployHandCard(handId) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const hc = battle.hand.find(h => h.handId === handId);
    if (!hc) return { ok: false, reason: 'Card not in hand' };
    const def = window.HF_DATA.getUnitById(hc.cardId);
    if (!def) return { ok: false, reason: 'Invalid card' };
    if (battle.energy < def.cost) return { ok: false, reason: `Need ${def.cost} EN` };

    // Preferred row order: active selectedRow first, then other rows
    const rowOrder = [battle.selectedRow];
    for (let r = 0; r < battle.rows; r++) {
      if (r !== battle.selectedRow) rowOrder.push(r);
    }
    // Preferred col order: units push forward (2->1->0); buildings/sentries prefer midfield-safe (1->2->0->...)
    const colOrder = def.deployZone === 'spawn'
      ? [2, 1, 0]
      : Array.from({ length: Math.max(1, battle.midCol) }, (_, i) => i).sort((a, b) => Math.abs(a - 1) - Math.abs(b - 1));

    for (const r of rowOrder) {
      for (const c of colOrder) {
        if (canDeployCardAt(hc.cardId, r, c).ok) {
          return deployHandCard(handId, r, c);
        }
      }
    }
    return { ok: false, reason: 'No open deploy tile available' };
  }

  function deployCard(cardId, row, col) {
    // Convenience helper: finds matching card in hand and plays it
    if (!battle) return { ok: false, reason: 'No active battle' };
    const h = battle.hand.find(c => c.cardId === cardId);
    if (!h) return { ok: false, reason: 'Card not in hand' };
    return deployHandCard(h.handId, row, col);
  }

  function spawnPlayerCard(cardId, row, col) {
    const def = window.HF_DATA.getUnitById(cardId);
    const rank = battle.fieldRanks[cardId] || 1;
    const stats = getUnitStats(cardId, rank);

    battle.energy -= def.cost;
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
      hp: stats.hp,
      maxHp: stats.hp,
      atk: stats.atk,
      def: stats.def,
      healAmt: stats.healAmt,
      move: def.move,
      spd: def.spd,
      hRange: def.hRange,
      vSpan: def.vSpan,
      canHitAir: !!def.canHitAir,
      aaBonus: def.aaBonus || 0,
      pierceLine: !!def.pierceLine,
      chainCount: def.chainCount || 0,
      dropSeafOnDeath: def.dropSeafOnDeath || 0,
      skillName: def.skillName || '',
      skillType: def.skillType || 'passive',
      maxSkillCd: def.skillCd || 0,
      skillCd: 0,
      isLaneBuilding: def.type === 'lane_building',
      isStructure: def.type === 'lane_building' || def.type === 'sentry',
      bldLv: def.type === 'lane_building' ? 1 : 0,
      costPaid: def.cost,
      stunTurns: 0,
      flash: 0
    };
    battle.entities.push(ent);
    battle.maxEnergy = getMaxEnergy();
    addVfx('hellpod', row, col, row, col, '#ffe81f');
    addParticles(row, col, '#ffe81f', 10);
    addShake(3);
    addFloat(row, col, def.short, '#ffe81f');
    addLog(`Deployed ${def.name} at L${row + 1}·C${col + 1} (-${def.cost} EN)`);
    window.HF_AUDIO.deploy();
    checkSupplyPickup(ent);
    return { ok: true, entity: ent };
  }

  function upgradeLaneBuilding(uid) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const bld = battle.entities.find(e => e.uid === uid && e.hp > 0 && e.isLaneBuilding);
    if (!bld) return { ok: false, reason: 'Building not found' };
    if (bld.bldLv >= 3) return { ok: false, reason: 'Max Lv.3' };
    const cost = bld.bldLv === 1 ? 2 : 3;
    if (battle.energy < cost) return { ok: false, reason: `Need ${cost} EN` };
    battle.energy -= cost;
    bld.bldLv += 1;
    bld.maxHp = Math.min(35, bld.maxHp + 6);
    bld.hp = Math.min(bld.maxHp, bld.hp + 8);
    bld.def = Math.min(9, (bld.def || 0) + 1);
    if (bld.atk > 0) bld.atk = Math.min(18, bld.atk + 2);
    battle.maxEnergy = getMaxEnergy();
    addParticles(bld.row, bld.col, '#38e54d', 10);
    addFloat(bld.row, bld.col, `LV.${bld.bldLv}!`, '#38e54d');
    addLog(`Upgraded ${bld.name} to Lv.${bld.bldLv} (-${cost} EN)`);
    window.HF_AUDIO.upgrade();
    return { ok: true };
  }

  function demolishLaneBuilding(uid) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const idx = battle.entities.findIndex(e => e.uid === uid && e.hp > 0 && e.isLaneBuilding);
    if (idx < 0) return { ok: false, reason: 'Building not found' };
    const bld = battle.entities[idx];
    battle.energy = Math.min(MAX_STORED_ENERGY, battle.energy + 1);
    bld.hp = 0;
    battle.entities.splice(idx, 1);
    battle.inspectedUid = null;
    battle.maxEnergy = getMaxEnergy();
    addParticles(bld.row, bld.col, '#9aa7bd', 8);
    addFloat(bld.row, bld.col, '+1 EN', '#38e54d');
    addLog(`Salvaged ${bld.name} (+1 EN)`);
    window.HF_AUDIO.click();
    return { ok: true };
  }

  function upgradeBase() {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    if (battle.baseLv >= window.HF_DATA.BASE_LEVELS.length) return { ok: false, reason: 'Base Maxed' };
    const nextCfg = window.HF_DATA.BASE_LEVELS[battle.baseLv];
    if (battle.energy < nextCfg.cost) return { ok: false, reason: `Need ${nextCfg.cost} EN` };
    battle.energy -= nextCfg.cost;
    battle.baseLv += 1;
    battle.maxEnergy = getMaxEnergy();
    const prevBonus = window.HF_DATA.BASE_LEVELS[battle.baseLv - 2].hpBonus;
    const hpGain = nextCfg.hpBonus - prevBonus;
    battle.playerBaseMaxHp += hpGain;
    battle.playerBaseHp = Math.min(battle.playerBaseMaxHp, battle.playerBaseHp + hpGain);
    addParticles(Math.floor(battle.rows / 2), 0, '#ffe81f', 14);
    addFloat(Math.floor(battle.rows / 2), 0, `BASE LV.${battle.baseLv} (${battle.maxEnergy} EN/T)`, '#ffe81f');
    addLog(`Base Lv.${battle.baseLv}: ${nextCfg.name} (${nextCfg.energyPerTurn} EN/turn!)`);
    window.HF_AUDIO.upgrade();
    return { ok: true };
  }

  // In-battle unit upgrade (MK.I -> MK.II -> MK.III)
  function promoteUnitInBattle(unitId) {
    if (!battle || battle.phase !== 'player') return { ok: false, reason: 'Not your turn' };
    const def = window.HF_DATA.UNITS.find(u => u.id === unitId);
    if (!def) return { ok: false, reason: 'Select a combat unit card' };
    const curRank = battle.fieldRanks[unitId] || 1;
    if (curRank >= 3) return { ok: false, reason: 'Already Mk.III' };
    const cost = curRank === 1 ? 2 : 3;
    if (battle.energy < cost) return { ok: false, reason: `Need ${cost} EN` };
    battle.energy -= cost;
    battle.fieldRanks[unitId] = curRank + 1;
    const newStats = getUnitStats(unitId, curRank + 1);
    battle.entities.forEach(e => {
      if (e.hp > 0 && e.team === 'player' && e.defId === unitId) {
        const hpGain = Math.max(2, newStats.hp - e.maxHp);
        e.maxHp = newStats.hp;
        e.hp = Math.min(e.maxHp, e.hp + hpGain);
        e.atk = newStats.atk;
        e.def = newStats.def;
        e.healAmt = newStats.healAmt;
        addParticles(e.row, e.col, '#2de2e6', 8);
        addFloat(e.row, e.col, `MK.${curRank + 1}!`, '#2de2e6');
      }
    });
    addLog(`Promoted ${def.name} to Mk.${curRank + 1} (+3 HP, +2 ATK, +1 DEF)`);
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
    const baseDmg = 13 + (save.orbitalTechLv - 1) * 2 + (battle.baseLv - 1) * 2;
    let hits = 0;

    if (type === '500kg') {
      battle.entities.forEach(e => {
        if (e.hp > 0 && e.team === 'enemy') {
          const dr = Math.abs(e.row - targetRow);
          const dc = Math.abs(e.col - targetCol);
          if (dr <= 1 && dc <= 1) {
            const dmg = (dr === 0 && dc === 0) ? baseDmg : Math.round(baseDmg * 0.7);
            applyDamageToEntity(e, dmg, '#ff9e1b', false, 0.5);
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
          applyDamageToEntity(e, baseDmg, '#ffe81f', true);
          hits++;
        }
      });
      damageEnemyBase(Math.round(baseDmg * 0.6));
      addVfx('laser_sweep', targetRow, 0, targetRow, battle.cols - 1, '#ffe81f');
      addShake(9);
      addLog(`ORBITAL LASER swept Row L${targetRow + 1} (${hits} hit)`);
      window.HF_AUDIO.orbital();
    } else if (type === 'ems') {
      battle.entities.forEach(e => {
        if (e.hp > 0 && e.team === 'enemy') {
          if (Math.abs(e.row - targetRow) <= 1 && Math.abs(e.col - targetCol) <= 1) {
            e.stunTurns = Math.max(e.stunTurns, 2);
            applyDamageToEntity(e, 4, '#2de2e6', true);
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
    // Upgrade base to Lv.2 if Turn >= 3 and affordable
    const nextBase = window.HF_DATA.BASE_LEVELS[battle.baseLv];
    if (nextBase && battle.turn >= 3 && battle.energy >= nextBase.cost && battle.entities.some(e => e.hp > 0 && e.team === 'player')) {
      if (upgradeBase().ok) actions++;
    }
    // Score lanes by threat
    const laneOrder = [];
    for (let r = 0; r < battle.rows; r++) {
      const closestEnemy = battle.entities
        .filter(e => e.hp > 0 && e.team === 'enemy' && e.row === r)
        .reduce((m, e) => Math.min(m, e.col), battle.cols);
      const friendlies = battle.entities.filter(e => e.hp > 0 && e.team === 'player' && e.row === r).length;
      laneOrder.push({ r, score: (battle.cols - closestEnemy) * 3 - friendlies * 2 });
    }
    laneOrder.sort((a, b) => b.score - a.score);

    // Play affordable cards from hand across Cols 1-3
    let played = true;
    while (played && battle.energy > 0 && battle.hand.length > 0) {
      played = false;
      const sortedHand = battle.hand.slice().sort((a, b) => {
        const da = window.HF_DATA.getUnitById(a.cardId);
        const db = window.HF_DATA.getUnitById(b.cardId);
        return (db ? db.cost : 0) - (da ? da.cost : 0);
      });
      for (const hc of sortedHand) {
        const def = window.HF_DATA.getUnitById(hc.cardId);
        if (!def || def.cost > battle.energy) continue;
        for (const lane of laneOrder) {
          const cols = def.deployZone === 'spawn' ? [2, 1, 0] : [1, 2, 0];
          let didDeploy = false;
          for (const c of cols) {
            if (canDeployCardAt(hc.cardId, lane.r, c).ok) {
              if (deployHandCard(hc.handId, lane.r, c).ok) {
                actions++;
                played = true;
                didDeploy = true;
                break;
              }
            }
          }
          if (didDeploy) break;
        }
        if (played) break;
      }
    }
    return actions;
  }

  function spawnSupplyPod() {
    if (!battle || battle.supplyPods.length >= 2) return;
    const candidates = [];
    for (let r = 0; r < battle.rows; r++) {
      for (let c = Math.max(3, battle.midCol - 1); c <= Math.min(battle.cols - 3, battle.midCol + 1); c++) {
        if (!battle.supplyPods.some(p => p.row === r && p.col === c) && !getCombatUnitAt(r, c)) {
          candidates.push({ r, c });
        }
      }
    }
    if (!candidates.length) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    battle.supplyPods.push({ row: pick.r, col: pick.c, pulse: 0 });
    addVfx('hellpod', pick.r, pick.c, pick.r, pick.c, '#38e54d');
    addFloat(pick.r, pick.c, 'SUPPLY POD!', '#38e54d');
    addLog(`Supply Pod dropped at L${pick.r + 1}·C${pick.c + 1} (+2 EN & +2 Cards!)`);
    window.HF_AUDIO.supply();
  }

  function checkSupplyPickup(ent) {
    if (!battle || ent.team !== 'player' || ent.hp <= 0) return;
    const idx = battle.supplyPods.findIndex(p => p.row === ent.row && p.col === ent.col);
    if (idx < 0) return;
    battle.supplyPods.splice(idx, 1);
    battle.energy = Math.min(MAX_STORED_ENERGY, battle.energy + 2);
    const drawn = drawCards(2);
    battle.overclockTurns = Math.max(battle.overclockTurns, 2);
    addParticles(ent.row, ent.col, '#38e54d', 14);
    addFloat(ent.row, ent.col, `+2 EN +${drawn} CARD!`, '#38e54d');
    addLog(`${ent.name} secured Supply Pod! (+2 EN, +${drawn} Cards & +2 ATK for 2T)`);
    window.HF_AUDIO.supply();
  }

  function spawnEnemyEntity(enemyId, row, col) {
    const def = window.HF_DATA.ENEMIES[enemyId];
    if (!def || !battle) return null;
    // Overflow fallback: if target cell is occupied by a combat unit, try 1 cell forward (col - 1)
    let spawnCol = col;
    const isBlocked = (r, c) => {
      if (c < 0 || c >= battle.cols) return true;
      return battle.entities.some(e => e.hp > 0 && e.row === r && e.col === c && (!e.isStructure || def.isStructure));
    };
    if (isBlocked(row, spawnCol)) {
      if (!def.isStructure && !isBlocked(row, spawnCol - 1)) spawnCol = spawnCol - 1;
      else return null;
    }

    const sc = battle.stage.scale || 1;
    const diff = battle.diffConfig || window.HF_DATA.DIFFICULTIES.normal;
    const scaledHp = Math.min(40, Math.round(def.hp * sc * diff.enemyHpMult));
    const scaledAtk = Math.min(22, Math.round(def.atk * sc) + (diff.enemyAtkBonus || 0));
    const baseDef = def.def || 0;
    const isHeavyOrBoss = baseDef >= 2 || !!def.isBoss || def.id === battle.stage.boss;
    const scaledDef = baseDef + (isHeavyOrBoss ? (diff.heavyDefBonus || 0) : 0);
    const ent = {
      uid: nextUid++,
      team: 'enemy',
      defId: def.id,
      name: def.name,
      sprite: def.sprite,
      layer: def.layer,
      row, col: spawnCol,
      visRow: row, visCol: spawnCol,
      dropAnim: 0.4,
      recoil: 0,
      hp: scaledHp,
      maxHp: scaledHp,
      atk: scaledAtk,
      def: scaledDef,
      move: def.move,
      spd: def.spd,
      hRange: def.hRange,
      vSpan: def.vSpan,
      canHitAir: !!def.canHitAir,
      skillName: def.skillName || '',
      skillType: def.skillType || 'passive',
      maxSkillCd: def.skillCd || 0,
      skillCd: def.skillCd ? 1 : 0,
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
    const nextTurn = battle.turn + 1;
    const isSurge = (st.surgeTurns || []).includes(nextTurn);
    const diff = battle.diffConfig || window.HF_DATA.DIFFICULTIES.normal;
    const baseCount = Math.max(1, Math.round(st.spawnRate + (isSurge ? Math.max(1, Math.ceil(battle.rows * 0.6)) + (diff.surgeExtra || 0) : 0)));
    const breaches = [];
    for (let i = 0; i < baseCount; i++) {
      const pick = st.pool[Math.floor(Math.random() * st.pool.length)];
      const row = isSurge ? (i % battle.rows) : Math.floor(Math.random() * battle.rows);
      const def = window.HF_DATA.ENEMIES[pick];
      breaches.push({ row, col: battle.cols - 1, enemyId: pick, isAir: def && def.layer === 'air', isSurge });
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
        spawnEnemyEntity(pick, i % battle.rows, battle.cols - 1);
      }
      return;
    }

    const isSurge = (st.surgeTurns || []).includes(battle.turn);
    if (isSurge) {
      battle.waveBanner = { text: `⚠ WAVE SURGE — TURN ${battle.turn}!`, timer: 1.0 };
      addLog(`⚠ HUGE WAVE SURGE DETECTED ON TURN ${battle.turn}!`);
      addShake(6);
    }

    (battle.nextBreaches || []).forEach(br => {
      spawnEnemyEntity(br.enemyId, br.row, br.col);
    });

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

  function isTargetInRange(attacker, target, fromCol) {
    if (attacker.team === target.team || target.hp <= 0) return false;
    if (target.layer === 'air' && !attacker.canHitAir) return false;
    const dr = Math.abs(attacker.row - target.row);
    if (dr > attacker.vSpan) return false;
    const c = (typeof fromCol === 'number') ? fromCol : attacker.col;
    const dist = attacker.team === 'player' ? (target.col - c) : (c - target.col);
    return dist >= 0 && dist <= attacker.hRange;
  }

  function canHitEnemyBase(attacker, fromCol) {
    if (attacker.hRange <= 0) return false;
    const c = (typeof fromCol === 'number') ? fromCol : attacker.col;
    return attacker.team === 'player'
      ? (battle.cols - c) <= attacker.hRange
      : (c + 1) <= attacker.hRange;
  }

  function findBestTarget(attacker, fromCol) {
    const c = (typeof fromCol === 'number') ? fromCol : attacker.col;
    const candidates = battle.entities.filter(t => isTargetInRange(attacker, t, c));
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      const da = Math.abs(a.row - attacker.row) * 10 + Math.abs(a.col - c);
      const db = Math.abs(b.row - attacker.row) * 10 + Math.abs(b.col - c);
      return da - db;
    });
    return candidates[0];
  }

  // Flat DEF reduction: if rawDmg <= DEF => 0 damage (BLOCKED!)
  function applyDamageToEntity(target, rawDmg, color, ignoreDef, defMult) {
    const effDef = ignoreDef ? 0 : Math.round(getEffectiveDef(target) * (typeof defMult === 'number' ? defMult : 1));
    const dmg = Math.max(0, Math.round(rawDmg) - effDef);
    if (dmg <= 0) {
      addFloat(target.row, target.col, '0 BLOCK', '#9fb6d1');
      addParticles(target.row, target.col, '#9fb6d1', 3);
      return 0;
    }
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
        battle.orbitalCharge = Math.min(100, battle.orbitalCharge + 4);
      } else if (target.dropSeafOnDeath > 0) {
        let dropped = 0;
        for (const dc of [0, -1, 1]) {
          if (dropped >= target.dropSeafOnDeath) break;
          const nc = Math.max(0, Math.min(battle.cols - 1, target.col + dc));
          if (!getCombatUnitAt(target.row, nc) && countPlayerUnits() < MAX_PLAYER_UNITS) {
            const seafDef = window.HF_DATA.getUnitById('seaf');
            const st = getUnitStats('seaf', battle.fieldRanks.seaf || 1);
            battle.entities.push({
              uid: nextUid++, team: 'player', defId: 'seaf', name: seafDef.name, sprite: seafDef.sprite,
              layer: 'ground', row: target.row, col: nc, visRow: target.row, visCol: nc, dropAnim: 0.4, recoil: 0,
              hp: st.hp, maxHp: st.hp, atk: st.atk, def: st.def, move: seafDef.move, spd: seafDef.spd,
              hRange: seafDef.hRange, vSpan: seafDef.vSpan, canHitAir: false, aaBonus: 0,
              skillName: seafDef.skillName, skillType: 'passive', maxSkillCd: 0, skillCd: 0,
              stunTurns: 0, flash: 0
            });
            dropped++;
          }
        }
        if (dropped > 0) addLog(`APC deployed ${dropped} SEAF Trooper${dropped > 1 ? 's' : ''}!`);
      }
    }
    return dmg;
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
        battle.waveBanner = { text: `⚠ BOSS BREACH: ${boss.name.toUpperCase()}!`, timer: 1.0 };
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
    if (baseCfg && baseCfg.turretAtk > 0) {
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

      // Medic Stim Pack skill (when ready & injured ally exists)
      if (ent.skillType === 'heal' && ent.skillCd <= 0 && ent.team === 'player') {
        const findPatient = (c) => battle.entities.find(a =>
          a.hp > 0 && a.hp < a.maxHp && a.team === 'player' && a.uid !== ent.uid &&
          Math.abs(a.row - ent.row) <= ent.vSpan && Math.abs(a.col - (typeof c === 'number' ? c : ent.col)) <= ent.hRange
        );
        let patient = findPatient();
        if (!patient && ent.move > 0) {
          advanceEntity(ent, (testCol) => Boolean(findPatient(testCol)));
          patient = findPatient();
        }
        if (patient) {
          patient.hp = Math.min(patient.maxHp, patient.hp + ent.healAmt);
          ent.skillCd = ent.maxSkillCd;
          addVfx('heal', ent.row, ent.col, patient.row, patient.col, '#38e54d');
          addParticles(patient.row, patient.col, '#38e54d', 6);
          addFloat(patient.row, patient.col, `STIM +${ent.healAmt}`, '#38e54d');
          window.HF_AUDIO.heal();
          return true;
        }
      }

      // Universal rule: 1) If can attack now, attack & end turn (no move).
      // 2) Otherwise move step-by-step (Air can fly OVER ground units!), checking attack at every landable step.
      let target = findBestTarget(ent);
      let hitsBase = !target && canHitEnemyBase(ent);
      let moved = false;

      if (!target && !hitsBase && ent.move > 0) {
        moved = advanceEntity(ent, (testCol) => Boolean(findBestTarget(ent, testCol) || canHitEnemyBase(ent, testCol)));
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

    // Tick down unit skill cooldowns
    battle.entities.forEach(e => {
      if (e.hp > 0 && e.skillCd > 0) e.skillCd -= 1;
    });

    spawnEnemyWave(false);
    rollNextBreaches();
    if (battle.turn % 3 === 2) spawnSupplyPod();

    // Store remaining Energy + add per-turn Energy (3-5/T, max 10 stored)
    battle.maxEnergy = getMaxEnergy();
    battle.energy = Math.min(MAX_STORED_ENERGY, battle.energy + battle.maxEnergy);
    const needDraw = Math.max(0, getTurnDrawCount() - battle.hand.length);
    const drawn = drawCards(needDraw);

    const orbGain = 16 + (battle.baseLv >= 3 ? 4 : 0) + (save.orbitalTechLv - 1) * 2;
    battle.orbitalCharge = Math.min(100, battle.orbitalCharge + orbGain);
    battle.selectedHandId = null;
    battle.selectedCardId = null;
    battle.phase = 'player';
    addLog(`Turn ${battle.turn} — +${battle.maxEnergy} EN (${battle.energy}/${MAX_STORED_ENERGY} stored), drew ${drawn} card${drawn === 1 ? '' : 's'}.`);
    return false;
  }

  // Movement with Air Pass-Through:
  // - 1 combat unit per cell (Air and Ground cannot end on the same tile).
  // - Air units FLY OVER ground units (friendly or enemy ground units never block their path!).
  // - Friendly structures never block friendly units.
  function advanceEntity(ent, stopCheckFn) {
    const dir = ent.team === 'player' ? 1 : -1;
    let bestLandCol = ent.col;

    for (let s = 1; s <= ent.move; s++) {
      const nextCol = ent.col + s * dir;
      if (nextCol < 0 || nextCol >= battle.cols) break;

      const occupants = battle.entities.filter(o => o.hp > 0 && o.row === ent.row && o.col === nextCol);
      const blockingStruct = occupants.find(o => o.isStructure && !(ent.team === 'player' && o.team === 'player'));
      const airUnit = occupants.find(o => !o.isStructure && o.layer === 'air');
      const groundUnit = occupants.find(o => !o.isStructure && o.layer === 'ground');

      if (ent.layer === 'air') {
        // Air units are blocked ONLY by another Air unit (can fly OVER all ground units & structures!)
        if (airUnit) break;
        const canLand = !groundUnit && !blockingStruct;
        if (canLand) {
          bestLandCol = nextCol;
          if (stopCheckFn && stopCheckFn(nextCol)) break;
        }
        // If groundUnit is here, keep scanning further steps (fly straight over it!)
      } else {
        // Ground unit: blocked by any combat unit (ground or air) or enemy structure
        if (airUnit || groundUnit || blockingStruct) break;
        bestLandCol = nextCol;
        if (stopCheckFn && stopCheckFn(nextCol)) break;
      }
    }

    if (bestLandCol !== ent.col) {
      ent.col = bestLandCol;
      checkSupplyPickup(ent);
      window.HF_AUDIO.step();
      return true;
    }
    return false;
  }

  function computeAttackPower(attacker, target) {
    let dmg = attacker.atk;
    if (attacker.team === 'player') dmg += getLaneAtkBonusFlat(attacker.row);
    if (target && target.layer === 'air' && attacker.aaBonus > 0) {
      dmg += attacker.aaBonus;
    }
    return Math.max(1, Math.round(dmg));
  }

  function executeAttack(attacker, target) {
    const dmg = computeAttackPower(attacker, target);
    const skillReady = attacker.maxSkillCd > 0 && attacker.skillCd <= 0;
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

    if (projKind === 'sniper') { window.HF_AUDIO.sniper(); addShake(4); }
    else if (projKind === 'rocket') { window.HF_AUDIO.rocket(); addShake(5); }
    else window.HF_AUDIO.shoot();

    const ignoreDef = skillReady && attacker.skillType === 'ap';
    if (ignoreDef) {
      addFloat(attacker.row, attacker.col, 'AP SHOT!', '#2de2e6');
      attacker.skillCd = attacker.maxSkillCd;
    }

    applyDamageToEntity(target, dmg, attacker.team === 'player' ? '#ffe81f' : '#ff5252', ignoreDef);

    // Burst Fire skill (AR Diver): fires 2nd rapid shot
    if (skillReady && attacker.skillType === 'burst') {
      attacker.skillCd = attacker.maxSkillCd;
      addFloat(attacker.row, attacker.col, 'BURST ×2!', '#ffe81f');
      if (target.hp > 0) {
        addProjectile('bullet', attacker.row, attacker.col, target.row, target.col, '#ffe81f');
        applyDamageToEntity(target, dmg, '#ffe81f', false);
      }
    }

    // Pyro Napalm Jet: pierces line + true burn ignoring DEF when skill ready
    if (attacker.pierceLine) {
      battle.entities.forEach(other => {
        if (other.uid !== target.uid && other.hp > 0 && other.team !== attacker.team && other.row === attacker.row && isTargetInRange(attacker, other)) {
          applyDamageToEntity(other, Math.max(2, dmg - 1), '#ff9e1b', false);
        }
      });
    }
    if (skillReady && attacker.skillType === 'burn') {
      attacker.skillCd = attacker.maxSkillCd;
      addFloat(attacker.row, attacker.col, 'NAPALM!', '#ff9e1b');
      if (target.hp > 0) applyDamageToEntity(target, 4, '#ff9e1b', true);
    }

    // Arc Trooper / Tesla Tower: Chain + guaranteed 1T Stun when skill ready
    if (skillReady && attacker.skillType === 'arc_stun') {
      attacker.skillCd = attacker.maxSkillCd;
      addFloat(attacker.row, attacker.col, 'ARC STUN!', '#60efff');
      if (target.hp > 0) {
        target.stunTurns = Math.max(target.stunTurns, 1);
        addFloat(target.row, target.col, 'STUN!', '#2de2e6');
      }
      const chain = battle.entities.find(other =>
        other.uid !== target.uid && other.hp > 0 && other.team !== attacker.team &&
        Math.abs(other.row - target.row) <= 1 && Math.abs(other.col - target.col) <= 2
      );
      if (chain) {
        addProjectile('arc', target.row, target.col, chain.row, chain.col, '#60efff');
        applyDamageToEntity(chain, Math.max(2, Math.round(dmg * 0.75)), '#60efff', false);
        if (chain.hp > 0) {
          chain.stunTurns = Math.max(chain.stunTurns, 1);
          addFloat(chain.row, chain.col, 'STUN!', '#2de2e6');
        }
      }
    }

    // Rocket Salvo / Strafing Run splash skill
    if (skillReady && attacker.skillType === 'splash') {
      attacker.skillCd = attacker.maxSkillCd;
      addFloat(attacker.row, attacker.col, 'SALVO!', '#ff9e1b');
      const splashDmg = Math.max(4, Math.round(dmg * 0.55));
      battle.entities.forEach(other => {
        if (other.uid !== target.uid && other.hp > 0 && other.team !== attacker.team &&
            Math.abs(other.row - target.row) <= 1 && Math.abs(other.col - target.col) <= 1) {
          applyDamageToEntity(other, splashDmg, '#ff9e1b', false);
        }
      });
    }
  }

  function checkWinLose() {
    if (!battle || battle.phase === 'won' || battle.phase === 'lost') return true;
    if (battle.enemyBaseHp <= 0) {
      battle.phase = 'won';
      const diff = battle.diffConfig || window.HF_DATA.DIFFICULTIES.normal;
      const hpPct = battle.playerBaseHp / battle.playerBaseMaxHp;
      const stars = hpPct >= 0.75 ? 3 : hpPct >= 0.4 ? 2 : 1;
      if (battle.difficulty === 'helldive') {
        if (!save.stageStarsHelldive) save.stageStarsHelldive = {};
        save.stageStarsHelldive[battle.stage.id] = Math.max(save.stageStarsHelldive[battle.stage.id] || 0, stars);
      } else {
        save.stageStars[battle.stage.id] = Math.max(save.stageStars[battle.stage.id] || 0, stars);
      }
      if (battle.stage.id >= save.maxStageUnlocked && battle.stage.id < window.HF_DATA.STAGES.length) {
        save.maxStageUnlocked = battle.stage.id + 1;
      }
      const rewardReq = Math.round(battle.stage.rewardReq * diff.rewardMult);
      const rewardSamples = Math.round(battle.stage.rewardSamples * diff.rewardMult);
      save.reqSlips += rewardReq;
      save.samples += rewardSamples;
      persistSave();
      battle.result = { won: true, stars, req: rewardReq, samples: rewardSamples, difficulty: battle.difficulty };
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
      battle.result = { won: false, stars: 0, req: consolReq, samples: consolSmp, difficulty: battle.difficulty };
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
      if (getDeckSize() < MAX_DECK_SIZE) {
        save.deckCopies[unitId] = (save.deckCopies[unitId] || 0) + 1;
      }
      persistSave();
      window.HF_AUDIO.upgrade();
      return { ok: true, action: 'unlocked' };
    }
    const lv = save.unitLevels[unitId] || 1;
    if (lv >= 10) return { ok: false, reason: 'MAX LV.10' };
    const reqCost = 90 + lv * 65;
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

  function upgradePermanentTech(kind) {
    const key = kind === 'orbital' ? 'orbitalTechLv' : 'baseTechLv';
    const lv = save[key] || 1;
    if (lv >= 8) return { ok: false, reason: 'MAX' };
    const reqCost = 120 + lv * 80;
    const smpCost = 5 + lv * 4;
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
    MIN_DECK_SIZE,
    MAX_DECK_SIZE,
    MAX_STORED_ENERGY,
    getSave,
    persistSave,
    getDifficulty,
    setDifficulty,
    getDeckSize,
    getDeckCardList,
    adjustDeckCopy,
    getUnitStats,
    getMaxEnergy,
    getEffectiveDef,
    startStage,
    getBattle,
    getCombatUnitAt,
    getEntityAt,
    countPlayerUnits,
    hasLaneBuilding,
    canDeployCardAt,
    deployHandCard,
    quickDeployHandCard,
    deployCard,
    refreshHand,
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
    upgradePermanentTech,
    getAttackRangeCells
  };
})();
