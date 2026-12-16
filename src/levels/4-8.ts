import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-8',
  version: 1,
  chapter: 4,
  name: 'Heat Wave',
  slip: '"It is forty degrees, the mail is late and everyone wants dessert. Good luck." - Dispatch',
  hint: 'Let the first planet bend you up to the fuel can. With a full tank, ride around the star.',
  fuel: 58,
  station: { x: 242, y: 622 },
  bodies: [
    { id: 'sun', kind: 'star', at: { x: 772, y: 463 }, color: '#FFB347', look: 'stripes' },
    { id: 'beach', kind: 'planet', at: { x: 406, y: 341 }, color: '#5FC4BE', look: 'house' },
    { id: 'pool', kind: 'small', at: { x: 1288, y: 612 }, color: '#6FB7E9', look: 'rings' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 360, y: 519 }, kind: 'icecream' },
    { symbol: 'bolt', at: { x: 595, y: 222 }, kind: 'express', seconds: 8 },
    { symbol: 'leaf', at: { x: 1164, y: 330 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 514, y: 344 } },
    { symbol: 'bolt', at: { x: 783, y: 135 } },
    { symbol: 'leaf', at: { x: 1206, y: 434 } },
  ],
  cans: [
    { at: { x: 625, y: 160 }, fuel: 80 },
  ],
  postcard: { x: 1100, y: 140 },
  tips: [],
  thrifty: 80,
  // Written by: npm run solve -- 4-8 --burns 3 --beam 100 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 34.5, dy: -36 },
      { tick: 714, dx: 61.5, dy: 39 },
    ],
    thrifty: [
      { tick: 0, dx: 20.5, dy: -24.5 },
      { tick: 859, dx: 13.5, dy: -11 },
    ],
    scenic: [
      { tick: 0, dx: 27, dy: -29.5 },
      { tick: 1005, dx: 1.5, dy: -49 },
      { tick: 1724, dx: 12.5, dy: 12 },
    ],
  },
};
