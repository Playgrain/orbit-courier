import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-3',
  version: 1,
  chapter: 4,
  name: 'Two Scoops',
  slip: '"Vanilla. And if it arrives as a drink, I will know who to blame." - Little Otto',
  hint: 'The short way over the star is hot, so be quick. Speed keeps the ice cream cold.',
  fuel: 150,
  station: { x: 290, y: 268 },
  bodies: [
    { id: 'sun', kind: 'star', at: { x: 800, y: 469 }, color: '#FFB347', look: 'stripes' },
    { id: 'cool', kind: 'planet', at: { x: 510, y: 689 }, color: '#6FB7E9', look: 'craters' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 690, y: 280 }, kind: 'icecream' },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 1017, y: 484 } },
  ],
  postcard: { x: 380, y: 180 },
  tips: [
    { text: 'Ice cream melts inside the field of a star, faster near the middle.', until: 'pickup' },
  ],
  thrifty: 45,
  // Written by: npm run solve -- 4-3 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 8, dy: 11.5 },
      { tick: 447, dx: 105.5, dy: -66 },
    ],
    thrifty: [
      { tick: 0, dx: 4, dy: -8.5 },
      { tick: 889, dx: 54, dy: -69 },
    ],
    scenic: [
      { tick: 0, dx: 4.5, dy: -20.5 },
      { tick: 1330, dx: 73.5, dy: -73 },
    ],
  },
};
