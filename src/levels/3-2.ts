import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-2',
  version: 1,
  chapter: 3,
  name: 'Air Brake',
  slip: '"We installed a cloud. The neighbors were braking very loudly." - Village council',
  hint: 'Go through the cloud just before the mailbox. It does the braking.',
  fuel: 110,
  station: { x: 180, y: 250 },
  bodies: [
    { id: 'deep', kind: 'giant', at: { x: 980, y: 500 }, color: '#D9B98A', look: 'rings' },
  ],
  packages: [
    { symbol: 'star', at: { x: 420, y: 250 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 840, y: 390 } },
  ],
  clouds: [
    { at: { x: 740, y: 300 }, radius: 85 },
  ],
  postcard: { x: 660, y: 360 },
  tips: [
    { text: 'Clouds slow you down for free.', until: 'win' },
  ],
  thrifty: 70,
  // Written by: npm run solve -- 3-2 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 41.5, dy: 2 },
    ],
    thrifty: [
      { tick: 0, dx: 30, dy: 3 },
    ],
    scenic: [
      { tick: 0, dx: 27.5, dy: 2.5 },
      { tick: 1032, dx: 6, dy: 6.5 },
      { tick: 1871, dx: -16, dy: -30.5 },
    ],
  },
};
