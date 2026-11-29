// The room's playlist: local audio files only, played through one <audio> element
// with an analyser feeding the player's waveform. Advances to the next song when one ends.

export type Song = { name: string; url: string };

export const SONGS: Song[] = [
  { name: 'HESTER · KYOTO', url: '/music/kyoto.m4a' },
  { name: 'angelrot · backtoback', url: '/music/backtoback.m4a' },
];

export class Playlist {
  private el: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  index = 0;
  playing = false;
  onChange?: () => void;

  constructor(private songs: Song[]) {}

  get current() {
    return this.songs[this.index];
  }

  private ensure() {
    if (this.el) return;
    const el = new Audio();
    el.preload = 'none'; // nothing downloads until someone presses play
    el.src = this.current.url;
    el.addEventListener('ended', () => this.skip(1));
    const ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 64;
    ctx.createMediaElementSource(el).connect(an).connect(ctx.destination);
    this.el = el;
    this.ctx = ctx;
    this.analyser = an;
  }

  play() {
    this.ensure();
    void this.ctx!.resume();
    void this.el!.play();
    this.playing = true;
    this.onChange?.();
  }

  pause() {
    this.el?.pause();
    this.playing = false;
    this.onChange?.();
  }

  skip(d: 1 | -1) {
    this.index = (this.index + d + this.songs.length) % this.songs.length;
    if (this.el) {
      this.el.src = this.current.url;
      if (this.playing) void this.el.play();
    }
    this.onChange?.();
  }

  levels(out: Uint8Array<ArrayBuffer>) {
    if (this.analyser && this.playing) this.analyser.getByteFrequencyData(out);
    else out.fill(0);
  }
}
