// A calm loop that never repeats exactly. Each chapter has its own mood.

interface Mood {
  /** MIDI note the chords are built on. */
  root: number;
  /** Seconds per eighth note. */
  step: number;
  /** Chords as semitones above the root, two bars each. */
  chords: number[][];
  /** Semitones above the root that the melody may use. */
  scale: number[];
  /** Chance of a melody note on each step. */
  density: number;
  bell: OscillatorType;
}

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];
const MINOR = [0, 3, 5, 7, 10, 12, 15, 17];
const STEPS = 16; // per chord

// The title screen uses mood 0, chapters 1 to 5.
const MOODS: Mood[] = [
  { root: 57, step: 0.34, chords: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], scale: PENTATONIC, density: 0.28, bell: 'sine' },
  { root: 60, step: 0.31, chords: [[0, 4, 7, 14], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 16]], scale: PENTATONIC, density: 0.34, bell: 'triangle' },
  { root: 55, step: 0.28, chords: [[0, 4, 9, 14], [5, 9, 12, 14], [2, 7, 9, 12], [0, 4, 7, 11]], scale: PENTATONIC, density: 0.42, bell: 'sine' },
  { root: 53, step: 0.37, chords: [[0, 4, 7, 9], [2, 5, 9, 12], [5, 7, 12, 16], [0, 4, 11, 14]], scale: PENTATONIC, density: 0.26, bell: 'sine' },
  { root: 57, step: 0.27, chords: [[0, 3, 7, 10], [5, 8, 12, 15], [3, 7, 10, 14], [7, 10, 14, 17]], scale: MINOR, density: 0.4, bell: 'triangle' },
  { root: 50, step: 0.4, chords: [[0, 7, 10, 14], [3, 7, 10, 17], [5, 8, 12, 19], [0, 3, 7, 14]], scale: MINOR, density: 0.22, bell: 'sine' },
];

const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class Music {
  private readonly ctx: AudioContext;
  private readonly volume: GainNode;
  private readonly muffle: BiquadFilterNode;
  private readonly echo: DelayNode;
  private mood = MOODS[0]!;
  private nextStep = 0;
  private nextTime = 0;
  private last = 4;

  constructor(ctx: AudioContext, out: AudioNode) {
    this.ctx = ctx;
    this.volume = ctx.createGain();
    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 500;
    this.echo = ctx.createDelay(1);
    const feedback = ctx.createGain();
    feedback.gain.value = 0.35;
    this.echo.connect(feedback).connect(this.echo);
    this.echo.connect(this.muffle);
    this.muffle.connect(this.volume).connect(out);
  }

  setVolume(volume: number): void {
    this.volume.gain.setTargetAtTime(volume * volume * 1.8, this.ctx.currentTime, 0.05);
  }

  /** 0 is the title screen. */
  setChapter(chapter: number): void {
    const mood = MOODS[chapter] ?? MOODS[0]!;
    if (mood === this.mood) return;
    this.mood = mood;
    // Start the new chapter on a fresh chord.
    this.nextStep = Math.ceil(this.nextStep / STEPS) * STEPS;
  }

  /** Call every frame. Plans a moment ahead, so slow frames are not heard. */
  update(muffled: boolean): void {
    const now = this.ctx.currentTime;
    this.muffle.frequency.setTargetAtTime(muffled ? 480 : 5200, now, muffled ? 0.12 : 0.3);
    if (this.nextTime < now) this.nextTime = now + 0.05;
    while (this.nextTime < now + 0.3) {
      this.playStep(this.nextStep, this.nextTime);
      this.nextStep += 1;
      this.nextTime += this.mood.step;
    }
  }

  private playStep(step: number, at: number): void {
    const { mood } = this;
    const { root, chords, scale } = mood;
    const beat = step % STEPS;
    const chord = chords[Math.floor(step / STEPS) % chords.length]!;
    if (beat === 0) {
      const length = STEPS * mood.step;
      for (const n of chord) this.note(root + n, at, length * 1.15, 0.05, 'triangle', length * 0.3);
    }
    if (beat === 0 || beat === 10) this.note(root + chord[0]! - 24, at, mood.step * 5, 0.17, 'sine', 0.03);
    // The melody walks by small steps and rests often.
    if (Math.random() < mood.density * (beat % 2 === 0 ? 1.3 : 0.6)) {
      this.last = Math.max(0, Math.min(scale.length - 1, this.last + Math.floor(Math.random() * 5) - 2));
      this.note(root + 12 + scale[this.last]!, at, 1.3, 0.055 + Math.random() * 0.03, mood.bell, 0.008, true);
    }
  }

  private note(note: number, at: number, length: number, volume: number, type: OscillatorType, attack: number, echo = false): void {
    const { ctx } = this;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency(note);
    osc.detune.value = (Math.random() - 0.5) * 8;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0004, at + length);
    osc.connect(gain).connect(this.muffle);
    if (echo) {
      this.echo.delayTime.setTargetAtTime(Math.min(0.95, this.mood.step * 3), at, 0.01);
      gain.connect(this.echo);
    }
    osc.start(at);
    osc.stop(at + length + 0.02);
  }
}
