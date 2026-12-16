import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-1',
  version: 1,
  chapter: 2,
  name: 'Moving Target',
  slip: '"My mailbox goes around a lot. It likes the exercise." - Henrike',
  hint: 'Aim for the place where the mailbox will be, not where it is.',
  fuel: 180,
  station: { x: 240, y: 520 },
  bodies: [
    { id: 'home', kind: 'planet', at: { x: 920, y: 450 }, color: '#8FA8F0', look: 'house' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 560, y: 400 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { orbit: { center: 'home', radius: 175, period: 16, phase: -160 } } },
  ],
  postcard: { x: 700, y: 540 },
  tips: [
    { text: 'This mailbox moves. The faint copy shows where it will be.', until: 'launch' },
  ],
  thrifty: 135,
  // Written by: npm run solve -- 2-1 --burns 2 --beam 80 --wait 10 --tries 900 --write
  solutions: {
    delivered: [
      { tick: 1168, dx: 73.5, dy: -26.5 },
    ],
    thrifty: [
      { tick: 0, dx: 28.5, dy: -9 },
      { tick: 1501, dx: 7, dy: 4 },
    ],
    scenic: [
      { tick: 4, dx: 32, dy: -14.5 },
      { tick: 1066, dx: 14, dy: 46.5 },
    ],
  },
};
