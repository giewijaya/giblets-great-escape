// All sound is synthesised with the Web Audio API: no audio files, no network,
// nothing to load. A gobble, a corn pluck, a warning sting when the farmer
// closes in, a thud for a stumble, and a little escape jingle — plus a soft
// two-bar banjo-ish loop that keeps the farmyard moving.

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.16, when = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume = 0.12, when = 0, low = 400 }) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }

  // The farmyard loop: a cheerful two-bar pluck, C major pentatonic, one note
  // every 0.21 s. It starts on the first user gesture (browsers require one).
  const MELODY = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 587, 523, 0];
  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      if (note > 0) tone({ frequency: note, duration: 0.19, type: 'triangle', volume: 0.045 });
      if (musicStep % 4 === 1) tone({ frequency: 131, duration: 0.4, type: 'sine', volume: 0.05 });
    }, 210);
  }

  return {
    unlock() {
      ensure();
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone({ frequency: 300, endFrequency: 620, duration: 0.14, type: 'triangle', volume: 0.12 });
    },
    dash() {
      noise({ duration: 0.18, volume: 0.1, low: 2400 });
    },
    corn(golden) {
      tone({ frequency: golden ? 880 : 660, duration: 0.09, type: 'square', volume: 0.08 });
      tone({ frequency: golden ? 1320 : 990, duration: 0.12, type: 'square', volume: 0.07, when: 0.07 });
    },
    stumble() {
      noise({ duration: 0.22, volume: 0.18, low: 500 });
      tone({ frequency: 160, endFrequency: 70, duration: 0.25, type: 'sawtooth', volume: 0.12 });
    },
    gobble() {
      // Three quick low clucks, the turkey's own voice.
      tone({ frequency: 220, endFrequency: 140, duration: 0.09, type: 'square', volume: 0.1 });
      tone({ frequency: 200, endFrequency: 130, duration: 0.09, type: 'square', volume: 0.1, when: 0.11 });
      tone({ frequency: 240, endFrequency: 150, duration: 0.12, type: 'square', volume: 0.1, when: 0.22 });
    },
    warning() {
      tone({ frequency: 440, duration: 0.12, type: 'sawtooth', volume: 0.08 });
      tone({ frequency: 440, duration: 0.12, type: 'sawtooth', volume: 0.08, when: 0.16 });
    },
    stage() {
      tone({ frequency: 523, duration: 0.12, type: 'triangle', volume: 0.1 });
      tone({ frequency: 659, duration: 0.12, type: 'triangle', volume: 0.1, when: 0.12 });
      tone({ frequency: 784, duration: 0.2, type: 'triangle', volume: 0.1, when: 0.24 });
    },
    hide() {
      noise({ duration: 0.3, volume: 0.07, low: 900 });
    },
    escape() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((frequency, index) => tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.12, when: index * 0.13 }));
    },
    caught() {
      const notes = [392, 330, 262, 196];
      notes.forEach((frequency, index) => tone({ frequency, duration: 0.3, type: 'sawtooth', volume: 0.09, when: index * 0.18 }));
    },
  };
}
