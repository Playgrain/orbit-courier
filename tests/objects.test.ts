import { describe, expect, it } from 'vitest';
import { BODIES, CLOUD_DRAG, FRAGILE_SPEED, HEAT_RING, WORMHOLE_RADIUS } from '../src/config.ts';
import { Flight } from '../src/flight.ts';
import type { Level } from '../src/sim/level.ts';
import { predict } from '../src/sim/predict.ts';
import { replay } from '../src/sim/replay.ts';
import { secondsLeft } from '../src/sim/step.ts';
import type { LevelDef, SimEvent } from '../src/sim/types.ts';
import { planet, testLevel } from './helpers.ts';

const START = { x: 200, y: 450 };

/** Fly from the dock with one burn to the right. */
function fly(changes: Partial<LevelDef>, speed: number, seconds: number) {
  const level = testLevel({ station: START, ...changes });
  const events: SimEvent[] = [];
  const state = replay(level, [{ tick: 0, dx: speed, dy: 0 }], Math.round(seconds * 120), events);
  return { level, state, events, types: events.map((e) => e.type) };
}

/** Everything a flight can restore must come back exactly. */
function expectExactRewind(level: Level, before: number, after: number): void {
  const flight = new Flight(level);
  flight.fire({ x: 100, y: 0 });
  for (let i = 0; i < before; i++) flight.tick();
  const saved = structuredClone(flight.state);
  flight.fire({ x: 20, y: 5 });
  for (let i = 0; i < after; i++) flight.tick();
  expect(flight.state).not.toEqual(saved);
  flight.rewind();
  expect(flight.state).toEqual(saved);
}

describe('gas clouds', () => {
  it('take 60% of the current speed per second', () => {
    const { state } = fly({ clouds: [{ at: START, radius: 260 }] }, 100, 1);
    expect(state.vx).toBeCloseTo(100 * Math.exp(-CLOUD_DRAG), 0);
  });

  it('cost the same speed for the same distance, however fast the ship is', () => {
    const cloud = [{ at: { x: 400, y: 450 }, radius: 50 }];
    for (const speed of [80, 160]) {
      const lost = speed - fly({ clouds: cloud }, speed, 4).state.vx;
      expect(Math.abs(lost - 100 * CLOUD_DRAG)).toBeLessThan(3);
    }
  });

  it('do nothing outside', () => {
    expect(fly({ clouds: [{ at: { x: 400, y: 600 }, radius: 100 }] }, 100, 4).state.vx).toBe(100);
  });
});

describe('fragile packages', () => {
  const at = (x: number) => ({ x, y: 450 });
  const pair = (kind?: 'fragile'): Partial<LevelDef> => ({
    packages: [{ symbol: 'heart', at: at(260), ...(kind && { kind }) }],
    mailboxes: [{ symbol: 'heart', at: at(400) }],
  });

  it('are delivered only below the speed limit', () => {
    expect(fly(pair('fragile'), FRAGILE_SPEED - 1, 4).state.status).toBe('won');
    const fast = fly(pair('fragile'), FRAGILE_SPEED, 4);
    expect(fast.state.packages).toEqual(['carried']);
    expect(fast.types).toEqual(['pickup', 'tooFast']);
    expect(fly(pair(), FRAGILE_SPEED, 4).state.status).toBe('won');
  });

  it('compare the speed with a moving mailbox', () => {
    // A huge circle, so the mailbox moves right at about 100 u/s.
    const orbit = { center: { x: 300, y: 20450 }, radius: 20000, period: (2 * Math.PI * 20000) / 100, phase: -90 };
    const moving = { packages: [{ symbol: 'heart' as const, kind: 'fragile' as const, at: at(240) }], mailboxes: [{ symbol: 'heart' as const, at: { orbit } }] };
    expect(fly(moving, 160, 8).state.status).toBe('won');
  });

  it('can be delivered after braking inside the ring', () => {
    const flight = new Flight(testLevel({ station: START, ...pair('fragile') }));
    flight.fire({ x: 100, y: 0 });
    while (flight.state.x < 390) flight.tick();
    flight.fire({ x: -50, y: 0 });
    flight.tick();
    expect(flight.state.status).toBe('won');
  });
});

describe('express packages', () => {
  const late = { packages: [{ symbol: 'heart' as const, kind: 'express' as const, seconds: 3, at: { x: 300, y: 450 } }], mailboxes: [{ symbol: 'heart' as const, at: { x: 500, y: 450 } }] };

  it('must arrive before the countdown ends', () => {
    expect(fly(late, 100, 6).state.status).toBe('won');
    const slow = fly(late, 80, 6);
    expect(slow.state.status).toBe('spoiled');
    expect(slow.state.tick).toBe(360);
  });

  it('count from launch, not while docked or frozen', () => {
    const flight = new Flight(testLevel({ station: START, ...late }));
    flight.toggleFreeze();
    for (let i = 0; i < 600; i++) flight.tick();
    expect(secondsLeft(flight.level, flight.state, 0)).toBe(3);
    flight.fire({ x: 100, y: 0 });
    for (let i = 0; i < 120; i++) flight.tick();
    flight.toggleFreeze();
    for (let i = 0; i < 600; i++) flight.tick();
    expect(secondsLeft(flight.level, flight.state, 0)).toBeCloseTo(2);
  });
});

describe('ice cream', () => {
  const scoop = (kind: 'star' | 'planet'): Partial<LevelDef> => ({
    bodies: [planet({ x: 700, y: 800 }, kind)],
    packages: [{ symbol: 'heart', kind: 'icecream', at: { x: 260, y: 450 } }],
  });

  it('melts near a star, and faster close by', () => {
    const { level, state } = fly(scoop('star'), 60, 3);
    expect(state.ice[0]).toBeLessThan(1);
    const far = state.ice[0]!;
    const flight = predict(level, state, 120, null).end;
    expect(far - flight.ice[0]!).toBeGreaterThan(0);
    expect(far - flight.ice[0]!).toBeLessThan(0.4);
  });

  it('stays cold near planets and before it is picked up', () => {
    expect(fly(scoop('planet'), 60, 3).state.ice).toEqual([1]);
    expect(fly({ bodies: [planet({ x: 500, y: 800 }, 'star')] }, 60, 2).state.ice).toEqual([1]);
  });

  it('ends the flight when nothing is left', () => {
    const { state } = fly({ ...scoop('star'), bodies: [planet({ x: 520, y: 620 }, 'star')] }, 40, 20);
    expect(['spoiled', 'crashed']).toContain(state.status);
  });
});

describe('fuel cans', () => {
  it('add their fuel once', () => {
    const { state, types } = fly({ cans: [{ at: { x: 300, y: 450 }, fuel: 40 }] }, 100, 4);
    expect(state.fuel).toBe(400 - 100 + 40);
    expect(types).toEqual(['can']);
  });
});

describe('solid things', () => {
  it('asteroids stop a very fast ship', () => {
    const { state, events } = fly({ asteroids: [{ at: { x: 600, y: 450 }, radius: 8 }] }, 200, 5);
    expect(state.status).toBe('crashed');
    expect(events).toEqual([expect.objectContaining({ type: 'crash', into: 'asteroid' })]);
    expect(state.x).toBeCloseTo(600 - 16, 5);
  });

  it('a star burns the ship at its heat ring', () => {
    const { state, events } = fly({ bodies: [planet({ x: 900, y: 450 }, 'star')] }, 100, 10);
    expect(events).toEqual([expect.objectContaining({ type: 'crash', into: 'heat' })]);
    expect(Math.abs(900 - state.x)).toBeCloseTo(HEAT_RING, 0);
  });

  it('a black hole destroys the ship on contact', () => {
    const { state } = fly({ bodies: [planet({ x: 900, y: 450 }, 'blackhole')] }, 100, 10);
    expect(state.status).toBe('crashed');
    expect(900 - state.x).toBeCloseTo(BODIES.blackhole.radius + 8, 0);
  });
});

describe('wormholes', () => {
  const pair = [{ a: { x: 400, y: 450 }, b: { x: 1000, y: 200 } }];

  it('keep speed and direction, and work both ways', () => {
    const { state, events } = fly({ wormholes: pair }, 100, 3);
    expect(events).toEqual([expect.objectContaining({ type: 'wormhole', exit: { x: 1000, y: 200 } })]);
    expect([state.vx, state.vy, state.y]).toEqual([100, 0, 200]);
    expect(state.x).toBeGreaterThan(1000 + WORMHOLE_RADIUS);
    expect(fly({ wormholes: [{ a: pair[0]!.b, b: pair[0]!.a }] }, 100, 3).state.x).toBe(state.x);
  });

  it('stay shut until the ship has left the exit', () => {
    const { level, state } = fly({ wormholes: pair }, 100, 1.8);
    expect(state.mouth).toBe(1);
    const after = predict(level, state, 60, null);
    expect(after.events).toEqual([]);
    expect(after.end.mouth).toBe(-1);
  });

  it('cannot be skipped by a fast ship or used through a planet', () => {
    expect(fly({ wormholes: pair }, 200, 2).state.y).toBe(200);
    const blocked = fly({ wormholes: pair, asteroids: [{ at: { x: 340, y: 450 }, radius: 20 }] }, 100, 4);
    expect(blocked.state.status).toBe('crashed');
  });
});

it('prediction and rewind are exact with every kind of object', () => {
  const level = testLevel({
    station: START,
    bodies: [planet({ x: 700, y: 900 }, 'star')],
    packages: [
      { symbol: 'heart', kind: 'icecream', at: { x: 260, y: 450 } },
      { symbol: 'star', kind: 'express', seconds: 40, at: { x: 300, y: 450 } },
      { symbol: 'leaf', kind: 'fragile', at: { x: 340, y: 450 } },
    ],
    mailboxes: [
      { symbol: 'heart', at: { x: 1500, y: 50 } },
      { symbol: 'star', at: { x: 1500, y: 150 } },
      { symbol: 'leaf', at: { x: 480, y: 470 } },
    ],
    clouds: [{ at: { orbit: { center: { x: 420, y: 450 }, radius: 20, period: 9, phase: 0 } }, radius: 60 }],
    cans: [{ at: { x: 380, y: 455 }, fuel: 30 }],
    wormholes: [{ a: { x: 600, y: 480 }, b: { x: 300, y: 150 } }],
  });
  expectExactRewind(level, 150, 400);
  const flight = new Flight(level);
  flight.fire({ x: 100, y: 0 });
  const ahead = predict(level, flight.state, 500, null);
  const seen: string[] = [];
  for (let i = 0; i < 500; i++) for (const e of flight.tick()) if (e.type !== 'assist') seen.push(e.type);
  expect(flight.state).toEqual(ahead.end);
  expect(seen).toEqual(ahead.events.map((e) => e.type));
  expect(seen).toContain('can');
});
