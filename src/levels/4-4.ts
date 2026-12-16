import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-4',
  version: 1,
  chapter: 4,
  name: 'Gas Station',
  slip: '"Best fuel for light years. Also the only fuel." - Roadside sign',
  hint: 'Fetch the fuel on the way past. Then swing around the far planet to come back to the last mailbox.',
  fuel: 36,
  station: { x: 301, y: 445 },
  bodies: [
    { id: 'road', kind: 'planet', at: { x: 596, y: 676 }, color: '#B98FE8', look: 'craters' },
    { id: 'motel', kind: 'planet', at: { x: 1067, y: 407 }, color: '#5FC4BE', look: 'house' },
  ],
  packages: [
    { symbol: 'leaf', at: { x: 436, y: 390 } },
    { symbol: 'heart', at: { x: 887, y: 300 } },
  ],
  mailboxes: [
    { symbol: 'leaf', at: { x: 597, y: 352 } },
    { symbol: 'heart', at: { x: 885, y: 530 } },
  ],
  cans: [
    { at: { x: 495, y: 374 }, fuel: 90 },
  ],
  postcard: { x: 1040, y: 600 },
  tips: [],
  thrifty: 60,
  // Written by: npm run solve -- 4-4 --burns 3 --beam 200 --tries 700 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 29.5, dy: -12.5 },
      { tick: 751, dx: 46, dy: -2 },
      { tick: 1632, dx: -8, dy: -9.5 },
    ],
    thrifty: [
      { tick: 0, dx: 27, dy: -9.5 },
      { tick: 800, dx: 23.5, dy: -2 },
      { tick: 1617, dx: 1, dy: -8 },
    ],
    scenic: [
      { tick: 0, dx: 29, dy: -13 },
      { tick: 770, dx: 50.5, dy: -2 },
      { tick: 1676, dx: 2, dy: -17 },
    ],
  },
};
