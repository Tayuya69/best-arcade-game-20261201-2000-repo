// Tiny WebAudio synth: no audio files, every blip is an oscillator shaped
// in code. Silent until the first gesture, and never throws in headless runs.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function blip(freq, seconds, type, gain, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(amp).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // A sound that cannot play is never a reason to stop the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    pickup(combo) {
      blip(520 + Math.min(combo, 8) * 60, 0.16, 'sine', 0.12, 940);
    },
    nearMiss() {
      blip(880, 0.1, 'triangle', 0.08, 1320);
    },
    hit() {
      blip(220, 0.3, 'sawtooth', 0.14, 55);
    },
    wave() {
      blip(330, 0.35, 'triangle', 0.1, 660);
    },
    dash() {
      blip(180, 0.18, 'sawtooth', 0.1, 720);
    },
    over() {
      blip(392, 0.22, 'sine', 0.12, 392);
      setTimeout(() => blip(311, 0.3, 'sine', 0.12, 311), 220);
      setTimeout(() => blip(262, 0.5, 'sine', 0.12, 196), 480);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
