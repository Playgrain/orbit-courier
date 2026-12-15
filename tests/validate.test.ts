import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/index.ts';
import { validateLevel } from '../src/levels/validate.ts';
import type { LevelDef } from '../src/sim/types.ts';

const good = LEVELS[0]!;
const problems = (changes: Partial<LevelDef>) => validateLevel({ ...good, ...changes }).join('; ');

describe('validator', () => {
  it('accepts a good level', () => expect(problems({})).toBe(''));

  it('finds common mistakes', () => {
    expect(problems({ id: '9-9' })).toContain('id');
    expect(problems({ fuel: 1000 })).toContain('fuel should');
    expect(problems({ thrifty: 500 })).toContain('thrifty');
    expect(problems({ mailboxes: [] })).toContain('no mailbox');
    expect(problems({ station: { x: -5, y: 100 } })).toContain('station leaves');
    expect(problems({ postcard: good.bodies[0]!.at })).toContain('postcard touches');
    expect(problems({ bodies: [good.bodies[0]!, good.bodies[0]!] })).toContain('unique');
    expect(problems({ solutions: { ...good.solutions, delivered: [{ tick: 0, dx: 1.3, dy: 0 }] } })).toContain('grid');
    const orbit = { center: 'nobody', radius: 50, period: 10, phase: 0 };
    expect(problems({ postcard: { orbit } })).toContain('orbit center');
  });

  it('follows moving bodies to find collisions', () => {
    const moving = { orbit: { center: { x: 800, y: 455 }, radius: 340, period: 20, phase: 180 } };
    expect(problems({ bodies: [...good.bodies, { ...good.bodies[0]!, id: 'm', at: moving }] })).toContain('collide');
  });
});
