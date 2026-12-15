import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-2',
  version: 1,
  chapter: 1,
  name: 'Around the Corner',
  slip: '"I live right behind the planet. You cannot miss me. Everyone misses me." - Bertrand',
  fuel: 150,
  station: { x: 300, y: 450 },
  bodies: [{ id: 'peach', kind: 'planet', at: { x: 800, y: 450 }, color: '#F29E6D', look: 'rings' }],
  packages: [{ symbol: 'star', at: { x: 800, y: 355 } }],
  mailboxes: [{ symbol: 'star', at: { x: 930, y: 570 } }],
  tips: [
    { text: 'Inside the circle, the planet pulls on you. Let it bend your path.', until: 'launch' },
  ],
  solutions: { delivered: [{ tick: 0, dx: 102.5, dy: -30.5 }] },
};
