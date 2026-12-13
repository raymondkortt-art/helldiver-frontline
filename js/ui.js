/* Helldiver Frontline — UI Controller & Turn Resolution Loop (v0.3.3) */
window.HF_UI = (function () {
  let deckMode = 'units';
  let resolveTimer = null;
  let lastStepAt = 0;
  let swReloading = false;
  let pendingSwReload = false;

  function $(id) { return document.getElementById(id); }

  function init() {
    const save = window.HF_ENGINE.getSave();
    window.HF_AUDIO.setMuted(!!save.muted);
    updateMuteLabel();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
        window.addEventListener('pageshow', () => reg.update().catch(() => {}));
      }).catch(() => {});

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading) return;
        if (document.body.classList.contains('in-battle')) {
          pendingSwReload = true;
        } else {
          swReloading = true;
          window.location.reload();
        }
      });
    }

    window.HF_RENDERER.init($('battle-canvas'), $('radar-canvas'), onCellTap);
    window.addEventListener('resize', () => window.HF_RENDERER.resize());

    $('btn-mute').addEventListener('click', () => {
      const s = window.HF_ENGINE.getSave();
      s.muted = !s.muted;
      window.HF_AUDIO.setMuted(s.muted);
      window.HF_ENGINE.persistSave();
      updateMuteLabel();
    });

    $('btn-help').addEventListener('click', () => { window.HF_AUDIO.click(); $('modal-help').classList.remove('hidden'); });
    const battleHelp = $('btn-battle-help');
    if (battleHelp) battleHelp.addEventListener('click', () => { window.HF_AUDIO.click(); $('modal-help').classList.remove('hidden'); });
    $('btn-help-close').addEventListener('click', () => { window.HF_AUDIO.click(); $('modal-help').classList.add('hidden'); });

    $('nav-hub').addEventListener('click', () => showScreen('hub'));
    $('nav-armory').addEventListener('click', () => showScreen('armory'));

    $('btn-pan-lhs').addEventListener('click', () => { window.HF_AUDIO.click(); window.HF_RENDERER.focusCol(0); });
    $('btn-pan-mid').addEventListener('click', () => { window.HF_AUDIO.click(); window.HF_RENDERER.focusFrontline(); });
    $('btn-pan-rhs').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      window.HF_AUDIO.click();
      if (b) window.HF_RENDERER.focusCol(b.cols - 1);
    });

    $('btn-auto').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b || b.phase !== 'player') return;
      const n = window.HF_ENGINE.autoDeployTurn();
      setHint(n > 0 ? `Auto-deployed ${n} action${n > 1 ? 's' : ''}! Press END TURN.` : 'Not enough REQ or spawn slots open.');
      refreshBattleUI();
    });

    $('btn-speed').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b) return;
      b.speedMult = b.speedMult === 1 ? 2 : b.speedMult === 2 ? 3 : 1;
      $('btn-speed').textContent = `${b.speedMult}×`;
      window.HF_AUDIO.click();
    });

    $('btn-retreat').addEventListener('click', () => {
      stopResolutionLoop();
      showScreen('hub');
    });

    $('btn-base-up').addEventListener('click', () => {
      const r = window.HF_ENGINE.upgradeBase();
      if (!r.ok) setHint(r.reason);
      refreshBattleUI();
    });

    $('btn-promote').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b) return;
      const r = window.HF_ENGINE.promoteUnitInBattle(b.selectedCardId);
      if (!r.ok) setHint(r.reason);
      refreshBattleUI();
    });

    $('btn-orbital').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b || b.phase !== 'player') return;
      if (b.orbitalCharge < 100) {
        const nextOrb = window.HF_ENGINE.cycleOrbitalType();
        setHint(`Switched Orbital to ${nextOrb.name} (${b.orbitalCharge}% charged)`);
        refreshBattleUI();
        return;
      }
      b.targetingOrbital = !b.targetingOrbital;
      setHint(b.targetingOrbital ? 'Tap ANY cell to fire Orbital Stratagem!' : 'Orbital targeting cancelled.');
      refreshBattleUI();
    });

    $('btn-end-turn').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b || b.phase !== 'player') return;
      window.HF_AUDIO.click();
      if (window.HF_ENGINE.beginEndTurn()) {
        refreshBattleUI();
        startResolutionLoop();
      }
    });

    $('btn-upgrade-bld').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b || !b.inspectedUid) return;
      const r = window.HF_ENGINE.upgradeLaneBuilding(b.inspectedUid);
      if (!r.ok) setHint(r.reason);
      refreshBattleUI();
    });

    $('btn-sell-bld').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      if (!b || !b.inspectedUid) return;
      window.HF_ENGINE.demolishLaneBuilding(b.inspectedUid);
      setHint('Building demolished (+50% REQ refunded).');
      refreshBattleUI();
    });

    $('tab-units').addEventListener('click', () => { deckMode = 'units'; renderDeck(); });
    $('tab-builds').addEventListener('click', () => { deckMode = 'builds'; renderDeck(); });

    $('btn-res-armory').addEventListener('click', () => { $('modal-result').classList.add('hidden'); showScreen('armory'); });
    $('btn-res-replay').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      $('modal-result').classList.add('hidden');
      if (b) launchStage(b.stage.id);
    });
    $('btn-res-next').addEventListener('click', () => {
      const b = window.HF_ENGINE.getBattle();
      $('modal-result').classList.add('hidden');
      if (b) launchStage(Math.min(window.HF_DATA.STAGES.length, b.stage.id + 1));
    });

    showScreen('hub');
    requestAnimationFrame(rafLoop);
  }

  function updateMuteLabel() {
    $('btn-mute').textContent = window.HF_AUDIO.isMuted() ? 'MUTE' : 'SFX';
  }

  function setHint(text) {
    $('lbl-hint').textContent = text;
  }

  function showScreen(name) {
    if (name !== 'battle' && pendingSwReload && !swReloading) {
      swReloading = true;
      window.location.reload();
      return;
    }
    document.body.classList.toggle('in-battle', name === 'battle');
    ['hub', 'armory', 'battle'].forEach(s => {
      $(`screen-${s}`).classList.toggle('active', s === name);
    });
    $('bottom-nav').classList.toggle('hidden', name === 'battle');
    $('nav-hub').classList.toggle('active', name === 'hub');
    $('nav-armory').classList.toggle('active', name === 'armory');
    updateHeader();
    if (name === 'hub') renderHub();
    if (name === 'armory') renderArmory();
    if (name === 'battle') setTimeout(() => window.HF_RENDERER.resize(), 30);
  }

  function updateHeader() {
    const s = window.HF_ENGINE.getSave();
    $('hdr-slips').textContent = s.reqSlips;
    $('hdr-samples').textContent = s.samples;
  }

  function renderHub() {
    const s = window.HF_ENGINE.getSave();
    $('hub-deck-count').textContent = `DECK: ${s.deck.length}/8`;
    const list = $('stage-list');
    list.innerHTML = '';
    window.HF_DATA.STAGES.forEach(st => {
      const locked = st.id > s.maxStageUnlocked;
      const stars = s.stageStars[st.id] || 0;
      const card = document.createElement('div');
      card.className = 'stage-card' + (locked ? ' locked' : '');
      const bgSrc = (window.HF_ASSETS && window.HF_ASSETS[st.bg]) || '';
      card.innerHTML = `
        <img class="stage-thumb" src="${bgSrc}" alt="${st.planet}" />
        <div class="stage-info">
          <div class="stage-name">STAGE ${st.id}: ${st.name}</div>
          <div class="stage-meta">${st.rows} ROW${st.rows > 1 ? 'S' : ''} × ${st.cols} CELLS • ${st.faction.toUpperCase()}</div>
          <div class="stage-desc">${st.desc}</div>
          <div class="stage-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        </div>
        <button class="px-btn primary" ${locked ? 'disabled' : ''}>${locked ? 'LOCKED' : 'DROP'}</button>
      `;
      if (!locked) card.querySelector('button').addEventListener('click', () => launchStage(st.id));
      list.appendChild(card);
    });
  }

  function renderArmory() {
    const s = window.HF_ENGINE.getSave();
    $('armory-deck-count').textContent = `${s.deck.length}/8`;
    const bCostR = 130 + s.baseTechLv * 90, bCostS = 6 + s.baseTechLv * 4;
    const oCostR = 130 + s.orbitalTechLv * 90, oCostS = 6 + s.orbitalTechLv * 4;
    $('tech-row').innerHTML = `
      <div class="tech-card">
        <div class="tech-title">BASE TECH LV.${s.baseTechLv}</div>
        <div class="tech-sub">+180 Base HP &amp; +35 Start REQ</div>
        <button id="btn-tech-base" class="px-btn primary" style="width:100%">UP (${bCostR}R ${bCostS}S)</button>
      </div>
      <div class="tech-card">
        <div class="tech-title">ORBITAL LV.${s.orbitalTechLv}</div>
        <div class="tech-sub">+50 Strike DMG &amp; Faster Charge</div>
        <button id="btn-tech-orb" class="px-btn primary" style="width:100%">UP (${oCostR}R ${oCostS}S)</button>
      </div>
    `;
    $('btn-tech-base').addEventListener('click', () => { window.HF_ENGINE.upgradePermanentTech('base'); updateHeader(); renderArmory(); });
    $('btn-tech-orb').addEventListener('click', () => { window.HF_ENGINE.upgradePermanentTech('orbital'); updateHeader(); renderArmory(); });

    const orbRow = $('orbital-row');
    orbRow.innerHTML = '';
    window.HF_DATA.ORBITALS.forEach(o => {
      const card = document.createElement('div');
      card.className = 'orb-card' + ((s.orbitalType || '500kg') === o.id ? ' active' : '');
      card.innerHTML = `<div class="orb-name">${o.name}</div><div class="orb-desc">${o.desc}</div>`;
      card.addEventListener('click', () => {
        s.orbitalType = o.id;
        window.HF_ENGINE.persistSave();
        window.HF_AUDIO.click();
        renderArmory();
      });
      orbRow.appendChild(card);
    });

    const list = $('armory-list');
    list.innerHTML = '';
    window.HF_DATA.UNITS.forEach(u => {
      const unlocked = s.unlockedUnits.includes(u.id);
      const inDeck = s.deck.includes(u.id);
      const stats = window.HF_ENGINE.getUnitStats(u.id, 1);
      const lv = stats.permLv;
      const upR = 95 + lv * 70, upS = 4 + lv * 3;
      const vTxt = u.vSpan >= 5 ? 'ALL LANES' : u.vSpan === 0 ? 'SAME LANE' : `±${u.vSpan} LANE`;
      const card = document.createElement('div');
      card.className = 'armory-card' + (inDeck ? ' in-deck' : '');
      card.innerHTML = `
        <img class="armory-img" src="${(window.HF_ASSETS && window.HF_ASSETS[u.sprite]) || ''}" alt="${u.name}" />
        <div class="armory-info">
          <div class="armory-name">${u.name} ${unlocked ? `<span style="color:#ffe81f">LV.${lv}</span>` : ''}</div>
          <div class="armory-stats">HP ${stats.hp} • ATK ${stats.atk} • RNG ${u.hRange} (${vTxt}) • SPD ${u.spd}${u.layer === 'air' ? ' • AIR' : ''}</div>
          <div class="armory-desc">${u.desc}</div>
        </div>
        <div class="armory-actions">
          <button class="px-btn primary btn-up">${unlocked ? `UP ${upR}R/${upS}S` : `UNLOCK ${u.unlockCost}R`}</button>
          ${unlocked ? `<button class="px-btn ${inDeck ? 'green' : ''} btn-eq">${inDeck ? 'IN DECK' : 'EQUIP'}</button>` : ''}
        </div>
      `;
      card.querySelector('.btn-up').addEventListener('click', () => {
        window.HF_ENGINE.unlockOrUpgradeUnit(u.id);
        updateHeader();
        renderArmory();
      });
      const eqBtn = card.querySelector('.btn-eq');
      if (eqBtn) eqBtn.addEventListener('click', () => { window.HF_ENGINE.toggleDeckUnit(u.id); renderArmory(); });
      list.appendChild(card);
    });
  }

  function launchStage(stageId) {
    stopResolutionLoop();
    window.HF_ENGINE.startStage(stageId);
    deckMode = 'units';
    showScreen('battle');
    setTimeout(() => {
      window.HF_RENDERER.resize();
      window.HF_RENDERER.resetCamera();
      refreshBattleUI();
    }, 40);
  }

  function onCellTap(row, col) {
    const b = window.HF_ENGINE.getBattle();
    if (!b || b.phase !== 'player') return;
    b.selectedRow = row;

    if (b.targetingOrbital) {
      window.HF_ENGINE.fireOrbitalStrike(row, col);
      refreshBattleUI();
      checkModal();
      return;
    }

    const hitAir = window.HF_ENGINE.getEntityAt(row, col, 'air');
    const hitGnd = window.HF_ENGINE.getEntityAt(row, col, 'ground');
    const tapped = hitAir || hitGnd;

    if (b.selectedCardId && window.HF_ENGINE.canDeployCardAt(b.selectedCardId, row, col).ok) {
      const res = window.HF_ENGINE.deployCard(b.selectedCardId, row, col);
      if (res.ok) {
        b.inspectedUid = res.entity.uid;
        refreshBattleUI();
        return;
      }
    }

    if (tapped) {
      b.inspectedUid = tapped.uid;
      const vTxt = tapped.vSpan >= 5 ? 'ALL' : `±${tapped.vSpan}`;
      setHint(`${tapped.name} (${tapped.layer.toUpperCase()}) HP ${tapped.hp}/${tapped.maxHp} • ATK ${tapped.atk} • RNG ${tapped.hRange} (${vTxt}) • SPD ${tapped.spd}`);
      refreshBattleUI();
    } else if (b.selectedCardId) {
      const check = window.HF_ENGINE.canDeployCardAt(b.selectedCardId, row, col);
      setHint(check.reason || 'Tap a glowing ground pad to deploy.');
      b.inspectedUid = null;
      refreshBattleUI();
    }
  }

  function refreshBattleUI() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return;
    $('lbl-stage').textContent = `STG ${b.stage.id} • ${b.rows}R`;
    $('lbl-turn').textContent = `T${b.turn}`;
    $('lbl-units').textContent = `${window.HF_ENGINE.countPlayerUnits()}/${window.HF_ENGINE.MAX_PLAYER_UNITS}`;
    $('btn-speed').textContent = `${b.speedMult}×`;

    const inc = window.HF_ENGINE.getTurnIncome();
    $('lbl-req').textContent = `REQ ${b.req}/${b.maxReq}`;
    $('lbl-inc').textContent = `+${inc}/T`;
    $('bar-req').style.width = `${Math.min(100, Math.round((b.req / b.maxReq) * 100))}%`;

    const nextBase = window.HF_DATA.BASE_LEVELS[b.baseLv];
    $('btn-base-up').disabled = !nextBase || b.req < nextBase.cost || b.phase !== 'player';
    $('lbl-base-cost').textContent = nextBase ? `LV${b.baseLv + 1} ${nextBase.cost}R` : 'MAX';

    const selUnit = window.HF_DATA.UNITS.find(u => u.id === b.selectedCardId);
    if (selUnit) {
      const rank = b.fieldRanks[selUnit.id] || 1;
      const pCost = Math.round(selUnit.cost * (rank === 1 ? 1.35 : 2.0));
      $('btn-promote').disabled = rank >= 3 || b.req < pCost || b.phase !== 'player';
      $('lbl-promo-cost').textContent = rank >= 3 ? 'MAX' : `MK${rank + 1} ${pCost}R`;
    } else {
      $('btn-promote').disabled = true;
      $('lbl-promo-cost').textContent = 'UNIT';
    }

    const oDef = window.HF_DATA.ORBITALS.find(o => o.id === b.orbitalType) || window.HF_DATA.ORBITALS[0];
    $('lbl-orb-name').textContent = oDef.short;
    const orbReady = b.orbitalCharge >= 100;
    $('btn-orbital').classList.toggle('ready', orbReady);
    $('lbl-orb-pct').textContent = orbReady ? (b.targetingOrbital ? 'CANCEL' : 'FIRE!') : `${b.orbitalCharge}%`;

    $('btn-end-turn').disabled = b.phase !== 'player';
    $('btn-auto').disabled = b.phase !== 'player';

    const ins = b.inspectedUid ? b.entities.find(e => e.uid === b.inspectedUid && e.hp > 0) : null;
    const upBldBtn = $('btn-upgrade-bld');
    const sellBldBtn = $('btn-sell-bld');
    if (ins && ins.isLaneBuilding && b.phase === 'player') {
      sellBldBtn.style.display = 'inline-block';
      if (ins.bldLv < 3) {
        const cost = 115 * ins.bldLv;
        upBldBtn.style.display = 'inline-block';
        upBldBtn.textContent = `UP L${ins.bldLv + 1} (${cost}R)`;
      } else {
        upBldBtn.style.display = 'none';
      }
    } else {
      upBldBtn.style.display = 'none';
      sellBldBtn.style.display = 'none';
    }

    renderLaneRail(b);
    renderDeck();
  }

  function renderLaneRail(b) {
    const rail = $('lane-rail');
    rail.innerHTML = '';
    if (b.rows <= 1) {
      rail.style.display = 'none';
      return;
    }
    rail.style.display = 'flex';
    const bounds = window.HF_RENDERER.getLaneBounds && window.HF_RENDERER.getLaneBounds();
    if (bounds) {
      rail.style.top = `${bounds.top}px`;
      rail.style.height = `${bounds.height}px`;
      rail.style.bottom = 'auto';
    }
    for (let r = 0; r < b.rows; r++) {
      const btn = document.createElement('button');
      btn.className = 'lane-pill' + (r === b.selectedRow ? ' active' : '');
      const hasThreat = b.entities.some(e => e.hp > 0 && e.team === 'enemy' && e.row === r && e.col <= 2);
      btn.textContent = hasThreat ? `L${r + 1}!` : `L${r + 1}`;
      btn.addEventListener('click', () => {
        b.selectedRow = r;
        window.HF_AUDIO.click();
        refreshBattleUI();
      });
      rail.appendChild(btn);
    }
  }

  function renderDeck() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return;
    $('tab-units').classList.toggle('active', deckMode === 'units');
    $('tab-builds').classList.toggle('active', deckMode === 'builds');
    const grid = $('deck-grid');
    grid.innerHTML = '';

    const items = deckMode === 'units'
      ? window.HF_ENGINE.getSave().deck.map(id => window.HF_DATA.getUnitById(id)).filter(Boolean)
      : window.HF_DATA.STRUCTURES;

    items.forEach(item => {
      const cd = b.cooldowns[item.id] || 0;
      const canAfford = b.req >= item.cost;
      const isReady = canAfford && cd === 0 && b.phase === 'player';
      const rank = b.fieldRanks[item.id] || 1;
      const barPct = Math.min(100, Math.round((b.req / Math.max(1, item.cost)) * 100));

      const card = document.createElement('div');
      card.className = 'unit-card'
        + (b.selectedCardId === item.id ? ' selected' : '')
        + (isReady ? ' ready' : '')
        + (!canAfford ? ' cant-afford' : '')
        + (item.layer === 'air' ? ' is-air' : '')
        + (rank > 1 ? ' is-mk' : '');

      const tag = item.layer === 'air' ? 'AIR' : item.vSpan >= 5 ? 'ALL' : item.type === 'lane_building' ? '1/L' : item.vSpan > 0 ? `±${item.vSpan}` : '1L';
      const starsHtml = deckMode === 'units' ? `<span class="card-stars">${'★'.repeat(rank)}</span>` : '';
      card.innerHTML = `
        <span class="card-tag">${tag}</span>
        <span class="card-cost">${item.cost}R</span>
        <img src="${(window.HF_ASSETS && window.HF_ASSETS[item.sprite]) || ''}" alt="${item.short}" />
        ${starsHtml}
        <div class="card-footer">
          <div class="card-name">${item.short}</div>
          <div class="card-bar"><div class="card-bar-fill" style="width:${barPct}%"></div></div>
        </div>
        ${cd > 0 ? `<div class="card-cd">${cd}T</div>` : ''}
      `;
      card.addEventListener('click', () => {
        if (b.phase !== 'player') return;
        b.targetingOrbital = false;
        if (b.selectedCardId === item.id && item.deployZone === 'spawn') {
          const res = window.HF_ENGINE.deployCard(item.id, b.selectedRow, 0);
          if (!res.ok) setHint(res.reason);
          else {
            b.inspectedUid = res.entity.uid;
            window.HF_RENDERER.focusCol(0);
          }
          refreshBattleUI();
          return;
        }
        b.selectedCardId = item.id;
        window.HF_AUDIO.click();
        setHint(`${item.name}: ${item.desc}`);
        if (item.deployZone === 'spawn') window.HF_RENDERER.focusCol(0);
        refreshBattleUI();
      });
      grid.appendChild(card);
    });
  }

  function startResolutionLoop() {
    stopResolutionLoop();
    lastStepAt = performance.now();
    resolveTimer = setInterval(() => {
      const b = window.HF_ENGINE.getBattle();
      if (!b || b.phase !== 'resolving') {
        stopResolutionLoop();
        refreshBattleUI();
        checkModal();
        return;
      }
      const stepDelay = b.speedMult === 3 ? 65 : b.speedMult === 2 ? 135 : 240;
      const now = performance.now();
      if (now - lastStepAt >= stepDelay) {
        lastStepAt = now;
        const stillGoing = window.HF_ENGINE.stepResolution();
        if (b.actingUid) {
          const act = b.entities.find(e => e.uid === b.actingUid && e.hp > 0);
          if (act) window.HF_RENDERER.focusCol(act.col);
        }
        refreshBattleUI();
        if (!stillGoing) {
          stopResolutionLoop();
          checkModal();
        }
      }
    }, 30);
  }

  function stopResolutionLoop() {
    if (resolveTimer) { clearInterval(resolveTimer); resolveTimer = null; }
  }

  function checkModal() {
    const b = window.HF_ENGINE.getBattle();
    if (!b || !b.result) return;
    updateHeader();
    $('res-title').textContent = b.result.won ? 'OPERATION CLEARED!' : 'OUTPOST OVERRUN';
    $('res-title').style.color = b.result.won ? '#ffe81f' : '#ff3b3b';
    $('res-stars').textContent = b.result.won ? ('★'.repeat(b.result.stars) + '☆'.repeat(3 - b.result.stars)) : 'FAILED';
    $('res-rewards').textContent = `+${b.result.req} Requisition Slips • +${b.result.samples} Samples`;
    $('btn-res-next').style.display = (b.result.won && b.stage.id < window.HF_DATA.STAGES.length) ? 'inline-block' : 'none';
    $('modal-result').classList.remove('hidden');
  }

  function rafLoop(ts) {
    const b = window.HF_ENGINE.getBattle();
    if (b && $('screen-battle').classList.contains('active')) {
      window.HF_RENDERER.render(ts);
    }
    requestAnimationFrame(rafLoop);
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => window.HF_UI.init());
