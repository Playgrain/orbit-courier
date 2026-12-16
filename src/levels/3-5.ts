import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-5',
  version: 1,
  chapter: 3,
  name: 'Skipping Stone',
  slip: '"Bounce it off the clouds, dear. Your grandfather always did." - Aunt Odile',
  hint: 'Swing around the planet and touch the cloud on the far side. It keeps you from flying away.',
  fuel: 110,
  station: { x: 273, y: 301 },
  bodies: [
    { id: 'pond', kind: 'planet', at: { x: 814, y: 410 }, color: '#6FB7E9', look: 'rings' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 349, y: 356 } },
    { symbol: 'leaf', at: { x: 667, y: 576 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 560, y: 509 } },
    { symbol: 'leaf', at: { x: 772, y: 346 } },
  ],
  maxBurns: 1,
  clouds: [
    { at: { x: 902, y: 306 }, radius: 70 },
  ],
  postcard: { x: 860, y: 600 },
  tips: [
    { text: 'You have a single burn here. The cloud does the rest.', until: 'win' },
  ],
  thrifty: 65,
  // Written by: npm run solve -- 3-5 --burns 3 --beam 200 --tries 300 --write --wait 4
  solutions: {
    delivered: [
      { tick: 0, dx: 42.5, dy: 29.5 },
    ],
    thrifty: [
      { tick: 0, dx: 31.5, dy: 24.5 },
    ],
    scenic: [
      { tick: 0, dx: 35.5, dy: 27 },
    ],
  },
};
