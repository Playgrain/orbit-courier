import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-6',
  version: 1,
  chapter: 2,
  name: 'Changing Lanes',
  slip: '"Moved to the fast lane. Forward everything. Bring snacks." - Tiberius',
  hint: 'Wait for the outer planet, then use its pull to turn toward the inner one.',
  fuel: 200,
  station: { x: 225, y: 130 },
  bodies: [
    { id: 'hub', kind: 'small', at: { x: 800, y: 450 }, color: '#D9B98A', look: 'house' },
    { id: 'inner', kind: 'small', at: { orbit: { center: 'hub', radius: 213, period: 16.8, phase: 178 } }, color: '#E88FB4', look: 'stripes' },
    { id: 'outer', kind: 'planet', at: { orbit: { center: 'hub', radius: 343, period: -33.7, phase: -95 } }, color: '#6FB7E9', look: 'rings' },
  ],
  packages: [
    { symbol: 'heart', at: { orbit: { center: 'outer', radius: 72, period: 20, phase: -38 } } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { orbit: { center: 'inner', radius: 57, period: 20, phase: -45 } } },
  ],
  postcard: { x: 560, y: 330 },
  tips: [],
  thrifty: 150,
  // Written by: npm run solve -- 2-6 --burns 2 --beam 80 --wait 10 --tries 900 --write
  solutions: {
    delivered: [
      { tick: 793, dx: 32.5, dy: 140 },
    ],
    thrifty: [
      { tick: 260, dx: 33, dy: 7.5 },
      { tick: 1661, dx: 8, dy: 0 },
    ],
    scenic: [
      { tick: 240, dx: 33.5, dy: 5.5 },
      { tick: 1391, dx: 3.5, dy: -8 },
      { tick: 1824, dx: -1, dy: 10 },
    ],
  },
};
