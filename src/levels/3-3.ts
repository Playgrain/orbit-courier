import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-3',
  version: 1,
  chapter: 3,
  name: 'Too Much Air',
  slip: '"The fog is lovely this time of year. All of it. Every day." - Lighthouse keeper',
  hint: 'Clouds eat speed. Let the planet bend you into the fog, and arrive fast.',
  fuel: 170,
  station: { x: 280, y: 533 },
  bodies: [
    { id: 'near', kind: 'planet', at: { x: 398, y: 408 }, color: '#E88FB4', look: 'craters' },
    { id: 'far', kind: 'small', at: { x: 774, y: 749 }, color: '#5FC4BE', look: 'house' },
  ],
  packages: [
    { symbol: 'diamond', at: { x: 472, y: 549 } },
  ],
  mailboxes: [
    { symbol: 'diamond', at: { x: 1044, y: 410 } },
  ],
  clouds: [
    { at: { x: 1044, y: 410 }, radius: 200 },
  ],
  postcard: { x: 940, y: 340 },
  tips: [],
  thrifty: 45,
  // Written by: npm run solve -- 3-3 --burns 2 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 159.5, dy: 35 },
    ],
    thrifty: [
      { tick: 0, dx: 105, dy: 54 },
    ],
    scenic: [
      { tick: 0, dx: 95, dy: 53 },
      { tick: 1207, dx: 24.5, dy: 32.5 },
    ],
  },
};
