import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-3',
  version: 1,
  chapter: 5,
  name: 'Event Horizon',
  slip: '"I can see my house from here. I can see the back of it too." - Lighthouse at the edge',
  hint: 'Aim far above the black hole. One wide curve passes both parcels and both mailboxes.',
  fuel: 150,
  station: { x: 179, y: 610 },
  bodies: [
    { id: 'dark', kind: 'blackhole', at: { x: 870, y: 493 }, color: '#A58BFF', look: 'stripes' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 252, y: 515 } },
    { symbol: 'bolt', at: { x: 620, y: 241 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 399, y: 344 } },
    { symbol: 'bolt', at: { x: 1033, y: 612 } },
  ],
  postcard: { x: 860, y: 740 },
  tips: [
    { text: 'A black hole pulls twice as hard as a star. Keep your distance.', until: 'win' },
  ],
  thrifty: 55,
  // Written by: npm run solve -- 5-3 --burns 3 --beam 100 --tries 500 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 64.5, dy: -83.5 },
    ],
    thrifty: [
      { tick: 0, dx: 9.5, dy: -18.5 },
      { tick: 1348, dx: 24, dy: -63.5 },
    ],
    scenic: [
      { tick: 0, dx: 47.5, dy: -76.5 },
      { tick: 1358, dx: 20.5, dy: -21 },
    ],
  },
};
