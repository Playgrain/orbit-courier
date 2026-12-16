import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '5-2',
  version: 1,
  chapter: 5,
  name: 'Same Speed, New Place',
  slip: '"Take a run-up. The tunnel does not push." - Tunnel inspector',
  hint: 'Fall around the planet first. Enter the swirl while you are fast.',
  fuel: 85,
  station: { x: 293, y: 239 },
  bodies: [
    { id: 'ramp', kind: 'planet', at: { x: 522, y: 370 }, color: '#F29E6D', look: 'rings' },
  ],
  packages: [
    { symbol: 'bolt', at: { x: 512, y: 494 } },
  ],
  mailboxes: [
    { symbol: 'bolt', at: { x: 1240, y: 421 } },
  ],
  clouds: [
    { at: { x: 1210, y: 423 }, radius: 190 },
  ],
  wormholes: [
    { a: { x: 600, y: 460 }, b: { x: 1135, y: 510 } },
  ],
  postcard: { x: 580, y: 300 },
  tips: [
    { text: 'You leave a wormhole exactly as fast as you entered it.', until: 'win' },
  ],
  thrifty: 30,
  // Written by: npm run solve -- 5-2 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 6, dy: 61.5 },
    ],
    thrifty: [
      { tick: 0, dx: -5, dy: 47 },
    ],
    scenic: [
      { tick: 0, dx: 0, dy: 48.5 },
      { tick: 1043, dx: 0, dy: 14.5 },
    ],
  },
};
