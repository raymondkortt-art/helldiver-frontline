/* Helldiver Frontline — Lightweight 8-Bit Web Audio SFX */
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

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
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
    click() { tone(520, 0.05, 'square', 0.05, 680); },
    deploy() { tone(300, 0.09, 'triangle', 0.08, 520); },
    shoot() { tone(440, 0.06, 'sawtooth', 0.05, 160); },
    sniper() { tone(920, 0.14, 'sawtooth', 0.08, 140); },
    boom() { tone(140, 0.22, 'sawtooth', 0.1, 42); },
    heal() { tone(540, 0.12, 'sine', 0.06, 820); },
    upgrade() {
      tone(440, 0.08, 'square', 0.06, 560);
      setTimeout(() => tone(660, 0.12, 'square', 0.07, 880), 75);
    },
    orbital() {
      tone(220, 0.35, 'sawtooth', 0.11, 55);
      setTimeout(() => tone(780, 0.25, 'triangle', 0.08, 120), 60);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.07), i * 95));
    },
    lose() {
      [340, 280, 210, 140].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sawtooth', 0.07), i * 110));
    }
  };
})();
