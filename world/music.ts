// A tiny generated lo-fi loop (Web Audio): warm chords, soft kick + hat,
// vinyl crackle. No audio files, nothing copyrighted.

export type Track = { name: string; bpm: number; chords: number[][] };

export const TRACKS: Track[] = [
  { name: 'Den Lo-fi · Night Shift', bpm: 72, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]] },
  { name: 'Den Lo-fi · Sunday Ride', bpm: 80, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]] },
  { name: 'Den Lo-fi · Deploy Friday', bpm: 66, chords: [[50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 55, 59], [53, 57, 60, 64]] },
];

const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class LoFi {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  analyser: AnalyserNode | null = null;
  timer = 0;
  step = 0;
  next = 0;
  track = 0;
  playing = false;
  crackle: AudioBufferSourceNode | null = null;

  private ensure() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const master = ctx.createGain();
    master.gain.value = 0.0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    master.connect(lp).connect(analyser).connect(ctx.destination);
    this.master = master;
    this.analyser = analyser;
  }

  private startCrackle() {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() < 0.0015 ? (Math.random() * 2 - 1) * 0.6 : (Math.random() * 2 - 1) * 0.012;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = 0.5;
    src.connect(g).connect(this.master!);
    src.start();
    this.crackle = src;
  }

  private chord(notes: number[], t: number, dur: number) {
    const ctx = this.ctx!;
    for (const n of notes) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = freq(n);
        o.detune.value = det;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.25);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o.connect(g).connect(this.master!);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
    // bass
    const b = ctx.createOscillator();
    b.type = 'sine';
    b.frequency.value = freq(notes[0] - 12);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.12, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
    b.connect(bg).connect(this.master!);
    b.start(t);
    b.stop(t + dur);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.3);
  }

  private hat(t: number, v: number) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(hp).connect(g).connect(this.master!);
    s.start(t);
  }

  private schedule = () => {
    const ctx = this.ctx!;
    const tr = TRACKS[this.track];
    const eighth = 60 / tr.bpm / 2;
    while (this.next < ctx.currentTime + 0.3) {
      const s = this.step % 32;
      if (s % 8 === 0) this.chord(tr.chords[(s / 8) | 0], this.next, eighth * 8.2);
      if (s % 8 === 0 || s % 8 === 5) this.kick(this.next);
      if (s % 2 === 0) this.hat(this.next + (s % 4 === 2 ? eighth * 0.12 : 0), s % 4 === 2 ? 0.05 : 0.025);
      this.next += eighth;
      this.step++;
    }
  };

  play() {
    this.ensure();
    const ctx = this.ctx!;
    void ctx.resume();
    if (!this.crackle) this.startCrackle();
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 0.6);
    this.next = ctx.currentTime + 0.05;
    this.step = 0;
    window.clearInterval(this.timer);
    this.timer = window.setInterval(this.schedule, 60);
    this.playing = true;
  }

  pause() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.master!.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    window.clearInterval(this.timer);
    this.playing = false;
  }

  skip(d: 1 | -1) {
    this.track = (this.track + d + TRACKS.length) % TRACKS.length;
    if (this.playing) {
      this.step = 0;
      this.next = this.ctx!.currentTime + 0.05;
    }
  }

  levels(out: Uint8Array<ArrayBuffer>) {
    if (this.analyser && this.playing) this.analyser.getByteFrequencyData(out);
    else out.fill(0);
  }
}
