import { ASSIST_SHOWN, KEPT_ATTEMPTS, TRAIL_TICKS } from './config.ts';
import { noVisits, trackAssists, type Assist, type Visits } from './sim/assist.ts';
import type { Level } from './sim/level.ts';
import { applyBurn, canBurn, cloneState, initialState, step } from './sim/step.ts';
import type { Burn, SimEvent, SimState, Vec } from './sim/types.ts';

export interface TrailPoint extends Vec {
  speed: number;
  /** True where the ship came out of a wormhole, so no line leads here. */
  jump?: boolean;
}

/**
 * One level being played: the live state plus everything needed to freeze,
 * rewind and restart it. No rendering, audio or input in here.
 */
export class Flight {
  readonly level: Level;
  state: SimState;
  /** Ship position one tick ago, for interpolated drawing. */
  previous: Vec;
  frozen = true;
  aiming = false;
  burns: Burn[] = [];
  trail: TrailPoint[] = [];
  /** Trails of the last few attempts, oldest first. */
  attempts: TrailPoint[][] = [];
  /** Flights given up or failed so far. */
  failures = 0;

  private visits: Visits;
  private saves: { state: SimState; trailLength: number; visits: Visits }[] = [];
  private frozenBeforeAim = true;
  /** True when the ship has flown since the last rewind, so the trail is new. */
  private flew = false;

  constructor(level: Level) {
    this.level = level;
    this.state = initialState(level);
    this.previous = { x: this.state.x, y: this.state.y };
    this.visits = noVisits(level);
  }

  get ended(): boolean {
    return this.state.status !== 'docked' && this.state.status !== 'flying';
  }

  tick(): (SimEvent | Assist)[] {
    if (this.frozen || this.ended) return [];
    const events: SimEvent[] = [];
    let assists: Assist[] = [];
    this.previous = { x: this.state.x, y: this.state.y };
    const flying = this.state.status === 'flying';
    step(this.level, this.state, events);
    const jump = events.find((e) => e.type === 'wormhole');
    if (jump) {
      this.previous = jump.exit;
      this.trail.push({ x: jump.x, y: jump.y, speed: this.speed });
      this.trail.push({ ...jump.exit, speed: this.speed, jump: true });
      // Half a visit to a field says nothing about a slingshot.
      this.visits = this.visits.map((v) => (v === null ? null : NaN));
    }
    if (flying) {
      this.flew = true;
      const launched = this.burns.length === 1 && this.state.tick === this.burns[0]!.tick + 1;
      assists = trackAssists(this.level, this.state, this.visits, launched || jump !== undefined).filter((a) => Math.abs(a.delta) >= ASSIST_SHOWN);
      if (this.state.tick % TRAIL_TICKS === 0 || this.ended) this.addTrailPoint();
    }
    if (this.ended) this.frozen = true;
    return [...events, ...assists];
  }

  /** Freeze time to aim. Returns false when no burn is possible. */
  startAim(): boolean {
    if (this.aiming) return true;
    if (!canBurn(this.level, this.state)) return false;
    this.frozenBeforeAim = this.frozen;
    this.frozen = true;
    this.aiming = true;
    return true;
  }

  cancelAim(): void {
    if (!this.aiming) return;
    this.aiming = false;
    this.frozen = this.frozenBeforeAim;
  }

  /** Fire a burn made by legalBurn and let time run. */
  fire(burn: Vec): void {
    this.saves.push({ state: cloneState(this.state), trailLength: this.trail.length, visits: [...this.visits] });
    applyBurn(this.level, this.state, burn);
    this.burns.push({ tick: this.state.tick, dx: burn.x, dy: burn.y });
    this.addTrailPoint();
    this.aiming = false;
    this.frozen = false;
  }

  toggleFreeze(): void {
    if (this.aiming || this.ended) return;
    this.frozen = !this.frozen;
  }

  /** Back to just before the last burn, or to the start if there was none. */
  rewind(): void {
    const save = this.saves.pop();
    if (!save) {
      this.restart();
      return;
    }
    this.keepAttempt();
    this.trail.length = save.trailLength;
    this.burns.pop();
    this.reset(save.state);
    this.visits = save.visits;
  }

  restart(): void {
    this.keepAttempt();
    this.trail = [];
    this.burns = [];
    this.saves = [];
    this.reset(initialState(this.level));
    this.visits = noVisits(this.level);
  }

  private reset(state: SimState): void {
    this.state = state;
    this.previous = { x: state.x, y: state.y };
    this.frozen = true;
    this.aiming = false;
  }

  private keepAttempt(): void {
    if (this.flew && this.state.status !== 'won') this.failures += 1;
    if (this.flew && this.trail.length > 1) {
      this.attempts.push([...this.trail]);
      if (this.attempts.length > KEPT_ATTEMPTS) this.attempts.shift();
    }
    this.flew = false;
  }

  private get speed(): number {
    return Math.sqrt(this.state.vx * this.state.vx + this.state.vy * this.state.vy);
  }

  private addTrailPoint(): void {
    const { x, y } = this.state;
    this.trail.push({ x, y, speed: this.speed });
  }
}
