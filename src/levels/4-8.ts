import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-8',
  version: 1,
  chapter: 4,
  name: 'Heat Wave',
  slip: '"It is forty degrees, the mail is late and everyone wants dessert. Good luck." - Dispatch',
  hint: 'Let the first planet bend you up to the fuel can. With a full tank, ride around the star.',
  fuel: 46,
  station: { x: 253, y: 603 },
  bodies: [
    { id: 'sun', kind: 'star', at: { x: 763, y: 431 }, color: '#FFB347', look: 'stripes' },
    { id: 'beach', kind: 'planet', at: { x: 435, y: 343 }, color: '#5FC4BE', look: 'house' },
    { id: 'pool', kind: 'small', at: { x: 1305, y: 533 }, color: '#6FB7E9', look: 'rings' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 335, y: 536 }, kind: 'icecream' },
    { symbol: 'bolt', at: { x: 588, y: 229 }, kind: 'express', seconds: 10.5 },
    { symbol: 'leaf', at: { x: 1126, y: 301 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 452, y: 442 } },
    { symbol: 'bolt', at: { x: 1011, y: 139 } },
    { symbol: 'leaf', at: { x: 1189, y: 446 } },
  ],
  cans: [
    { at: { x: 628, y: 179 }, fuel: 80 },
  ],
  postcard: { x: 720, y: 160 },
  tips: [],
  thrifty: 90,
  // Written by: npm run solve -- 4-8 --burns 3 --beam 200 --tries 900 --fresh --write
  solutions: {
    delivered: [
      { tick: 0, dx: 13.5, dy: -18.5 },
      { tick: 1009, dx: 31, dy: 2.5 },
    ],
    thrifty: [
      { tick: 0, dx: 4, dy: -11.5 },
      { tick: 902, dx: 10.5, dy: -10.5 },
    ],
    scenic: [
      { tick: 0, dx: 10.5, dy: -16 },
      { tick: 464, dx: 12.5, dy: -12 },
      { tick: 1374, dx: 8, dy: -1.5 },
    ],
  },
};
