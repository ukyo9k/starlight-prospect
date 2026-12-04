// Every sound is a small WebAudio oscillator, built on the fly — no audio files.
// The context is created on the first key or click, so browsers allow it.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function blip(freq, seconds, type = 'sine', gain = 0.12, slideTo = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(c.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (muted) this.stopHum();
      return muted;
    },
    isMuted() {
      return muted;
    },
    thrust(on) {
      if (muted) {
        this.stopHum();
        return;
      }
      const c = ensure();
      if (!c) return;
      if (on && !hum) {
        hum = c.createOscillator();
        const amp = c.createGain();
        hum.type = 'sawtooth';
        hum.frequency.value = 52;
        amp.gain.value = 0.035;
        hum.connect(amp).connect(c.destination);
        hum.start();
      } else if (!on && hum) {
        this.stopHum();
      }
    },
    stopHum() {
      if (hum) {
        try {
          hum.stop();
        } catch {
          // Already stopped: nothing to do.
        }
        hum = null;
      }
    },
    scan() {
      blip(880, 0.35, 'sine', 0.1, 1760);
    },
    discovered() {
      blip(523, 0.14, 'triangle', 0.12);
      setTimeout(() => blip(784, 0.22, 'triangle', 0.12), 110);
    },
    mine() {
      blip(190, 0.12, 'square', 0.07, 120);
    },
    sell() {
      blip(659, 0.12, 'triangle', 0.11);
      setTimeout(() => blip(988, 0.2, 'triangle', 0.11), 100);
    },
    warn() {
      blip(220, 0.25, 'square', 0.08, 180);
    },
    complete() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.12), i * 130));
    },
    fail() {
      blip(330, 0.5, 'sawtooth', 0.08, 110);
    },
  };
}
