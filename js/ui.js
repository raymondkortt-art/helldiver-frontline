/* Helldiver Frontline — UI Controller & Turn Resolution Loop (v0.5.0 — Deck, Energy, Flat DEF, Skills) */
window.HF_UI = (function () {
  let resolveTimer = null;
  let lastStepAt = 0;
  let swReloading = false;
  let pendingSwReload = false;
  let dragState = null;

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

    $('btn-diff-normal').addEventListener('click', () => {
      window.HF_ENGINE.setDifficulty('normal');
      renderHub();
    });
    $('btn-diff-helldive').addEventListener('click', () => {
      window.HF_ENGINE.setDifficulty('helldive');
      renderHub();
    });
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
      setHint(n > 0 ? `Auto-played ${n} action${n > 1 ? 's' : ''}! Press END TURN.` : 'Not enough Energy or open deploy pads.');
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

    $('btn-refresh').addEventListener('click', () => {
      const r = window.HF_ENGINE.refreshHand();
      if (!r.ok) setHint(r.reason);
      else setHint('Hand refreshed (-1⚡)! Pick a card and tap Cols 1–3.');
      refreshBattleUI();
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
      setHint('Building salvaged (+1⚡ Energy).');
      refreshBattleUI();
    });

    const cancelBtn = $('btn-cancel-deploy');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        const b = window.HF_ENGINE.getBattle();
        if (!b) return;
        b.selectedHandId = null;
        b.selectedCardId = null;
        b.targetingOrbital = false;
        window.HF_AUDIO.click();
        setHint('Deploy cancelled. Tap any unit/building to inspect, or drag/tap a card.');
        refreshBattleUI();
      });
    }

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
    const diffId = window.HF_ENGINE.getDifficulty();
    const isHd = diffId === 'helldive';
    const diff = window.HF_DATA.DIFFICULTIES[diffId] || window.HF_DATA.DIFFICULTIES.normal;

    const btnNorm = $('btn-diff-normal');
    const btnHd = $('btn-diff-helldive');
    const lblDesc = $('lbl-diff-desc');
    if (btnNorm) btnNorm.classList.toggle('active', !isHd);
    if (btnHd) btnHd.classList.toggle('active', isHd);
    if (lblDesc) {
      lblDesc.textContent = diff.desc;
      lblDesc.classList.toggle('helldive', isHd);
    }

    $('hub-deck-count').textContent = `DECK: ${window.HF_ENGINE.getDeckSize()} CARDS`;
    const list = $('stage-list');
    list.innerHTML = '';
    window.HF_DATA.STAGES.forEach(st => {
      const locked = st.id > s.maxStageUnlocked;
      const normStars = (s.stageStars && s.stageStars[st.id]) || 0;
      const hdStars = (s.stageStarsHelldive && s.stageStarsHelldive[st.id]) || 0;
      const activeStars = isHd ? hdStars : normStars;
      const scaledBaseHp = Math.round(st.enemyBaseHp * diff.baseHpMult);
      const scaledReq = Math.round(st.rewardReq * diff.rewardMult);
      const scaledSmp = Math.round(st.rewardSamples * diff.rewardMult);
      const altBadge = !isHd && hdStars > 0
        ? `<span class="stage-alt-stars">☠ HD ${'★'.repeat(hdStars)}</span>`
        : (isHd && normStars > 0 ? `<span class="stage-alt-stars" style="color:#ffe81f;">NORM ${'★'.repeat(normStars)}</span>` : '');

      const card = document.createElement('div');
      card.className = 'stage-card' + (locked ? ' locked' : '') + (isHd ? ' helldive-mode' : '');
      const bgSrc = (window.HF_ASSETS && window.HF_ASSETS[st.bg]) || '';
      card.innerHTML = `
        <img class="stage-thumb" src="${bgSrc}" alt="${st.planet}" />
        <div class="stage-info">
          <div class="stage-name">STAGE ${st.id}: ${st.name}</div>
          <div class="stage-meta">${st.rows}R × ${st.cols}C • ${st.faction.toUpperCase()} • BASE ${scaledBaseHp} HP</div>
          <div class="stage-desc">${st.desc}</div>
          <div class="stage-rewards-row">
            <span class="stage-stars${isHd ? ' helldive' : ''}">${'★'.repeat(activeStars)}${'☆'.repeat(3 - activeStars)}</span>
            <span class="stage-rew-pill${isHd ? ' helldive' : ''}">+${scaledReq}R • +${scaledSmp}S</span>
            ${altBadge}
          </div>
        </div>
        <button class="px-btn primary" ${locked ? 'disabled' : ''}>${locked ? 'LOCKED' : (isHd ? 'HELLDIVE' : 'DROP')}</button>
      `;
      if (!locked) card.querySelector('button').addEventListener('click', () => launchStage(st.id));
      list.appendChild(card);
    });
  }

  function renderArmory() {
    const s = window.HF_ENGINE.getSave();
    const deckSize = window.HF_ENGINE.getDeckSize();
    $('armory-deck-count').textContent = `${deckSize}/${window.HF_ENGINE.MAX_DECK_SIZE}`;
    const bCostR = 120 + s.baseTechLv * 80, bCostS = 5 + s.baseTechLv * 4;
    const oCostR = 120 + s.orbitalTechLv * 80, oCostS = 5 + s.orbitalTechLv * 4;
    $('tech-row').innerHTML = `
      <div class="tech-card">
        <div class="tech-title">BASE TECH LV.${s.baseTechLv}</div>
        <div class="tech-sub">+8 Base Max HP per Lv</div>
        <button id="btn-tech-base" class="px-btn primary" style="width:100%">UP (${bCostR}R ${bCostS}S)</button>
      </div>
      <div class="tech-card">
        <div class="tech-title">ORBITAL LV.${s.orbitalTechLv}</div>
        <div class="tech-sub">+2 Strike DMG &amp; +2% Charge/T</div>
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

    // Combat Units (Unlock, Upgrade Lv.1-10, and Adjust Deck Copies 0-3)
    window.HF_DATA.UNITS.forEach(u => {
      const unlocked = s.unlockedUnits.includes(u.id);
      const copies = (s.deckCopies && s.deckCopies[u.id]) || 0;
      const stats = window.HF_ENGINE.getUnitStats(u.id, 1);
      const lv = stats.permLv;
      const upR = 90 + lv * 65, upS = 4 + lv * 3;
      const vTxt = u.vSpan === 0 ? '1L' : `±${u.vSpan}L`;
      const card = document.createElement('div');
      card.className = 'armory-card' + (copies > 0 ? ' in-deck' : '');
      card.innerHTML = `
        <img class="armory-img" src="${(window.HF_ASSETS && window.HF_ASSETS[u.sprite]) || ''}" alt="${u.name}" />
        <div class="armory-info">
          <div class="armory-name">${u.name} <span style="color:#ffe81f">${u.cost}⚡</span> ${unlocked ? `<span style="color:#2de2e6">LV.${lv}</span>` : ''}</div>
          <div class="armory-stats">HP ${stats.hp} • ATK ${stats.atk} • DEF ${stats.def} • MV ${u.move} • RNG ${u.hRange}(${vTxt})${u.layer === 'air' ? ' • AIR' : ''}</div>
          <div class="armory-desc"><strong>${u.skillName}:</strong> ${u.skillDesc}</div>
        </div>
        <div class="armory-actions">
          <button class="px-btn primary btn-up">${unlocked ? `UP ${upR}R/${upS}S` : `UNLOCK ${u.unlockCost}R`}</button>
          ${unlocked ? `
            <div style="display:flex;align-items:center;gap:4px;justify-content:center;margin-top:4px;">
              <button class="px-btn btn-dec" style="padding:3px 7px;">−</button>
              <span style="font-size:11px;font-weight:900;color:#ffe81f;min-width:22px;text-align:center;">×${copies}</span>
              <button class="px-btn green btn-inc" style="padding:3px 7px;">+</button>
            </div>` : ''}
        </div>
      `;
      card.querySelector('.btn-up').addEventListener('click', () => {
        window.HF_ENGINE.unlockOrUpgradeUnit(u.id);
        updateHeader();
        renderArmory();
      });
      const decBtn = card.querySelector('.btn-dec');
      const incBtn = card.querySelector('.btn-inc');
      if (decBtn) decBtn.addEventListener('click', () => { window.HF_ENGINE.adjustDeckCopy(u.id, -1); renderArmory(); });
      if (incBtn) incBtn.addEventListener('click', () => { window.HF_ENGINE.adjustDeckCopy(u.id, 1); renderArmory(); });
      list.appendChild(card);
    });

    // Structures & Sentries (Always unlocked, adjustable Deck Copies 0-3)
    window.HF_DATA.STRUCTURES.forEach(st => {
      const copies = (s.deckCopies && s.deckCopies[st.id]) || 0;
      const card = document.createElement('div');
      card.className = 'armory-card' + (copies > 0 ? ' in-deck' : '');
      card.innerHTML = `
        <img class="armory-img" src="${(window.HF_ASSETS && window.HF_ASSETS[st.sprite]) || ''}" alt="${st.name}" />
        <div class="armory-info">
          <div class="armory-name">${st.name} <span style="color:#ffe81f">${st.cost}⚡</span> <span style="color:#93c5fd">STRUCT</span></div>
          <div class="armory-stats">HP ${st.hp} • ATK ${st.atk} • DEF ${st.def} • RNG ${st.hRange}</div>
          <div class="armory-desc"><strong>${st.skillName}:</strong> ${st.skillDesc}</div>
        </div>
        <div class="armory-actions">
          <div style="display:flex;align-items:center;gap:4px;justify-content:center;">
            <button class="px-btn btn-dec" style="padding:3px 7px;">−</button>
            <span style="font-size:11px;font-weight:900;color:#ffe81f;min-width:22px;text-align:center;">×${copies}</span>
            <button class="px-btn green btn-inc" style="padding:3px 7px;">+</button>
          </div>
        </div>
      `;
      card.querySelector('.btn-dec').addEventListener('click', () => { window.HF_ENGINE.adjustDeckCopy(st.id, -1); renderArmory(); });
      card.querySelector('.btn-inc').addEventListener('click', () => { window.HF_ENGINE.adjustDeckCopy(st.id, 1); renderArmory(); });
      list.appendChild(card);
    });
  }

  function launchStage(stageId) {
    stopResolutionLoop();
    window.HF_ENGINE.startStage(stageId);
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

    const tapped = window.HF_ENGINE.getEntityAt(row, col);

    if (b.selectedHandId && b.selectedCardId) {
      const check = window.HF_ENGINE.canDeployCardAt(b.selectedCardId, row, col);
      if (check.ok) {
        const res = window.HF_ENGINE.deployHandCard(b.selectedHandId, row, col);
        if (res.ok) {
          b.inspectedUid = res.entity.uid;
          setHint(`Deployed ${res.entity.name}! Tap any unit/building to inspect.`);
          refreshBattleUI();
          return;
        }
      } else {
        // Tapping an invalid tile while in deploy mode cancels deploy cleanly (or inspects if enemy/ally there)
        b.selectedHandId = null;
        b.selectedCardId = null;
        if (!tapped) {
          setHint(`${check.reason} — Deploy mode cleared.`);
          b.inspectedUid = null;
          refreshBattleUI();
          return;
        }
      }
    }

    if (tapped) {
      b.inspectedUid = tapped.uid;
      const effDef = window.HF_ENGINE.getEffectiveDef(tapped);
      const cdTxt = tapped.maxSkillCd > 0 ? (tapped.skillCd <= 0 ? ` • ${tapped.skillName} READY!` : ` • ${tapped.skillName} CD ${tapped.skillCd}T`) : (tapped.skillName ? ` • ${tapped.skillName}` : '');
      setHint(`${tapped.name} (${tapped.layer.toUpperCase()}) HP ${tapped.hp}/${tapped.maxHp} • ATK ${tapped.atk} • DEF ${effDef} • MV ${tapped.move}${cdTxt}`);
      refreshBattleUI();
    } else {
      b.inspectedUid = null;
      setHint('Drag a card onto the field, tap a card to deploy, or tap a unit/building to inspect.');
      refreshBattleUI();
    }
  }

  function refreshBattleUI() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return;
    $('lbl-stage').textContent = `STG ${b.stage.id} • ${b.rows}R`;
    const lblDiff = $('lbl-diff');
    if (lblDiff) lblDiff.classList.toggle('hidden', b.difficulty !== 'helldive');
    $('lbl-turn').textContent = `T${b.turn}`;
    $('lbl-units').textContent = `${window.HF_ENGINE.countPlayerUnits()}/${window.HF_ENGINE.MAX_PLAYER_UNITS}`;
    $('btn-speed').textContent = `${b.speedMult}×`;

    const enCap = window.HF_ENGINE.MAX_STORED_ENERGY || 10;
    $('lbl-energy').textContent = `⚡ ${b.energy}/${enCap} (+${b.maxEnergy}/T)`;
    $('lbl-piles').textContent = `DECK ${b.drawPile.length} • DISC ${b.discardPile.length}`;
    $('bar-energy').style.width = `${Math.min(100, Math.round((b.energy / enCap) * 100))}%`;
    $('btn-refresh').disabled = b.energy < 1 || b.phase !== 'player';

    const nextBase = window.HF_DATA.BASE_LEVELS[b.baseLv];
    $('btn-base-up').disabled = !nextBase || b.energy < nextBase.cost || b.phase !== 'player';
    $('lbl-base-cost').textContent = nextBase ? `LV${b.baseLv + 1} ${nextBase.cost}⚡` : 'MAX';

    const selUnit = window.HF_DATA.UNITS.find(u => u.id === b.selectedCardId);
    if (selUnit) {
      const rank = b.fieldRanks[selUnit.id] || 1;
      const pCost = rank === 1 ? 2 : 3;
      $('btn-promote').disabled = rank >= 3 || b.energy < pCost || b.phase !== 'player';
      $('lbl-promo-cost').textContent = rank >= 3 ? 'MAX' : `MK${rank + 1} ${pCost}⚡`;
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

    const cancelBtn = $('btn-cancel-deploy');
    if (cancelBtn) {
      cancelBtn.style.display = (b.phase === 'player' && (b.selectedHandId || b.targetingOrbital)) ? 'inline-block' : 'none';
    }
    const ins = b.inspectedUid ? b.entities.find(e => e.uid === b.inspectedUid && e.hp > 0) : null;
    const upBldBtn = $('btn-upgrade-bld');
    const sellBldBtn = $('btn-sell-bld');
    if (ins && ins.isLaneBuilding && b.phase === 'player') {
      sellBldBtn.style.display = 'inline-block';
      if (ins.bldLv < 3) {
        const cost = ins.bldLv === 1 ? 2 : 3;
        upBldBtn.style.display = 'inline-block';
        upBldBtn.textContent = `UP L${ins.bldLv + 1} (${cost}⚡)`;
      } else {
        upBldBtn.style.display = 'none';
      }
    } else {
      upBldBtn.style.display = 'none';
      sellBldBtn.style.display = 'none';
    }

    renderLaneRail(b);
    renderHand();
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

  function endCardDrag(commit, clientX, clientY) {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    const ghost = $('drag-ghost');
    if (ghost) ghost.classList.add('hidden');
    window.HF_RENDERER.setDragPreview(null);
    if (ds.cardEl) ds.cardEl.classList.remove('dragging-src');

    if (commit && ds.active) {
      const b = window.HF_ENGINE.getBattle();
      const cell = window.HF_RENDERER.screenToCell(clientX, clientY);
      if (b && cell && window.HF_ENGINE.canDeployCardAt(ds.cardId, cell.row, cell.col).ok) {
        const res = window.HF_ENGINE.deployHandCard(ds.handId, cell.row, cell.col);
        if (res.ok) {
          b.selectedRow = cell.row;
          b.inspectedUid = res.entity.uid;
          setHint(`Dropped ${res.entity.name} at L${cell.row + 1}·C${cell.col + 1}!`);
        }
      } else if (cell) {
        const check = window.HF_ENGINE.canDeployCardAt(ds.cardId, cell.row, cell.col);
        setHint(check.reason || 'Drop cancelled.');
      }
      refreshBattleUI();
    }
  }

  function renderHand() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return;
    const grid = $('deck-grid');
    grid.innerHTML = '';

    if (!b.hand.length) {
      const empty = document.createElement('div');
      empty.style.cssText = 'color:#9aa7bd;font-size:11px;font-weight:800;padding:18px 12px;width:100%;text-align:center;';
      empty.textContent = 'HAND EMPTY — TAP REFRESH (1⚡) OR END TURN';
      grid.appendChild(empty);
      return;
    }

    b.hand.forEach(hc => {
      const item = window.HF_DATA.getUnitById(hc.cardId);
      if (!item) return;
      const canAfford = b.energy >= item.cost;
      const isReady = canAfford && b.phase === 'player';
      const isBld = item.type === 'lane_building' || item.type === 'sentry';
      const isUnit = !isBld;
      const rank = b.fieldRanks[item.id] || 1;
      const barPct = Math.min(100, Math.round((b.energy / Math.max(1, item.cost)) * 100));

      const card = document.createElement('div');
      card.className = 'unit-card'
        + (b.selectedHandId === hc.handId ? ' selected' : '')
        + (isReady ? ' ready' : '')
        + (!canAfford ? ' cant-afford' : '')
        + (item.layer === 'air' ? ' is-air' : '')
        + (isBld ? ' is-bld' : '')
        + (rank > 1 ? ' is-mk' : '');

      const tag = isBld
        ? (item.type === 'lane_building' ? 'BLD' : 'SEN')
        : (item.layer === 'air' ? `AIR·M${item.move}` : `M${item.move}·D${item.def}`);
      const starsHtml = isUnit ? `<span class="card-stars">${'★'.repeat(rank)}</span>` : '';
      card.innerHTML = `
        <span class="card-tag">${tag}</span>
        <span class="card-cost">${item.cost}⚡</span>
        <img src="${(window.HF_ASSETS && window.HF_ASSETS[item.sprite]) || ''}" alt="${item.short}" draggable="false" />
        ${starsHtml}
        <div class="card-footer">
          <div class="card-name">${item.short}</div>
          <div class="card-bar"><div class="card-bar-fill" style="width:${barPct}%"></div></div>
        </div>
      `;

      // Unified Pointer Handler: Drag-and-Drop onto Battlefield OR Tap-to-Select / Tap-Again-to-Quick-Deploy
      card.addEventListener('pointerdown', (e) => {
        if (b.phase !== 'player') return;
        dragState = {
          handId: hc.handId,
          cardId: item.id,
          item,
          cardEl: card,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          active: false,
          canAfford
        };
      });

      card.addEventListener('pointermove', (e) => {
        if (!dragState || dragState.pointerId !== e.pointerId) return;
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;

        // Detach into Drag & Drop when dragging upward (>12px) or onto the battlefield
        if (!dragState.active && dragState.canAfford && (dy < -12 || (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx)))) {
          dragState.active = true;
          card.setPointerCapture(e.pointerId);
          card.classList.add('dragging-src');
          b.targetingOrbital = false;
          b.selectedHandId = hc.handId;
          b.selectedCardId = item.id;
          window.HF_RENDERER.focusCol(0);
          const ghost = $('drag-ghost');
          if (ghost) {
            ghost.className = 'drag-ghost' + (isBld ? ' is-bld' : item.layer === 'air' ? ' is-air' : '');
            ghost.innerHTML = `<img src="${(window.HF_ASSETS && window.HF_ASSETS[item.sprite]) || ''}" /><span>${item.short}</span>`;
            ghost.classList.remove('hidden');
          }
          setHint(`Drag ${item.name} onto any glowing + pad & release to deploy!`);
        }

        if (dragState.active) {
          e.preventDefault();
          const ghost = $('drag-ghost');
          if (ghost) {
            ghost.style.left = `${e.clientX}px`;
            ghost.style.top = `${e.clientY}px`;
          }
          const cell = window.HF_RENDERER.screenToCell(e.clientX, e.clientY);
          if (cell) {
            const ok = window.HF_ENGINE.canDeployCardAt(item.id, cell.row, cell.col).ok;
            window.HF_RENDERER.setDragPreview({ cardId: item.id, row: cell.row, col: cell.col, ok });
            if (ghost) ghost.classList.toggle('invalid', !ok);
          } else {
            window.HF_RENDERER.setDragPreview(null);
            if (ghost) ghost.classList.remove('invalid');
          }
        }
      });

      card.addEventListener('pointerup', (e) => {
        if (!dragState || dragState.pointerId !== e.pointerId) return;
        if (dragState.active) {
          endCardDrag(true, e.clientX, e.clientY);
          return;
        }
        const dx = Math.abs(e.clientX - dragState.startX);
        const dy = Math.abs(e.clientY - dragState.startY);
        dragState = null;
        if (dx > 12 || dy > 12) return; // was a horizontal dock scroll

        // Tap behavior: Tap once to select & highlight '+' pads; Tap again to Quick-Deploy!
        b.targetingOrbital = false;
        if (b.selectedHandId === hc.handId) {
          const res = window.HF_ENGINE.quickDeployHandCard(hc.handId);
          if (res.ok) {
            b.inspectedUid = res.entity.uid;
            window.HF_RENDERER.focusCol(res.entity.col);
            setHint(`Quick-deployed ${res.entity.name} at L${res.entity.row + 1}·C${res.entity.col + 1}!`);
          } else {
            setHint(res.reason);
          }
          refreshBattleUI();
          return;
        }

        b.selectedHandId = hc.handId;
        b.selectedCardId = item.id;
        window.HF_AUDIO.click();
        const stats = window.HF_ENGINE.getUnitStats(item.id, rank);
        const zoneTxt = isBld ? 'Cols 1–Mid' : 'Cols 1–3';
        setHint(`${item.name} (${item.cost}⚡) HP ${stats.hp}·ATK ${stats.atk}·DEF ${stats.def} — Tap a glowing + pad (${zoneTxt}) or tap card again to quick-deploy!`);
        window.HF_RENDERER.focusCol(0);
        refreshBattleUI();
      });

      card.addEventListener('pointercancel', () => {
        if (dragState && dragState.cardEl === card) endCardDrag(false, 0, 0);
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
    const resDiff = $('res-diff');
    if (resDiff) {
      const isHd = b.result.difficulty === 'helldive';
      resDiff.textContent = isHd ? '☠ HELLDIVE • +50% REWARDS' : 'NORMAL DIFFICULTY';
      resDiff.classList.toggle('helldive', isHd);
    }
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
