import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-1',
  version: 1,
  chapter: 1,
  name: 'Special Delivery',
  slip: '"It is my sister\'s birthday card. Her birthday was in spring, so no rush." - Odette',
  hint: 'Point the arrow at the package and let go. The mailbox is right behind it.',
  fuel: 200,
  station: { x: 280, y: 570 },
  bodies: [
    { id: 'plum', kind: 'small', at: { x: 560, y: 220 }, color: '#E88FB4', look: 'house' },
    { id: 'sea', kind: 'planet', at: { x: 1080, y: 790 }, color: '#6FB7E9', look: 'stripes' },
  ],
  packages: [{ symbol: 'heart', at: { x: 780, y: 455 } }],
  mailboxes: [{ symbol: 'heart', at: { x: 1280, y: 340 } }],
  postcard: { x: 1060, y: 480 },
  tips: [
    { text: 'Drag anywhere to aim, then let go to launch.', until: 'launch' },
    { text: 'Fly through the parcel, then through the mailbox with the same symbol.', until: 'win' },
  ],
  thrifty: 140,
  // Written by: npm run solve -- 1-1 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 71, dy: -15.5 },
    ],
    thrifty: [
      { tick: 0, dx: 49, dy: -11 },
    ],
    scenic: [
      { tick: 0, dx: 39.5, dy: -8.5 },
      { tick: 1654, dx: 38.5, dy: 10.5 },
      { tick: 2000, dx: -14, dy: -32 },
    ],
  },
};
