import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/index.ts';
import { legalBurn } from '../src/sim/burn.ts';
import { prepareLevel } from '../src/sim/level.ts';
import { replay } from '../src/sim/replay.ts';
import type { Burn } from '../src/sim/types.ts';

const MAX_TICKS = 120 * 60;

function changed(burn: Burn, degrees: number, strength: number): Burn {
  const angle = Math.atan2(burn.dy, burn.dx) + (degrees * Math.PI) / 180;
  const power = Math.hypot(burn.dx, burn.dy) * strength;
  const legal = legalBurn(Math.cos(angle) * power, Math.sin(angle) * power, Infinity)!;
  return { tick: burn.tick, dx: legal.x, dy: legal.y };
}

describe.each(LEVELS)('$id $name', (def) => {
  const level = prepareLevel(def);
  const burns = def.solutions.delivered;

  it('is won by its stored solution', () => {
    expect(replay(level, burns, MAX_TICKS).status).toBe('won');
  });

  if (def.chapter <= 2) {
    it('still works when a burn is off by 1 degree or 2%', () => {
      burns.forEach((burn, i) => {
        for (const [degrees, strength] of [[1, 1], [-1, 1], [0, 1.02], [0, 0.98]] as const) {
          const flight = burns.with(i, changed(burn, degrees, strength));
          expect(replay(level, flight, MAX_TICKS).status, `burn ${i}, ${degrees} deg, x${strength}`).toBe('won');
        }
      });
    });
  }
});

describe('what the levels teach', () => {
  it('1-3 cannot be won with a single burn', () => {
    const level = prepareLevel(LEVELS.find((l) => l.id === '1-3')!);
    for (let degrees = 0; degrees < 360; degrees += 3) {
      for (let power = 20; power <= 200; power += 15) {
        const a = (degrees * Math.PI) / 180;
        const burn = legalBurn(Math.cos(a) * power, Math.sin(a) * power, level.def.fuel)!;
        expect(replay(level, [{ tick: 0, dx: burn.x, dy: burn.y }], 120 * 30).status).not.toBe('won');
      }
    }
  });
});
