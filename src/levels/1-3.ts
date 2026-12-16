import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-3',
  version: 1,
  chapter: 1,
  name: 'Second Thoughts',
  slip: '"Fragrant cheese. Please do not open. Please do not inhale." - Marguerite',
  hint: 'One burn cannot do both. Collect the package, freeze time, then burn toward the mailbox.',
  fuel: 300,
  station: { x: 260, y: 700 },
  bodies: [
    { id: 'mint', kind: 'planet', at: { x: 730, y: 660 }, color: '#8FA8F0', look: 'craters' },
    { id: 'rose', kind: 'small', at: { x: 1260, y: 220 }, color: '#E88FB4', look: 'stripes' },
  ],
  packages: [{ symbol: 'diamond', at: { x: 640, y: 260 } }],
  mailboxes: [{ symbol: 'diamond', at: { x: 1200, y: 600 } }],
  postcard: { x: 980, y: 330 },
  tips: [
    { text: 'Launch toward the parcel first.', until: 'launch' },
    { text: 'Drag again in mid-flight to change course. Time stops while you aim.', until: 'secondBurn' },
  ],
  thrifty: 165,
  // Written by: npm run solve -- 1-3 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 25.5, dy: -30.5 },
      { tick: 1767, dx: 119.5, dy: 120 },
    ],
    thrifty: [
      { tick: 0, dx: 31, dy: -34.5 },
      { tick: 1452, dx: 39, dy: 71.5 },
    ],
    scenic: [
      { tick: 0, dx: 33, dy: -36.5 },
      { tick: 1489, dx: 38, dy: 59.5 },
      { tick: 1984, dx: -5.5, dy: 48 },
    ],
  },
};
