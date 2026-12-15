// Scan single burns for a level: npm run scan -- 1-2
// Prints how many launches win and the most forgiving ones. This is a helper
// for laying out early levels; the full solver comes with milestone 2.
import { LEVELS } from '../src/levels/index.ts';
import { legalBurn } from '../src/sim/burn.ts';
import { prepareLevel } from '../src/sim/level.ts';
import { replay } from '../src/sim/replay.ts';

const id = process.argv[2] ?? '1-1';
const def = LEVELS.find((l) => l.id === id);
if (!def) throw new Error(`No level ${id}`);
const level = prepareLevel(def);
const SECONDS = 40;

const wins = new Map<string, { angle: number; power: number; seconds: number }>();
for (let angle = 0; angle < 360; angle += 1) {
  for (let power = 10; power <= Math.min(200, def.fuel); power += 2) {
    const rad = (angle * Math.PI) / 180;
    const burn = legalBurn(Math.cos(rad) * power, Math.sin(rad) * power, def.fuel);
    if (!burn) continue;
    const end = replay(level, [{ tick: 0, dx: burn.x, dy: burn.y }], SECONDS * 120);
    if (end.status === 'won') wins.set(`${angle},${power}`, { angle, power, seconds: end.tick / 120 });
  }
}

// A win is forgiving when its neighbours in angle and power also win.
const scored = [...wins.values()].map((w) => {
  let room = 0;
  for (let da = -4; da <= 4; da++) {
    for (let dp = -8; dp <= 8; dp += 2) {
      if (wins.has(`${(w.angle + da + 360) % 360},${w.power + dp}`)) room += 1;
    }
  }
  return { ...w, room };
});
scored.sort((a, b) => b.room - a.room);
console.log(`${id} ${def.name}: ${wins.size} winning single burns`);
for (const s of scored.slice(0, 12)) {
  console.log(`  angle ${s.angle}  power ${s.power}  ${s.seconds.toFixed(1)} s  room ${s.room}/81`);
}
