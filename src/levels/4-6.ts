import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-6',
  version: 1,
  chapter: 4,
  name: 'Last Call',
  slip: '"We both ordered first. Sort it out." - Table four and table nine',
  hint: 'The mailbox with the shorter clock comes first. The blue planet then turns you toward the other.',
  fuel: 130,
  station: { x: 234, y: 476 },
  bodies: [
    { id: 'left', kind: 'planet', at: { x: 697, y: 284 }, color: '#E88FB4', look: 'stripes' },
    { id: 'right', kind: 'planet', at: { x: 1041, y: 584 }, color: '#6FB7E9', look: 'house' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 758, y: 660 }, kind: 'express', seconds: 11 },
    { symbol: 'star', at: { x: 399, y: 538 }, kind: 'express', seconds: 18.5 },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 866, y: 695 } },
    { symbol: 'star', at: { x: 874, y: 438 } },
  ],
  postcard: { x: 1000, y: 380 },
  tips: [],
  thrifty: 55,
  // Written by: npm run solve -- 4-6 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 64.5, dy: 22.5 },
      { tick: 1343, dx: -7, dy: 7.5 },
    ],
    thrifty: [
      { tick: 0, dx: 55, dy: 18 },
      { tick: 1165, dx: 0.5, dy: 8 },
    ],
    scenic: [
      { tick: 0, dx: 65, dy: 24 },
      { tick: 1686, dx: 5, dy: 16.5 },
    ],
  },
};
