import {
  CAN_RADIUS,
  CLOUD_DRAG,
  FIELD_H,
  FIELD_W,
  FRAGILE_SPEED,
  ICE_MELT,
  LOST_MARGIN,
  LOST_SECONDS,
  MAILBOX_RADIUS,
  MAX_BURN,
  PICKUP_RADIUS,
  SHIP_RADIUS,
  TICKS_PER_SECOND,
  WORMHOLE_RADIUS,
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
    ice: level.def.packages.map(() => 1),
    cans: level.cans.map(() => false),
    mouth: -1,
    launchTick: 0,
    outTicks: 0,
    progressTick: 0,
  };
}

export function cloneState(state: SimState): SimState {
  return { ...state, packages: [...state.packages], ice: [...state.ice], cans: [...state.cans] };
}

export function canBurn(level: Level, state: SimState): boolean {
  const { maxBurns = Infinity } = level.def;
  return (state.status === 'docked' || state.status === 'flying') && state.fuel > 0 && state.burns < maxBurns;
}

/** Apply a burn at the current tick. The burn must come from legalBurn. */
export function applyBurn(level: Level, state: SimState, burn: Vec): void {
  const cost = burnCost(burn);
  if (!canBurn(level, state) || cost > state.fuel || cost > MAX_BURN) {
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
    state.launchTick = state.tick;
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

  const cloud = level.clouds.find((c) => distanceTo(positionAt(c.path, t1), to) < c.radius);
  if (cloud) {
    const wind = velocityAt(cloud.path, t1);
    state.vx -= (state.vx - wind.x) * CLOUD_DRAG * DT;
    state.vy -= (state.vy - wind.y) * CLOUD_DRAG * DT;
  }

  const entry = (path: Path, radius: number): number =>
    entryTime(from, to, positionAt(path, t0), positionAt(path, t1), radius);

  let crashTime = Infinity;
  let into: 'body' | 'asteroid' | 'heat' = 'body';
  for (const body of level.bodies) {
    const t = entry(body.path, body.deadly);
    if (t < crashTime) {
      crashTime = t;
      into = body.def.kind === 'star' ? 'heat' : 'body';
    }
  }
  for (const rock of level.asteroids) {
    const t = entry(rock.path, rock.radius + SHIP_RADIUS);
    if (t < crashTime) {
      crashTime = t;
      into = 'asteroid';
    }
  }

  let jumpTime = Infinity;
  let jumpFrom = -1;
  level.mouths.forEach((path, i) => {
    const t = i === state.mouth ? Infinity : entry(path, WORMHOLE_RADIUS);
    if (t < jumpTime) {
      jumpTime = t;
      jumpFrom = i;
    }
  });
  // The mouth the ship came out of opens again once the ship has left it, from the next step on.
  if (state.mouth >= 0 && distanceTo(positionAt(level.mouths[state.mouth]!, t1), to) > WORMHOLE_RADIUS) state.mouth = -1;

  // Anything reached before the crash or the jump still counts.
  const limit = Math.min(crashTime, jumpTime);
  if (!state.postcard && entry(level.postcard, PICKUP_RADIUS) < limit) {
    state.postcard = true;
    state.progressTick = t1;
    events?.push({ type: 'postcard', tick: t1, x: to.x, y: to.y });
  }
  for (let i = 0; i < state.cans.length; i++) {
    if (state.cans[i] || entry(level.cans[i]!, CAN_RADIUS) >= limit) continue;
    state.cans[i] = true;
    state.fuel += level.def.cans![i]!.fuel;
    state.progressTick = t1;
    events?.push({ type: 'can', index: i, tick: t1, x: to.x, y: to.y });
  }
  for (let i = 0; i < state.packages.length; i++) {
    if (state.packages[i] === 'waiting' && entry(level.packages[i]!, PICKUP_RADIUS) < limit) {
      state.packages[i] = 'carried';
      state.progressTick = t1;
      events?.push({ type: 'pickup', index: i, tick: t1, x: to.x, y: to.y });
    }
    if (state.packages[i] !== 'carried') continue;
    const mailbox = level.mailboxes[level.mailboxOf[i]!]!;
    const reached = entry(mailbox, MAILBOX_RADIUS);
    if (reached >= limit) continue;
    if (level.def.packages[i]!.kind === 'fragile' && speedAgainst(mailbox, state) >= FRAGILE_SPEED) {
      // Only once per pass, in the step that enters the ring.
      if (reached > 0) events?.push({ type: 'tooFast', index: i, tick: t1, x: to.x, y: to.y });
      continue;
    }
    state.packages[i] = 'delivered';
    state.progressTick = t1;
    events?.push({ type: 'delivery', index: i, tick: t1, x: to.x, y: to.y });
  }

  if (state.packages.every((p) => p === 'delivered')) {
    state.status = 'won';
    events?.push({ type: 'won', tick: t1, x: to.x, y: to.y });
    return;
  }

  if (crashTime <= jumpTime && crashTime < Infinity) {
    state.x = from.x + (to.x - from.x) * crashTime;
    state.y = from.y + (to.y - from.y) * crashTime;
    state.status = 'crashed';
    events?.push({ type: 'crash', into, tick: t1, x: state.x, y: state.y });
    return;
  }

  const spoiled = spoil(level, state);
  if (spoiled >= 0) {
    state.status = 'spoiled';
    events?.push({ type: 'spoiled', index: spoiled, tick: t1, x: to.x, y: to.y });
    return;
  }

  if (jumpFrom >= 0) {
    // Out of the middle of the partner, with the same speed and direction.
    state.mouth = jumpFrom ^ 1;
    const exit = positionAt(level.mouths[state.mouth]!, t1);
    state.x = exit.x;
    state.y = exit.y;
    const there = gravityAt(level, exit.x, exit.y, t1);
    state.ax = there.x;
    state.ay = there.y;
    events?.push({ type: 'wormhole', tick: t1, x: to.x, y: to.y, exit });
  }

  const outside =
    state.x < -LOST_MARGIN || state.x > FIELD_W + LOST_MARGIN || state.y < -LOST_MARGIN || state.y > FIELD_H + LOST_MARGIN;
  state.outTicks = outside ? state.outTicks + 1 : 0;
  if (state.outTicks >= LOST_TICKS) {
    state.status = 'lost';
    events?.push({ type: 'lost', tick: t1, x: to.x, y: to.y });
  }
}

/** Ship speed as seen from a mailbox, at the current tick. */
export function speedAgainst(mailbox: Path, state: SimState): number {
  const v = velocityAt(mailbox, state.tick);
  return distanceTo(v, { x: state.vx, y: state.vy });
}

/** Seconds left for an express package. */
export function secondsLeft(level: Level, state: SimState, index: number): number {
  const total = level.def.packages[index]!.seconds ?? 0;
  return state.status === 'docked' ? total : total - (state.tick - state.launchTick) * DT;
}

/** Melt ice cream and watch the clock. Returns the package that was ruined, or -1. */
function spoil(level: Level, state: SimState): number {
  for (let i = 0; i < state.packages.length; i++) {
    const { kind } = level.def.packages[i]!;
    if (kind === 'express' && state.packages[i] !== 'delivered' && secondsLeft(level, state, i) <= 0) return i;
    if (kind !== 'icecream' || state.packages[i] !== 'carried') continue;
    for (const body of level.bodies) {
      if (body.def.kind !== 'star') continue;
      const d = distanceTo(positionAt(body.path, state.tick), state);
      if (d < body.field) state.ice[i]! -= ICE_MELT * (1 - d / body.field) * DT;
    }
    if (state.ice[i]! <= 0) return i;
  }
  return -1;
}

function distanceTo(a: Vec, b: Vec): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
