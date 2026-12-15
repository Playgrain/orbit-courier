import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/index.ts';
import { validateLevel } from '../src/levels/validate.ts';
import { burnCost, legalBurn } from '../src/sim/burn.ts';
import { prepareLevel } from '../src/sim/level.ts';
import { replay } from '../src/sim/replay.ts';
import { earnedStamps, STAMPS } from '../src/sim/stamps.ts';
import { MIN_AIM } from '../src/config.ts';
import { changedBurn, tryFlight } from '../tools/solver.ts';

const MAX_TICKS = 120 * 60;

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
    it('is still delivered when a burn is off by 1 degree or 2%', () => {
      const burns = def.solutions.delivered;
      burns.forEach((burn, i) => {
        for (const [degrees, strength] of [[1, 1], [-1, 1], [0, 1.02], [0, 0.98]] as const) {
          const flight = burns.with(i, changedBurn(burn, degrees, strength));
          expect(tryFlight(level, flight), `burn ${i}, ${degrees} deg, x${strength}`).not.toBeNull();
        }
      });
    });
  }
});

describe('what the levels teach', () => {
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
