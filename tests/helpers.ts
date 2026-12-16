import { prepareLevel, type Level } from '../src/sim/level.ts';
import type { BodyDef, LevelDef } from '../src/sim/types.ts';

const far = { x: 1500, y: 850 };

/** A small test level. By default its package and mailbox are out of the way. */
export function testLevel(changes: Partial<LevelDef> = {}): Level {
  return prepareLevel({
    id: 'test',
    version: 1,
    chapter: 1,
    name: 'Test',
    slip: '',
    hint: '',
    fuel: 400,
    station: { x: 200, y: 450 },
    bodies: [],
    packages: [{ symbol: 'heart', at: far }],
    mailboxes: [{ symbol: 'heart', at: far }],
    postcard: { x: 1500, y: 50 },
    tips: [],
    thrifty: 100,
    solutions: { delivered: [], thrifty: [], scenic: [] },
    ...changes,
  });
}

export function planet(at: BodyDef['at'], kind: BodyDef['kind'] = 'planet'): BodyDef {
  return { id: 'p', kind, at, color: '#fff', look: 'house' };
}
