import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-8',
  version: 1,
  chapter: 3,
  name: 'Grandma\'s China',
  slip: '"Twelve plates left the house. Twelve plates will arrive. Twelve." - Grandma',
  hint: 'One plate at a time, with a small burn after each. The last planet turns you around for free.',
  fuel: 230,
  station: { x: 188, y: 637 },
  bodies: [
    { id: 'table', kind: 'planet', at: { x: 620, y: 423 }, color: '#E88FB4', look: 'house' },
    {
      id: 'shelf',
      kind: 'small',
      at: { orbit: { center: 'table', radius: 230, period: -26, phase: 9 } },
      color: '#D9B98A',
      look: 'stripes',
    },
    { id: 'attic', kind: 'planet', at: { x: 1138, y: 434 }, color: '#6FB7E9', look: 'rings' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 279, y: 660 }, kind: 'fragile' },
    { symbol: 'star', at: { x: 574, y: 723 }, kind: 'fragile' },
    { symbol: 'bolt', at: { x: 807, y: 683 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 700, y: 702 } },
    { symbol: 'star', at: { x: 1084, y: 624 } },
    { symbol: 'bolt', at: { x: 965, y: 351 } },
  ],
  clouds: [
    { at: { x: 997, y: 652 }, radius: 75 },
  ],
  asteroids: [
    { at: { x: 930, y: 611 }, radius: 24 },
    { at: { x: 1021, y: 206 }, radius: 28 },
  ],
  postcard: { x: 900, y: 440 },
  tips: [],
  thrifty: 65,
  // Written by: npm run solve -- 3-8 --burns 3 --beam 200 --tries 300 --write --wait 4
  solutions: {
    delivered: [
      { tick: 1, dx: 78.5, dy: 20.5 },
      { tick: 644, dx: -2.5, dy: -44 },
      { tick: 1001, dx: 73, dy: -8.5 },
    ],
    thrifty: [
      { tick: 49, dx: 58, dy: 11 },
      { tick: 753, dx: 8, dy: -12 },
      { tick: 1111, dx: 79.5, dy: -17 },
    ],
    scenic: [
      { tick: 1, dx: 78.5, dy: 16.5 },
      { tick: 556, dx: 70, dy: -39.5 },
      { tick: 1920, dx: 0.5, dy: 14.5 },
    ],
  },
};
