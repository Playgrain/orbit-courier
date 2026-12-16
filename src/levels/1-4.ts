import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-4',
  version: 1,
  chapter: 1,
  name: 'Two for One',
  slip: '"One parcel for me, one for my neighbor. We are not speaking, so please be discreet." - Philippa',
  hint: 'One curve touches both mailboxes. Keep the strength and change only the angle.',
  fuel: 200,
  station: { x: 220, y: 300 },
  bodies: [
    { id: 'melon', kind: 'giant', at: { x: 820, y: 560 }, color: '#5FC4BE', look: 'stripes' },
  ],
  packages: [
    { symbol: 'heart', at: { x: 430, y: 284 } },
    { symbol: 'star', at: { x: 590, y: 275 } },
  ],
  mailboxes: [
    { symbol: 'heart', at: { x: 960, y: 385 } },
    { symbol: 'star', at: { x: 1105, y: 640 } },
  ],
  postcard: { x: 700, y: 740 },
  tips: [
    { text: 'One good curve can pass both mailboxes.', until: 'launch' },
  ],
  thrifty: 100,
  // Written by: npm run solve -- 1-4 --write
  solutions: {
    delivered: [
      { tick: 0, dx: 119, dy: -8.5 },
    ],
    thrifty: [
      { tick: 0, dx: 26, dy: -3.5 },
      { tick: 1675, dx: 62, dy: -27 },
    ],
    scenic: [
      { tick: 0, dx: 79.5, dy: -8.5 },
      { tick: 1122, dx: 13.5, dy: -9 },
      { tick: 1193, dx: -2, dy: -11 },
      { tick: 1623, dx: 17, dy: -21 },
    ],
  },
};
