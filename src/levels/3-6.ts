import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-6',
  version: 1,
  chapter: 3,
  name: 'Mixed Load',
  slip: '"One parcel is a hurry. The other is a vase." - Dispatch',
  hint: 'Deliver the vase first, slowly. Then one strong burn reaches the middle of the cloud.',
  fuel: 230,
  station: { x: 175, y: 477 },
  bodies: [
    { id: 'mid', kind: 'planet', at: { x: 807, y: 516 }, color: '#B98FE8', look: 'craters' },
  ],
  packages: [
    { symbol: 'star', at: { x: 372, y: 534 } },
    { symbol: 'leaf', at: { x: 255, y: 500 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 1112, y: 408 } },
    { symbol: 'leaf', at: { x: 523, y: 578 } },
  ],
  clouds: [
    { at: { x: 1112, y: 408 }, radius: 125 },
  ],
  postcard: { x: 920, y: 660 },
  tips: [],
  thrifty: 150,
  // Written by: npm run solve -- 3-6 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 61, dy: 18.5 },
      { tick: 984, dx: 149, dy: -37.5 },
    ],
    thrifty: [
      { tick: 0, dx: 42, dy: 15.5 },
      { tick: 986, dx: 18.5, dy: 22 },
    ],
    scenic: [
      { tick: 0, dx: 68.5, dy: 24.5 },
      { tick: 562, dx: 6, dy: 14 },
      { tick: 1463, dx: -7, dy: 4.5 },
    ],
  },
};
