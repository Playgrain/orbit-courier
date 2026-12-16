import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '4-2',
  version: 1,
  chapter: 4,
  name: 'On the Clock',
  slip: '"Tick tock, darling. The soufflé is already rising." - Chef Amandine',
  hint: 'Pass below the planet. It whips you around to the mailbox in time.',
  fuel: 140,
  station: { x: 195, y: 301 },
  bodies: [
    { id: 'oven', kind: 'planet', at: { x: 756, y: 463 }, color: '#F29E6D', look: 'rings' },
    { id: 'table', kind: 'small', at: { x: 1175, y: 583 }, color: '#E88FB4', look: 'house' },
  ],
  packages: [
    { symbol: 'bolt', at: { x: 285, y: 354 }, kind: 'express', seconds: 8.5 },
  ],
  mailboxes: [
    { symbol: 'bolt', at: { x: 828, y: 431 } },
  ],
  postcard: { x: 640, y: 360 },
  tips: [
    { text: 'The clock starts at launch. Frozen time is free.', until: 'launch' },
  ],
  thrifty: 65,
  // Written by: npm run solve -- 4-2 --burns 3 --beam 100 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 70.5, dy: 40.5 },
    ],
    thrifty: [
      { tick: 0, dx: 59.5, dy: 35.5 },
    ],
    scenic: [
      { tick: 0, dx: 15.5, dy: 11 },
      { tick: 298, dx: 70, dy: -3.5 },
      { tick: 573, dx: 8.5, dy: -9.5 },
    ],
  },
};
