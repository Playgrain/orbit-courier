import { describe, expect, it } from 'vitest';
import { TICKS_PER_SECOND } from '../src/config.ts';
import { Flight } from '../src/flight.ts';
import { burnCost, legalBurn } from '../src/sim/burn.ts';
import { predict } from '../src/sim/predict.ts';
import { replay } from '../src/sim/replay.ts';
import { earnedStamps } from '../src/sim/stamps.ts';
import { applyBurn, initialState, step } from '../src/sim/step.ts';
import type { SimEvent } from '../src/sim/types.ts';
import { planet, testLevel } from './helpers.ts';

describe('burns and fuel', () => {
  it('rounds to steps of 0.5 and never exceeds the limit', () => {
    for (let i = 0; i < 2000; i++) {
      const angle = i * 0.37;
      const fuel = (i * 7.3) % 300;
      const burn = legalBurn(Math.cos(angle) * i * 0.2, Math.sin(angle) * i * 0.2, fuel);
      if (!burn) continue;
      expect(Number.isInteger(burn.x * 2) && Number.isInteger(burn.y * 2)).toBe(true);
      expect(burnCost(burn)).toBeLessThanOrEqual(Math.min(200, fuel));
    }
    expect(legalBurn(10, 10, 0)).toBeNull();
  });

  it('charges the exact length of the rounded burn', () => {
    const level = testLevel();
    const s = initialState(level);
    applyBurn(level, s, { x: 30, y: 40 });
    expect(s.fuel).toBe(350);
    expect([s.vx, s.vy]).toEqual([30, 40]);
    expect(() => applyBurn(level, s, { x: 201, y: 0 })).toThrow();
  });
});

describe('packages', () => {
  const route = {
    packages: [{ symbol: 'heart' as const, at: { x: 500, y: 470 } }],
    mailboxes: [{ symbol: 'heart' as const, at: { x: 800, y: 430 } }],
  };

  it('collects, delivers and wins, in that order', () => {
    const events: SimEvent[] = [];
    const end = replay(testLevel(route), [{ tick: 0, dx: 100, dy: 0 }], 2000, events);
    expect(end.status).toBe('won');
    expect(events.map((e) => e.type)).toEqual(['pickup', 'delivery', 'won']);
  });

  it('does not deliver a package that was never collected', () => {
    const level = testLevel({ ...route, packages: [{ symbol: 'heart', at: { x: 500, y: 600 } }] });
    const end = replay(level, [{ tick: 0, dx: 100, dy: 0 }], 1000);
    expect(end.status).toBe('flying');
    expect(end.packages).toEqual(['waiting']);
  });

  it('fails a flight after 3 seconds beyond the margin', () => {
    const end = replay(testLevel(), [{ tick: 0, dx: -200, dy: 0 }], 5000);
    expect(end.status).toBe('lost');
    // 400 u at 200 u/s is 2 s, then 3 s outside.
    expect(Math.abs(end.tick - 600)).toBeLessThanOrEqual(2);
  });
});

describe('stamps', () => {
  const route = {
    packages: [{ symbol: 'heart' as const, at: { x: 500, y: 450 } }],
    mailboxes: [{ symbol: 'heart' as const, at: { x: 800, y: 450 } }],
    postcard: { x: 650, y: 470 },
  };
  const fly = (changes: object, dx = 100) => {
    const level = testLevel({ ...route, ...changes });
    return earnedStamps(level.def, replay(level, [{ tick: 0, dx, dy: 0 }], 2000));
  };

  it('are earned for delivering, for fuel left and for the postcard', () => {
    expect(fly({ thrifty: 300 })).toEqual(['delivered', 'thrifty', 'scenic']);
    expect(fly({ thrifty: 301 })).toEqual(['delivered', 'scenic']);
    expect(fly({ thrifty: 301, postcard: { x: 650, y: 600 } })).toEqual(['delivered']);
  });

  it('give Thrifty only within 30 seconds of launch, however long the ship waited', () => {
    const level = testLevel({ ...route, thrifty: 1 });
    const won = (launchTick: number, seconds: number) =>
      earnedStamps(level.def, { ...initialState(level), status: 'won', launchTick, tick: launchTick + Math.round(seconds * TICKS_PER_SECOND) });
    expect(won(0, 30)).toContain('thrifty');
    expect(won(6000, 30)).toContain('thrifty');
    expect(won(0, 30.01)).toEqual(['delivered']);
    // A real slow flight still delivers.
    const slow = replay(level, [{ tick: 600, dx: 10, dy: 0 }], 6000);
    expect(earnedStamps(level.def, slow)).not.toContain('thrifty');
  });

  it('are not earned without delivering', () => {
    expect(fly({ thrifty: 1 }, -100)).toEqual([]);
  });
});

describe('prediction', () => {
  it('is exactly the flight that follows, including moving planets and a crash', () => {
    const level = testLevel({
      bodies: [planet({ orbit: { center: { x: 800, y: 450 }, radius: 60, period: 7, phase: 200 } })],
    });
    for (const aim of [{ x: 120.3, y: -33.1 }, { x: 150, y: -20 }, { x: 140, y: 0 }]) {
      const s = initialState(level);
      for (let i = 0; i < 50; i++) step(level, s);
      const before = structuredClone(s);
      const guess = predict(level, s, 480, aim);
      expect(s).toEqual(before);
      applyBurn(level, s, legalBurn(aim.x, aim.y, s.fuel)!);
      const events: SimEvent[] = [];
      for (let i = 0; i < 480; i++) step(level, s, events);
      expect(guess.end).toEqual(s);
      expect(guess.events).toEqual(events);
    }
  });
});

describe('flight', () => {
  const make = () =>
    new Flight(testLevel({ bodies: [planet({ orbit: { center: { x: 800, y: 450 }, radius: 80, period: 9, phase: 0 } })] }));
  const run = (f: Flight, ticks: number) => {
    for (let i = 0; i < ticks; i++) f.tick();
  };

  it('rewinds to the exact state before each burn', () => {
    const f = make();
    f.toggleFreeze();
    run(f, 40);
    const docked = structuredClone(f.state);
    f.fire({ x: 100, y: -40 });
    run(f, 200);
    const mid = structuredClone(f.state);
    f.fire({ x: 0, y: 50 });
    run(f, 150);
    f.rewind();
    expect(f.state).toEqual(mid);
    expect(f.frozen).toBe(true);
    expect(f.burns).toHaveLength(1);
    f.rewind();
    expect(f.state).toEqual(docked);
    f.rewind();
    expect(f.state).toEqual(initialState(f.level));
    expect(f.attempts).toHaveLength(1);
  });

  it('gives the same result when a rewound flight is flown again, and when replayed', () => {
    const f = make();
    f.fire({ x: 100, y: -40 });
    run(f, 200);
    f.fire({ x: 0, y: 50 });
    run(f, 150);
    const first = structuredClone(f.state);
    f.rewind();
    f.fire({ x: 0, y: 50 });
    run(f, 150);
    expect(f.state).toEqual(first);
    expect(replay(f.level, f.burns, first.tick)).toEqual(first);
  });

  it('freezes while aiming, and cancelling restores what was there before', () => {
    const f = make();
    f.fire({ x: 100, y: -40 });
    run(f, 60);
    const before = structuredClone(f.state);
    expect(f.startAim()).toBe(true);
    run(f, 60);
    expect(f.state).toEqual(before);
    f.cancelAim();
    expect(f.frozen).toBe(false);
    f.toggleFreeze();
    f.startAim();
    f.cancelAim();
    expect(f.frozen).toBe(true);
  });

  it('keeps the last 3 attempts', () => {
    const f = make();
    for (let i = 0; i < 5; i++) {
      f.fire({ x: 100, y: -40 - i });
      run(f, 60);
      f.restart();
    }
    expect(f.attempts).toHaveLength(3);
  });
});

describe('slingshot label', () => {
  const pass = (y: number, moving: boolean) => {
    // A huge circle, so the planet moves almost straight up at about 52 u/s.
    const at = moving ? { orbit: { center: { x: -9200, y: 450 }, radius: 10000, period: -1200, phase: 0 } } : { x: 800, y: 450 };
    const f = new Flight(testLevel({ station: { x: 400, y }, bodies: [planet(at)] }));
    f.fire({ x: 150, y: 0 });
    const assists = [];
    for (let i = 0; i < 900; i++) for (const e of f.tick()) if (e.type === 'assist') assists.push(e.delta);
    return { assists, change: Math.hypot(f.state.vx, f.state.vy) - 150 };
  };

  it('shows the speed a moving planet gave or took', () => {
    for (const y of [450, 170]) {
      const { assists, change } = pass(y, true);
      expect(assists).toHaveLength(1);
      expect(assists[0]).toBeCloseTo(change, 0);
    }
  });

  it('stays quiet after a still planet', () => {
    expect(pass(330, false).assists).toEqual([]);
  });
});
