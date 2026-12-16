import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-6',
  version: 1,
  chapter: 1,
  name: 'Threading',
  slip: '"Our planets are neighbors. We share a hedge, a cat and a very small gap." - Wilhelmina',
  hint: 'Aim for the gap. Between the two planets, their pulls cancel out.',
  fuel: 130,
  station: { x: 340, y: 560 },
  bodies: [
    { id: 'north', kind: 'planet', at: { x: 640, y: 330 }, color: '#E88FB4', look: 'craters' },
    { id: 'south', kind: 'planet', at: { x: 960, y: 580 }, color: '#6FB7E9', look: 'house' },
  ],
  packages: [
    { symbol: 'diamond', at: { x: 800, y: 455 } },
  ],
  mailboxes: [
    { symbol: 'diamond', at: { x: 915, y: 410 } },
  ],
  postcard: { x: 1060, y: 430 },
  tips: [],
  thrifty: 85,
  // Written by: npm run solve -- 1-6 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 120, dy: -11.5 },
    ],
    thrifty: [
      { tick: 0, dx: 29.5, dy: 2 },
      { tick: 1318, dx: 5.5, dy: 6 },
    ],
    scenic: [
      { tick: 0, dx: 50, dy: 1.5 },
      { tick: 1077, dx: -11, dy: -1.5 },
      { tick: 1924, dx: 9.5, dy: -4.5 },
    ],
  },
};
