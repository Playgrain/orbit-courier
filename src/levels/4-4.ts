import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-4',
  version: 1,
  chapter: 4,
  name: 'Gas Station',
  slip: '"Best fuel for light years. Also the only fuel." - Roadside sign',
  hint: 'Fetch the fuel first. The planet then carries you on to the package.',
  fuel: 56,
  station: { x: 234, y: 648 },
  bodies: [
    { id: 'road', kind: 'planet', at: { x: 730, y: 446 }, color: '#B98FE8', look: 'craters' },
    { id: 'motel', kind: 'planet', at: { x: 1050, y: 395 }, color: '#5FC4BE', look: 'house' },
  ],
  packages: [
    { symbol: 'leaf', at: { x: 643, y: 586 } },
  ],
  mailboxes: [
    { symbol: 'leaf', at: { x: 507, y: 477 } },
  ],
  cans: [
    { at: { x: 718, y: 280 }, fuel: 90 },
  ],
  postcard: { x: 460, y: 520 },
  tips: [],
  thrifty: 90,
  // Written by: npm run solve -- 4-4 --burns 3 --beam 100 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 35, dy: -38.5 },
      { tick: 1773, dx: 10.5, dy: 9.5 },
      { tick: 2031, dx: -9.5, dy: -13.5 },
    ],
    thrifty: [
      { tick: 0, dx: 27.5, dy: -31 },
      { tick: 1563, dx: 8, dy: -4 },
    ],
    scenic: [
      { tick: 0, dx: 32.5, dy: -36 },
      { tick: 1677, dx: 8, dy: 4 },
      { tick: 2276, dx: 69, dy: 7.5 },
    ],
  },
};
