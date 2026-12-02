/**
 * Background music, synthesised live with the Web Audio API: no audio files, nothing to
 * license, nothing to download. Four original loops, each a tiny 16-step sequencer driving
 * drum, bass, chord and melody voices.
 *
 * Browsers only allow audio after a user gesture, so call `play()` from a click/tap handler.
 */

export interface TrackInfo { id: string; name: string }

interface Track extends TrackInfo {
  bpm: number;
  swing: number; // 0..0.5 of a 16th, applied to off-beat 16ths
  /** chord per bar, as MIDI notes */
  chords: number[][];
  /** called for each 16th step; schedule notes via the voices */
  step: (v: Voices, s: number, bar: number, chord: number[], t: number, d: number) => void;
}

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

/* ------------------------------------------------------------------ voices */

class Voices {
  private ctx: AudioContext;
  private out: AudioNode;
  private noise: AudioBuffer;

  constructor(ctx: AudioContext, out: AudioNode, noise: AudioBuffer) {
    this.ctx = ctx;
    this.out = out;
    this.noise = noise;
  }

  private env(t: number, peak: number, attack: number, decay: number, dest: AudioNode = this.out) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(dest);
    return g;
  }

  private filter(type: BiquadFilterType, freq: number, dest: AudioNode, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(dest);
    return f;
  }

  private noiseSrc(t: number, dur: number, dest: AudioNode) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.connect(dest);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  }

  kick(t: number, level = 0.9) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    o.connect(this.env(t, level, 0.003, 0.32));
    o.start(t);
    o.stop(t + 0.4);
  }

  snare(t: number, level = 0.35) {
    this.noiseSrc(t, 0.18, this.filter('highpass', 1400, this.env(t, level, 0.002, 0.16)));
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 190;
    o.connect(this.env(t, level * 0.6, 0.002, 0.08));
    o.start(t);
    o.stop(t + 0.12);
  }

  hat(t: number, level = 0.12, open = false) {
    this.noiseSrc(t, open ? 0.25 : 0.05, this.filter('highpass', 7500, this.env(t, level, 0.001, open ? 0.22 : 0.045)));
  }

  clap(t: number, level = 0.25) {
    for (const off of [0, 0.012, 0.024]) {
      this.noiseSrc(t + off, 0.1, this.filter('bandpass', 1500, this.env(t + off, level, 0.002, 0.1), 1.2));
    }
  }

  tone(t: number, note: number, dur: number, opts: {
    type?: OscillatorType; level?: number; attack?: number; cutoff?: number; detune?: number;
  } = {}) {
    const { type = 'triangle', level = 0.2, attack = 0.01, cutoff = 4000, detune = 0 } = opts;
    const dest = this.filter('lowpass', cutoff, this.env(t, level, attack, Math.max(0.05, dur)));
    for (const d of detune ? [-detune, detune] : [0]) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = midi(note);
      o.detune.value = d;
      o.connect(dest);
      o.start(t);
      o.stop(t + attack + dur + 0.1);
    }
  }

  chord(t: number, notes: number[], dur: number, opts: Parameters<Voices['tone']>[3] = {}) {
    for (const n of notes) this.tone(t, n, dur, { level: 0.07, attack: 0.12, ...opts });
  }

  crackle(t: number, d: number) {
    if (Math.random() < 0.35) this.noiseSrc(t + Math.random() * d, 0.01, this.filter('bandpass', 3000, this.env(t, 0.03, 0.001, 0.01), 2));
  }
}

/* ------------------------------------------------------------------ tracks */

// Chords as MIDI notes (C4 = 60).
const TRACKS: Track[] = [
  {
    id: 'techno',
    name: 'Techno',
    bpm: 128,
    swing: 0,
    chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], // Am Am F G
    step(v, s, bar, chord, t, d) {
      // Four-on-the-floor, clap on 2 & 4, 16th closed hats with an open hat on every off-beat.
      if (s % 4 === 0) v.kick(t, 1);
      if (s === 4 || s === 12) v.clap(t, 0.22);
      v.hat(t, s % 4 === 2 ? 0.09 : 0.04, s % 4 === 2);
      // Rolling off-beat bass whose filter opens over an 8-bar build, then resets.
      const sweep = 260 + 1100 * ((bar % 8) / 7);
      if (s % 4 !== 0) v.tone(t, chord[0] - 24 + (s % 4 === 3 ? 12 : 0), d * 0.9, { type: 'sawtooth', level: 0.13, attack: 0.002, cutoff: sweep });
      // Minor stabs on the off-beat 8ths of every other bar.
      if (bar % 2 === 1 && (s === 2 || s === 6 || s === 10 || s === 14)) {
        v.chord(t, chord.map((n) => n + 12), d * 0.9, { type: 'sawtooth', level: 0.045, attack: 0.003, cutoff: 1800 + sweep });
      }
      // A little acid-style lead in the second half of each 8-bar phrase.
      const lead = [0, 12, 7, 12, 3, 12, 7, 15];
      if (bar % 8 >= 4 && s % 2 === 0) v.tone(t, chord[0] + lead[(s / 2) % 8], d * 0.8, { type: 'square', level: 0.035, attack: 0.002, cutoff: 900 + sweep * 1.5 });
    },
  },
  {
    id: 'lofi',
    name: 'Lo-fi',
    bpm: 80,
    swing: 0.28,
    chords: [[65, 69, 72, 76], [64, 67, 71, 74], [62, 65, 69, 72], [60, 64, 67, 71]], // Fmaj7 Em7 Dm7 Cmaj7
    step(v, s, _bar, chord, t, d) {
      if (s === 0 || s === 7 || s === 10) v.kick(t, 0.7);
      if (s === 4 || s === 12) v.snare(t, 0.22);
      if (s % 2 === 0) v.hat(t, 0.06);
      if (s === 0) v.chord(t, chord, d * 15, { type: 'triangle', cutoff: 1100, attack: 0.08 });
      if (s === 0 || s === 8) v.tone(t, chord[0] - 24, d * 6, { type: 'sine', level: 0.28 });
      if ([3, 6, 11, 14].includes(s)) v.tone(t, chord[(s >> 2) % chord.length] + 12, d * 2, { type: 'sine', level: 0.06, attack: 0.005 });
      v.crackle(t, d);
    },
  },
  {
    id: 'chiptune',
    name: '8-bit',
    bpm: 140,
    swing: 0,
    chords: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]], // C G Am F
    step(v, s, bar, chord, t, d) {
      if (s % 4 === 0) v.kick(t, 0.55);
      if (s === 4 || s === 12) v.snare(t, 0.2);
      if (s % 2 === 1) v.hat(t, 0.05);
      v.tone(t, chord[s % 3] + (s >= 8 ? 12 : 0), d * 0.8, { type: 'square', level: 0.05, attack: 0.002, cutoff: 6000 });
      if (s % 2 === 0) v.tone(t, chord[0] - 24 + (s % 4 === 2 ? 12 : 0), d * 1.6, { type: 'triangle', level: 0.18, attack: 0.002 });
      const melody = [0, 2, 4, 2, 7, 4, 2, 0];
      if (s % 4 === 0 && bar % 2 === 1) v.tone(t, chord[0] + 12 + melody[(s / 2 + bar) % 8], d * 3, { type: 'square', level: 0.045, attack: 0.002 });
    },
  },
  {
    id: 'synthwave',
    name: 'Synthwave',
    bpm: 104,
    swing: 0,
    chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], // Am F C G
    step(v, s, _bar, chord, t, d) {
      if (s % 4 === 0) v.kick(t, 0.85);
      if (s === 4 || s === 12) { v.snare(t, 0.3); v.clap(t, 0.15); }
      if (s % 2 === 1) v.hat(t, 0.07, s % 4 === 3);
      if (s % 2 === 0) v.tone(t, chord[0] - 24 + (s % 4 === 2 ? 12 : 0), d * 1.7, { type: 'sawtooth', level: 0.12, attack: 0.003, cutoff: 700 });
      if (s === 0) v.chord(t, chord.map((n) => n + 12), d * 15.5, { type: 'sawtooth', cutoff: 1600, detune: 9, attack: 0.25 });
      const arp = [0, 1, 2, 1];
      v.tone(t, chord[arp[s % 4]] + 24, d * 0.7, { type: 'triangle', level: 0.05, attack: 0.003, cutoff: 5000 });
    },
  },
  {
    id: 'ambient',
    name: 'Daydream',
    bpm: 68,
    swing: 0,
    chords: [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 69]], // Dmaj7 Bm7 Gmaj7 A6
    step(v, s, bar, chord, t, d) {
      if (s === 0) {
        v.chord(t, chord, d * 18, { type: 'sine', attack: 1.2, level: 0.08 });
        v.tone(t, chord[0] - 24, d * 15, { type: 'sine', level: 0.22, attack: 0.6 });
      }
      const bells = [0, 5, 9, 12, 14];
      const pentatonic = [0, 2, 4, 7, 9];
      if (bells.includes(s)) {
        const n = chord[0] + 12 + pentatonic[(s + bar * 3) % pentatonic.length];
        v.tone(t, n, d * 6, { type: 'sine', level: 0.05, attack: 0.004 });
      }
      if (s === 8 && bar % 2 === 1) v.hat(t, 0.03, true);
    },
  },
];

export const TRACK_LIST: TrackInfo[] = TRACKS.map(({ id, name }) => ({ id, name }));

/* ------------------------------------------------------------------ engine */

class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices: Voices | null = null;
  private timer: number | null = null;
  private track: Track | null = null;
  private stepIndex = 0;
  private nextTime = 0;
  private listeners = new Set<() => void>();
  private waitingForGesture = false;

  private ensure() {
    if (this.ctx) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(comp);
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    this.master = master;
    this.voices = new Voices(ctx, master, noise);
    ctx.onstatechange = () => this.listeners.forEach((fn) => fn());
  }

  /** 'running' = audible; 'suspended' = waiting for a tap (autoplay rules); 'none' = never started. */
  state(): AudioContextState | 'none' {
    return this.ctx?.state ?? 'none';
  }

  /** Re-render hook: called whenever the audio state changes. Returns an unsubscribe function. */
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /**
   * Call inside a click/tap handler (e.g. "Unwrap") to get permission to play sound later,
   * when the story actually starts after the data has loaded.
   */
  unlock() {
    this.ensure();
    void this.ctx!.resume();
  }

  /**
   * Browsers keep audio suspended until the visitor interacts with the page (e.g. right after
   * the GitHub sign-in redirect). Resume on the first tap or key press anywhere.
   */
  private resumeOnFirstGesture() {
    if (this.waitingForGesture || !this.ctx || this.ctx.state === 'running') return;
    this.waitingForGesture = true;
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const resume = () => {
      events.forEach((e) => window.removeEventListener(e, resume, true));
      this.waitingForGesture = false;
      if (this.track) void this.ctx?.resume();
    };
    events.forEach((e) => window.addEventListener(e, resume, true));
  }

  /** Start (or switch to) a track. Must be called from a user gesture the first time. */
  play(id: string) {
    this.ensure();
    const ctx = this.ctx!;
    void ctx.resume();
    this.track = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
    this.stepIndex = 0;
    this.nextTime = ctx.currentTime + 0.08;
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setTargetAtTime(0.45, ctx.currentTime, 0.4);
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 25);
    if (ctx.state !== 'running') this.resumeOnFirstGesture();
    this.listeners.forEach((fn) => fn());
  }

  stop() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, 0.15);
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.track = null;
    this.listeners.forEach((fn) => fn());
  }

  /** Pause/resume output (e.g. when the tab is hidden) without losing the track. */
  setSuspended(suspended: boolean) {
    if (!this.ctx) return;
    void (suspended ? this.ctx.suspend() : this.ctx.resume());
  }

  /** Lookahead scheduler: queue every 16th that starts within the next 120ms. */
  private schedule() {
    const ctx = this.ctx;
    const track = this.track;
    if (!ctx || !track || !this.voices) return;
    const sixteenth = 60 / track.bpm / 4;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const s = this.stepIndex % 16;
      const bar = Math.floor(this.stepIndex / 16);
      const chord = track.chords[bar % track.chords.length];
      const t = this.nextTime + (s % 2 === 1 ? track.swing * sixteenth : 0);
      track.step(this.voices, s, bar, chord, t, sixteenth);
      this.nextTime += sixteenth;
      this.stepIndex += 1;
    }
  }
}

export const music = new MusicEngine();
