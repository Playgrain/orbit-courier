import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-1',
  version: 1,
  chapter: 4,
  name: 'Sunscreen',
  slip: '"Deliver to the sunny side. I am tanning competitively." - Florentine',
  hint: 'Aim well above the star. It pulls you down on the far side.',
  fuel: 130,
  station: { x: 310, y: 676 },
  bodies: [
    { id: 'sun', kind: 'star', at: { x: 782, y: 435 }, color: '#FFB347', look: 'stripes' },
  ],
  packages: [
    { symbol: 'star', at: { x: 422, y: 425 } },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 995, y: 421 } },
  ],
  postcard: { x: 960, y: 580 },
  tips: [
    { text: 'The spiky ring burns. Stay outside it.', until: 'win' },
  ],
  thrifty: 45,
  // Written by: npm run solve -- 4-1 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 24, dy: -89.5 },
    ],
    thrifty: [
      { tick: 0, dx: 7.5, dy: -78 },
    ],
    scenic: [
      { tick: 0, dx: 9, dy: -78 },
      { tick: 833, dx: -9, dy: -9.5 },
      { tick: 1686, dx: -1, dy: -8 },
    ],
  },
};
