/* Helldiver Frontline — PvZ Blended Planetary Terrain & Animated Grid Renderer (v0.2.2) */
window.HF_RENDERER = (function () {
  const BASE_W = 92;
  const CELL_W = 68;
  const SKY_RATIO = 0.26;

  // Planet-matched PvZ-style integrated terrain palettes
  const BIOMES = {
    bg_crimsica: {
      tileA: '#6b362b', tileB: '#5e2e24',
      altA: '#613026', altB: '#552920',
      ridge: '#452019', ridgeHi: '#854434',
      tuft: '#9c4c38', pebble: '#4a231c',
      horizonFade: '#5e2e24', glowCrack: null
    },
    bg_malevelon: {
      tileA: '#233c36', tileB: '#1d332e',
      altA: '#1f3630', altB: '#192c27',
      ridge: '#12211e', ridgeHi: '#32594d',
      tuft: '#3b6e5c', pebble: '#162622',
      horizonFade: '#1e342f', glowCrack: null
    },
    bg_hellmire: {
      tileA: '#3f2b25', tileB: '#35231e',
      altA: '#392620', altB: '#2e1e19',
      ridge: '#231613', ridgeHi: '#6b3826',
      tuft: '#753824', pebble: '#261814',
      horizonFade: '#38251f', glowCrack: 'rgba(255,112,42,0.42)'
    },
    bg_vernen: {
      tileA: '#3e4652', tileB: '#353c47',
      altA: '#39404b', altB: '#303640',
      ridge: '#242933', ridgeHi: '#5a6678',
      tuft: '#616e80', pebble: '#292f3a',
      horizonFade: '#363d48', glowCrack: null
    },
    bg_superearth: {
      tileA: '#394c3e', tileB: '#304135',
      altA: '#344639', altB: '#2b3b30',
      ridge: '#223026', ridgeHi: '#526e58',
      tuft: '#547359', pebble: '#263329',
      horizonFade: '#314236', glowCrack: null
    }
  };

  const imgCache = {};
  let mainCanvas = null, mainCtx = null;
  let radarCanvas = null, radarCtx = null;
  let camX = 0, targetCamX = 0, velX = 0;
  let maxCamX = 0, worldW = 800;
  let viewW = 420, viewH = 360;
  let isDragging = false, dragStartX = 0, dragStartCam = 0, dragDist = 0;
  let onCellTapCb = null;

  function preloadAssets() {
    const map = window.HF_ASSETS || {};
    Object.keys(map).forEach(k => {
      const img = new Image();
      img.src = map[k];
      imgCache[k] = img;
    });
  }

  function getImg(key) {
    const im = imgCache[key];
    return (im && im.complete && im.naturalWidth > 0) ? im : null;
  }

  function init(canvasEl, radarEl, onCellTap) {
    preloadAssets();
    mainCanvas = canvasEl;
    mainCtx = canvasEl.getContext('2d');
    radarCanvas = radarEl;
    radarCtx = radarEl.getContext('2d');
    onCellTapCb = onCellTap;
    bindPointerEvents();
    resize();
  }

  function resize() {
    if (!mainCanvas || !mainCanvas.parentElement) return;
    const rect = mainCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(300, Math.round(rect.width));
    viewH = Math.max(250, Math.round(rect.height));
    mainCanvas.width = viewW * dpr;
    mainCanvas.height = viewH * dpr;
    mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (radarCanvas && radarCanvas.parentElement) {
      const rRect = radarCanvas.parentElement.getBoundingClientRect();
      radarCanvas.width = Math.max(160, Math.round(rRect.width)) * dpr;
      radarCanvas.height = 22 * dpr;
      radarCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    recalcWorldBounds();
  }

  function recalcWorldBounds() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return;
    worldW = BASE_W * 2 + b.cols * CELL_W;
    maxCamX = Math.max(0, worldW - viewW);
    camX = Math.max(0, Math.min(maxCamX, camX));
    targetCamX = Math.max(0, Math.min(maxCamX, targetCamX));
  }

  function resetCamera() {
    recalcWorldBounds();
    camX = 0; targetCamX = 0; velX = 0;
  }

  function focusCol(col) {
    recalcWorldBounds();
    const cx = BASE_W + (col + 0.5) * CELL_W;
    targetCamX = Math.max(0, Math.min(maxCamX, cx - viewW * 0.5));
  }

  function focusFrontline() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return;
    const players = b.entities.filter(e => e.hp > 0 && e.team === 'player');
    if (!players.length) { focusCol(b.midCol - 1); return; }
    const front = players.reduce((m, e) => Math.max(m, e.col), 0);
    focusCol(Math.min(b.cols - 2, front + 1));
  }

  const MAX_ROW_H = 84;

  function getGridMetrics(b) {
    const skyH = Math.round(viewH * SKY_RATIO);
    const bottomPad = 36; // space for floating inspector pill
    const availH = Math.max(110, viewH - skyH - bottomPad);
    const rowH = Math.min(MAX_ROW_H, availH / b.rows);
    const gridH = rowH * b.rows;
    const gridTop = skyH + Math.round((availH - gridH) * 0.5);
    return { skyH, gridTop, gridH, rowH, availH, bottomPad };
  }

  function getLaneBounds() {
    const b = window.HF_ENGINE.getBattle();
    if (!b) return null;
    const { gridTop, gridH } = getGridMetrics(b);
    return { top: gridTop, height: gridH };
  }

  function cellCenter(b, row, col) {
    const { gridTop, rowH } = getGridMetrics(b);
    return {
      x: BASE_W + (col + 0.5) * CELL_W,
      y: gridTop + (row + 0.5) * rowH,
      rowH
    };
  }

  function bindPointerEvents() {
    if (!mainCanvas) return;
    mainCanvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartCam = camX;
      dragDist = 0;
      velX = 0;
      mainCanvas.setPointerCapture(e.pointerId);
    });
    mainCanvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      dragDist = Math.max(dragDist, Math.abs(dx));
      const next = Math.max(0, Math.min(maxCamX, dragStartCam - dx));
      velX = next - camX;
      camX = next;
      targetCamX = next;
    });
    mainCanvas.addEventListener('pointerup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (dragDist < 10) {
        handleCanvasTap(e);
      } else {
        targetCamX = Math.max(0, Math.min(maxCamX, camX + velX * 6));
      }
    });
    mainCanvas.addEventListener('pointercancel', () => { isDragging = false; });

    if (radarCanvas) {
      const scrubRadar = (e) => {
        const rect = radarCanvas.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        targetCamX = Math.max(0, Math.min(maxCamX, frac * worldW - viewW * 0.5));
        camX = targetCamX;
      };
      let radarDrag = false;
      radarCanvas.addEventListener('pointerdown', (e) => {
        radarDrag = true;
        scrubRadar(e);
        radarCanvas.setPointerCapture(e.pointerId);
      });
      radarCanvas.addEventListener('pointermove', (e) => { if (radarDrag) scrubRadar(e); });
      radarCanvas.addEventListener('pointerup', () => { radarDrag = false; });
    }
  }

  function handleCanvasTap(e) {
    const b = window.HF_ENGINE.getBattle();
    if (!b || !onCellTapCb) return;
    const rect = mainCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left + camX;
    const y = e.clientY - rect.top;
    const { gridTop, gridH, rowH } = getGridMetrics(b);
    if (y < gridTop || y > gridTop + gridH) return;
    const row = Math.floor((y - gridTop) / rowH);
    const col = Math.floor((x - BASE_W) / CELL_W);
    if (row >= 0 && row < b.rows && col >= 0 && col < b.cols) {
      onCellTapCb(row, col);
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function render(ts) {
    const b = window.HF_ENGINE.getBattle();
    if (!b || !mainCtx) return;

    recalcWorldBounds();
    if (!isDragging) {
      camX += (targetCamX - camX) * 0.16;
    }

    const ctx = mainCtx;
    const { skyH, gridTop, gridH, rowH } = getGridMetrics(b);
    const biome = BIOMES[b.stage.bg] || BIOMES.bg_crimsica;
    ctx.clearRect(0, 0, viewW, viewH);

    // Screen Shake offset
    let sx = 0, sy = 0;
    if (b.shake > 0.2) {
      sx = (Math.random() - 0.5) * b.shake * 1.4;
      sy = (Math.random() - 0.5) * b.shake * 1.4;
      b.shake *= 0.84;
    } else {
      b.shake = 0;
    }

    ctx.save();
    ctx.translate(sx, sy);

    // =========================================================================
    // 1. PvZ-STYLE INTEGRATED SKY & HORIZON BACKDROP (Parallax sky -> terrain)
    // =========================================================================
    const bgImg = getImg(b.stage.bg);
    const horizonH = skyH + 34;
    if (bgImg) {
      const scale = Math.max((viewW + maxCamX * 0.32) / bgImg.width, (horizonH + 24) / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, -camX * 0.28, 0, dw, dh);
      // Soft atmospheric mist blending sky horizon seamlessly into Row 1 ground
      const skyBlend = ctx.createLinearGradient(0, skyH - 28, 0, skyH + 24);
      skyBlend.addColorStop(0, 'rgba(0,0,0,0)');
      skyBlend.addColorStop(0.65, biome.horizonFade + 'cc');
      skyBlend.addColorStop(1, biome.horizonFade);
      ctx.fillStyle = skyBlend;
      ctx.fillRect(0, skyH - 28, viewW, 56);
    } else {
      ctx.fillStyle = '#151921';
      ctx.fillRect(0, 0, viewW, horizonH);
    }

    // Fill lower ground skirt below Row N so no dark gap ever appears
    ctx.fillStyle = biome.ridge;
    ctx.fillRect(0, skyH, viewW, viewH - skyH);

    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // Organic Horizon Ridge / Berm Edge (PvZ hedge/berm feel along y = skyH)
    ctx.fillStyle = biome.ridge;
    ctx.beginPath();
    ctx.moveTo(0, skyH + 8);
    for (let x = 0; x <= worldW; x += 28) {
      const hOff = Math.sin(x * 0.032) * 5 + Math.cos(x * 0.085) * 3;
      ctx.lineTo(x, skyH - 5 + hOff);
    }
    ctx.lineTo(worldW, skyH + 10);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit ridge highlight along top of Row 1
    ctx.strokeStyle = biome.ridgeHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= worldW; x += 28) {
      const hOff = Math.sin(x * 0.032) * 5 + Math.cos(x * 0.085) * 3;
      if (x === 0) ctx.moveTo(x, skyH - 4 + hOff);
      else ctx.lineTo(x, skyH - 4 + hOff);
    }
    ctx.stroke();

    // =========================================================================
    // 2. PvZ-STYLE INTEGRATED CHECKERBOARD TERRAIN LANES (No Harsh Gridlines!)
    // =========================================================================
    const selDef = b.selectedCardId ? window.HF_DATA.getUnitById(b.selectedCardId) : null;
    const pulse = 0.55 + 0.35 * Math.sin((ts || 0) * 0.006);

    // Natural non-playable planetary ground framing above/below active lanes (PvZ 1-lane style)
    if (gridTop > skyH + 2) {
      ctx.fillStyle = biome.ridge;
      ctx.fillRect(0, skyH, worldW, gridTop - skyH);
      ctx.fillStyle = biome.pebble;
      for (let rx = 30; rx < worldW; rx += 76) {
        ctx.beginPath();
        ctx.ellipse(rx, skyH + (gridTop - skyH) * 0.52, 11, 5, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle curb along top edge of Row 1
      ctx.fillStyle = biome.ridgeHi;
      ctx.fillRect(BASE_W, gridTop - 2, b.cols * CELL_W, 2);
    }

    for (let r = 0; r < b.rows; r++) {
      const ry = gridTop + r * rowH;

      for (let c = 0; c < b.cols; c++) {
        const cx = BASE_W + c * CELL_W;
        const isEvenRow = r % 2 === 0;
        const isEvenCol = c % 2 === 0;

        // PvZ alternating turf / earth tone per cell
        ctx.fillStyle = isEvenRow
          ? (isEvenCol ? biome.tileA : biome.tileB)
          : (isEvenCol ? biome.altA : biome.altB);
        ctx.fillRect(cx, ry, CELL_W + 0.5, rowH + 0.5);

        // Deterministic organic ground details (pebbles, tufts, volcanic cracks)
        const h = (r * 37 + c * 19) % 11;
        if (h === 1 || h === 6) {
          ctx.fillStyle = biome.pebble;
          ctx.beginPath();
          ctx.ellipse(cx + 18 + (h * 4), ry + rowH * 0.68, 5, 2.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (h === 3 || h === 8) {
          ctx.fillStyle = biome.tuft;
          ctx.fillRect(cx + 12 + (h * 3), ry + rowH * 0.22, 3, 5);
          ctx.fillRect(cx + 16 + (h * 3), ry + rowH * 0.24, 2, 4);
        } else if (h === 5 && biome.glowCrack) {
          ctx.strokeStyle = biome.glowCrack;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + 14, ry + rowH * 0.4);
          ctx.lineTo(cx + 28, ry + rowH * 0.52);
          ctx.lineTo(cx + 42, ry + rowH * 0.45);
          ctx.stroke();
        }

        // Ground-Painted Deployable Cell Pad (Soft glowing rounded pad + L-corners)
        if (b.phase === 'player' && !b.targetingOrbital && selDef) {
          if (window.HF_ENGINE.canDeployCardAt(selDef.id, r, c).ok) {
            const isAir = selDef.layer === 'air';
            const padX = cx + 5, padY = ry + 5, padW = CELL_W - 10, padH = rowH - 10;
            roundRectPath(ctx, padX, padY, padW, padH, 8);
            ctx.fillStyle = isAir ? `rgba(45,226,230,${0.14 + pulse * 0.12})` : `rgba(255,232,31,${0.14 + pulse * 0.12})`;
            ctx.fill();
            ctx.strokeStyle = isAir ? `rgba(45,226,230,${0.65 + pulse * 0.25})` : `rgba(255,232,31,${0.65 + pulse * 0.25})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }
      }

      // Soft sunlit active-row sheen
      if (r === b.selectedRow) {
        ctx.fillStyle = 'rgba(255,232,31,0.08)';
        ctx.fillRect(BASE_W, ry, b.cols * CELL_W, rowH);
      }

      // Subtle organic lane edge shadow (PvZ mowed-row edge, zero harsh white line)
      if (r > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(BASE_W, ry, b.cols * CELL_W, 1.5);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(BASE_W, ry + 1.5, b.cols * CELL_W, 1);
      }
    }

    // Soft bottom skirt edge below last row (natural planetary foreground)
    const bottomEdgeY = gridTop + gridH;
    const skirtGrad = ctx.createLinearGradient(0, bottomEdgeY, 0, viewH);
    skirtGrad.addColorStop(0, biome.ridge);
    skirtGrad.addColorStop(1, '#0d1016');
    ctx.fillStyle = skirtGrad;
    ctx.fillRect(0, bottomEdgeY, worldW, viewH - bottomEdgeY);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(BASE_W, bottomEdgeY, b.cols * CELL_W, 3);
    if (viewH - bottomEdgeY > 44) {
      ctx.fillStyle = biome.pebble;
      for (let rx = 56; rx < worldW; rx += 88) {
        ctx.beginPath();
        ctx.ellipse(rx, bottomEdgeY + 22, 12, 5, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // =========================================================================
    // 3. GROUNDED OUTPOST PADS (LHS Super Earth Concrete + RHS Hive/Bot Tarmac)
    // =========================================================================
    const padH = Math.max(gridH, 96);
    const padTop = Math.max(skyH, Math.round(gridTop + (gridH - padH) * 0.5));

    // LHS Concrete Outpost Pad
    const lhsGrad = ctx.createLinearGradient(0, padTop, BASE_W, padTop);
    lhsGrad.addColorStop(0, '#2a313d');
    lhsGrad.addColorStop(0.85, '#3b4454');
    lhsGrad.addColorStop(1, '#262d38');
    ctx.fillStyle = lhsGrad;
    ctx.fillRect(0, padTop, BASE_W, padH);
    ctx.fillStyle = 'rgba(255,232,31,0.55)';
    for (let hy = padTop + 4; hy < padTop + padH - 4; hy += 14) {
      ctx.fillRect(BASE_W - 5, hy, 4, 7);
    }

    // RHS Enemy Pad (Terminid organic creep OR Automaton dark steel)
    const rhsX = BASE_W + b.cols * CELL_W;
    const isBugs = b.stage.faction === 'terminids';
    ctx.fillStyle = isBugs ? '#3b1c26' : '#252b36';
    ctx.fillRect(rhsX, padTop, BASE_W, padH);
    if (isBugs) {
      ctx.fillStyle = '#4f2232';
      for (let cy = padTop + 10; cy < padTop + padH; cy += 22) {
        ctx.beginPath();
        ctx.arc(rhsX + 2, cy, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#ff3b3b';
      for (let hy = padTop + 6; hy < padTop + padH - 6; hy += 18) {
        ctx.fillRect(rhsX + 1, hy, 3, 9);
      }
    }

    // Ground-painted Midfield Tactical Line
    const midX = BASE_W + b.midCol * CELL_W;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,232,31,0.42)';
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(midX, gridTop + 4);
    ctx.lineTo(midX, gridTop + gridH - 4);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(15,19,27,0.72)';
    roundRectPath(ctx, midX - 24, gridTop - 15, 48, 13, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,232,31,0.92)';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MIDFIELD', midX, gridTop - 6);

    // 4. Telegraphed Next-Turn Enemy Breaches (Ground-painted pulsing rings)
    (b.nextBreaches || []).forEach(br => {
      const pos = cellCenter(b, br.row, br.col);
      ctx.save();
      ctx.fillStyle = br.isAir ? `rgba(45,226,230,${0.18 + pulse * 0.16})` : `rgba(255,59,59,${0.2 + pulse * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + rowH * 0.12, CELL_W * 0.36, Math.max(10, rowH * 0.25), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = br.isAir ? '#2de2e6' : '#ff5252';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = br.isAir ? '#2de2e6' : '#ff6b6b';
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(br.isAir ? 'AIR !' : 'BREACH !', pos.x, pos.y + rowH * 0.38);
      ctx.restore();
    });

    // 5. Dropped Supply Pods (Midfield objective!)
    (b.supplyPods || []).forEach(pod => {
      const pos = cellCenter(b, pod.row, pod.col);
      const bobY = Math.sin((ts || 0) * 0.007) * 3;
      const podImg = getImg('prop_pod');
      const sz = Math.min(44, rowH * 0.72);
      ctx.fillStyle = `rgba(56,229,77,${0.22 + pulse * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + rowH * 0.22, sz * 0.45, Math.max(6, rowH * 0.14), 0, 0, Math.PI * 2);
      ctx.fill();
      if (podImg) {
        ctx.drawImage(podImg, pos.x - sz * 0.5, pos.y - sz * 0.5 + bobY, sz, sz);
      }
      ctx.fillStyle = '#38e54d';
      ctx.font = 'bold 8.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+160R', pos.x, pos.y - sz * 0.52 + bobY);
    });

    // 6. Inspected Unit Cross-Lane Attack Range Overlay (Soft rounded tinted ground pads)
    if (b.inspectedUid) {
      const ins = b.entities.find(e => e.uid === b.inspectedUid && e.hp > 0);
      if (ins) {
        const rangeCells = window.HF_ENGINE.getAttackRangeCells(ins, ins.row, ins.col, ins.team);
        rangeCells.forEach(rc => {
          const rx = BASE_W + rc.c * CELL_W + 4;
          const ry = gridTop + rc.r * rowH + 4;
          roundRectPath(ctx, rx, ry, CELL_W - 8, rowH - 8, 7);
          ctx.fillStyle = ins.team === 'player' ? 'rgba(45,226,230,0.22)' : 'rgba(255,59,59,0.24)';
          ctx.fill();
        });
      }
    }

    // 7. LHS Super Earth Base & RHS Enemy Base (Planted with ground shadows)
    drawBase(ctx, 4, padTop, BASE_W - 8, padH, 'base_se', b.playerBaseHp, b.playerBaseMaxHp, '#38e54d', `LV.${b.baseLv}`);
    drawBase(ctx, rhsX + 4, padTop, BASE_W - 8, padH, b.stage.enemyBaseSprite, b.enemyBaseHp, b.enemyBaseMaxHp, '#ff3b3b', 'ENEMY');

    // 8. Render Entities with Smooth Interpolation, Walk Hop, Hellpod Drop & Recoil!
    const sortedEnts = b.entities.filter(e => e.hp > 0).slice().sort((a, z) => {
      if (a.layer !== z.layer) return a.layer === 'ground' ? -1 : 1;
      return a.row - z.row;
    });

    const idleBob = Math.sin((ts || 0) * 0.005);
    sortedEnts.forEach(ent => {
      if (ent.visCol === undefined) ent.visCol = ent.col;
      if (ent.visRow === undefined) ent.visRow = ent.row;
      const dCol = ent.col - ent.visCol;
      const dRow = ent.row - ent.visRow;
      const moving = Math.abs(dCol) > 0.02 || Math.abs(dRow) > 0.02;
      ent.visCol += dCol * 0.24;
      ent.visRow += dRow * 0.24;
      if (Math.abs(ent.col - ent.visCol) < 0.01) ent.visCol = ent.col;
      if (Math.abs(ent.row - ent.visRow) < 0.01) ent.visRow = ent.row;

      if (ent.dropAnim > 0) ent.dropAnim = Math.max(0, ent.dropAnim - 0.08);
      if (ent.recoil) ent.recoil *= 0.78;

      const pos = cellCenter(b, ent.visRow, ent.visCol);
      const isAir = ent.layer === 'air';
      const maxSprite = Math.min(CELL_W * 0.96, Math.max(40, rowH * (ent.isBoss ? 1.2 : 0.92)));
      const hopY = moving ? -Math.abs(Math.sin(Math.min(1, Math.abs(dCol)) * Math.PI)) * 10 : 0;
      const liftY = (isAir ? -Math.min(18, rowH * 0.28) + idleBob * 3.5 : hopY) - ent.dropAnim * 85;
      const drawX = pos.x + (ent.recoil || 0);

      // Ground contact shadow (grounds every unit on the PvZ terrain!)
      ctx.fillStyle = isAir ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + rowH * 0.3, maxSprite * 0.35, Math.max(4.5, rowH * 0.11), 0, 0, Math.PI * 2);
      ctx.fill();

      // Active Acting Ring or Inspected Ground Ring
      if (b.actingUid === ent.uid) {
        ctx.strokeStyle = '#ffe81f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + rowH * 0.26, maxSprite * 0.45, Math.max(8, rowH * 0.16), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (b.inspectedUid === ent.uid) {
        ctx.strokeStyle = '#2de2e6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + rowH * 0.26, maxSprite * 0.44, Math.max(8, rowH * 0.15), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw Carbot-Chibi Sprite
      const sp = getImg(ent.sprite);
      const drawY = pos.y + liftY - maxSprite * 0.48;
      if (sp) {
        const aspect = sp.width / sp.height;
        let dw = maxSprite, dh = maxSprite;
        if (aspect > 1) dh = maxSprite / aspect;
        else dw = maxSprite * aspect;
        ctx.save();
        if (ent.flash > 0) {
          ctx.filter = 'brightness(2.0)';
          ent.flash = Math.max(0, ent.flash - 0.08);
        }
        ctx.drawImage(sp, drawX - dw * 0.5, drawY + (maxSprite - dh) * 0.5, dw, dh);
        ctx.restore();
      } else {
        ctx.fillStyle = ent.team === 'player' ? '#ffe81f' : '#ff3b3b';
        ctx.fillRect(drawX - 14, drawY + 4, 28, 28);
      }

      // Crisp HP Bar
      const bw = Math.min(46, CELL_W - 14);
      const bx = drawX - bw * 0.5;
      const by = drawY - 6;
      const pct = Math.max(0, ent.hp / ent.maxHp);
      ctx.fillStyle = 'rgba(11,13,16,0.9)';
      roundRectPath(ctx, bx - 1, by - 1, bw + 2, 6, 2);
      ctx.fill();
      ctx.fillStyle = ent.team === 'player' ? (isAir ? '#2de2e6' : '#38e54d') : '#ff3b3b';
      ctx.fillRect(bx, by, Math.round(bw * pct), 4);

      // Tiny tag (AIR / Building Lv / Stun)
      ctx.textAlign = 'left';
      if (isAir) {
        ctx.fillStyle = '#2de2e6';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('AIR', bx, by - 2);
      } else if (ent.isLaneBuilding && ent.bldLv > 0) {
        ctx.fillStyle = '#ffe81f';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`L${ent.bldLv}`, bx, by - 2);
      }
      if (ent.stunTurns > 0) {
        ctx.fillStyle = '#60efff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('⚡', bx + bw - 8, by - 1);
      }
    });

    // 9. Animated Projectiles
    for (let i = b.projectiles.length - 1; i >= 0; i--) {
      const p = b.projectiles[i];
      const p1 = cellCenter(b, p.fromRow, p.fromCol);
      const p2 = cellCenter(b, p.toRow, p.toCol);
      const curX = p1.x + (p2.x - p1.x) * p.t;
      const arcH = p.kind === 'acid' ? -Math.sin(p.t * Math.PI) * 32 : p.kind === 'rocket' ? -Math.sin(p.t * Math.PI) * 14 : 0;
      const curY = p1.y + (p2.y - p1.y) * p.t + arcH;

      ctx.save();
      if (p.kind === 'sniper' || p.kind === 'arc') {
        ctx.globalAlpha = Math.max(0, 1 - p.t);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.kind === 'sniper' ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        if (p.kind === 'arc') {
          const mx = (p1.x + p2.x) * 0.5 + (Math.random() - 0.5) * 18;
          const my = (p1.y + p2.y) * 0.5 + (Math.random() - 0.5) * 18;
          ctx.lineTo(mx, my);
        }
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(curX, curY, p.kind === 'rocket' ? 4.5 : p.kind === 'acid' ? 5 : 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(curX, curY);
        ctx.lineTo(p1.x + (p2.x - p1.x) * Math.max(0, p.t - 0.18), p1.y + (p2.y - p1.y) * Math.max(0, p.t - 0.18) + arcH * 0.7);
        ctx.stroke();
      }
      ctx.restore();
      p.t += p.speed;
      if (p.t >= 1) b.projectiles.splice(i, 1);
    }

    // 10. Particles
    for (let i = b.particles.length - 1; i >= 0; i--) {
      const pt = b.particles[i];
      const base = cellCenter(b, pt.row, pt.col);
      pt.ox += pt.vx;
      pt.oy += pt.vy;
      pt.vy += 0.12;
      pt.life -= 0.045;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(base.x + pt.ox, base.y + pt.oy, pt.size, pt.size);
      ctx.restore();
      if (pt.life <= 0) b.particles.splice(i, 1);
    }

    // 11. Big VFX (Hellpod Streak, Boom, 500kg, Laser Sweep, EMS Dome)
    for (let i = b.vfx.length - 1; i >= 0; i--) {
      const v = b.vfx[i];
      const p1 = cellCenter(b, v.fromRow, v.fromCol);
      const p2 = cellCenter(b, v.toRow, v.toCol);
      ctx.save();
      ctx.globalAlpha = Math.max(0, v.life);
      if (v.type === 'hellpod') {
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 4 * v.life;
        ctx.beginPath();
        ctx.moveTo(p2.x, 0);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.1 - v.life) * 28, 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === 'boom') {
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.15 - v.life) * 36, 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === 'heal') {
        ctx.strokeStyle = '#38e54d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (v.type === 'orbital') {
        ctx.fillStyle = '#ffe81f';
        ctx.fillRect(p2.x - 16 * v.life, 0, 32 * v.life, p2.y);
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.1 - v.life) * 85, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,158,27,0.5)';
        ctx.fill();
      } else if (v.type === 'laser_sweep') {
        ctx.fillStyle = '#ffe81f';
        ctx.fillRect(BASE_W, p1.y - 12 * v.life, b.cols * CELL_W + BASE_W, 24 * v.life);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(BASE_W, p1.y - 4 * v.life, b.cols * CELL_W + BASE_W, 8 * v.life);
      } else if (v.type === 'ems') {
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.1 - v.life) * 90, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(45,226,230,0.35)';
        ctx.fill();
        ctx.strokeStyle = '#2de2e6';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
      v.life -= 0.045;
      if (v.life <= 0) b.vfx.splice(i, 1);
    }

    // 12. Floating Combat Numbers
    for (let i = b.floats.length - 1; i >= 0; i--) {
      const f = b.floats[i];
      const p = cellCenter(b, f.row, f.col);
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(f.text, p.x + 1, p.y - (1 - f.life) * 32 + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, p.x, p.y - (1 - f.life) * 32);
      ctx.restore();
      f.life -= 0.025;
      if (f.life <= 0) b.floats.splice(i, 1);
    }

    ctx.restore(); // end camX

    // Status Banner (Positioned cleanly below floating top HUD)
    const bannerY = 66;
    if (b.targetingOrbital) {
      const oDef = window.HF_DATA.ORBITALS.find(o => o.id === b.orbitalType) || window.HF_DATA.ORBITALS[0];
      ctx.fillStyle = 'rgba(255,59,59,0.92)';
      roundRectPath(ctx, 18, bannerY, viewW - 36, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`TAP ANY CELL TO FIRE ${oDef.name.toUpperCase()}!`, viewW * 0.5, bannerY + 14);
    } else if (b.phase === 'resolving') {
      ctx.fillStyle = 'rgba(16,20,28,0.88)';
      roundRectPath(ctx, 18, bannerY, viewW - 36, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#ffe81f';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RESOLVING TURN: SPD (5→1) • LANE (L1→L5)', viewW * 0.5, bannerY + 13);
    } else if (b.overclockTurns > 0) {
      ctx.fillStyle = 'rgba(24,68,34,0.9)';
      roundRectPath(ctx, 26, bannerY, viewW - 52, 19, 6);
      ctx.fill();
      ctx.fillStyle = '#38e54d';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`OVERCLOCK ACTIVE: +25% ATK (${b.overclockTurns}T)`, viewW * 0.5, bannerY + 13);
    }

    ctx.restore(); // end shake
    renderRadar(b);
  }

  function drawBase(ctx, x, skyH, w, gridH, spriteKey, hp, maxHp, barColor, badge) {
    const img = getImg(spriteKey);
    const cy = skyH + gridH * 0.52;
    const size = Math.min(w * 1.06, Math.max(76, gridH * 0.56));

    // Ground shadow under base
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, cy + size * 0.34, size * 0.42, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      const aspect = img.width / img.height;
      let dw = size, dh = size;
      if (aspect > 1) dh = size / aspect;
      else dw = size * aspect;
      ctx.drawImage(img, x + (w - dw) * 0.5, cy - dh * 0.5, dw, dh);
    } else {
      ctx.fillStyle = barColor;
      ctx.fillRect(x + 8, cy - 30, w - 16, 60);
    }

    const bw = w - 8;
    const bx = x + 4;
    const by = skyH + 6;
    ctx.fillStyle = 'rgba(11,13,16,0.9)';
    roundRectPath(ctx, bx - 1, by - 1, bw + 2, 10, 3);
    ctx.fill();
    ctx.fillStyle = barColor;
    ctx.fillRect(bx, by, Math.round(bw * Math.max(0, hp / maxHp)), 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${badge} ${Math.max(0, hp)}`, x + w * 0.5, by + 20);
  }

  function renderRadar(b) {
    if (!radarCtx || !radarCanvas) return;
    const rw = radarCanvas.clientWidth || 200;
    const rh = 22;
    radarCtx.clearRect(0, 0, rw, rh);
    radarCtx.fillStyle = 'rgba(13,17,23,0.9)';
    radarCtx.fillRect(0, 0, rw, rh);

    radarCtx.strokeStyle = 'rgba(255,232,31,0.38)';
    radarCtx.beginPath();
    radarCtx.moveTo(rw * 0.5, 2);
    radarCtx.lineTo(rw * 0.5, rh - 2);
    radarCtx.stroke();

    radarCtx.fillStyle = '#38e54d';
    radarCtx.fillRect(2, 3, 4, rh - 6);
    radarCtx.fillStyle = '#ff3b3b';
    radarCtx.fillRect(rw - 6, 3, 4, rh - 6);

    (b.supplyPods || []).forEach(p => {
      const fx = (BASE_W + (p.col + 0.5) * CELL_W) / worldW;
      const fy = (p.row + 0.5) / b.rows;
      radarCtx.fillStyle = '#38e54d';
      radarCtx.fillRect(Math.round(fx * rw) - 2, Math.round(3 + fy * (rh - 6)) - 2, 4, 4);
    });

    b.entities.forEach(e => {
      if (e.hp <= 0) return;
      const fx = (BASE_W + (e.col + 0.5) * CELL_W) / worldW;
      const fy = (e.row + 0.5) / b.rows;
      radarCtx.fillStyle = e.team === 'player' ? (e.layer === 'air' ? '#2de2e6' : '#ffe81f') : (e.isBoss ? '#ff00ff' : '#ff3b3b');
      radarCtx.fillRect(Math.round(fx * rw) - 2, Math.round(3 + fy * (rh - 6)) - 2, e.isBoss ? 5 : 3.5, e.isBoss ? 5 : 3.5);
    });

    const vx = (camX / worldW) * rw;
    const vw = Math.min(rw, (viewW / worldW) * rw);
    radarCtx.strokeStyle = '#ffffff';
    radarCtx.lineWidth = 1.5;
    radarCtx.strokeRect(vx + 1, 1, Math.max(14, vw - 2), rh - 2);
  }

  return { init, resize, resetCamera, focusCol, focusFrontline, getLaneBounds, render };
})();
