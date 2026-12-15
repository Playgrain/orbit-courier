import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-3',
  version: 1,
  chapter: 1,
  name: 'Second Thoughts',
  slip: '"Fragrant cheese. Please do not open. Please do not inhale." - Marguerite',
  fuel: 300,
  station: { x: 260, y: 700 },
  bodies: [
    { id: 'mint', kind: 'planet', at: { x: 730, y: 660 }, color: '#8FA8F0', look: 'craters' },
    { id: 'rose', kind: 'small', at: { x: 1260, y: 220 }, color: '#E88FB4', look: 'stripes' },
  ],
  packages: [{ symbol: 'diamond', at: { x: 640, y: 260 } }],
  mailboxes: [{ symbol: 'diamond', at: { x: 1200, y: 600 } }],
  tips: [
    { text: 'Launch toward the parcel first.', until: 'launch' },
    { text: 'Drag again in mid-flight to change course. Time stops while you aim.', until: 'secondBurn' },
  ],
  solutions: { delivered: [
      { tick: 0, dx: 38.5, dy: -46 },
      { tick: 1179, dx: 111, dy: 142 },
    ] },
};
