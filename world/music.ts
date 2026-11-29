// Sound effects generated with Web Audio (no audio files).

// ---------------------------------------------------------------- the H'ness revving
// A single-cylinder thump: each firing is a short low-frequency pulse plus a burst of exhaust
// noise; the firing rate climbs from idle, holds and drops back.
let sfx: AudioContext | null = null;
export function revEngine() {
  if (!sfx) sfx = new AudioContext();
  const ctx = sfx;
  void ctx.resume();
  const sr = ctx.sampleRate;
  const dur = 1.9;
  const buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
  const d = buf.getChannelData(0);
  let phase = 0;
  let last = -1;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    // rpm curve: idle → blip → hold → fall back
    const up = Math.min(1, Math.max(0, (t - 0.15) / 0.3));
    const down = Math.min(1, Math.max(0, (t - 0.85) / 0.7));
    const rate = 11 + 38 * (up * up * (3 - 2 * up)) * (1 - down * down * (3 - 2 * down));
    phase += rate / sr;
    if (phase >= 1) {
      phase -= 1;
      last = t;
    }
    let v = 0;
    if (last >= 0) {
      const e = t - last;
      v = Math.sin(2 * Math.PI * 48 * e) * Math.exp(-e * 26) + (Math.random() * 2 - 1) * 0.45 * Math.exp(-e * 55);
    }
    const env = Math.min(1, t / 0.05) * Math.min(1, (dur - t) / 0.25);
    d[i] = Math.tanh(v * 1.8) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = 0.7;
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start();
}
