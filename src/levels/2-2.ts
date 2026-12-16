import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-2',
  version: 1,
  chapter: 2,
  name: 'Wait for It',
  slip: '"I am never home on time. Neither is my planet." - Anselm',
  hint: 'Stay docked for a few seconds. The big planet has to be near the mailbox when you get there.',
  fuel: 140,
  station: { x: 183, y: 301 },
  bodies: [
    { id: 'hub', kind: 'small', at: { x: 800, y: 450 }, color: '#D9B98A', look: 'craters' },
    { id: 'late', kind: 'planet', at: { orbit: { center: 'hub', radius: 286, period: 33.4, phase: 152 } }, color: '#F29E6D', look: 'rings' },
  ],
  packages: [
    { symbol: 'star', at: { x: 402, y: 164 } },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 767, y: 253 } },
  ],
  postcard: { x: 640, y: 60 },
  tips: [
    { text: 'Press Play to wait at the dock until the planets line up.', until: 'play' },
  ],
  thrifty: 85,
  // Written by: npm run solve -- 2-2 --burns 2 --beam 80 --wait 10 --tries 900 --write
  solutions: {
    delivered: [
      { tick: 500, dx: 102.5, dy: -65.5 },
    ],
    thrifty: [
      { tick: 8, dx: 19.5, dy: -10 },
      { tick: 1414, dx: 21, dy: 16 },
    ],
    scenic: [
      { tick: 121, dx: 29.5, dy: -18.5 },
      { tick: 1661, dx: -10.5, dy: 45 },
    ],
  },
};
