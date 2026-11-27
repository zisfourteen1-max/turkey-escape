// All sound is synthesised with the Web Audio API — no audio files, no network.
// A little gobble, a corn ding, a knife whoosh, a thud, and a short fanfare when
// the turkey escapes. The kitchen jingle loops quietly while a run is in play.
export function createAudio() {
  let context = null;
  let muted = false;
  let jingleTimer = null;
  let jingleStep = 0;

  /** The first user gesture unlocks audio; before that every call is a no-op. */
  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  // A cheerful autumn walk, one note every 0.24 s, played by a quiet triangle wave.
  const JINGLE = [523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 784, 880, 784, 659, 587, 523];

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopJingle();
      return muted;
    },
    jump() {
      ensure();
      tone(280, 0.16, 'sine', 0.16, 0, 620);
    },
    dash() {
      ensure();
      tone(900, 0.14, 'sawtooth', 0.07, 0, 240);
    },
    corn() {
      ensure();
      tone(880, 0.09, 'triangle', 0.16);
      tone(1318, 0.12, 'triangle', 0.14, 0.07);
    },
    feather() {
      ensure();
      tone(1046, 0.1, 'triangle', 0.15);
      tone(1568, 0.16, 'triangle', 0.13, 0.08);
    },
    heart() {
      ensure();
      tone(660, 0.12, 'sine', 0.16);
      tone(990, 0.18, 'sine', 0.14, 0.1);
    },
    whoosh() {
      ensure();
      tone(1400, 0.18, 'sawtooth', 0.05, 0, 300);
    },
    hit() {
      ensure();
      tone(160, 0.22, 'square', 0.18, 0, 70);
      tone(90, 0.3, 'sine', 0.2, 0.02, 45);
    },
    spotted() {
      ensure();
      tone(220, 0.12, 'square', 0.12);
      tone(220, 0.12, 'square', 0.12, 0.14);
      tone(330, 0.2, 'square', 0.12, 0.28);
    },
    hide() {
      ensure();
      tone(500, 0.2, 'sine', 0.1, 0, 900);
    },
    caught() {
      ensure();
      tone(392, 0.22, 'sawtooth', 0.14);
      tone(311, 0.22, 'sawtooth', 0.14, 0.2);
      tone(233, 0.45, 'sawtooth', 0.16, 0.4);
    },
    escaped() {
      ensure();
      const notes = [523, 659, 784, 1046, 784, 1046, 1318];
      notes.forEach((freq, index) => tone(freq, 0.22, 'triangle', 0.16, index * 0.13));
    },
    startJingle() {
      if (!ensure() || jingleTimer !== null) return;
      jingleTimer = window.setInterval(() => {
        if (muted || !context) return;
        tone(JINGLE[jingleStep % JINGLE.length], 0.22, 'triangle', 0.045);
        jingleStep += 1;
      }, 240);
    },
    stopJingle() {
      if (jingleTimer !== null) {
        window.clearInterval(jingleTimer);
        jingleTimer = null;
      }
    },
  };
}
