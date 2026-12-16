import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-8',
  version: 1,
  chapter: 5,
  name: 'Return to Sender',
  slip: '"The address was ours all along. Come home, the kettle is on." - Your boss',
  hint: 'Two parcels on the way out, once around the black hole, then into the swirl. The last mailbox sits among the rocks.',
  fuel: 160,
  station: { x: 286, y: 679 },
  bodies: [
    { id: 'dark', kind: 'blackhole', at: { x: 685, y: 313 }, color: '#A58BFF', look: 'stripes' },
    { id: 'home', kind: 'planet', at: { x: 1040, y: 423 }, color: '#F29E6D', look: 'house' },
    {
      id: 'moon',
      kind: 'moon',
      at: { orbit: { center: 'home', radius: 150, period: 9, phase: -45 } },
      color: '#C9C2DC',
      look: 'craters',
    },
  ],
  packages: [
    { symbol: 'heart', at: { x: 742, y: 232 }, kind: 'fragile' },
    { symbol: 'bolt', at: { x: 417, y: 726 }, kind: 'express', seconds: 5.5 },
    { symbol: 'star', at: { x: 526, y: 713 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 302, y: 560 } },
    { symbol: 'bolt', at: { x: 699, y: 604 } },
    { symbol: 'star', at: { x: 1385, y: 690 } },
  ],
  clouds: [
    { at: { x: 880, y: 454 }, radius: 80 },
  ],
  asteroids: [
    { at: { x: 1458, y: 690 }, radius: 25 },
    { at: { x: 1439, y: 754 }, radius: 26 },
    { at: { x: 1389, y: 797 }, radius: 25 },
    { at: { x: 1323, y: 807 }, radius: 26 },
    { at: { x: 1263, y: 779 }, radius: 25 },
    { at: { x: 1227, y: 723 }, radius: 26 },
    { at: { x: 1227, y: 657 }, radius: 25 },
    { at: { x: 1263, y: 601 }, radius: 26 },
    { at: { x: 1323, y: 573 }, radius: 25 },
    { at: { x: 1389, y: 583 }, radius: 26 },
    { at: { x: 1439, y: 626 }, radius: 25 },
  ],
  cans: [
    { at: { x: 765, y: 669 }, fuel: 50 },
  ],
  wormholes: [
    { a: { x: 814, y: 725 }, b: { x: 1312, y: 690 } },
  ],
  postcard: { x: 240, y: 420 },
  tips: [],
  thrifty: 25,
  // Written by: npm run solve -- 5-8 --burns 3 --beam 100 --tries 500 --wait 0 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 59, dy: 41.5 },
      { tick: 787, dx: 10.5, dy: -4.5 },
      { tick: 1192, dx: 53.5, dy: 46.5 },
    ],
    thrifty: [
      { tick: 6, dx: 52.5, dy: 47 },
      { tick: 799, dx: 8, dy: 0.5 },
      { tick: 1192, dx: 31, dy: 37.5 },
    ],
    scenic: [
      { tick: 0, dx: 67.5, dy: 35.5 },
      { tick: 771, dx: 7, dy: -9.5 },
      { tick: 1213, dx: 43.5, dy: 50 },
    ],
  },
};
