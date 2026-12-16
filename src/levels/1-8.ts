import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-8',
  version: 1,
  chapter: 1,
  name: 'Morning Rush',
  slip: '"Three parcels, three planets, and I promised everyone breakfast delivery." - Your boss',
  hint: 'Take the planets one at a time. Freeze after the first one and aim again.',
  fuel: 260,
  station: { x: 430, y: 320 },
  bodies: [
    { id: 'toast', kind: 'planet', at: { x: 672, y: 345 }, color: '#F29E6D', look: 'craters' },
    { id: 'jam', kind: 'planet', at: { x: 965, y: 503 }, color: '#E88FB4', look: 'rings' },
    { id: 'egg', kind: 'small', at: { x: 1216, y: 399 }, color: '#D9B98A', look: 'house' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 630, y: 271 } },
    { symbol: 'star', at: { x: 756, y: 417 } },
    { symbol: 'bolt', at: { x: 940, y: 601 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 835, y: 551 } },
    { symbol: 'star', at: { x: 1060, y: 563 } },
    { symbol: 'bolt', at: { x: 1151, y: 463 } },
  ],
  postcard: { x: 900, y: 340 },
  tips: [],
  thrifty: 145,
  // Written by: npm run solve -- 1-8 --burns 3 --tries 600 --seconds 25 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 68, dy: -43 },
      { tick: 496, dx: 72, dy: -14.5 },
    ],
    thrifty: [
      { tick: 0, dx: 64, dy: -45 },
      { tick: 503, dx: 25.5, dy: -14.5 },
    ],
    scenic: [
      { tick: 0, dx: 66.5, dy: -44.5 },
      { tick: 560, dx: 21, dy: -21 },
      { tick: 1006, dx: -0.5, dy: 14 },
      { tick: 2319, dx: 10.5, dy: 8 },
    ],
  },
};
