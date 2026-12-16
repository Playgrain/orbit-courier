import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/index.ts';
import { validateLevel } from '../src/levels/validate.ts';
import { burnCost, legalBurn } from '../src/sim/burn.ts';
import { prepareLevel } from '../src/sim/level.ts';
import { replay } from '../src/sim/replay.ts';
import type { LevelDef } from '../src/sim/types.ts';
import { earnedStamps, STAMPS } from '../src/sim/stamps.ts';
import { MIN_AIM } from '../src/config.ts';
import { changedBurn, moves, MUST, MUST_MOVING, tryFlight } from '../tools/solver.ts';

const MAX_TICKS = 120 * 60;

it('has 8 levels in each of the 5 chapters, in order', () => {
  const ids = [1, 2, 3, 4, 5].flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${c}-${n}`));
  expect(LEVELS.map((l) => l.id)).toEqual(ids);
});

it('has unique level ids', () => {
  expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
});

describe.each(LEVELS)('$id $name', (def) => {
  const level = prepareLevel(def);

  it('has valid data', () => {
    expect(validateLevel(def)).toEqual([]);
  });

  it.each(STAMPS)('earns the %s stamp with its stored solution', (stamp) => {
    const burns = def.solutions[stamp];
    expect(burns.length).toBeGreaterThan(0);
    for (const b of burns) expect(burnCost(b)).toBeGreaterThanOrEqual(MIN_AIM);
    expect(earnedStamps(def, replay(level, burns, MAX_TICKS))).toContain(stamp);
  });

  if (def.chapter <= 2) {
    it('is still delivered when a burn is off by 1 degree, 2% or a moment', () => {
      const burns = def.solutions.delivered;
      burns.forEach((burn, i) => {
        for (const [degrees, strength, ticks] of moves(level) ? MUST_MOVING : MUST) {
          const flight = burns.with(i, changedBurn(burn, degrees, strength, ticks));
          expect(tryFlight(level, flight), `burn ${i}, ${degrees} deg, x${strength}, ${ticks} ticks`).not.toBeNull();
        }
      });
    });
  }
});

describe('what the levels teach', () => {
  // The dock sits in the gravity of a large still body. Burning everything at
  // once is the best way out, and without the moving planet it is not enough.
  it.each([['2-3', 'lift'], ['2-5', 'moon'], ['2-7', 'one'], ['2-7', 'two']])('%s cannot be left without "%s"', (id, helper) => {
    const def = LEVELS.find((l) => l.id === id)!;
    const level = prepareLevel({ ...def, bodies: def.bodies.filter((b) => b.id !== helper) });
    for (let degrees = 0; degrees < 360; degrees += 2) {
      const a = (degrees * Math.PI) / 180;
      const burn = legalBurn(Math.cos(a) * def.fuel, Math.sin(a) * def.fuel, def.fuel)!;
      expect(tryFlight(level, [{ tick: 0, dx: burn.x, dy: burn.y }])).toBeNull();
    }
  });

  // Wins can also be missed by a coarse look, so this only guards against clear shortcuts.
  it.each<[string, Partial<LevelDef>]>([
    ['3-2', { clouds: [] }],
    ['3-5', { clouds: [] }],
    ['4-4', { cans: [] }],
    ['4-8', { cans: [] }],
    ['5-1', { wormholes: [] }],
    ['5-2', { wormholes: [] }],
    ['5-4', { wormholes: [] }],
    ['5-6', { wormholes: [] }],
    ['5-8', { wormholes: [] }],
  ])('%s is not won by one burn without its helper', (id, change) => {
    const def = LEVELS.find((l) => l.id === id)!;
    const level = prepareLevel({ ...def, ...change });
    for (let degrees = 0; degrees < 360; degrees += 3) {
      for (let power = 20; power <= def.fuel; power += 10) {
        const a = (degrees * Math.PI) / 180;
        const burn = legalBurn(Math.cos(a) * power, Math.sin(a) * power, def.fuel)!;
        expect(tryFlight(level, [{ tick: 0, dx: burn.x, dy: burn.y }])).toBeNull();
      }
    }
  });

  // Levels about a second burn must not be winnable with one.
  it.each(['1-3', '1-7', '1-8'])('%s needs more than one burn', (id) => {
    const level = prepareLevel(LEVELS.find((l) => l.id === id)!);
    for (let degrees = 0; degrees < 360; degrees += 3) {
      for (let power = 20; power <= 200; power += 15) {
        const a = (degrees * Math.PI) / 180;
        const burn = legalBurn(Math.cos(a) * power, Math.sin(a) * power, level.def.fuel)!;
        expect(tryFlight(level, [{ tick: 0, dx: burn.x, dy: burn.y }])).toBeNull();
      }
    }
  });

  it.each(['1-1', '1-2', '1-4', '1-5', '1-6'])('%s is delivered with a single burn', (id) => {
    expect(LEVELS.find((l) => l.id === id)!.solutions.delivered).toHaveLength(1);
  });
});
