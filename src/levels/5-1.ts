import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-1',
  version: 1,
  chapter: 5,
  name: 'Shortcut',
  slip: '"I cut a hole in space. Please do not tell the landlord." - Professor Quill',
  hint: 'The pink planet can curve you right into the swirl.',
  fuel: 92,
  station: { x: 157, y: 509 },
  bodies: [
    { id: 'near', kind: 'planet', at: { x: 423, y: 299 }, color: '#E88FB4', look: 'craters' },
    { id: 'far', kind: 'planet', at: { x: 1274, y: 498 }, color: '#5FC4BE', look: 'stripes' },
  ],
  packages: [
    { symbol: 'star', at: { x: 221, y: 283 } },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 1098, y: 448 } },
  ],
  asteroids: [
    { at: { x: 732, y: 89 }, radius: 30 },
    { at: { x: 848, y: 86 }, radius: 30 },
    { at: { x: 776, y: 155 }, radius: 30 },
    { at: { x: 757, y: 238 }, radius: 30 },
    { at: { x: 812, y: 424 }, radius: 30 },
    { at: { x: 851, y: 481 }, radius: 30 },
    { at: { x: 775, y: 567 }, radius: 30 },
    { at: { x: 850, y: 656 }, radius: 30 },
    { at: { x: 898, y: 751 }, radius: 30 },
    { at: { x: 801, y: 782 }, radius: 30 },
    { at: { x: 821, y: 870 }, radius: 30 },
  ],
  wormholes: [
    { a: { x: 585, y: 279 }, b: { x: 1000, y: 300 } },
  ],
  postcard: { x: 260, y: 180 },
  tips: [
    { text: 'Fly into a swirl and you come out of the other one.', until: 'win' },
  ],
  thrifty: 20,
  // Written by: npm run solve -- 5-1 --burns 3 --beam 100 --tries 400 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 22.5, dy: -70 },
    ],
    thrifty: [
      { tick: 0, dx: 3, dy: -18.5 },
      { tick: 1183, dx: 0.5, dy: -44 },
    ],
    scenic: [
      { tick: 0, dx: 7, dy: -48.5 },
      { tick: 969, dx: 15, dy: -21.5 },
    ],
  },
};
