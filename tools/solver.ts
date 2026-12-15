// Searches for sequences of burns that win a level. Used by solve.ts.
import { FIELD_H, FIELD_W, MAX_BURN, MIN_AIM } from '../src/config.ts';
import { burnCost, legalBurn } from '../src/sim/burn.ts';
import { positionAt, type Level } from '../src/sim/level.ts';
import { replay } from '../src/sim/replay.ts';
import { applyBurn, canBurn, cloneState, initialState, step } from '../src/sim/step.ts';
import type { Burn, SimState, Vec } from '../src/sim/types.ts';

export interface Win {
  burns: Burn[];
  fuel: number;
  ticks: number;
}

export interface SearchOptions {
  /** Only count wins that include the postcard. */
  postcard: boolean;
  maxBurns: number;
  /** Situations kept after each burn. More is slower and finds more. */
  beam: number;
  /** Longer flights are ignored, or crawling would always be the cheapest answer. */
  maxTicks: number;
  /** Latest launch tried. Waiting at the dock only matters when something moves. */
  wait: number;
}

interface Node {
  state: SimState;
  burns: Burn[];
}

const FLIGHT_TICKS = 120 * 15; // longest coast looked at after a burn
const SAMPLE_TICKS = 40; // gap between moments at which another burn is tried
const OUTSIDE = 150; // u beyond the playfield at which a flight is given up

const polar = (degrees: number, power: number): Vec => {
  const a = (degrees * Math.PI) / 180;
  return { x: Math.cos(a) * power, y: Math.sin(a) * power };
};

/** Seeded, so the solver gives the same answer every time. */
export function makeRandom(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Beam search, one burn per round. Returns the wins found, by number of burns. */
export function search(level: Level, options: SearchOptions): Win[][] {
  const wins: Win[][] = [];
  let nodes: Node[] = [];
  const docked = initialState(level);
  const lastLaunch = moves(level) ? options.wait : 0;
  while (docked.tick <= lastLaunch) {
    if (docked.tick % 30 === 0) nodes.push({ state: cloneState(docked), burns: [] });
    step(level, docked);
  }
  const launches = nodes.length;
  for (let round = 0; round < options.maxBurns; round++) {
    const found: Win[] = [];
    const next = new Map<string, Node>();
    for (const node of nodes) {
      for (const burn of candidates(level, node.state, round === 0 ? launches : 0, options.postcard)) coast(level, node, burn, options, found, next);
    }
    wins.push(found);
    nodes = select(level, [...next.values()], options);
  }
  return wins;
}

function candidates(level: Level, state: SimState, launches: number, postcard: boolean): Vec[] {
  const launch = launches > 0;
  const burns: Vec[] = [];
  // Many launch times share the work of one, so each gets a coarser look.
  const turn = launch ? (launches > 1 ? 4 : 2) : 15;
  const powers = launch ? range(20, MAX_BURN, launches > 1 ? 15 : 10) : [15, 30, 50, 80, 120, 160, 200];
  for (let a = 0; a < 360; a += turn) for (const p of powers) if (p <= state.fuel) burns.push(polar(a, p));
  // Fly straight at everything still needed, at a few speeds.
  if (!launch) {
    const helpers = [...level.cans.filter((_, i) => !state.cans[i]), ...level.mouths].map((p) => positionAt(p, state.tick));
    for (const target of [...targets(level, state, postcard), ...helpers]) {
      const dx = target.x - state.x;
      const dy = target.y - state.y;
      const d = Math.hypot(dx, dy) || 1;
      for (const speed of [50, 80, 110, 150, 190]) {
        const burn = { x: (dx / d) * speed - state.vx, y: (dy / d) * speed - state.vy };
        if (burnCost(burn) <= Math.min(MAX_BURN, state.fuel)) burns.push(burn);
      }
    }
  }
  // Players cannot fire anything weaker than MIN_AIM.
  return burns.flatMap((b) => legalBurn(b.x, b.y, state.fuel) ?? []).filter((b) => burnCost(b) >= MIN_AIM);
}

function targets(level: Level, state: SimState, postcard: boolean): Vec[] {
  const list = state.packages.flatMap((s, i) => {
    if (s === 'delivered') return [];
    return [positionAt(s === 'waiting' ? level.packages[i]! : level.mailboxes[level.mailboxOf[i]!]!, state.tick)];
  });
  if (postcard && !state.postcard) list.push(positionAt(level.postcard, state.tick));
  return list;
}

function coast(level: Level, node: Node, burn: Vec, options: SearchOptions, wins: Win[], next: Map<string, Node>): void {
  const state = cloneState(node.state);
  const burns = [...node.burns, { tick: state.tick, dx: burn.x, dy: burn.y }];
  applyBurn(level, state, burn);
  const end = Math.min(burns[0]!.tick + options.maxTicks, state.tick + FLIGHT_TICKS);
  let progress = progressOf(state, options.postcard);
  while (state.status === 'flying' && state.tick < end) {
    step(level, state);
    if (state.x < -OUTSIDE || state.y < -OUTSIDE || state.x > FIELD_W + OUTSIDE || state.y > FIELD_H + OUTSIDE) return;
    const now = progressOf(state, options.postcard);
    if (state.status !== 'flying') break;
    if (state.fuel < MIN_AIM || !canBurn(level, state) || (now === progress && state.tick % SAMPLE_TICKS !== 0)) continue;
    progress = now;
    const key = [
      state.packages.map((p) => p[0]).join(''),
      state.postcard,
      state.cans,
      Math.round(Math.min(...state.ice) * 5),
      Math.round(state.x / 50),
      Math.round(state.y / 50),
      Math.round(state.vx / 50),
      Math.round(state.vy / 50),
    ].join();
    const old = next.get(key);
    if (!old || old.state.fuel < state.fuel) next.set(key, { state: cloneState(state), burns });
  }
  if (state.status === 'won' && (!options.postcard || state.postcard)) {
    wins.push({ burns, fuel: state.fuel, ticks: state.tick });
  }
}

function progressOf(state: SimState, postcard: boolean): number {
  let n = postcard && state.postcard ? 1 : 0;
  for (const taken of state.cans) if (taken) n += 0.5;
  for (const p of state.packages) n += p === 'delivered' ? 2 : p === 'carried' ? 1 : 0;
  return n;
}

/** Keep good and varied situations: shared out over progress, then by fuel and distance to go. */
function select(level: Level, nodes: Node[], options: SearchOptions): Node[] {
  const groups = new Map<number, { node: Node; score: number }[]>();
  for (const node of nodes) {
    const progress = progressOf(node.state, options.postcard);
    const near = Math.min(...targets(level, node.state, options.postcard).map((t) => Math.hypot(t.x - node.state.x, t.y - node.state.y)));
    const group = groups.get(progress) ?? [];
    groups.set(progress, group);
    group.push({ node, score: node.state.fuel - near * 0.15 });
  }
  const kept: Node[] = [];
  let left = options.beam;
  // The furthest along get half of what is left each time.
  for (const progress of [...groups.keys()].sort((a, b) => b - a)) {
    const group = groups.get(progress)!.sort((a, b) => b.score - a.score);
    const share = Math.ceil(left / 2);
    // Half the best, half spread over the rest.
    const best = group.slice(0, Math.ceil(share / 2));
    const rest = group.slice(best.length);
    const gap = Math.max(1, Math.floor(rest.length / Math.max(1, share - best.length)));
    const spread = rest.filter((_, i) => i % gap === 0).slice(0, share - best.length);
    kept.push(...[...best, ...spread].map((g) => g.node));
    left -= best.length + spread.length;
    if (left <= 0) break;
  }
  return kept;
}

// --- Improving a win ---

/** Whether anything in the level moves. */
export function moves(level: Level): boolean {
  const discs = [...level.clouds, ...level.asteroids].map((d) => d.path);
  const paths = [...discs, ...level.cans, ...level.mouths, level.station, level.postcard, ...level.packages, ...level.mailboxes, ...level.bodies.map((b) => b.path)];
  return paths.some((p) => !p.still);
}

/** The same burn, off by some degrees, a factor in strength and some ticks. */
export function changedBurn(burn: Burn, degrees: number, strength: number, ticks = 0): Burn {
  const angle = Math.atan2(burn.dy, burn.dx) + (degrees * Math.PI) / 180;
  const power = Math.hypot(burn.dx, burn.dy) * strength;
  const legal = legalBurn(Math.cos(angle) * power, Math.sin(angle) * power, Infinity);
  return { tick: Math.max(0, burn.tick + ticks), dx: legal?.x ?? 0, dy: legal?.y ?? 0 };
}

export function tryFlight(level: Level, burns: Burn[], postcard = false): Win | null {
  const last = burns.at(-1)?.tick ?? 0;
  try {
    const end = replay(level, burns, last + 120 * 30);
    if (end.status !== 'won' || end.burns !== burns.length || (postcard && !end.postcard)) return null;
    return { burns, fuel: end.fuel, ticks: end.tick };
  } catch {
    return null; // more fuel than there is
  }
}

/** Pickups and deliveries made by a flight that does not win. */
function reached(level: Level, burns: Burn[]): number {
  try {
    return progressOf(replay(level, burns, (burns.at(-1)?.tick ?? 0) + 120 * 15), false);
  } catch {
    return 0;
  }
}

/** The errors a Chapter 1 or 2 solution must survive, and larger ones as a bonus. */
type Fault = [degrees: number, strength: number, ticks: number];
export const MUST: Fault[] = [[1, 1, 0], [-1, 1, 0], [0, 1.02, 0], [0, 0.98, 0]];
/** With moving planets, a burn may also come a little early or late. */
export const MUST_MOVING: Fault[] = [...MUST, [0, 1, 8], [0, 1, -8]];
const BONUS: Fault[] = [[2, 1, 0], [-2, 1, 0], [0, 1.04, 0], [0, 0.96, 0], [3, 1, 0], [-3, 1, 0], [0, 1.07, 0], [0, 0.93, 0]];

/** 0 to 1. At 0.8 or more, every required error is survived. */
export function forgiveness(level: Level, burns: Burn[]): number {
  const all = level.def.packages.length * 2;
  const share = (errors: Fault[]) => {
    let ok = 0;
    burns.forEach((burn, i) => {
      for (const [degrees, strength, ticks] of errors) {
        const flight = burns.with(i, changedBurn(burn, degrees, strength, ticks));
        if (tryFlight(level, flight)) ok += 1;
        else ok += 0.5 * (reached(level, flight) / (all + 1)); // a hint of the way uphill for improve()
      }
    });
    return ok / (errors.length * burns.length);
  };
  const must = share(moves(level) ? MUST_MOVING : MUST);
  return must < 1 ? must * 0.79 : 0.8 + 0.2 * share(BONUS);
}

/** Random small changes, keeping whatever scores higher. */
export function improve(level: Level, start: Win, postcard: boolean, score: (w: Win) => number, tries: number, maxTicks: number): Win {
  const random = makeRandom(12345);
  let best = start;
  let bestScore = score(start);
  const canWait = moves(level);
  for (let i = 0; i < tries; i++) {
    const size = 0.15 + 12 * (1 - i / tries) * random();
    const burns = best.burns.map((b, n) => {
      if (random() < 0.4) return b;
      const legal = legalBurn(b.dx + (random() - 0.5) * size * 2, b.dy + (random() - 0.5) * size * 2, MAX_BURN);
      const tick = n === 0 && !canWait ? b.tick : Math.max(0, Math.round(b.tick + (random() - 0.5) * size * 10));
      return legal ? { tick, dx: legal.x, dy: legal.y } : b;
    });
    if (burns.some((b, n) => burnCost(b) < MIN_AIM || (n > 0 && b.tick <= burns[n - 1]!.tick))) continue;
    const win = tryFlight(level, burns, postcard);
    if (!win || win.ticks - burns[0]!.tick > maxTicks) continue;
    const s = score(win);
    if (s > bestScore) {
      best = win;
      bestScore = s;
    }
  }
  return best;
}

/** Other wins found by wandering away from known ones, sometimes with one more burn. */
export function vary(level: Level, wins: Win[], count: number, maxTicks: number): Win[] {
  const random = makeRandom(777);
  const pool = [...wins];
  const most = level.def.maxBurns ?? Infinity;
  for (let i = 0; i < count * 40 && pool.length < count; i++) {
    const from = pool[Math.floor(random() * pool.length)]!.burns;
    const size = 2 + 40 * random();
    const burns = from.map((b) => {
      if (random() < 0.5) return b;
      const legal = legalBurn(b.dx + (random() - 0.5) * size, b.dy + (random() - 0.5) * size, MAX_BURN);
      return { tick: b.tick, dx: legal?.x ?? 0, dy: legal?.y ?? 0 };
    });
    if (random() < 0.5 && burns.length < Math.min(4, most)) {
      const legal = legalBurn((random() - 0.5) * 80, (random() - 0.5) * 80, MAX_BURN);
      if (legal) burns.push({ tick: Math.round(from[0]!.tick + 100 + random() * maxTicks * 0.8), dx: legal.x, dy: legal.y });
      burns.sort((a, b) => a.tick - b.tick);
    }
    if (burns.some((b, n) => burnCost(legalBurn(b.dx, b.dy, MAX_BURN) ?? { x: 0, y: 0 }) < MIN_AIM || (n > 0 && b.tick <= burns[n - 1]!.tick))) continue;
    const win = tryFlight(level, burns);
    if (win && win.ticks - burns[0]!.tick <= maxTicks) pool.push(win);
  }
  return pool;
}

function range(from: number, to: number, by: number): number[] {
  const list: number[] = [];
  for (let n = from; n <= to; n += by) list.push(n);
  return list;
}

// --- Postcards ---

/** Where a flight goes, every few ticks. */
export function route(level: Level, burns: Burn[]): Vec[] {
  const state = initialState(level);
  const points: Vec[] = [];
  let next = 0;
  while ((state.status === 'docked' || state.status === 'flying') && state.tick < (burns.at(-1)?.tick ?? 0) + 120 * 30) {
    for (; burns[next]?.tick === state.tick; next++) applyBurn(level, state, { x: burns[next]!.dx, y: burns[next]!.dy });
    step(level, state);
    if (state.status === 'flying' && state.tick % 6 === 0) points.push({ x: state.x, y: state.y });
  }
  return points;
}

/**
 * Good places for a postcard: passed by a few winning flights, but at least
 * `apart` away from the easy solution. `fits` rejects places that touch other things.
 */
export function postcardSpots(level: Level, wins: Win[], easy: Burn[], fits: (at: Vec) => boolean, apart = 60): { at: Vec; wins: Win[] }[] {
  const size = 20;
  const easyRoute = route(level, easy);
  const cells = new Map<string, { at: Vec; wins: Win[] }>();
  for (const win of wins.filter((_, i) => i % Math.ceil(wins.length / 1500) === 0)) {
    const seen = new Set<string>();
    for (const p of route(level, win.burns)) {
      const at = { x: Math.round(p.x / size) * size, y: Math.round(p.y / size) * size };
      const key = `${at.x},${at.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const cell = cells.get(key) ?? { at, wins: [] };
      cells.set(key, cell);
      cell.wins.push(win);
    }
  }
  const rated = [...cells.values()].flatMap((cell) => {
    const away = Math.min(...easyRoute.map((p) => Math.hypot(p.x - cell.at.x, p.y - cell.at.y)));
    if (away < apart || !fits(cell.at)) return [];
    // Far from the easy route is good, and so is more than one lucky way to get there.
    return [{ ...cell, score: Math.min(away, 160) + 12 * Math.min(cell.wins.length, 6) }];
  });
  return rated.sort((a, b) => b.score - a.score);
}
