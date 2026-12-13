/* Helldiver Frontline — Juicy Animated Grid & Radar Minimap Renderer (v0.2.0) */
window.HF_RENDERER = (function () {
  const BASE_W = 88;
  const CELL_W = 66;
  const SKY_RATIO = 0.22;

  const imgCache = {};
  let mainCanvas = null, mainCtx = null;
  let radarCanvas = null, radarCtx = null;
  let camX = 0, targetCamX = 0, velX = 0;
  let maxCamX = 0, worldW = 800;
  let viewW = 420, viewH = 320;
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
    viewH = Math.max(220, Math.round(rect.height));
    mainCanvas.width = viewW * dpr;
    mainCanvas.height = viewH * dpr;
    mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (radarCanvas && radarCanvas.parentElement) {
      const rRect = radarCanvas.parentElement.getBoundingClientRect();
      radarCanvas.width = Math.max(200, Math.round(rRect.width)) * dpr;
      radarCanvas.height = 30 * dpr;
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
    const skyH = Math.round(viewH * SKY_RATIO);
    const gridH = viewH - skyH - 6;
    const rowH = gridH / b.rows;
    return { skyH, gridH, rowH };
  }

  function cellCenter(b, row, col) {
    const { skyH, rowH } = getGridMetrics(b);
    return {
      x: BASE_W + (col + 0.5) * CELL_W,
      y: skyH + (row + 0.5) * rowH,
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
    const { skyH, rowH } = getGridMetrics(b);
    if (y < skyH) return;
    const row = Math.floor((y - skyH) / rowH);
    const col = Math.floor((x - BASE_W) / CELL_W);
    if (row >= 0 && row < b.rows && col >= 0 && col < b.cols) {
      onCellTapCb(row, col);
    }
  }

  function render(ts) {
    const b = window.HF_ENGINE.getBattle();
    if (!b || !mainCtx) return;

    recalcWorldBounds();
    if (!isDragging) {
      camX += (targetCamX - camX) * 0.16;
    }

    const ctx = mainCtx;
    const { skyH, gridH, rowH } = getGridMetrics(b);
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

    // 1. Planetary Backdrop with Parallax
    const bgImg = getImg(b.stage.bg);
    if (bgImg) {
      const scale = Math.max((viewW + maxCamX * 0.3) / bgImg.width, viewH / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, -camX * 0.25, 0, dw, dh);
      const grad = ctx.createLinearGradient(0, skyH - 10, 0, viewH);
      grad.addColorStop(0, 'rgba(11,13,16,0.18)');
      grad.addColorStop(0.25, 'rgba(11,13,16,0.48)');
      grad.addColorStop(1, 'rgba(11,13,16,0.68)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, skyH - 10, viewW, viewH - skyH + 10);
    } else {
      ctx.fillStyle = '#151921';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    // 2. Tactical Cell Grid (1-5 Rows × 10-14 Cols)
    const selDef = b.selectedCardId ? window.HF_DATA.getUnitById(b.selectedCardId) : null;
    const pulse = 0.55 + 0.35 * Math.sin((ts || 0) * 0.006);

    for (let r = 0; r < b.rows; r++) {
      const ry = skyH + r * rowH;
      ctx.fillStyle = r === b.selectedRow ? 'rgba(255,232,31,0.09)' : (r % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)');
      ctx.fillRect(BASE_W, ry, b.cols * CELL_W, rowH);

      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(BASE_W, ry);
      ctx.lineTo(BASE_W + b.cols * CELL_W, ry);
      ctx.stroke();

      for (let c = 0; c < b.cols; c++) {
        const cx = BASE_W + c * CELL_W;
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.strokeRect(cx + 0.5, ry + 0.5, CELL_W - 1, rowH - 1);

        if (b.phase === 'player' && !b.targetingOrbital && selDef) {
          if (window.HF_ENGINE.canDeployCardAt(selDef.id, r, c).ok) {
            const isAir = selDef.layer === 'air';
            ctx.fillStyle = isAir ? `rgba(45,226,230,${0.12 + pulse * 0.1})` : `rgba(255,232,31,${0.12 + pulse * 0.1})`;
            ctx.fillRect(cx + 2, ry + 2, CELL_W - 4, rowH - 4);
            ctx.strokeStyle = isAir ? 'rgba(45,226,230,0.85)' : 'rgba(255,232,31,0.85)';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(cx + 2, ry + 2, CELL_W - 4, rowH - 4);
          }
        }
      }
    }

    // Midfield Wall-to-Midfield divider
    const midX = BASE_W + b.midCol * CELL_W;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,232,31,0.5)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midX, skyH);
    ctx.lineTo(midX, skyH + gridH);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,232,31,0.85)';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MIDFIELD', midX, skyH - 3);

    // 3. Telegraphed Next-Turn Enemy Breaches
    (b.nextBreaches || []).forEach(br => {
      const bx = BASE_W + br.col * CELL_W;
      const by = skyH + br.row * rowH;
      ctx.fillStyle = `rgba(255,59,59,${0.15 + pulse * 0.18})`;
      ctx.fillRect(bx + 3, by + 3, CELL_W - 6, rowH - 6);
      ctx.fillStyle = br.isAir ? '#2de2e6' : '#ff5252';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(br.isAir ? 'AIR !' : 'BREACH !', bx + CELL_W * 0.5, by + rowH - 6);
    });

    // 4. Dropped Supply Pods (Midfield objective!)
    (b.supplyPods || []).forEach(pod => {
      const pos = cellCenter(b, pod.row, pod.col);
      const bobY = Math.sin((ts || 0) * 0.007) * 3;
      const podImg = getImg('prop_pod');
      const sz = Math.min(44, rowH * 0.72);
      ctx.fillStyle = `rgba(56,229,77,${0.2 + pulse * 0.18})`;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + 4, sz * 0.48, 0, Math.PI * 2);
      ctx.fill();
      if (podImg) {
        ctx.drawImage(podImg, pos.x - sz * 0.5, pos.y - sz * 0.5 + bobY, sz, sz);
      }
      ctx.fillStyle = '#38e54d';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+160R', pos.x, pos.y - sz * 0.52 + bobY);
    });

    // 5. Inspected Unit Cross-Lane Attack Range Overlay
    if (b.inspectedUid) {
      const ins = b.entities.find(e => e.uid === b.inspectedUid && e.hp > 0);
      if (ins) {
        const rangeCells = window.HF_ENGINE.getAttackRangeCells(ins, ins.row, ins.col, ins.team);
        rangeCells.forEach(rc => {
          const rx = BASE_W + rc.c * CELL_W;
          const ry = skyH + rc.r * rowH;
          ctx.fillStyle = ins.team === 'player' ? 'rgba(45,226,230,0.22)' : 'rgba(255,59,59,0.24)';
          ctx.fillRect(rx + 2, ry + 2, CELL_W - 4, rowH - 4);
        });
      }
    }

    // 6. LHS Super Earth Base & RHS Enemy Base
    drawBase(ctx, 4, skyH, BASE_W - 8, gridH, 'base_se', b.playerBaseHp, b.playerBaseMaxHp, '#38e54d', `LV.${b.baseLv}`);
    drawBase(ctx, BASE_W + b.cols * CELL_W + 4, skyH, BASE_W - 8, gridH, b.stage.enemyBaseSprite, b.enemyBaseHp, b.enemyBaseMaxHp, '#ff3b3b', 'ENEMY');

    // 7. Render Entities with Smooth Interpolation, Walk Hop, Hellpod Drop & Recoil!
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
      const maxSprite = Math.min(CELL_W * 0.94, Math.max(38, rowH * (ent.isBoss ? 1.18 : 0.9)));
      const hopY = moving ? -Math.abs(Math.sin(Math.min(1, Math.abs(dCol)) * Math.PI)) * 10 : 0;
      const liftY = (isAir ? -Math.min(18, rowH * 0.28) + idleBob * 3.5 : hopY) - ent.dropAnim * 85;
      const drawX = pos.x + (ent.recoil || 0);

      // Ground shadow
      ctx.fillStyle = isAir ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.44)';
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + rowH * 0.32, maxSprite * 0.34, Math.max(4, rowH * 0.1), 0, 0, Math.PI * 2);
      ctx.fill();

      // Active Acting Ring during END TURN
      if (b.actingUid === ent.uid) {
        ctx.strokeStyle = '#ffe81f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + rowH * 0.26, maxSprite * 0.44, Math.max(8, rowH * 0.16), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (b.inspectedUid === ent.uid) {
        ctx.strokeStyle = '#2de2e6';
        ctx.lineWidth = 2;
        ctx.strokeRect(BASE_W + ent.col * CELL_W + 2, skyH + ent.row * rowH + 2, CELL_W - 4, rowH - 4);
      }

      // Draw Carbot-Chibi Sprite
      const sp = getImg(ent.sprite);
      const drawY = pos.y + liftY - maxSprite * 0.46;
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

      // HP Bar
      const bw = Math.min(46, CELL_W - 14);
      const bx = drawX - bw * 0.5;
      const by = drawY - 6;
      const pct = Math.max(0, ent.hp / ent.maxHp);
      ctx.fillStyle = '#0b0d10';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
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

    // 8. Animated Projectiles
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

    // 9. Particles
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

    // 10. Big VFX (Hellpod Streak, Boom, 500kg, Laser Sweep, EMS Dome)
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

    // 11. Floating Combat Numbers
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

    // Banners
    if (b.targetingOrbital) {
      const oDef = window.HF_DATA.ORBITALS.find(o => o.id === b.orbitalType) || window.HF_DATA.ORBITALS[0];
      ctx.fillStyle = 'rgba(255,59,59,0.92)';
      ctx.fillRect(0, 0, viewW, 24);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`TAP ANY CELL TO FIRE ${oDef.name.toUpperCase()}!`, viewW * 0.5, 16);
    } else if (b.phase === 'resolving') {
      ctx.fillStyle = 'rgba(16,20,28,0.85)';
      ctx.fillRect(0, 0, viewW, 22);
      ctx.fillStyle = '#ffe81f';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RESOLVING TURN: SPEED (5→1) • LANE PRIORITY (L1→L5)', viewW * 0.5, 15);
    } else if (b.overclockTurns > 0) {
      ctx.fillStyle = 'rgba(29,77,39,0.88)';
      ctx.fillRect(0, 0, viewW, 20);
      ctx.fillStyle = '#38e54d';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SUPPLY OVERCLOCK ACTIVE: +25% ALLY ATK (${b.overclockTurns}T)`, viewW * 0.5, 14);
    }

    ctx.restore(); // end shake
    renderRadar(b);
  }

  function drawBase(ctx, x, skyH, w, gridH, spriteKey, hp, maxHp, barColor, badge) {
    const img = getImg(spriteKey);
    const cy = skyH + gridH * 0.5;
    const size = Math.min(w * 1.05, Math.max(72, gridH * 0.55));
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
    const bw = w - 10;
    const bx = x + 5;
    const by = skyH + 4;
    ctx.fillStyle = 'rgba(11,13,16,0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 10);
    ctx.fillStyle = barColor;
    ctx.fillRect(bx, by, Math.round(bw * Math.max(0, hp / maxHp)), 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${badge} ${Math.max(0, hp)}`, x + w * 0.5, by + 20);
  }

  function renderRadar(b) {
    if (!radarCtx || !radarCanvas) return;
    const rw = radarCanvas.clientWidth || 260;
    const rh = 30;
    radarCtx.clearRect(0, 0, rw, rh);
    radarCtx.fillStyle = '#0d1117';
    radarCtx.fillRect(0, 0, rw, rh);

    radarCtx.strokeStyle = 'rgba(255,232,31,0.35)';
    radarCtx.beginPath();
    radarCtx.moveTo(rw * 0.5, 2);
    radarCtx.lineTo(rw * 0.5, rh - 2);
    radarCtx.stroke();

    radarCtx.fillStyle = '#38e54d';
    radarCtx.fillRect(2, 4, 5, rh - 8);
    radarCtx.fillStyle = '#ff3b3b';
    radarCtx.fillRect(rw - 7, 4, 5, rh - 8);

    // Supply pod blips
    (b.supplyPods || []).forEach(p => {
      const fx = (BASE_W + (p.col + 0.5) * CELL_W) / worldW;
      const fy = (p.row + 0.5) / b.rows;
      radarCtx.fillStyle = '#38e54d';
      radarCtx.fillRect(Math.round(fx * rw) - 2, Math.round(4 + fy * (rh - 8)) - 2, 4, 4);
    });

    b.entities.forEach(e => {
      if (e.hp <= 0) return;
      const fx = (BASE_W + (e.col + 0.5) * CELL_W) / worldW;
      const fy = (e.row + 0.5) / b.rows;
      radarCtx.fillStyle = e.team === 'player' ? (e.layer === 'air' ? '#2de2e6' : '#ffe81f') : (e.isBoss ? '#ff00ff' : '#ff3b3b');
      radarCtx.fillRect(Math.round(fx * rw) - 2, Math.round(4 + fy * (rh - 8)) - 2, e.isBoss ? 5 : 4, e.isBoss ? 5 : 4);
    });

    const vx = (camX / worldW) * rw;
    const vw = Math.min(rw, (viewW / worldW) * rw);
    radarCtx.strokeStyle = '#ffffff';
    radarCtx.lineWidth = 1.5;
    radarCtx.strokeRect(vx + 1, 1.5, Math.max(16, vw - 2), rh - 3);
  }

  return { init, resize, resetCamera, focusCol, focusFrontline, render };
})();
