// StarShell Harvest — sound, synthesized live with WebAudio. No audio
// files are shipped: every effect is a short oscillator phrase, built the
// first time the player touches a key or the pointer so browsers allow it.
// If audio is unavailable the game plays on silently.
export function makeAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, kind, volume, slideTo) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // A blocked or torn-down context must never break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    catch() {
      tone(660, 0.12, 'sine', 0.14, 990);
    },
    sun() {
      tone(523, 0.1, 'triangle', 0.16);
      setTimeout(() => tone(784, 0.12, 'triangle', 0.16), 70);
      setTimeout(() => tone(1046, 0.18, 'triangle', 0.16), 140);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 0.18, 55);
    },
    wave() {
      tone(392, 0.12, 'sine', 0.14);
      setTimeout(() => tone(587, 0.2, 'sine', 0.14), 110);
    },
    over() {
      tone(330, 0.25, 'triangle', 0.15, 220);
      setTimeout(() => tone(220, 0.4, 'triangle', 0.15, 110), 220);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
