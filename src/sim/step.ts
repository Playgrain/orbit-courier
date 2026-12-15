import {
  FIELD_H,
  FIELD_W,
  LOST_MARGIN,
  LOST_SECONDS,
  MAILBOX_RADIUS,
  MAX_BURN,
  PICKUP_RADIUS,
  SHIP_RADIUS,
  TICKS_PER_SECOND,
} from '../config.ts';
import { burnCost } from './burn.ts';
import { gravityAt } from './gravity.ts';
import { positionAt, velocityAt, type Level, type Path } from './level.ts';
import type { SimEvent, SimState, Vec } from './types.ts';

const DT = 1 / TICKS_PER_SECOND;
const LOST_TICKS = LOST_SECONDS * TICKS_PER_SECOND;

export function initialState(level: Level): SimState {
  const dock = positionAt(level.station, 0);
  return {
    tick: 0,
    status: 'docked',
    x: dock.x,
    y: dock.y,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    fuel: level.def.fuel,
    burns: 0,
    packages: level.def.packages.map(() => 'waiting'),
    postcard: false,
    outTicks: 0,
    progressTick: 0,
  };
}

export function cloneState(state: SimState): SimState {
  return { ...state, packages: [...state.packages] };
}

export function canBurn(state: SimState): boolean {
  return (state.status === 'docked' || state.status === 'flying') && state.fuel > 0;
}

/** Apply a burn at the current tick. The burn must come from legalBurn. */
export function applyBurn(level: Level, state: SimState, burn: Vec): void {
  const cost = burnCost(burn);
  if (!canBurn(state) || cost > state.fuel || cost > MAX_BURN) {
    throw new Error(`Illegal burn at tick ${state.tick}`);
  }
  if (state.status === 'docked') {
    // Leaving the dock keeps the speed of the station.
    const dock = velocityAt(level.station, state.tick);
    const pull = gravityAt(level, state.x, state.y, state.tick);
    state.status = 'flying';
    state.vx = dock.x;
    state.vy = dock.y;
    state.ax = pull.x;
    state.ay = pull.y;
    state.progressTick = state.tick;
  }
  state.vx += burn.x;
  state.vy += burn.y;
  state.fuel -= cost;
  state.burns += 1;
}

/**
 * First moment (0 to 1) within a step at which the ship is inside `radius` of a
 * target, or Infinity. Both move in a straight line during the step.
 */
export function entryTime(from: Vec, to: Vec, targetFrom: Vec, targetTo: Vec, radius: number): number {
  const px = from.x - targetFrom.x;
  const py = from.y - targetFrom.y;
  const c = px * px + py * py - radius * radius;
  if (c <= 0) return 0;
  const dx = to.x - targetTo.x - px;
  const dy = to.y - targetTo.y - py;
  const a = dx * dx + dy * dy;
  const b = px * dx + py * dy;
  if (a === 0 || b >= 0) return Infinity;
  const root = b * b - a * c;
  if (root < 0) return Infinity;
  const t = (-b - Math.sqrt(root)) / a;
  return t <= 1 ? t : Infinity;
}

/** Advance the simulation by one tick. Flight and prediction both use this. */
export function step(level: Level, state: SimState, events?: SimEvent[]): void {
  if (state.status === 'docked') {
    state.tick += 1;
    const dock = positionAt(level.station, state.tick);
    state.x = dock.x;
    state.y = dock.y;
    return;
  }
  if (state.status !== 'flying') return;

  // Velocity Verlet, with gravity taken from where the bodies are at each end.
  const t0 = state.tick;
  const t1 = t0 + 1;
  const from = { x: state.x, y: state.y };
  const to = {
    x: state.x + state.vx * DT + 0.5 * state.ax * DT * DT,
    y: state.y + state.vy * DT + 0.5 * state.ay * DT * DT,
  };
  const pull = gravityAt(level, to.x, to.y, t1);
  state.vx += 0.5 * (state.ax + pull.x) * DT;
  state.vy += 0.5 * (state.ay + pull.y) * DT;
  state.ax = pull.x;
  state.ay = pull.y;
  state.x = to.x;
  state.y = to.y;
  state.tick = t1;

  const entry = (path: Path, radius: number): number =>
    entryTime(from, to, positionAt(path, t0), positionAt(path, t1), radius);

  let crashTime = Infinity;
  let crashBody = -1;
  level.bodies.forEach((body, i) => {
    const t = entry(body.path, body.radius + SHIP_RADIUS);
    if (t < crashTime) {
      crashTime = t;
      crashBody = i;
    }
  });

  // Anything reached before the crash still counts.
  if (!state.postcard && entry(level.postcard, PICKUP_RADIUS) < crashTime) {
    state.postcard = true;
    state.progressTick = t1;
    events?.push({ type: 'postcard', tick: t1, x: to.x, y: to.y });
  }
  for (let i = 0; i < state.packages.length; i++) {
    if (state.packages[i] === 'waiting' && entry(level.packages[i]!, PICKUP_RADIUS) < crashTime) {
      state.packages[i] = 'carried';
      state.progressTick = t1;
      events?.push({ type: 'pickup', index: i, tick: t1, x: to.x, y: to.y });
    }
    if (state.packages[i] === 'carried' && entry(level.mailboxes[level.mailboxOf[i]!]!, MAILBOX_RADIUS) < crashTime) {
      state.packages[i] = 'delivered';
      state.progressTick = t1;
      events?.push({ type: 'delivery', index: i, tick: t1, x: to.x, y: to.y });
    }
  }

  if (state.packages.every((p) => p === 'delivered')) {
    state.status = 'won';
    events?.push({ type: 'won', tick: t1, x: to.x, y: to.y });
    return;
  }

  if (crashBody >= 0) {
    state.x = from.x + (to.x - from.x) * crashTime;
    state.y = from.y + (to.y - from.y) * crashTime;
    state.status = 'crashed';
    events?.push({ type: 'crash', body: crashBody, tick: t1, x: state.x, y: state.y });
    return;
  }

  const outside =
    to.x < -LOST_MARGIN || to.x > FIELD_W + LOST_MARGIN || to.y < -LOST_MARGIN || to.y > FIELD_H + LOST_MARGIN;
  state.outTicks = outside ? state.outTicks + 1 : 0;
  if (state.outTicks >= LOST_TICKS) {
    state.status = 'lost';
    events?.push({ type: 'lost', tick: t1, x: to.x, y: to.y });
  }
}
