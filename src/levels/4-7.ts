import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-7',
  version: 1,
  chapter: 4,
  name: 'Melting Point',
  slip: '"Three scoops, one sun, no excuses." - The ice cream parlor',
  hint: 'Fall toward the star, collect the ice cream, then burn hard to get around.',
  fuel: 170,
  station: { x: 283, y: 209 },
  bodies: [
    { id: 'sun', kind: 'star', at: { x: 769, y: 423 }, color: '#FFB347', look: 'stripes' },
    { id: 'shade', kind: 'small', at: { x: 1368, y: 221 }, color: '#6FB7E9', look: 'craters' },
  ],
  packages: [
    { symbol: 'diamond', at: { x: 760, y: 598 }, kind: 'icecream' },
  ],
  mailboxes: [
    { symbol: 'diamond', at: { x: 876, y: 169 } },
  ],
  postcard: { x: 380, y: 600 },
  tips: [],
  thrifty: 80,
  // Written by: npm run solve -- 4-7 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 19, dy: 80 },
      { tick: 760, dx: -44, dy: -69 },
    ],
    thrifty: [
      { tick: 0, dx: -16.5, dy: 54 },
      { tick: 1167, dx: 16.5, dy: 9 },
      { tick: 1371, dx: 5.5, dy: -6 },
    ],
    scenic: [
      { tick: 0, dx: -15.5, dy: 55.5 },
      { tick: 1138, dx: 17.5, dy: 7 },
      { tick: 1355, dx: -4.5, dy: -20 },
    ],
  },
};
