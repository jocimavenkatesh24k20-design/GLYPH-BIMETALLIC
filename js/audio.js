/**
 * GLYPH BIMETALLIC — Phase 19: Procedural Web Audio Sound Effects
 * Zero-dependency synthesizer for tactile UI & stealth feedback.
 */
const SoundFX = (() => {
  let ctx = null;

  function ensureContext() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = "sine", gainVal = 0.08, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    nodeToggle(active) {
      tone(active ? 520 : 340, 0.14, "triangle", 0.09);
      tone(active ? 780 : 260, 0.18, "sine", 0.06, 0.05);
    },
    latchEngage() {
      tone(220, 0.12, "square", 0.05);
      tone(660, 0.24, "triangle", 0.08, 0.06);
    },
    corePickup() {
      tone(523, 0.16, "sine", 0.09, 0);
      tone(659, 0.16, "sine", 0.09, 0.08);
      tone(784, 0.28, "triangle", 0.1, 0.16);
    },
    hazardTick() {
      tone(190, 0.1, "sawtooth", 0.045);
    },
    win() {
      tone(440, 0.2, "triangle", 0.09, 0);
      tone(554, 0.2, "triangle", 0.09, 0.1);
      tone(659, 0.25, "triangle", 0.1, 0.2);
      tone(880, 0.45, "sine", 0.11, 0.3);
    },
    lose() {
      tone(260, 0.25, "sawtooth", 0.07, 0);
      tone(195, 0.3, "sawtooth", 0.07, 0.14);
      tone(130, 0.45, "square", 0.06, 0.28);
    },
  };
})();
