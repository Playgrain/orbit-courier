import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '3-7',
  version: 1,
  chapter: 3,
  name: 'Asteroid Alley',
  slip: '"Mind the rocks. They were here first and they know it." - Geology department',
  hint: 'Wait at the dock for a gap in the rocks, fly straight through, and brake at the end.',
  fuel: 150,
  station: { x: 180, y: 450 },
  bodies: [
    { id: 'gate', kind: 'small', at: { x: 1180, y: 330 }, color: '#D9B98A', look: 'craters' },
  ],
  packages: [
    { symbol: 'diamond', at: { x: 420, y: 450 }, kind: 'fragile' },
  ],
  mailboxes: [
    { symbol: 'diamond', at: { x: 1330, y: 480 } },
  ],
  asteroids: [
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 300, period: 14, phase: 0 } }, radius: 26 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 300, period: 14, phase: 60 } }, radius: 22 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 300, period: 14, phase: 120 } }, radius: 26 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 300, period: 14, phase: -180 } }, radius: 22 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 300, period: 14, phase: -120 } }, radius: 26 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 300, period: 14, phase: -60 } }, radius: 22 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 150, period: -11, phase: 0 } }, radius: 24 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 150, period: -11, phase: 120 } }, radius: 20 },
    { at: { orbit: { center: { x: 800, y: 450 }, radius: 150, period: -11, phase: -120 } }, radius: 24 },
  ],
  postcard: { x: 960, y: 320 },
  tips: [],
  thrifty: 80,
  // Written by: npm run solve -- 3-7 --burns 3 --beam 80 --tries 300 --write
  solutions: {
    delivered: [
      { tick: 234, dx: 81, dy: 4.5 },
      { tick: 1880, dx: -25, dy: -43.5 },
    ],
    thrifty: [
      { tick: 181, dx: 50.5, dy: 1 },
      { tick: 1472, dx: 12.5, dy: 2.5 },
    ],
    scenic: [
      { tick: 149, dx: 79, dy: -0.5 },
      { tick: 836, dx: 0.5, dy: -29 },
    ],
  },
};
