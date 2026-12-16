import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-8',
  version: 1,
  chapter: 2,
  name: 'Grand Tour',
  slip: '"One letter for every planet. Please mention the weather, they love that." - The astronomy club',
  hint: 'All three packages lie on one line. A single strong burn along it starts the whole tour.',
  fuel: 190,
  station: { x: 169, y: 413 },
  bodies: [
    { id: 'sun', kind: 'small', at: { x: 800, y: 450 }, color: '#D9B98A', look: 'craters' },
    { id: 'near', kind: 'small', at: { orbit: { center: 'sun', radius: 114, period: 10, phase: 41 } }, color: '#E88FB4', look: 'house' },
    { id: 'middle', kind: 'planet', at: { orbit: { center: 'sun', radius: 207, period: -20.4, phase: -85 } }, color: '#6FB7E9', look: 'rings' },
    { id: 'outer', kind: 'small', at: { orbit: { center: 'sun', radius: 335, period: -48.3, phase: -139 } }, color: '#F29E6D', look: 'stripes' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 222, y: 384 } },
    { symbol: 'star', at: { x: 279, y: 353 } },
    { symbol: 'leaf', at: { x: 336, y: 322 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { orbit: { center: 'outer', radius: 81, period: -48.3, phase: -95 } } },
    { symbol: 'star', at: { orbit: { center: 'middle', radius: 105, period: -20.4, phase: -28 } } },
    { symbol: 'leaf', at: { orbit: { center: 'near', radius: 73, period: 10, phase: 150 } } },
  ],
  postcard: { x: 660, y: 700 },
  tips: [],
  thrifty: 100,
  // Written by: npm run solve -- 2-8 --burns 2 --beam 80 --wait 6 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 6, dx: 99.5, dy: -55.5 },
    ],
    thrifty: [
      { tick: 64, dx: 52.5, dy: -21.5 },
      { tick: 896, dx: 0, dy: -26.5 },
    ],
    scenic: [
      { tick: 62, dx: 57, dy: -25 },
      { tick: 816, dx: -13, dy: -35 },
    ],
  },
};
