import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-4',
  version: 1,
  chapter: 5,
  name: 'Loop Line',
  slip: '"This is a circular service. Please keep your parcels with you." - Station speaker',
  hint: 'Go through, fly once around the blue planet, and come back through the same swirl.',
  fuel: 130,
  station: { x: 148, y: 291 },
  bodies: [
    { id: 'depot', kind: 'planet', at: { x: 1092, y: 515 }, color: '#6FB7E9', look: 'stripes' },
    { id: 'halt', kind: 'small', at: { x: 361, y: 603 }, color: '#D9B98A', look: 'house' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 231, y: 258 } },
    { symbol: 'leaf', at: { x: 925, y: 475 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 1102, y: 437 } },
    { symbol: 'leaf', at: { x: 543, y: 517 } },
  ],
  asteroids: [
    { at: { x: 700, y: 36 }, radius: 27 },
    { at: { x: 710, y: 105 }, radius: 28 },
    { at: { x: 700, y: 174 }, radius: 27 },
    { at: { x: 710, y: 243 }, radius: 27 },
    { at: { x: 700, y: 312 }, radius: 28 },
    { at: { x: 710, y: 381 }, radius: 27 },
    { at: { x: 700, y: 450 }, radius: 27 },
    { at: { x: 710, y: 519 }, radius: 28 },
    { at: { x: 700, y: 588 }, radius: 27 },
    { at: { x: 710, y: 657 }, radius: 27 },
    { at: { x: 700, y: 726 }, radius: 28 },
    { at: { x: 710, y: 795 }, radius: 27 },
    { at: { x: 700, y: 864 }, radius: 27 },
  ],
  wormholes: [
    { a: { x: 506, y: 464 }, b: { x: 948, y: 588 } },
  ],
  postcard: { x: 380, y: 280 },
  tips: [],
  thrifty: 50,
  // Written by: npm run solve -- 5-4 --burns 3 --beam 100 --tries 400 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 27.5, dy: -4.5 },
      { tick: 487, dx: 26, dy: 48.5 },
    ],
    thrifty: [
      { tick: 0, dx: 18, dy: -3.5 },
      { tick: 465, dx: 13, dy: 25 },
      { tick: 1319, dx: 11.5, dy: 23 },
    ],
    scenic: [
      { tick: 0, dx: 18, dy: -5.5 },
      { tick: 366, dx: 8.5, dy: 8 },
      { tick: 1081, dx: 14, dy: 47 },
    ],
  },
};
