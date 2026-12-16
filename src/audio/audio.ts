// All sound is generated. The context starts on the first player input.
import { Music } from './music.ts';

const HUM_FULL = 300; // u/s^2 of gravity at which the hum is loudest

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private hum: { osc: OscillatorNode; gain: GainNode } | null = null;
  private noise: AudioBuffer | null = null;
  private rush: GainNode | null = null;
  private music: Music | null = null;
  private volumes = { music: 1, effects: 1 };
  private chapter = 0;

  /** Call from an input handler. Safe to call often. */
  start(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const ctx = new AudioContext();
      const out = ctx.createGain();
      out.gain.value = 0;
      const limiter = ctx.createDynamicsCompressor();
      out.connect(limiter).connect(ctx.destination);

      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 60;
      gain.gain.value = 0;
      osc.connect(gain).connect(out);
      osc.start();

      const wind = ctx.createBufferSource();
      wind.buffer = noise;
      wind.loop = true;
      const soft = ctx.createBiquadFilter();
      soft.type = 'bandpass';
      soft.frequency.value = 520;
      const rush = ctx.createGain();
      rush.gain.value = 0;
      wind.connect(soft).connect(rush).connect(out);
      wind.start();

      this.rush = rush;
      this.ctx = ctx;
      this.out = out;
      this.noise = noise;
      this.hum = { osc, gain };
      this.music = new Music(ctx, limiter);
      this.music.setChapter(this.chapter);
      this.setVolumes(this.volumes.music, this.volumes.effects);
    } catch {
      // No audio on this device. The game plays silently.
    }
  }

  /** Both from 0 to 1. */
  setVolumes(music: number, effects: number): void {
    this.volumes = { music, effects };
    if (!this.ctx || !this.out) return;
    this.out.gain.setTargetAtTime(effects * effects * 0.6, this.ctx.currentTime, 0.02);
    this.music?.setVolume(music);
  }

  /** The music of a chapter, or 0 for the title screen. */
  setChapter(chapter: number): void {
    this.chapter = chapter;
    this.music?.setChapter(chapter);
  }

  /** Call every frame. Frozen time muffles the music. */
  update(frozen: boolean): void {
    if (this.ctx?.state === 'running') this.music?.update(frozen);
  }

  /** Silence while the page is hidden. */
  setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  /** The hum rises with the pull on the ship. Pass 0 while frozen or docked. */
  gravity(pull: number): void {
    if (!this.ctx || !this.hum) return;
    const share = Math.sqrt(Math.min(1, pull / HUM_FULL));
    const now = this.ctx.currentTime;
    this.hum.osc.frequency.setTargetAtTime(65 + 190 * share, now, 0.06);
    this.hum.gain.gain.setTargetAtTime(0.28 * share, now, 0.08);
  }

  aimStart(): void {
    this.tone(420, 420, 0.05, 0.08, 'sine');
  }

  aimTick(share: number): void {
    this.tone(300 + 500 * share, 300 + 500 * share, 0.025, 0.035, 'square');
  }

  cancel(): void {
    this.tone(360, 220, 0.12, 0.12, 'sine');
  }

  /** `share` is the burn strength from 0 to 1. */
  burn(share: number): void {
    const length = 0.28 + 0.36 * share;
    this.hiss(length, 500 + 1500 * share, 0.4 + 0.6 * share);
    this.tone(150 + 60 * share, 45, length, 0.5 + 0.45 * share, 'sine');
  }

  pickup(): void {
    this.tone(660, 660, 0.09, 0.2, 'triangle');
    this.tone(990, 990, 0.16, 0.2, 'triangle', 0.08);
  }

  postcard(): void {
    [880, 1109, 1319].forEach((f, i) => this.tone(f, f, 0.14, 0.15, 'triangle', i * 0.06));
  }

  delivery(): void {
    this.tone(170, 60, 0.14, 0.7, 'sine');
    this.hiss(0.06, 1200, 0.5);
    this.tone(784, 784, 0.22, 0.16, 'triangle', 0.08);
  }

  allDelivered(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.32, 0.2, 'triangle', 0.22 + i * 0.1));
  }

  /** A whoosh that goes up for a gain and down for a loss. */
  assist(delta: number): void {
    const share = Math.min(1, Math.abs(delta) / 80);
    const [from, to] = delta > 0 ? [330, 500 + 400 * share] : [420, 260 - 100 * share];
    this.tone(from, to, 0.3, 0.12 + 0.12 * share, 'triangle');
  }

  can(): void {
    this.tone(220, 520, 0.22, 0.3, 'sine');
    this.tone(700, 1050, 0.14, 0.14, 'triangle', 0.16);
  }

  /** One tick of an express clock. */
  clock(urgent: boolean): void {
    this.tone(urgent ? 1500 : 1100, urgent ? 1400 : 1050, 0.03, urgent ? 0.16 : 0.06, 'square');
  }

  tooFast(): void {
    this.tone(300, 300, 0.09, 0.14, 'square');
    this.tone(230, 230, 0.14, 0.14, 'square', 0.11);
  }

  /** An express package was late, or an ice cream is gone. */
  spoiled(): void {
    [392, 330, 262].forEach((f, i) => this.tone(f, f * 0.97, 0.22, 0.22, 'triangle', i * 0.16));
  }

  wormhole(): void {
    this.tone(180, 1400, 0.32, 0.24, 'sine');
    this.tone(1400, 260, 0.36, 0.18, 'triangle', 0.1);
  }

  /** Soft rushing while inside a gas cloud. `share` is 0 outside and grows with speed. */
  cloud(share: number): void {
    if (this.ctx && this.rush) this.rush.gain.setTargetAtTime(0.5 * Math.min(1, share), this.ctx.currentTime, 0.08);
  }

  crash(): void {
    this.tone(520, 70, 0.28, 0.4, 'triangle');
    this.hiss(0.35, 900, 0.5);
    this.tone(240, 190, 0.1, 0.16, 'square', 0.3);
  }

  rewind(): void {
    this.tone(260, 780, 0.16, 0.16, 'triangle');
  }

  freeze(frozen: boolean): void {
    if (frozen) this.tone(620, 380, 0.12, 0.13, 'sine');
    else this.tone(380, 620, 0.12, 0.13, 'sine');
  }

  tap(): void {
    this.tone(520, 480, 0.04, 0.12, 'triangle');
  }

  private tone(from: number, to: number, length: number, volume: number, type: OscillatorType, delay = 0): void {
    if (!this.ctx || !this.out) return;
    const at = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(this.envelope(at, length, volume));
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  private hiss(length: number, cutoff: number, volume: number): void {
    if (!this.ctx || !this.noise) return;
    const at = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(120, at + length);
    source.connect(filter).connect(this.envelope(at, length, volume));
    source.start(at, Math.random() * 0.3);
    source.stop(at + length + 0.05);
  }

  private envelope(at: number, length: number, volume: number): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
    gain.gain.setValueAtTime(0, at + length + 0.01);
    gain.connect(this.out!);
    return gain;
  }
}
