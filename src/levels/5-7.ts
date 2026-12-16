import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-7',
  version: 1,
  chapter: 5,
  name: 'The Long Way Home',
  slip: '"No rush. We will leave the light on." - Everyone at the post office',
  hint: 'Fly along the top. The giant swings you around and sends you back for free.',
  fuel: 100,
  station: { x: 272, y: 166 },
  bodies: [
    { id: 'one', kind: 'planet', at: { x: 452, y: 479 }, color: '#E88FB4', look: 'stripes' },
    {
      id: 'two',
      kind: 'small',
      at: { orbit: { center: 'one', radius: 215, period: -15, phase: 40 } },
      color: '#D9B98A',
      look: 'craters',
    },
    { id: 'three', kind: 'giant', at: { x: 1059, y: 431 }, color: '#6FB7E9', look: 'rings' },
    {
      id: 'four',
      kind: 'small',
      at: { orbit: { center: 'three', radius: 290, period: 17.5, phase: -161 } },
      color: '#F29E6D',
      look: 'house',
    },
  ],
  packages: [
    { symbol: 'heart', at: { x: 361, y: 136 } },
    { symbol: 'star', at: { x: 789, y: 116 } },
    { symbol: 'leaf', at: { x: 1136, y: 548 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 502, y: 130 } },
    { symbol: 'star', at: { x: 921, y: 623 } },
    { symbol: 'leaf', at: { x: 580, y: 436 } },
  ],
  postcard: { x: 1020, y: 200 },
  tips: [],
  thrifty: 20,
  // Written by: npm run solve -- 5-7 --burns 3 --beam 100 --tries 400 --write
  solutions: {
    delivered: [
      { tick: 195, dx: 8.5, dy: -5.5 },
      { tick: 839, dx: 68, dy: -1.5 },
    ],
    thrifty: [
      { tick: 236, dx: 68, dy: -13.5 },
      { tick: 1899, dx: 0, dy: 8 },
    ],
    scenic: [
      { tick: 361, dx: 19.5, dy: -4 },
      { tick: 790, dx: 53, dy: -18.5 },
      { tick: 2442, dx: 0, dy: -8 },
    ],
  },
};
