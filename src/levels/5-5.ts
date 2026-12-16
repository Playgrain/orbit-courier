import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-5',
  version: 1,
  chapter: 5,
  name: 'Fragile Hole',
  slip: '"Crystal, through there? You are braver than your wages." - The glassblower',
  hint: 'Take a long loop around the black hole. The cloud slows you down each time you cross it.',
  fuel: 190,
  station: { x: 237, y: 209 },
  bodies: [
    { id: 'dark', kind: 'blackhole', at: { x: 736, y: 447 }, color: '#A58BFF', look: 'stripes' },
    { id: 'rest', kind: 'small', at: { x: 1282, y: 240 }, color: '#E88FB4', look: 'house' },
  ],
  packages: [
    { symbol: 'diamond', at: { x: 560, y: 710 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'diamond', at: { x: 1065, y: 589 } },
  ],
  clouds: [
    { at: { x: 1072, y: 683 }, radius: 80 },
  ],
  postcard: { x: 1060, y: 200 },
  tips: [],
  thrifty: 55,
  // Written by: npm run solve -- 5-5 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 19.5, dy: 143.5 },
    ],
    thrifty: [
      { tick: 0, dx: -8.5, dy: 97.5 },
      { tick: 177, dx: 5.5, dy: 29.5 },
    ],
    scenic: [
      { tick: 0, dx: 16.5, dy: 137 },
      { tick: 1018, dx: -1, dy: -8 },
    ],
  },
};
