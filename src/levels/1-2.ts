import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-2',
  version: 1,
  chapter: 1,
  name: 'Around the Corner',
  slip: '"I live right behind the planet. You cannot miss me. Everyone misses me." - Bertrand',
  hint: 'Pass the planet on the side that bends your path toward the mailbox.',
  fuel: 150,
  station: { x: 300, y: 450 },
  bodies: [{ id: 'peach', kind: 'planet', at: { x: 800, y: 450 }, color: '#F29E6D', look: 'rings' }],
  packages: [{ symbol: 'star', at: { x: 800, y: 355 } }],
  mailboxes: [{ symbol: 'star', at: { x: 930, y: 570 } }],
  postcard: { x: 960, y: 330 },
  tips: [
    { text: 'Inside the circle, the planet pulls on you. Let it bend your path.', until: 'launch' },
  ],
  thrifty: 70,
  // Written by: npm run solve -- 1-2 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 88.5, dy: -27.5 },
    ],
    thrifty: [
      { tick: 0, dx: 23, dy: -8.5 },
      { tick: 1569, dx: 10, dy: -12 },
      { tick: 1664, dx: 22, dy: -21 },
    ],
    scenic: [
      { tick: 0, dx: 54.5, dy: -28.5 },
      { tick: 1714, dx: 11.5, dy: -22 },
      { tick: 2066, dx: -3.5, dy: 8 },
      { tick: 2240, dx: 14.5, dy: 23.5 },
    ],
  },
};
