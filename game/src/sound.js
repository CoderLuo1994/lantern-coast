// Small synthesised sounds: no files, just oscillators shaped by envelopes. A browser blocks audio
// until the first gesture, so the context is created lazily and stays quiet until then.

export function createSound() {
  let ctx = null;

  function context() {
    if (ctx) return ctx;
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    return ctx;
  }

  /** One shaped tone: `freq` Hz, `dur` seconds, `type` waveform, `gain` peak, optional slide to `to`. */
  function tone(freq, dur, type = 'sine', gain = 0.08, to = null) {
    const ac = context();
    if (!ac || ac.state === 'suspended') return;
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), ac.currentTime + dur);
    env.gain.setValueAtTime(0.0001, ac.currentTime);
    env.gain.exponentialRampToValueAtTime(gain, ac.currentTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(env).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  return {
    /** Call from a real gesture (a key press) so the browser lets audio start. */
    unlock() {
      const ac = context();
      if (ac && ac.state === 'suspended') ac.resume();
    },
    pickup() {
      tone(660, 0.09, 'triangle');
      setTimeout(() => tone(990, 0.12, 'triangle'), 70);
    },
    light() {
      tone(440, 0.15, 'sine');
      setTimeout(() => tone(554, 0.15, 'sine'), 120);
      setTimeout(() => tone(659, 0.3, 'sine'), 240);
    },
    wrong() {
      tone(160, 0.18, 'sawtooth', 0.05, 110);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle'), i * 160));
    },
    lose() {
      [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.06), i * 220));
    },
    splash() {
      tone(300, 0.1, 'square', 0.03, 120);
    },
  };
}
