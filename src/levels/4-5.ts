import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-5',
  version: 1,
  chapter: 4,
  name: 'Sundive',
  slip: '"Express means express. My rival is already unwrapping hers." - Countess Valeska',
  hint: 'Dive past the star. Its pull gives you more speed than your tank can.',
  fuel: 140,
  station: { x: 310, y: 360 },
  bodies: [
    { id: 'sun', kind: 'star', at: { x: 778, y: 488 }, color: '#FFB347', look: 'stripes' },
  ],
  packages: [
    { symbol: 'bolt', at: { x: 615, y: 232 }, kind: 'express', seconds: 8 },
  ],
  mailboxes: [
    { symbol: 'bolt', at: { x: 859, y: 704 } },
  ],
  postcard: { x: 980, y: 380 },
  tips: [],
  thrifty: 60,
  // Written by: npm run solve -- 4-5 --burns 3 --beam 100 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 59, dy: -59 },
    ],
    thrifty: [
      { tick: 0, dx: 27.5, dy: -51.5 },
      { tick: 333, dx: 11, dy: -10 },
    ],
    scenic: [
      { tick: 0, dx: 71.5, dy: -63.5 },
      { tick: 636, dx: -23, dy: -10.5 },
    ],
  },
};
