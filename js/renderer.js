/* Helldiver Frontline — AAA Illustrated PvZ Battlefield, Alive Chibi Motion & Priconne UB Cut-In Renderer (v0.4.0) */
window.HF_RENDERER = (function () {
  const BASE_W = 92;
  const CELL_W = 68;
  const SKY_RATIO = 0.27;
  const MAX_ROW_H = 68;
  const UI_FONT = '"Segoe UI", "PingFang TC", system-ui, sans-serif';

  // Ambient planetary weather & subtle lane tinting over hand-drawn bg_*.webp ground
  const WEATHER = {
    bg_crimsica:   { kind: 'dust',   color: 'rgba(255,196,138,0.52)', tintA: 'rgba(255,215,175,0.08)', tintB: 'rgba(25,8,5,0.16)',   edge: 'rgba(255,180,120,0.28)' },
    bg_malevelon:  { kind: 'rain',   color: 'rgba(130,220,255,0.48)', tintA: 'rgba(120,230,210,0.06)', tintB: 'rgba(6,16,22,0.22)',  edge: 'rgba(95,215,210,0.28)' },
    bg_hellmire:   { kind: 'embers', color: 'rgba(255,155,48,0.78)',  tintA: 'rgba(255,160,70,0.08)',  tintB: 'rgba(22,8,4,0.20)',   edge: 'rgba(255,130,50,0.34)' },
    bg_vernen:     { kind: 'ash',    color: 'rgba(215,225,240,0.45)', tintA: 'rgba(210,225,245,0.07)', tintB: 'rgba(12,16,24,0.20)', edge: 'rgba(180,200,225,0.26)' },
    bg_superearth: { kind: 'motes',  color: 'rgba(255,242,155,0.55)', tintA: 'rgba(210,255,210,0.07)', tintB: 'rgba(10,20,14,0.16)', edge: 'rgba(255,232,31,0.28)' }
  };

  const weatherPts = Array.from({ length: 26 }, () => ({
    x: Math.random(),
    y: Math.random(),
    s: 0.6 + Math.random() * 1.4,
    v: 0.35 + Math.random() * 0.75
  }));

  const imgCache = {};
  let mainCanvas = null, mainCtx = null;
  let radarCanvas = null, radarCtx = null;
  let camX = 0, targetCamX = 0, velX = 0;
  let maxCamX = 0, worldW = 800;
  let viewW = 420, viewH = 360;
  let isDragging = false, dragStartX = 0, dragStartCam = 0, dragDist = 0;
  let onCellTapCb = null;
  let dragPreview = null;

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

  function getGridMetrics(b) {
    // 100% 3/4 Aerial Top-Down PvZ 2 Layout:
    // Top ~76px clears the floating HUD + radar; bottom ~40px clears the floating inspector.
    // The 1-5 square lanes (max 68px each) sit centered cleanly in the open middle of the aerial map!
    const topHudPad = 76;
    const bottomPad = 40;
    const availH = Math.max(96, viewH - topHudPad - bottomPad);
    const rowH = Math.min(MAX_ROW_H, availH / b.rows);
    const gridH = rowH * b.rows;
    const gridTop = topHudPad + Math.round((availH - gridH) * 0.5);
    return { skyH: topHudPad, horizonY: topHudPad, gridTop, gridH, rowH, availH, bottomPad };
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
      if (dragDist < 10) handleCanvasTap(e);
      else targetCamX = Math.max(0, Math.min(maxCamX, camX + velX * 6));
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

  function screenToCell(clientX, clientY) {
    const b = window.HF_ENGINE.getBattle();
    if (!b || !mainCanvas) return null;
    const rect = mainCanvas.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    const x = clientX - rect.left + camX;
    const y = clientY - rect.top;
    const { gridTop, gridH, rowH } = getGridMetrics(b);
    if (y < gridTop || y > gridTop + gridH) return null;
    const row = Math.floor((y - gridTop) / rowH);
    const col = Math.floor((x - BASE_W) / CELL_W);
    if (row >= 0 && row < b.rows && col >= 0 && col < b.cols) {
      return { row, col };
    }
    return null;
  }

  function setDragPreview(p) {
    dragPreview = p || null;
  }

  function handleCanvasTap(e) {
    if (!onCellTapCb) return;
    const cell = screenToCell(e.clientX, e.clientY);
    if (cell) onCellTapCb(cell.row, cell.col);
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

  function drawOutlinedText(ctx, text, x, y, fill, stroke, lineW) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = stroke || 'rgba(0,0,0,0.92)';
    ctx.lineWidth = lineW || 3.2;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  function render(ts) {
    const b = window.HF_ENGINE.getBattle();
    if (!b || !mainCtx) return;
    const now = ts || 0;

    recalcWorldBounds();
    if (!isDragging) camX += (targetCamX - camX) * 0.16;

    const ctx = mainCtx;
    const { horizonY, gridTop, gridH, rowH } = getGridMetrics(b);
    const wx = WEATHER[b.stage.bg] || WEATHER.bg_crimsica;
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
    // 1. UNBROKEN 1:1 WORLD-SCROLLING PvZ 2 AERIAL PLANETARY MAP (ZERO TEAR!)
    // =========================================================================
    const bgImg = getImg(b.stage.bg);
    if (bgImg) {
      const tileH = viewH;
      const tileW = Math.max(viewW, Math.round(bgImg.width * (tileH / bgImg.height)));
      // Scroll 1:1 with camX (mirrored seamless tiles) so bases, units & craters stay locked to ground!
      const startTile = Math.floor(camX / tileW);
      const endTile = Math.ceil((camX + viewW) / tileW);
      for (let i = startTile; i <= endTile; i++) {
        const dx = Math.round(i * tileW - camX);
        ctx.save();
        if (Math.abs(i) % 2 === 1) {
          ctx.translate(dx + tileW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(bgImg, 0, 0, tileW, tileH);
        } else {
          ctx.drawImage(bgImg, dx, 0, tileW, tileH);
        }
        ctx.restore();
      }

      // Subtle top & bottom vignettes so floating HUD & inspector remain effortlessly readable
      const topGrad = ctx.createLinearGradient(0, 0, 0, 72);
      topGrad.addColorStop(0, 'rgba(8,10,16,0.42)');
      topGrad.addColorStop(1, 'rgba(8,10,16,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, viewW, 72);

      const footGrad = ctx.createLinearGradient(0, viewH - 46, 0, viewH);
      footGrad.addColorStop(0, 'rgba(8,10,16,0)');
      footGrad.addColorStop(1, 'rgba(8,10,16,0.45)');
      ctx.fillStyle = footGrad;
      ctx.fillRect(0, viewH - 46, viewW, 46);
    } else {
      ctx.fillStyle = '#151921';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // =========================================================================
    // 2. PvZ 2 BEVELED AERIAL CHECKERBOARD TILES (Embedded into Aerial Terrain)
    // =========================================================================
    const activeCardId = (dragPreview && dragPreview.cardId) || b.selectedCardId;
    const selDef = activeCardId ? window.HF_DATA.getUnitById(activeCardId) : null;
    const pulse = 0.55 + 0.35 * Math.sin(now * 0.006);

    for (let r = 0; r < b.rows; r++) {
      const ry = gridTop + r * rowH;

      for (let c = 0; c < b.cols; c++) {
        const cx = BASE_W + c * CELL_W;
        const checker = (r + c) % 2 === 0;
        // Crisp PvZ 2 subtle translucent paver tile with rounded inner bevel
        roundRectPath(ctx, cx + 1.5, ry + 1.5, CELL_W - 3, rowH - 3, 6);
        ctx.fillStyle = checker ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
        ctx.fill();
        ctx.strokeStyle = checker ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Bold glowing + Deploy Pad (Gold=Unit, Cyan=Air, Emerald=Building/Sentry)
        if (b.phase === 'player' && !b.targetingOrbital && selDef) {
          if (window.HF_ENGINE.canDeployCardAt(selDef.id, r, c).ok) {
            const isAir = selDef.layer === 'air';
            const isBld = selDef.type === 'lane_building' || selDef.type === 'sentry';
            const padX = cx + 5, padY = ry + 5, padW = CELL_W - 10, padH = rowH - 10;
            roundRectPath(ctx, padX, padY, padW, padH, 10);
            ctx.fillStyle = isBld
              ? `rgba(56,229,77,${0.18 + pulse * 0.14})`
              : isAir
                ? `rgba(45,226,230,${0.18 + pulse * 0.14})`
                : `rgba(255,232,31,${0.18 + pulse * 0.14})`;
            ctx.fill();
            ctx.strokeStyle = isBld
              ? `rgba(56,229,77,${0.82 + pulse * 0.18})`
              : isAir
                ? `rgba(45,226,230,${0.82 + pulse * 0.18})`
                : `rgba(255,232,31,${0.82 + pulse * 0.18})`;
            ctx.lineWidth = 2.2;
            ctx.stroke();

            // Bold '+' deploy marker
            ctx.font = `900 18px ${UI_FONT}`;
            ctx.textAlign = 'center';
            const plusColor = isBld ? '#69f57b' : isAir ? '#60efff' : '#ffe81f';
            drawOutlinedText(ctx, '+', cx + CELL_W * 0.5, ry + rowH * 0.5 + 6, plusColor, 'rgba(0,0,0,0.85)', 3.2);
          }
        }
      }

      if (r === b.selectedRow && b.rows > 1) {
        ctx.fillStyle = 'rgba(255,232,31,0.07)';
        ctx.fillRect(BASE_W, ry, b.cols * CELL_W, rowH);
      }

      // Soft ground track line between multi-lane rows only
      if (r > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(BASE_W, ry, b.cols * CELL_W, 1);
      }
    }

    // =========================================================================
    // 3. BASES PLANTED DIRECTLY ON THE ILLUSTRATED PLANETARY FLOOR (Zero Pad Boxes!)
    // =========================================================================
    const padH = Math.max(gridH, 86);
    const padTop = Math.round(gridTop + (gridH - padH) * 0.5);
    const rhsX = BASE_W + b.cols * CELL_W;

    // Subtle worn paint midfield line directly on the dirt (no floating black pill)
    const midX = BASE_W + b.midCol * CELL_W;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,232,31,0.34)';
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midX, gridTop + 4);
    ctx.lineTo(midX, gridTop + gridH - 4);
    ctx.stroke();
    ctx.restore();
    ctx.font = `900 8px ${UI_FONT}`;
    ctx.textAlign = 'center';
    drawOutlinedText(ctx, 'MID', midX, gridTop + gridH + 11, 'rgba(255,232,31,0.82)', 'rgba(0,0,0,0.8)', 2.4);

    // 4. Telegraphed Next-Turn Enemy Breaches
    (b.nextBreaches || []).forEach(br => {
      const pos = cellCenter(b, br.row, br.col);
      ctx.save();
      ctx.fillStyle = br.isAir ? `rgba(45,226,230,${0.2 + pulse * 0.18})` : `rgba(255,59,59,${0.22 + pulse * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + rowH * 0.12, CELL_W * 0.36, Math.max(10, rowH * 0.25), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = br.isAir ? '#2de2e6' : '#ff5252';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = `900 9px ${UI_FONT}`;
      ctx.textAlign = 'center';
      drawOutlinedText(ctx, br.isAir ? 'AIR !' : 'BREACH !', pos.x, pos.y + rowH * 0.36, br.isAir ? '#2de2e6' : '#ff7070', '#000', 2.6);
      ctx.restore();
    });

    // 5. Dropped Supply Pods
    (b.supplyPods || []).forEach(pod => {
      const pos = cellCenter(b, pod.row, pod.col);
      const bobY = Math.sin(now * 0.007) * 3;
      const podImg = getImg('prop_pod');
      const sz = Math.min(44, rowH * 0.72);
      ctx.fillStyle = `rgba(56,229,77,${0.26 + pulse * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + rowH * 0.24, sz * 0.48, Math.max(6, rowH * 0.14), 0, 0, Math.PI * 2);
      ctx.fill();
      if (podImg) ctx.drawImage(podImg, pos.x - sz * 0.5, pos.y - sz * 0.5 + bobY, sz, sz);
      ctx.font = `900 9.5px ${UI_FONT}`;
      ctx.textAlign = 'center';
      drawOutlinedText(ctx, '+2 EN', pos.x, pos.y - sz * 0.5 + bobY, '#38e54d', '#000', 2.8);
    });

    // 6. Inspected Unit Cross-Lane Attack Range Overlay
    if (b.inspectedUid) {
      const ins = b.entities.find(e => e.uid === b.inspectedUid && e.hp > 0);
      if (ins) {
        const rangeCells = window.HF_ENGINE.getAttackRangeCells(ins, ins.row, ins.col, ins.team);
        rangeCells.forEach(rc => {
          const rx = BASE_W + rc.c * CELL_W + 4;
          const ry = gridTop + rc.r * rowH + 4;
          roundRectPath(ctx, rx, ry, CELL_W - 8, rowH - 8, 8);
          ctx.fillStyle = ins.team === 'player' ? 'rgba(45,226,230,0.24)' : 'rgba(255,59,59,0.26)';
          ctx.fill();
        });
      }
    }

    // 6b. Drag-and-Drop Live Ghost Sprite & Attack-Range Preview
    if (dragPreview && b.phase === 'player') {
      const dDef = window.HF_DATA.getUnitById(dragPreview.cardId);
      if (dDef) {
        if (dragPreview.ok && dDef.hRange > 0) {
          const rCells = window.HF_ENGINE.getAttackRangeCells(dDef, dragPreview.row, dragPreview.col, 'player');
          rCells.forEach(rc => {
            const rx = BASE_W + rc.c * CELL_W + 4;
            const ry = gridTop + rc.r * rowH + 4;
            roundRectPath(ctx, rx, ry, CELL_W - 8, rowH - 8, 8);
            ctx.fillStyle = 'rgba(45,226,230,0.22)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(45,226,230,0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          });
        }
        const gx = BASE_W + dragPreview.col * CELL_W;
        const gy = gridTop + dragPreview.row * rowH;
        const isBld = dDef.type === 'lane_building' || dDef.type === 'sentry';
        const isAir = dDef.layer === 'air';
        roundRectPath(ctx, gx + 3, gy + 3, CELL_W - 6, rowH - 6, 10);
        ctx.fillStyle = dragPreview.ok
          ? (isBld ? 'rgba(56,229,77,0.30)' : isAir ? 'rgba(45,226,230,0.30)' : 'rgba(255,232,31,0.30)')
          : 'rgba(255,59,59,0.36)';
        ctx.fill();
        ctx.strokeStyle = dragPreview.ok
          ? (isBld ? '#69f57b' : isAir ? '#2de2e6' : '#ffe81f')
          : '#ff3b3b';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        const gSp = getImg(dDef.sprite);
        if (gSp) {
          const gSz = Math.min(CELL_W * 0.88, rowH * 0.88);
          ctx.save();
          ctx.globalAlpha = dragPreview.ok ? 0.86 : 0.45;
          ctx.drawImage(gSp, gx + (CELL_W - gSz) * 0.5, gy + (rowH - gSz) * 0.5 - (isAir ? 8 : 0), gSz, gSz);
          ctx.restore();
        }
        if (!dragPreview.ok) {
          ctx.font = `900 22px ${UI_FONT}`;
          ctx.textAlign = 'center';
          drawOutlinedText(ctx, '✕', gx + CELL_W * 0.5, gy + rowH * 0.5 + 8, '#ff5252', '#000', 4);
        }
      }
    }

    // 7. LHS Super Earth Base & RHS Enemy Base
    drawBase(ctx, 4, padTop, BASE_W - 8, padH, 'base_se', b.playerBaseHp, b.playerBaseMaxHp, '#38e54d', `LV.${b.baseLv}`);
    drawBase(ctx, rhsX + 4, padTop, BASE_W - 8, padH, b.stage.enemyBaseSprite, b.enemyBaseHp, b.enemyBaseMaxHp, '#ff3b3b', 'ENEMY');

    // =========================================================================
    // 8. ALIVE CHIBI ENTITIES (Squash-Stretch Breathing, Walk Lean, Recoil Tilt)
    // =========================================================================
    const sortedEnts = b.entities.filter(e => e.hp > 0).slice().sort((a, z) => {
      if (a.layer !== z.layer) return a.layer === 'ground' ? -1 : 1;
      if (a.row !== z.row) return a.row - z.row;
      return (a.isStructure ? 0 : 1) - (z.isStructure ? 0 : 1);
    });

    const idleBob = Math.sin(now * 0.005);
    sortedEnts.forEach((ent, idx) => {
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
      if (ent.recoil) ent.recoil *= 0.76;

      const pos = cellCenter(b, ent.visRow, ent.visCol);
      const isAir = ent.layer === 'air';
      const maxSprite = Math.min(CELL_W * 0.96, Math.max(42, rowH * (ent.isBoss ? 1.22 : 0.94)));
      const hopY = moving ? -Math.abs(Math.sin(Math.min(1, Math.abs(dCol)) * Math.PI)) * 11 : 0;
      const liftY = (isAir ? -Math.min(19, rowH * 0.3) + idleBob * 3.8 : hopY) - ent.dropAnim * 85;
      const sharedCell = !isAir && b.entities.some(o => o.hp > 0 && o.uid !== ent.uid && o.layer === 'ground' && o.row === ent.row && o.col === ent.col);
      const stackY = sharedCell ? (ent.isStructure ? -7 : 7) : 0;
      const drawX = pos.x + (ent.recoil || 0);
      const footY = pos.y + stackY + rowH * 0.3;

      // Ground contact shadow
      ctx.fillStyle = isAir ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(pos.x, footY, maxSprite * 0.36, Math.max(4.5, rowH * 0.11), 0, 0, Math.PI * 2);
      ctx.fill();

      // Active / Inspected ground halo
      if (b.actingUid === ent.uid) {
        ctx.strokeStyle = '#ffe81f';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(pos.x, footY - 2, maxSprite * 0.46, Math.max(8, rowH * 0.16), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (b.inspectedUid === ent.uid) {
        ctx.strokeStyle = '#2de2e6';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(pos.x, footY - 2, maxSprite * 0.45, Math.max(8, rowH * 0.15), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Alive Priconne-style squash-and-stretch breathing + walk lean + recoil tilt!
      const breathPhase = now * 0.0055 + idx * 1.1;
      const isBld = ent.isStructure && ent.move === 0;
      const sqX = isBld ? 1 : (1 + Math.sin(breathPhase) * 0.028);
      const sqY = isBld ? 1 : (1 - Math.sin(breathPhase) * 0.032);
      const tilt = moving
        ? (ent.team === 'player' ? 0.08 : -0.08)
        : ((ent.recoil || 0) * -0.012);

      const isAttackPose = Math.abs(ent.recoil || 0) > 1.4;
      const isStridePose = moving && Math.sin(now * 0.022 + idx) > 0.15;
      const actSp = (isAttackPose || isStridePose) ? getImg(ent.sprite + '_act') : null;
      const sp = actSp || getImg(ent.sprite);
      const drawY = pos.y + stackY + liftY - maxSprite * 0.48;
      if (sp) {
        const aspect = sp.width / sp.height;
        const animBoost = actSp ? 1.16 : 1.0;
        let dw = maxSprite * animBoost, dh = maxSprite * animBoost;
        if (aspect > 1) dh = maxSprite / aspect;
        else dw = maxSprite * aspect;

        ctx.save();
        // Anchor transform at sprite bottom-center (feet stay planted!)
        const anchorY = drawY + (maxSprite - dh) * 0.5 + dh;
        ctx.translate(drawX, anchorY);
        ctx.rotate(tilt);
        ctx.scale(sqX, sqY);
        if (ent.flash > 0) {
          ctx.filter = 'brightness(2.2)';
          ent.flash = Math.max(0, ent.flash - 0.08);
        }
        ctx.drawImage(sp, -dw * 0.5, -dh, dw, dh);
        ctx.restore();

        // Bright comic Muzzle Flash when firing!
        if (!actSp && Math.abs(ent.recoil || 0) > 4.2) {
          const muzzleX = drawX + (ent.team === 'player' ? dw * 0.42 : -dw * 0.42);
          const muzzleY = drawY + maxSprite * 0.52;
          ctx.save();
          ctx.fillStyle = 'rgba(255,245,150,0.92)';
          ctx.beginPath();
          ctx.arc(muzzleX, muzzleY, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(muzzleX, muzzleY, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.fillStyle = ent.team === 'player' ? '#ffe81f' : '#ff3b3b';
        ctx.fillRect(drawX - 14, drawY + 4, 28, 28);
      }

      // Glossy Priconne-style HP Bar
      const bw = Math.min(48, CELL_W - 12);
      const bx = drawX - bw * 0.5;
      const by = drawY - 7;
      const pct = Math.max(0, ent.hp / ent.maxHp);
      ctx.fillStyle = 'rgba(8,10,15,0.92)';
      roundRectPath(ctx, bx - 1.5, by - 1.5, bw + 3, 7, 3);
      ctx.fill();
      const fillW = Math.round(bw * pct);
      if (fillW > 0) {
        ctx.fillStyle = ent.team === 'player' ? (isAir ? '#2de2e6' : '#38e54d') : '#ff3b3b';
        ctx.fillRect(bx, by, fillW, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(bx, by, fillW, 1.5);
      }

      // Crisp outlined tags (AIR / Building Lv / DEF Shield / Skill Ready / Stun)
      ctx.font = `900 8.5px ${UI_FONT}`;
      ctx.textAlign = 'left';
      if (isAir) {
        drawOutlinedText(ctx, 'AIR', bx, by - 2.5, '#2de2e6', '#000', 2.4);
      } else if (ent.isLaneBuilding && ent.bldLv > 0) {
        drawOutlinedText(ctx, `LV.${ent.bldLv}`, bx, by - 2.5, '#ffe81f', '#000', 2.4);
      } else if (ent.maxSkillCd > 0 && ent.skillCd <= 0) {
        drawOutlinedText(ctx, '★', bx, by - 2, '#ffe81f', '#000', 2.4);
      }
      const effDef = window.HF_ENGINE.getEffectiveDef ? window.HF_ENGINE.getEffectiveDef(ent) : (ent.def || 0);
      if (ent.stunTurns > 0) {
        ctx.textAlign = 'right';
        drawOutlinedText(ctx, '⚡', bx + bw, by - 1.5, '#60efff', '#000', 2.4);
      } else if (effDef >= 2) {
        ctx.textAlign = 'right';
        drawOutlinedText(ctx, `D${effDef}`, bx + bw, by - 2.5, '#93c5fd', '#000', 2.4);
      }
    });

    // 9. Glowing Layered Projectiles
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
        ctx.lineWidth = p.kind === 'sniper' ? 5.5 : 4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        if (p.kind === 'arc') {
          const mx = (p1.x + p2.x) * 0.5 + (Math.random() - 0.5) * 18;
          const my = (p1.y + p2.y) * 0.5 + (Math.random() - 0.5) * 18;
          ctx.lineTo(mx, my);
        }
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        // Hot white inner core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        // Outer glow halo
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(curX, curY, p.kind === 'rocket' ? 7.5 : 6, 0, Math.PI * 2);
        ctx.fill();
        // Core + trail
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(curX, curY, p.kind === 'rocket' ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(curX, curY);
        ctx.lineTo(p1.x + (p2.x - p1.x) * Math.max(0, p.t - 0.2), p1.y + (p2.y - p1.y) * Math.max(0, p.t - 0.2) + arcH * 0.7);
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
      ctx.beginPath();
      ctx.arc(base.x + pt.ox, base.y + pt.oy, pt.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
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
        ctx.lineWidth = 5 * v.life;
        ctx.beginPath();
        ctx.moveTo(p2.x, 0);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.1 - v.life) * 32, 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === 'boom') {
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.15 - v.life) * 40, 0, Math.PI * 2);
        ctx.stroke();
      } else if (v.type === 'heal') {
        ctx.strokeStyle = '#38e54d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (v.type === 'orbital') {
        ctx.fillStyle = '#ffe81f';
        ctx.fillRect(p2.x - 18 * v.life, 0, 36 * v.life, p2.y);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p2.x - 6 * v.life, 0, 12 * v.life, p2.y);
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.1 - v.life) * 95, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,158,27,0.52)';
        ctx.fill();
      } else if (v.type === 'laser_sweep') {
        ctx.fillStyle = '#ffe81f';
        ctx.fillRect(BASE_W, p1.y - 14 * v.life, b.cols * CELL_W + BASE_W, 28 * v.life);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(BASE_W, p1.y - 5 * v.life, b.cols * CELL_W + BASE_W, 10 * v.life);
      } else if (v.type === 'ems') {
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, (1.1 - v.life) * 95, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(45,226,230,0.38)';
        ctx.fill();
        ctx.strokeStyle = '#2de2e6';
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      ctx.restore();
      v.life -= 0.042;
      if (v.life <= 0) b.vfx.splice(i, 1);
    }

    // 12. Bold Outlined Bounce-Scale Priconne Combat Numbers!
    for (let i = b.floats.length - 1; i >= 0; i--) {
      const f = b.floats[i];
      const p = cellCenter(b, f.row, f.col);
      const age = 1 - f.life;
      const popScale = age < 0.16 ? (1.48 - age * 2.6) : 1.0;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.4);
      ctx.translate(p.x, p.y - age * 34);
      ctx.scale(popScale, popScale);
      ctx.font = `900 14px ${UI_FONT}`;
      ctx.textAlign = 'center';
      drawOutlinedText(ctx, f.text, 0, 0, f.color, '#000000', 3.6);
      ctx.restore();
      f.life -= 0.024;
      if (f.life <= 0) b.floats.splice(i, 1);
    }

    ctx.restore(); // end camX

    // =========================================================================
    // 13. AMBIENT PLANETARY WEATHER PARTICLES (Screen-space parallax depth)
    // =========================================================================
    ctx.save();
    weatherPts.forEach(pt => {
      if (wx.kind === 'rain') {
        pt.y += 0.018 * pt.v;
        pt.x -= 0.004 * pt.v;
        if (pt.y > 1) { pt.y = 0; pt.x = Math.random(); }
        if (pt.x < 0) pt.x = 1;
        ctx.strokeStyle = wx.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pt.x * viewW, pt.y * viewH);
        ctx.lineTo(pt.x * viewW - 4, pt.y * viewH + 11);
        ctx.stroke();
      } else if (wx.kind === 'embers') {
        pt.y -= 0.0045 * pt.v;
        pt.x += Math.sin(now * 0.002 + pt.s * 5) * 0.0008;
        if (pt.y < 0) { pt.y = 1; pt.x = Math.random(); }
        ctx.fillStyle = wx.color;
        ctx.beginPath();
        ctx.arc(pt.x * viewW, pt.y * viewH, 1.5 * pt.s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        pt.x += 0.0018 * pt.v;
        pt.y += 0.0009 * pt.v;
        if (pt.x > 1) pt.x = 0;
        if (pt.y > 1) pt.y = 0;
        ctx.fillStyle = wx.color;
        ctx.beginPath();
        ctx.arc(pt.x * viewW, pt.y * viewH, 1.4 * pt.s, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();

    // =========================================================================
    // 14. PRICONNE-STYLE ORBITAL "UNION BURST" CUT-IN BANNER!
    // =========================================================================
    if (b.ubCutIn && b.ubCutIn.timer > 0) {
      const t = b.ubCutIn.timer;
      const bandY = viewH * 0.42;
      const bandH = 54 * Math.min(1, t * 4);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 2.2);
      // Dramatic dark-gold horizontal speed-line band
      const ubGrad = ctx.createLinearGradient(0, bandY - bandH * 0.5, viewW, bandY + bandH * 0.5);
      ubGrad.addColorStop(0, 'rgba(12,16,24,0.94)');
      ubGrad.addColorStop(0.5, 'rgba(34,20,24,0.96)');
      ubGrad.addColorStop(1, 'rgba(12,16,24,0.94)');
      ctx.fillStyle = ubGrad;
      ctx.fillRect(0, bandY - bandH * 0.5, viewW, bandH);
      // Bright yellow-gold top & bottom speed borders
      ctx.fillStyle = b.ubCutIn.color || '#ffe81f';
      ctx.fillRect(0, bandY - bandH * 0.5, viewW, 3);
      ctx.fillRect(0, bandY + bandH * 0.5 - 3, viewW, 3);
      // Diagonal anime speed lines
      ctx.strokeStyle = 'rgba(255,232,31,0.22)';
      ctx.lineWidth = 2;
      for (let lx = -40; lx < viewW + 40; lx += 28) {
        const shift = ((1 - t) * 260) % 28;
        ctx.beginPath();
        ctx.moveTo(lx + shift, bandY - bandH * 0.5);
        ctx.lineTo(lx + shift - 22, bandY + bandH * 0.5);
        ctx.stroke();
      }
      ctx.font = `900 18px ${UI_FONT}`;
      ctx.textAlign = 'center';
      drawOutlinedText(ctx, `★ ${b.ubCutIn.name} ★`, viewW * 0.5, bandY + 6, '#ffe81f', '#000', 4.5);
      ctx.restore();
      b.ubCutIn.timer = Math.max(0, b.ubCutIn.timer - 0.028);
    }

    if (b.waveBanner && b.waveBanner.timer > 0) {
      const wt = b.waveBanner.timer;
      const wy = viewH * 0.30;
      ctx.save();
      ctx.globalAlpha = Math.min(1, wt * 2.4);
      ctx.fillStyle = 'rgba(180,22,22,0.92)';
      ctx.fillRect(0, wy - 18, viewW, 36);
      ctx.fillStyle = '#ffe81f';
      ctx.fillRect(0, wy - 18, viewW, 2.5);
      ctx.fillRect(0, wy + 15.5, viewW, 2.5);
      ctx.font = `900 14px ${UI_FONT}`;
      ctx.textAlign = 'center';
      drawOutlinedText(ctx, b.waveBanner.text, viewW * 0.5, wy + 5, '#ffe81f', '#000', 3.6);
      ctx.restore();
      b.waveBanner.timer = Math.max(0, b.waveBanner.timer - 0.018);
    }

    // Status Banner (Cleanly below floating HUD)
    const bannerY = 66;
    if (b.targetingOrbital) {
      const oDef = window.HF_DATA.ORBITALS.find(o => o.id === b.orbitalType) || window.HF_DATA.ORBITALS[0];
      ctx.fillStyle = 'rgba(230,38,38,0.92)';
      roundRectPath(ctx, 18, bannerY, viewW - 36, 22, 7);
      ctx.fill();
      ctx.font = `900 10.5px ${UI_FONT}`;
      ctx.textAlign = 'center';
      drawOutlinedText(ctx, `TAP ANY CELL TO FIRE ${oDef.name.toUpperCase()}!`, viewW * 0.5, bannerY + 14.5, '#fff', '#000', 2.4);
    } else if (b.phase === 'resolving') {
      ctx.fillStyle = 'rgba(14,19,28,0.86)';
      roundRectPath(ctx, 20, bannerY, viewW - 40, 20, 7);
      ctx.fill();
      ctx.font = `900 9.5px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe81f';
      ctx.fillText('RESOLVING TURN • SPD (5→1) • LANE (L1→L5)', viewW * 0.5, bannerY + 13.5);
    } else if (b.overclockTurns > 0) {
      ctx.fillStyle = 'rgba(22,72,34,0.9)';
      roundRectPath(ctx, 28, bannerY, viewW - 56, 20, 7);
      ctx.fill();
      ctx.font = `900 9.5px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38e54d';
      ctx.fillText(`OVERCLOCK ACTIVE: +25% ATK (${b.overclockTurns}T)`, viewW * 0.5, bannerY + 13.5);
    }

    ctx.restore(); // end shake
    renderRadar(b);
  }

  function drawBase(ctx, x, padTop, w, padH, spriteKey, hp, maxHp, barColor, badge) {
    const img = getImg(spriteKey);
    const cy = padTop + padH * 0.52;
    const size = Math.min(w * 1.08, Math.max(78, padH * 0.58));

    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, cy + size * 0.34, size * 0.44, 10, 0, 0, Math.PI * 2);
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
    const by = padTop + 5;
    ctx.fillStyle = 'rgba(10,12,18,0.92)';
    roundRectPath(ctx, bx - 1.5, by - 1.5, bw + 3, 11, 4);
    ctx.fill();
    const fillW = Math.round(bw * Math.max(0, hp / maxHp));
    if (fillW > 0) {
      ctx.fillStyle = barColor;
      ctx.fillRect(bx, by, fillW, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(bx, by, fillW, 2.5);
    }
    ctx.font = `900 9.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    drawOutlinedText(ctx, `${badge} ${Math.max(0, hp)}`, x + w * 0.5, by + 20, '#ffffff', '#000000', 2.8);
  }

  function renderRadar(b) {
    if (!radarCtx || !radarCanvas) return;
    const rw = radarCanvas.clientWidth || 200;
    const rh = 22;
    radarCtx.clearRect(0, 0, rw, rh);
    radarCtx.fillStyle = 'rgba(13,17,24,0.88)';
    radarCtx.fillRect(0, 0, rw, rh);

    radarCtx.strokeStyle = 'rgba(255,232,31,0.4)';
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
    radarCtx.lineWidth = 1.6;
    radarCtx.strokeRect(vx + 1, 1, Math.max(14, vw - 2), rh - 2);
  }

  return { init, resize, resetCamera, focusCol, focusFrontline, getLaneBounds, screenToCell, setDragPreview, render };
})();
