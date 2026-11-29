// Original, fully procedural soundtrack + SFX. No external audio files, no
// copyrighted samples: every sound is synthesised live with WebAudio.
import { saveManager } from './save.js';

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

const MOODS = {
  title: {
    root: 45,
    chords: [
      [0, 3, 7, 10, 14],
      [5, 8, 12, 15, 19],
      [3, 7, 10, 14, 17],
      [-2, 2, 5, 9, 12],
    ],
    chordDur: 7.5,
    arpEvery: 0.85,
    scale: [0, 2, 3, 5, 7, 10, 12, 15],
    padGain: 0.075,
    arpGain: 0.05,
    bassGain: 0.07,
    cutoff: 820,
    noise: 0.012,
    arpType: 'sine',
  },
  station: {
    root: 41,
    chords: [
      [0, 3, 7, 10, 14],
      [5, 8, 12, 15, 19],
      [-2, 2, 5, 9, 12],
      [3, 7, 10, 14, 17],
    ],
    chordDur: 8.5,
    arpEvery: 1.15,
    scale: [0, 2, 3, 5, 7, 10, 12, 15],
    padGain: 0.06,
    arpGain: 0.038,
    bassGain: 0.06,
    cutoff: 720,
    noise: 0.014,
    arpType: 'triangle',
  },
  corridor: {
    root: 38,
    chords: [
      [0, 3, 7, 10],
      [0, 3, 6, 10],
      [-2, 1, 5, 8],
      [0, 3, 7, 11],
    ],
    chordDur: 6.5,
    arpEvery: 1.6,
    scale: [0, 3, 5, 6, 7, 10],
    padGain: 0.055,
    arpGain: 0.03,
    bassGain: 0.075,
    cutoff: 520,
    noise: 0.02,
    arpType: 'triangle',
    pulse: true,
  },
  archive: {
    root: 43,
    chords: [
      [0, 4, 7, 11, 14],
      [5, 9, 12, 16, 19],
      [-3, 2, 5, 9, 12],
      [2, 5, 9, 12, 16],
    ],
    chordDur: 8,
    arpEvery: 1.0,
    scale: [0, 2, 4, 7, 9, 11, 12, 16],
    padGain: 0.07,
    arpGain: 0.042,
    bassGain: 0.055,
    cutoff: 1100,
    noise: 0.008,
    arpType: 'sine',
  },
  core: {
    root: 36,
    chords: [
      [0, 3, 7, 10, 13],
      [0, 3, 6, 10, 13],
      [-1, 3, 6, 10, 14],
      [0, 4, 7, 10, 13],
    ],
    chordDur: 9,
    arpEvery: 1.8,
    scale: [0, 1, 3, 6, 7, 10, 13],
    padGain: 0.085,
    arpGain: 0.032,
    bassGain: 0.09,
    cutoff: 460,
    noise: 0.02,
    arpType: 'triangle',
    pulse: true,
  },
  puzzle: {
    root: 43,
    chords: [
      [0, 3, 7, 10],
      [2, 5, 8, 12],
      [-2, 2, 5, 8],
      [1, 4, 7, 11],
    ],
    chordDur: 7,
    arpEvery: 0.72,
    scale: [0, 2, 3, 6, 7, 8, 10],
    padGain: 0.045,
    arpGain: 0.03,
    bassGain: 0.04,
    cutoff: 780,
    noise: 0.012,
    arpType: 'triangle',
  },
  ending: {
    root: 43,
    chords: [
      [0, 4, 7, 11, 14],
      [2, 5, 9, 12, 16],
      [0, 4, 7, 12, 16],
      [5, 9, 12, 16, 19],
    ],
    chordDur: 8,
    arpEvery: 0.95,
    scale: [0, 2, 4, 7, 9, 11, 12, 16],
    padGain: 0.075,
    arpGain: 0.05,
    bassGain: 0.06,
    cutoff: 1200,
    noise: 0.008,
    arpType: 'sine',
  },
};

export class AudioDirector {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.mood = null;
    this.pendingMood = null;
    this.chordIndex = 0;
    this.nextChord = 0;
    this.nextArp = 0;
    this.nextPulse = 0;
    this.timer = null;
    this.muted = saveManager.settings.muted;
    this.musicVolume = saveManager.settings.music;
    this.sfxVolume = saveManager.settings.sfx;
  }

  init() {
    if (this.ctx) return this.ready;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    try {
      this.ctx = new AC();
    } catch (err) {
      console.warn('[SIGNAL07] WebAudio unavailable', err);
      return false;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicVolume * 0.9;
    this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.sfxVolume * 0.9;
    this.sfxBus.connect(this.master);
    const len = Math.floor(this.ctx.sampleRate * 2);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      data[i] = last * 3.2;
    }
    this.ready = true;
    this.timer = setInterval(() => this.tick(), 260);
    if (this.pendingMood) this.setMood(this.pendingMood);
    return true;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setVolumes({ music, sfx, muted }) {
    if (typeof music === 'number') this.musicVolume = music;
    if (typeof sfx === 'number') this.sfxVolume = sfx;
    if (typeof muted === 'boolean') this.muted = muted;
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.linearRampToValueAtTime(this.muted ? 0 : 1, t + 0.12);
    this.musicBus.gain.linearRampToValueAtTime(this.musicVolume * 0.9, t + 0.12);
    this.sfxBus.gain.linearRampToValueAtTime(this.sfxVolume * 0.9, t + 0.12);
  }

  setMood(name) {
    this.pendingMood = name;
    if (!this.ready) return;
    if (this.mood === name) return;
    this.mood = name;
    const now = this.ctx.currentTime;
    this.nextChord = now + 0.15;
    this.nextArp = now + 0.5;
    this.nextPulse = now + 1.2;
    this.chordIndex = 0;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    this.musicBus.gain.linearRampToValueAtTime(this.musicVolume * 0.9, now + 1.6);
    if (!MOODS[name]) return;
    this.playChord(now + 0.4);
    this.nextChord = now + MOODS[name].chordDur;
    this.chordIndex = 1;
  }

  tick() {
    if (!this.ready || this.ctx.state !== 'running') return;
    const mood = MOODS[this.mood];
    if (!mood) return;
    const now = this.ctx.currentTime;
    const horizon = now + 1.1;
    if (now >= this.nextChord) {
      this.playChord(this.nextChord);
      this.chordIndex = (this.chordIndex + 1) % mood.chords.length;
      this.nextChord += mood.chordDur;
    }
    while (this.nextArp < horizon) {
      this.playArp(this.nextArp, mood);
      this.nextArp += mood.arpEvery * (0.92 + Math.random() * 0.16);
    }
    if (mood.pulse) {
      while (this.nextPulse < horizon) {
        this.playPulse(this.nextPulse);
        this.nextPulse += mood.chordDur / 2;
      }
    }
  }

  playChord(when) {
    const mood = MOODS[this.mood];
    if (!mood || !this.ready) return;
    const chord = mood.chords[this.chordIndex % mood.chords.length];
    const base = mood.root;
    for (let i = 0; i < chord.length; i++) {
      const freq = midi(base + chord[i] + (i === 0 ? 0 : 12));
      const o = this.ctx.createOscillator();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = freq * (i % 2 ? 1.002 : 0.998);
      const g = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = mood.cutoff;
      filt.Q.value = 0.6;
      const peak = mood.padGain / (i * 0.35 + 1);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 1.8);
      g.gain.linearRampToValueAtTime(0.0001, when + mood.chordDur + 1.2);
      o.connect(filt);
      filt.connect(g);
      g.connect(this.musicBus);
      o.start(when);
      o.stop(when + mood.chordDur + 1.4);
    }
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.value = midi(base - 12 + chord[0]);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(mood.bassGain, when + 0.6);
    bg.gain.linearRampToValueAtTime(0.0001, when + mood.chordDur * 0.9);
    bass.connect(bg);
    bg.connect(this.musicBus);
    bass.start(when);
    bass.stop(when + mood.chordDur);
    if (mood.noise > 0) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 500 + Math.random() * 500;
      filt.Q.value = 0.9;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, when);
      ng.gain.linearRampToValueAtTime(mood.noise, when + 2.5);
      ng.gain.linearRampToValueAtTime(0.0001, when + mood.chordDur + 1);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.musicBus);
      src.start(when);
      src.stop(when + mood.chordDur + 1.2);
    }
  }

  playArp(when, mood) {
    const scale = mood.scale;
    const deg = scale[Math.floor(Math.random() * scale.length)];
    const octave = Math.random() > 0.7 ? 24 : 12;
    const freq = midi(mood.root + deg + octave);
    const o = this.ctx.createOscillator();
    o.type = mood.arpType;
    o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(mood.arpGain, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1800;
    o.connect(filt);
    filt.connect(g);
    g.connect(this.musicBus);
    o.start(when);
    o.stop(when + 1);
  }

  playPulse(when) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(96, when);
    o.frequency.exponentialRampToValueAtTime(42, when + 0.4);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.09, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.6);
    o.connect(g);
    g.connect(this.musicBus);
    o.start(when);
    o.stop(when + 0.7);
  }

  // --- SFX -----------------------------------------------------------------
  tone({ freq = 440, to = freq, dur = 0.15, type = 'square', vol = 0.12, attack = 0.005, delay = 0 }) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise({ dur = 0.12, freq = 900, q = 1.2, vol = 0.1, type = 'bandpass', delay = 0, sweep = 0 }) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  uiMove() {
    this.tone({ freq: 520, to: 620, dur: 0.05, type: 'square', vol: 0.035 });
  }
  uiSelect() {
    this.tone({ freq: 660, to: 990, dur: 0.09, type: 'square', vol: 0.055 });
    this.tone({ freq: 1320, dur: 0.06, type: 'sine', vol: 0.03, delay: 0.05 });
  }
  uiBack() {
    this.tone({ freq: 420, to: 300, dur: 0.09, type: 'triangle', vol: 0.05 });
  }
  interact() {
    this.tone({ freq: 880, to: 1180, dur: 0.07, type: 'sine', vol: 0.06 });
    this.noise({ dur: 0.05, freq: 2400, vol: 0.02 });
  }
  step() {
    this.noise({ dur: 0.06, freq: 240, q: 0.7, vol: 0.055, type: 'lowpass', sweep: -120 });
  }
  door() {
    this.noise({ dur: 0.55, freq: 300, q: 0.8, vol: 0.1, type: 'lowpass', sweep: 900 });
    this.tone({ freq: 120, to: 70, dur: 0.45, type: 'sine', vol: 0.07 });
  }
  locked() {
    this.tone({ freq: 160, to: 110, dur: 0.12, type: 'square', vol: 0.08 });
    this.tone({ freq: 150, to: 100, dur: 0.12, type: 'square', vol: 0.06, delay: 0.14 });
  }
  terminal() {
    this.tone({ freq: 300, to: 900, dur: 0.22, type: 'triangle', vol: 0.06 });
    this.tone({ freq: 1200, dur: 0.1, type: 'sine', vol: 0.03, delay: 0.14 });
  }
  tick() {
    this.tone({ freq: 1500, to: 1800, dur: 0.03, type: 'square', vol: 0.022 });
  }
  clean() {
    this.tone({ freq: 700, to: 1400, dur: 0.22, type: 'sine', vol: 0.06 });
    this.tone({ freq: 2100, dur: 0.08, type: 'sine', vol: 0.025, delay: 0.06 });
  }
  error() {
    this.tone({ freq: 200, to: 140, dur: 0.22, type: 'sawtooth', vol: 0.05 });
  }
  success() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) =>
      this.tone({ freq: f, dur: 0.3, type: 'triangle', vol: 0.07, delay: i * 0.085 }),
    );
    this.tone({ freq: 261.63, dur: 0.9, type: 'sine', vol: 0.05, delay: 0.1 });
  }
  pip() {
    const base = 900 + Math.random() * 180;
    this.tone({ freq: base, to: base * 1.45, dur: 0.09, type: 'sine', vol: 0.045 });
    this.tone({ freq: base * 1.2, to: base * 1.6, dur: 0.07, type: 'sine', vol: 0.03, delay: 0.09 });
  }
  discovery() {
    this.noise({ dur: 1.1, freq: 200, vol: 0.06, type: 'lowpass', sweep: 2600 });
    this.tone({ freq: 130.81, to: 523.25, dur: 1.0, type: 'sine', vol: 0.08 });
    [659.25, 987.77, 1318.5].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.6, type: 'sine', vol: 0.04, delay: 0.35 + i * 0.12 }),
    );
  }
  powerUp() {
    this.noise({ dur: 1.4, freq: 80, vol: 0.08, type: 'lowpass', sweep: 1800 });
    this.tone({ freq: 60, to: 120, dur: 1.5, type: 'sawtooth', vol: 0.03 });
    this.tone({ freq: 440, to: 880, dur: 0.8, type: 'sine', vol: 0.04, delay: 0.5 });
  }
  save() {
    [523.25, 783.99].forEach((f, i) =>
      this.tone({ freq: f, dur: 0.35, type: 'sine', vol: 0.05, delay: i * 0.1 }),
    );
  }
  type() {
    this.tone({ freq: 1800 + Math.random() * 400, dur: 0.018, type: 'square', vol: 0.008 });
  }
}

export const audio = new AudioDirector();
