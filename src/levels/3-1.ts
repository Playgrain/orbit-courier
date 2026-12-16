import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-1',
  version: 1,
  chapter: 3,
  name: 'Gently Now',
  slip: '"It is a snow globe. If it snows when I open it, I will know." - Mirabel',
  hint: 'A slow first burn never has to brake.',
  fuel: 170,
  station: { x: 220, y: 330 },
  bodies: [
    { id: 'soft', kind: 'planet', at: { x: 640, y: 610 }, color: '#B98FE8', look: 'stripes' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 560, y: 330 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 1180, y: 560 } },
  ],
  postcard: { x: 1140, y: 340 },
  tips: [
    { text: 'Fragile mail must arrive slower than 90. Burn backwards to slow down.', until: 'win' },
  ],
  thrifty: 105,
  // Written by: npm run solve -- 3-1 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 50, dy: 0 },
      { tick: 1720, dx: 8, dy: 55 },
    ],
    thrifty: [
      { tick: 0, dx: 49.5, dy: 3.5 },
      { tick: 1650, dx: 0, dy: 8 },
    ],
    scenic: [
      { tick: 0, dx: 64.5, dy: -2.5 },
      { tick: 1643, dx: -49, dy: 45 },
    ],
  },
};
