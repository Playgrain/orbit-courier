import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '2-5',
  version: 1,
  chapter: 2,
  name: 'Moonlighting',
  slip: '"By day I am a moon. By night I give people a lift." - The moon',
  hint: 'Let the moon go around first. Leave when it can pull you along.',
  fuel: 105,
  station: { x: 503, y: 586 },
  bodies: [
    { id: 'big', kind: 'planet', at: { x: 585, y: 537 }, color: '#B98FE8', look: 'stripes' },
    { id: 'moon', kind: 'moon', at: { orbit: { center: 'big', radius: 136, period: -7.8, phase: 139 } }, color: '#C9C2DC', look: 'craters' },
  ],
  packages: [
    { symbol: 'bolt', at: { x: 661, y: 697 } },
  ],
  mailboxes: [
    { symbol: 'bolt', at: { x: 870, y: 671 } },
  ],
  postcard: { x: 640, y: 500 },
  tips: [],
  thrifty: 40,
  // Written by: npm run solve -- 2-5 --burns 3 --beam 100 --wait 10 --tries 600 --write
  solutions: {
    delivered: [
      { tick: 902, dx: 11.5, dy: 64.5 },
    ],
    thrifty: [
      { tick: 895, dx: -1, dy: 58 },
    ],
    scenic: [
      { tick: 900, dx: -36.5, dy: 54 },
      { tick: 1520, dx: 10.5, dy: 10.5 },
      { tick: 1907, dx: 8, dy: 8 },
    ],
  },
};
