import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-6',
  version: 1,
  chapter: 5,
  name: 'Twin Gates',
  slip: '"Left, then right. Or was it right, then left? Anyway, good luck." - Road sign',
  hint: 'Take the green swirl first. The pink one is right next to its exit.',
  fuel: 130,
  station: { x: 257, y: 710 },
  bodies: [
    { id: 'mid', kind: 'planet', at: { x: 748, y: 464 }, color: '#B98FE8', look: 'craters' },
    { id: 'end', kind: 'planet', at: { x: 1301, y: 606 }, color: '#5FC4BE', look: 'rings' },
  ],
  packages: [
    { symbol: 'star', at: { x: 338, y: 629 } },
    { symbol: 'leaf', at: { x: 469, y: 190 } },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 789, y: 336 } },
    { symbol: 'leaf', at: { x: 608, y: 610 } },
  ],
  wormholes: [
    { a: { x: 461, y: 519 }, b: { x: 1148, y: 207 } },
    { a: { x: 1332, y: 207 }, b: { x: 412, y: 172 } },
  ],
  postcard: { x: 680, y: 640 },
  tips: [],
  thrifty: 30,
  // Written by: npm run solve -- 5-6 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 27, dy: -26 },
      { tick: 1015, dx: 43, dy: 52.5 },
    ],
    thrifty: [
      { tick: 0, dx: 25.5, dy: -21 },
      { tick: 1089, dx: 39.5, dy: 42 },
    ],
    scenic: [
      { tick: 0, dx: 26.5, dy: -24.5 },
      { tick: 1069, dx: 41.5, dy: 45 },
    ],
  },
};
