import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-7',
  version: 1,
  chapter: 1,
  name: 'Parking Orbit',
  slip: '"We are four brothers and we each ordered the same hat." - The Brothers Pim',
  hint: 'Collect everything on the way in. Then brake a little beside the planet, and you will circle it.',
  fuel: 240,
  station: { x: 240, y: 330 },
  bodies: [
    { id: 'hub', kind: 'planet', at: { x: 860, y: 450 }, color: '#B98FE8', look: 'stripes' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 400, y: 325 } },
    { symbol: 'star', at: { x: 470, y: 322 } },
    { symbol: 'diamond', at: { x: 540, y: 319 } },
    { symbol: 'leaf', at: { x: 610, y: 316 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 860, y: 310 } },
    { symbol: 'star', at: { x: 1000, y: 450 } },
    { symbol: 'diamond', at: { x: 860, y: 590 } },
    { symbol: 'leaf', at: { x: 720, y: 450 } },
  ],
  postcard: { x: 1010, y: 600 },
  tips: [
    { text: 'Slow down close to the planet to stay in orbit.', until: 'secondBurn' },
  ],
  thrifty: 165,
  // Written by: npm run solve -- 1-7 --burns 4 --seconds 30 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 101, dy: -8 },
      { tick: 850, dx: -44.5, dy: -18.5 },
    ],
    thrifty: [
      { tick: 0, dx: 31.5, dy: -2 },
      { tick: 1355, dx: 16.5, dy: -20 },
      { tick: 2638, dx: 8, dy: 0 },
    ],
    scenic: [
      { tick: 0, dx: 30, dy: 0 },
      { tick: 1356, dx: 42.5, dy: -24.5 },
      { tick: 2230, dx: -26, dy: -39.5 },
      { tick: 2557, dx: -9.5, dy: 3.5 },
    ],
  },
};
