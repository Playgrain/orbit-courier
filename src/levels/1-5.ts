import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-5',
  version: 1,
  chapter: 1,
  name: 'U-Turn',
  slip: '"I moved out, then I moved back. Long story. Bring my slippers." - Casimir',
  hint: 'Fly past the planet and let it pull you around. The closer you pass, the sharper the turn.',
  fuel: 160,
  station: { x: 260, y: 200 },
  bodies: [
    { id: 'dune', kind: 'giant', at: { x: 1040, y: 470 }, color: '#D9B98A', look: 'rings' },
  ],
  packages: [
    { symbol: 'leaf', at: { x: 1166, y: 480 } },
  ],
  mailboxes: [
    { symbol: 'leaf', at: { x: 995, y: 765 } },
  ],
  postcard: { x: 1150, y: 300 },
  tips: [
    { text: 'Swing around the planet and let it send you back.', until: 'launch' },
  ],
  thrifty: 65,
  // Written by: npm run solve -- 1-5 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 100, dy: 0 },
    ],
    thrifty: [
      { tick: 0, dx: 75, dy: -6.5 },
      { tick: 1296, dx: 12.5, dy: 7.5 },
    ],
    scenic: [
      { tick: 0, dx: 65.5, dy: -7.5 },
      { tick: 1513, dx: 21.5, dy: 15 },
    ],
  },
};
