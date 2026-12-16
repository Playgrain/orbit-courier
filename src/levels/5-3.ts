import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-3',
  version: 1,
  chapter: 5,
  name: 'Event Horizon',
  slip: '"I can see my house from here. I can see the back of it too." - Lighthouse at the edge',
  hint: 'Aim far away from the black hole. It will pull you in more than you expect.',
  fuel: 150,
  station: { x: 287, y: 759 },
  bodies: [
    { id: 'dark', kind: 'blackhole', at: { x: 850, y: 473 }, color: '#A58BFF', look: 'stripes' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 325, y: 579 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 983, y: 511 } },
  ],
  postcard: { x: 880, y: 620 },
  tips: [
    { text: 'A black hole pulls twice as hard as a star. Keep your distance.', until: 'win' },
  ],
  thrifty: 75,
  // Written by: npm run solve -- 5-3 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 20.5, dy: -87 },
    ],
    thrifty: [
      { tick: 0, dx: -1, dy: -9.5 },
      { tick: 631, dx: -3.5, dy: -13 },
      { tick: 686, dx: -11.5, dy: -45.5 },
    ],
    scenic: [
      { tick: 0, dx: 10.5, dy: -70.5 },
      { tick: 999, dx: -1, dy: -28.5 },
    ],
  },
};
