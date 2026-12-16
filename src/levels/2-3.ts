import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-3',
  version: 1,
  chapter: 2,
  name: 'Free Ride',
  slip: '"Why is the post office at the bottom of this well? Excellent view." - The architect',
  hint: 'Leave at once, with almost everything you have, and chase the moving planet.',
  fuel: 120,
  station: { x: 348, y: 322 },
  bodies: [
    { id: 'well', kind: 'giant', at: { x: 503, y: 440 }, color: '#5FC4BE', look: 'stripes' },
    { id: 'lift', kind: 'small', at: { orbit: { center: 'well', radius: 316, period: 18.9, phase: -130 } }, color: '#E88FB4', look: 'house' },
  ],
  packages: [
    { symbol: 'leaf', at: { x: 362, y: 240 } },
  ],
  mailboxes: [
    { symbol: 'leaf', at: { x: 878, y: 112 } },
  ],
  postcard: { x: 560, y: 280 },
  tips: [
    { text: 'Too little fuel to climb out. Fly close behind the moving planet and let it pull you along.', until: 'launch' },
  ],
  thrifty: 20,
  // Written by: npm run solve -- 2-3 --burns 3 --beam 100 --wait 10 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 42, dx: 0.5, dy: -111 },
    ],
    thrifty: [
      { tick: 0, dx: -18, dy: -92.5 },
    ],
    scenic: [
      { tick: 29, dx: -10.5, dy: -80 },
      { tick: 792, dx: -1.5, dy: -27.5 },
    ],
  },
};
