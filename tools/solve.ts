// Solve a level and report on it:   npm run solve -- 1-5
// Save the results in its file:     npm run solve -- 1-5 --write
// Options: --burns 3 (most burns tried), --beam 150 (search width),
// --seconds 20 (longest flight considered), --tries 300 (effort on forgiveness),
// --wait 8 (seconds of waiting at the dock, if anything moves),
// --fresh (forget the stored Delivered flight),
// --postcard (move the postcard to a spot that some wins pass but the easy one does not),
// --without moon (only look for wins with that body removed, to see if it is needed. Also
// clouds, asteroids, cans, wormholes, or kinds to turn every package into a standard one)
import { readFileSync, writeFileSync } from 'node:fs';
import { THRIFTY_SECONDS } from '../src/config.ts';
import { LEVELS } from '../src/levels/index.ts';
import { validateLevel } from '../src/levels/validate.ts';
import { prepareLevel } from '../src/sim/level.ts';
import type { Burn, Vec } from '../src/sim/types.ts';
import { forgiveness, improve, postcardSpots, search, tryFlight, vary, type Win } from './solver.ts';

const args = process.argv.slice(2);
const option = (name: string, fallback: number) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : Number(args[i + 1]);
};
const id = args[0];
const def = LEVELS.find((l) => l.id === id);
if (!def) throw new Error(`Usage: npm run solve -- <level>, one of ${LEVELS.map((l) => l.id).join(', ')}`);

const without = args.includes('--without') ? args[args.indexOf('--without') + 1] : null;
const isGroup = without === 'clouds' || without === 'asteroids' || without === 'cans' || without === 'wormholes';
const level = prepareLevel(
  without === 'kinds'
    ? { ...def, packages: def.packages.map(({ symbol, at }) => ({ symbol, at })) }
    : isGroup
      ? { ...def, [without]: [] }
      : { ...def, bodies: def.bodies.filter((b) => b.id !== without) },
);
const maxBurns = option('burns', 3);
const beam = option('beam', 150);
const wait = option('wait', 8) * 120;
const maxTicks = option('seconds', 20) * 120;
const show = (w: Win) =>
  `${w.burns.length} burns, ${w.fuel.toFixed(1)} left, ${(w.ticks / 120).toFixed(1)} s  ${w.burns.map((b) => `@${b.tick} ${b.dx},${b.dy}`).join('  ')}`;
/** Thrifty only counts flights that are short enough, from launch. */
const thriftyFuel = (w: Win) => ((w.ticks - w.burns[0]!.tick) / 120 <= THRIFTY_SECONDS ? w.fuel : -w.ticks);
const byFuel = (a: Win, b: Win) => b.fuel - a.fuel;

console.log(`\n${def.id} ${def.name}, fuel ${def.fuel}`);
for (const problem of validateLevel(def)) console.log(`  PROBLEM: ${problem}`);

// Cheapest flights, for the Thrifty target and to spot shortcuts.
const wins = search(level, { postcard: false, maxBurns, beam, maxTicks, wait });
wins.forEach((list, i) => {
  const best = [...list].sort(byFuel)[0];
  console.log(`  ${i + 1} burn${i ? 's' : ''}: ${list.length} wins${best ? `, best ${show(best)}` : ''}`);
});
if (without) process.exit();
// A flight that is already stored counts as a win, so a good one is never lost.
const stored = tryFlight(level, def.solutions.delivered);
if (stored && !args.includes('--fresh')) {
  while (wins.length < stored.burns.length) wins.push([]);
  wins[stored.burns.length - 1]!.push(stored);
}
const all = wins.flat();
if (all.length === 0) throw new Error('No solution found');
const thriftiest = wins
  .flatMap((list) => list.sort((a, b) => thriftyFuel(b) - thriftyFuel(a)).slice(0, 6))
  .map((w) => improve(level, w, false, thriftyFuel, 1500, maxTicks))
  .sort((a, b) => thriftyFuel(b) - thriftyFuel(a))[0]!;
console.log(`  thriftiest: ${show(thriftiest)}`);

// The Delivered solution: the fewest burns that forgive small errors.
let steady: Win | null = null;
let steadyScore = -1;
/** Forgiving enough comes first, then short flights. */
const quality = (w: Win) => {
  const f = forgiveness(level, w.burns);
  return f >= 0.8 ? 2 + f - w.ticks / 120 / 50 : f;
};
for (const list of wins) {
  const rated = list
    .filter((_, i) => i % Math.ceil(list.length / 250) === 0)
    .map((win) => ({ win, score: quality(win) }))
    .sort((a, b) => b.score - a.score);
  for (const { win } of rated.slice(0, 5)) {
    const better = improve(level, win, false, quality, option('tries', 300), maxTicks);
    const score = quality(better);
    if (score > steadyScore) [steady, steadyScore] = [better, score];
  }
  if (steady) console.log(`  steadiest with up to ${wins.indexOf(list) + 1}: ${show(steady)}  forgiveness ${forgiveness(level, steady.burns).toFixed(2)} (0.80 needed)`);
  if (steadyScore >= 0.8) break;
}

// With the postcard.
let scenicLevel = level;
let postcard: Vec | null = null;
let scenicBest: Win[];
if (args.includes('--postcard') && steady) {
  const fits = (at: Vec) => !validateLevel({ ...def, postcard: at }).some((p) => p.startsWith('postcard'));
  let spots = postcardSpots(level, all, steady.burns, fits);
  if (spots.length === 0) {
    const more = vary(level, [...all.sort(byFuel).slice(0, 20), steady], 1500, maxTicks);
    for (const apart of [60, 45, 34]) if (spots.length === 0) spots = postcardSpots(level, more, steady.burns, fits, apart);
  }
  if (spots.length === 0) throw new Error('No place for a postcard found');
  postcard = spots[0]!.at;
  scenicLevel = prepareLevel({ ...def, postcard });
  scenicBest = spots[0]!.wins.sort(byFuel).slice(0, 8).flatMap((w) => tryFlight(scenicLevel, w.burns, true) ?? []);
  console.log(`  postcard at ${postcard.x}, ${postcard.y}, passed by ${spots[0]!.wins.length} wins`);
} else {
  const found = search(level, { postcard: true, maxBurns: maxBurns + 1, beam, maxTicks, wait });
  console.log(`  scenic wins by burns: ${found.map((l) => l.length).join(', ')}`);
  scenicBest = found.flatMap((list) => list.sort(byFuel).slice(0, 4));
}
const scenic = scenicBest
  .map((w) => improve(scenicLevel, w, true, (x) => forgiveness(scenicLevel, x.burns) * 40 + x.fuel * 0.2, 150, maxTicks))
  .sort(byFuel)[0];
console.log(scenic ? `  scenic:     ${show(scenic)}` : '  scenic:     NOT FOUND');

// A little below the best result found, but above what the steady flight leaves.
const slack = Math.max(5, (def.fuel - thriftiest.fuel) * 0.05);
const round = Math.floor((thriftiest.fuel - slack) / 5) * 5;
const target = Math.max(5, round, Math.min(Math.floor(thriftiest.fuel - 2), Math.floor(steady?.fuel ?? 0) + 1));
console.log(`  suggested thrifty target: ${target}`);

if (args.includes('--write')) {
  if (!scenic || !steady) throw new Error('Not written: no scenic solution');
  const file = new URL(`../src/levels/${def.id}.ts`, import.meta.url);
  let text = readFileSync(file, 'utf8');
  if (postcard) text = text.replace(/^  postcard: .*$/m, `  postcard: { x: ${postcard.x}, y: ${postcard.y} },`);
  const list = (burns: Burn[]) => `[\n${burns.map((b) => `      { tick: ${b.tick}, dx: ${b.dx}, dy: ${b.dy} },\n`).join('')}    ]`;
  const start = text.indexOf('  thrifty:');
  if (start < 0) throw new Error('Not written: the file has no thrifty line');
  writeFileSync(
    file,
    `${text.slice(0, start)}  thrifty: ${target},
  // Written by: npm run solve -- ${args.filter((a) => a !== '--postcard').join(' ')}
  solutions: {
    delivered: ${list(steady.burns)},
    thrifty: ${list(thriftiest.burns)},
    scenic: ${list(scenic.burns)},
  },
};
`,
  );
  console.log('  written');
}
