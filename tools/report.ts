// Compare the difficulty of all levels:   npm run report
//
// "Sloppy wins" flies the stored Delivered solution 400 times with every burn a little off at the same
// time: up to 2 degrees, 4% and, when things move, 16 ticks. High means easy to fly. It says nothing about
// how hard the idea is to find.
//
// "Lucky" is how many of 4000 random first burns win at once, launched within the first 10 seconds.

import { MAX_BURN, TICKS_PER_SECOND } from '../src/config.ts';
import { LEVELS } from '../src/levels/index.ts';
import { prepareLevel } from '../src/sim/level.ts';
import { changedBurn, forgiveness, makeRandom, moves, tryFlight } from './solver.ts';

const FLIGHTS = 400;
const GUESSES = 4000;

console.log('level                     burns  seconds  fuel left  forgiveness  sloppy wins  lucky  thrifty  scenic left');
for (const def of LEVELS) {
  const level = prepareLevel(def);
  const { delivered, scenic } = def.solutions;
  const win = tryFlight(level, delivered);
  const scenicWin = tryFlight(level, scenic, true);
  if (!win) {
    console.log(`${def.id} ${def.name}: the stored solution fails`);
    continue;
  }
  const random = makeRandom(1);
  const off = (by: number) => (random() * 2 - 1) * by;
  const ticks = moves(level) ? 16 : 0;
  let wins = 0;
  for (let i = 0; i < FLIGHTS; i++) {
    const burns = delivered.map((b) => changedBurn(b, off(2), 1 + off(0.04), Math.max(-b.tick, Math.round(off(ticks)))));
    if (tryFlight(level, burns)) wins += 1;
  }
  let lucky = 0;
  for (let i = 0; i < GUESSES; i++) {
    const angle = random() * Math.PI * 2;
    const power = 10 + random() * (Math.min(MAX_BURN, def.fuel) - 11);
    const tick = ticks > 0 ? Math.floor(random() * 10 * TICKS_PER_SECOND) : 0;
    if (tryFlight(level, [{ tick, dx: Math.round(Math.cos(angle) * power), dy: Math.round(Math.sin(angle) * power) }])) lucky += 1;
  }
  const share = Math.round((100 * wins) / FLIGHTS);
  console.log(
    `${def.id} ${def.name}`.padEnd(26) +
      String(delivered.length).padStart(5) +
      (win.ticks / TICKS_PER_SECOND).toFixed(1).padStart(9) +
      `${Math.round(win.fuel)}/${def.fuel}`.padStart(11) +
      forgiveness(level, delivered).toFixed(2).padStart(13) +
      `${share}%`.padStart(13) +
      String(lucky).padStart(7) +
      String(def.thrifty).padStart(9) +
      (scenicWin ? String(Math.round(scenicWin.fuel)) : 'fails').padStart(13),
  );
}
