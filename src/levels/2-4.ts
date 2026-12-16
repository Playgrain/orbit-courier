import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-4',
  version: 1,
  chapter: 2,
  name: 'Brakes',
  slip: '"Please slow down near my house. The children are collecting meteorites." - Ottoline',
  hint: 'Meet the moving planet head-on. It takes speed from you, and the giant can hold you.',
  fuel: 85,
  station: { x: 256, y: 539 },
  bodies: [
    { id: 'old', kind: 'giant', at: { x: 786, y: 442 }, color: '#D9B98A', look: 'rings' },
    { id: 'brake', kind: 'small', at: { orbit: { center: 'old', radius: 330, period: 21.5, phase: 53 } }, color: '#6FB7E9', look: 'craters' },
  ],
  packages: [
    { symbol: 'diamond', at: { x: 583, y: 626 } },
  ],
  mailboxes: [
    { symbol: 'diamond', at: { x: 618, y: 280 } },
  ],
  postcard: { x: 900, y: 330 },
  tips: [
    { text: 'Cross in front of the moving planet and it slows you down.', until: 'launch' },
  ],
  thrifty: 20,
  // Written by: npm run solve -- 2-4 --burns 2 --beam 80 --wait 10 --tries 900 --write
  solutions: {
    delivered: [
      { tick: 40, dx: 67, dy: 22 },
    ],
    thrifty: [
      { tick: 661, dx: 24.5, dy: -42 },
      { tick: 2191, dx: 8, dy: 0 },
    ],
    scenic: [
      { tick: 624, dx: 21.5, dy: -44 },
      { tick: 2354, dx: 12.5, dy: 0 },
    ],
  },
};
