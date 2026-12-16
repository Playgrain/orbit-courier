import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-4',
  version: 1,
  chapter: 3,
  name: 'Matching Pace',
  slip: '"I only accept parcels while jogging." - Coach Balthazar',
  hint: 'Fly along the circle of the mailbox, in the same direction. Then you meet it gently.',
  fuel: 260,
  station: { x: 240, y: 680 },
  bodies: [
    { id: 'track', kind: 'planet', at: { x: 900, y: 450 }, color: '#F29E6D', look: 'stripes' },
  ],
  packages: [
    { symbol: 'bolt', at: { x: 560, y: 690 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'bolt', at: { orbit: { center: 'track', radius: 140, period: -10.5, phase: 60 } } },
  ],
  postcard: { x: 1040, y: 580 },
  tips: [
    { text: 'What counts is your speed compared with the mailbox.', until: 'win' },
  ],
  thrifty: 215,
  // Written by: npm run solve -- 3-4 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 20, dy: 0.5 },
      { tick: 1780, dx: 46.5, dy: -10 },
    ],
    thrifty: [
      { tick: 5, dx: 23, dy: 0.5 },
      { tick: 1148, dx: 12, dy: -7 },
    ],
    scenic: [
      { tick: 0, dx: 60, dy: 0 },
      { tick: 1357, dx: -11, dy: 12 },
    ],
  },
};
