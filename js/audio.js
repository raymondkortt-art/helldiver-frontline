/* Helldiver Frontline — Punchy Tactical Web Audio SFX (v0.2.0) */
window.HF_AUDIO = (function () {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(35, slideTo), now + dur);
    gain.gain.setValueAtTime(vol || 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  return {
    setMuted(v) { muted = !!v; },
    isMuted() { return muted; },
    click() { tone(540, 0.045, 'square', 0.045, 720); },
    deploy() {
      tone(680, 0.12, 'sawtooth', 0.06, 130);
      tone(150, 0.14, 'triangle', 0.09, 60, 0.09);
    },
    step() { tone(190, 0.035, 'triangle', 0.035, 120); },
    shoot() { tone(480, 0.06, 'sawtooth', 0.055, 150); },
    sniper() {
      tone(1100, 0.16, 'sawtooth', 0.085, 120);
      tone(240, 0.12, 'square', 0.06, 70, 0.03);
    },
    rocket() {
      tone(320, 0.16, 'sawtooth', 0.07, 90);
      tone(110, 0.2, 'sawtooth', 0.09, 40, 0.08);
    },
    boom() {
      tone(135, 0.24, 'sawtooth', 0.1, 38);
      tone(95, 0.18, 'square', 0.07, 36, 0.04);
    },
    heal() {
      tone(520, 0.09, 'sine', 0.06, 740);
      tone(740, 0.11, 'sine', 0.06, 980, 0.07);
    },
    supply() {
      tone(587, 0.08, 'triangle', 0.07, 880);
      tone(880, 0.14, 'triangle', 0.08, 1175, 0.08);
    },
    upgrade() {
      tone(440, 0.08, 'square', 0.06, 580);
      tone(660, 0.13, 'square', 0.07, 880, 0.075);
    },
    orbital() {
      tone(260, 0.42, 'sawtooth', 0.12, 48);
      tone(880, 0.28, 'triangle', 0.09, 140, 0.06);
    },
    ems() {
      tone(920, 0.28, 'sine', 0.09, 260);
      tone(420, 0.22, 'square', 0.06, 180, 0.05);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.075, null, i * 0.09));
    },
    lose() {
      [340, 280, 210, 140].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.075, null, i * 0.11));
    }
  };
})();
