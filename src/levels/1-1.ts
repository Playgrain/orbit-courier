import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
  id: '1-1',
  version: 1,
  chapter: 1,
  name: 'Special Delivery',
  slip: '"It is my sister\'s birthday card. Her birthday was in spring, so no rush." - Odette',
  fuel: 200,
  station: { x: 280, y: 570 },
  bodies: [
    { id: 'plum', kind: 'small', at: { x: 560, y: 220 }, color: '#E88FB4', look: 'house' },
    { id: 'sea', kind: 'planet', at: { x: 1080, y: 790 }, color: '#6FB7E9', look: 'stripes' },
  ],
  packages: [{ symbol: 'heart', at: { x: 780, y: 455 } }],
  mailboxes: [{ symbol: 'heart', at: { x: 1280, y: 340 } }],
  tips: [
    { text: 'Drag anywhere to aim, then let go to launch.', until: 'launch' },
    { text: 'Fly through the parcel, then through the mailbox with the same symbol.', until: 'win' },
  ],
  solutions: { delivered: [{ tick: 0, dx: 97, dy: -22.5 }] },
};
