import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-7',
  version: 1,
  chapter: 2,
  name: 'Double Assist',
  slip: '"Two elevators, no stairs, no refunds." - Building management',
  hint: 'Leave at full power. Both moving planets will pull you outward, one after the other.',
  fuel: 115,
  station: { x: 723, y: 553 },
  bodies: [
    { id: 'well', kind: 'giant', at: { x: 593, y: 480 }, color: '#B98FE8', look: 'stripes' },
    { id: 'one', kind: 'small', at: { orbit: { center: 'well', radius: 218, period: -10.7, phase: 33 } }, color: '#F29E6D', look: 'craters' },
    { id: 'two', kind: 'small', at: { orbit: { center: 'well', radius: 342, period: -17.6, phase: 54 } }, color: '#5FC4BE', look: 'house' },
  ],
  packages: [
    { symbol: 'star', at: { x: 848, y: 599 } },
  ],
  mailboxes: [
    { symbol: 'star', at: { x: 1130, y: 431 } },
  ],
  postcard: { x: 500, y: 460 },
  tips: [],
  thrifty: 15,
  // Written by: npm run solve -- 2-7 --burns 3 --beam 80 --wait 10 --tries 900 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 77, dy: 74.5 },
    ],
    thrifty: [
      { tick: 0, dx: 47, dy: 16 },
      { tick: 540, dx: 40, dy: 20.5 },
    ],
    scenic: [
      { tick: 0, dx: 47, dy: 17 },
      { tick: 549, dx: 50, dy: 15.5 },
    ],
  },
};
