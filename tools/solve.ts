// Solve a level and report on it:   npm run solve -- 1-5
// Save the results in its file:     npm run solve -- 1-5 --write
// Options: --burns 3 (most burns tried), --beam 150 (search width),
// --seconds 20 (longest flight considered), --tries 300 (effort on forgiveness)
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/levels/index.ts';
import { validateLevel } from '../src/levels/validate.ts';
import { prepareLevel } from '../src/sim/level.ts';
import type { Burn } from '../src/sim/types.ts';
import { forgiveness, improve, search, type Win } from './solver.ts';

const args = process.argv.slice(2);
const option = (name: string, fallback: number) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : Number(args[i + 1]);
};
const id = args[0];
const def = LEVELS.find((l) => l.id === id);
if (!def) throw new Error(`Usage: npm run solve -- <level>, one of ${LEVELS.map((l) => l.id).join(', ')}`);

const level = prepareLevel(def);
const maxBurns = option('burns', 3);
const beam = option('beam', 150);
const maxTicks = option('seconds', 20) * 120;
const show = (w: Win) =>
  `${w.burns.length} burns, ${w.fuel.toFixed(1)} left, ${(w.ticks / 120).toFixed(1)} s  ${w.burns.map((b) => `@${b.tick} ${b.dx},${b.dy}`).join('  ')}`;
const byFuel = (a: Win, b: Win) => b.fuel - a.fuel;

console.log(`\n${def.id} ${def.name}, fuel ${def.fuel}`);
for (const problem of validateLevel(def)) console.log(`  PROBLEM: ${problem}`);

// Cheapest flights, for the Thrifty target and to spot shortcuts.
const wins = search(level, { postcard: false, maxBurns, beam, maxTicks });
wins.forEach((list, i) => {
  const best = [...list].sort(byFuel)[0];
  console.log(`  ${i + 1} burn${i ? 's' : ''}: ${list.length} wins${best ? `, best ${show(best)}` : ''}`);
});
const all = wins.flat();
if (all.length === 0) throw new Error('No solution found');
const thriftiest = wins
  .flatMap((list) => list.sort(byFuel).slice(0, 6))
  .map((w) => improve(level, w, false, (x) => x.fuel, 1500, maxTicks))
  .sort(byFuel)[0]!;
console.log(`  thriftiest: ${show(thriftiest)}`);

// The Delivered solution: the fewest burns that forgive small errors.
let steady: Win | null = null;
let steadyScore = -1;
for (const list of wins) {
  const rated = list
    .filter((_, i) => i % Math.ceil(list.length / 250) === 0)
    .map((win) => ({ win, score: forgiveness(level, win.burns) }))
    .sort((a, b) => b.score - a.score);
  for (const { win } of rated.slice(0, 5)) {
    const better = improve(level, win, false, (w) => forgiveness(level, w.burns), option('tries', 300), maxTicks);
    const score = forgiveness(level, better.burns);
    if (score > steadyScore) [steady, steadyScore] = [better, score];
  }
  if (steady) console.log(`  steadiest with up to ${wins.indexOf(list) + 1}: ${show(steady)}  forgiveness ${steadyScore.toFixed(2)} (0.80 needed)`);
  if (steadyScore >= 0.8) break;
}

// With the postcard.
const scenicWins = search(level, { postcard: true, maxBurns: maxBurns + 1, beam, maxTicks });
console.log(`  scenic wins by burns: ${scenicWins.map((l) => l.length).join(', ')}`);
const scenicBest = scenicWins.flatMap((list) => list.sort(byFuel).slice(0, 4));
const scenic = scenicBest
  .map((w) => improve(level, w, true, (x) => forgiveness(level, x.burns) * 40 + x.fuel * 0.2, 150, maxTicks))
  .sort(byFuel)[0];
console.log(scenic ? `  scenic:     ${show(scenic)}` : '  scenic:     NOT FOUND');

// A little below the best result found.
const slack = Math.max(6, (def.fuel - thriftiest.fuel) * 0.08);
const target = Math.max(5, Math.floor((thriftiest.fuel - slack) / 5) * 5);
console.log(`  suggested thrifty target: ${target}`);

if (args.includes('--write')) {
  if (!scenic || !steady) throw new Error('Not written: no scenic solution');
  const file = new URL(`../src/levels/${def.id}.ts`, import.meta.url);
  const text = readFileSync(file, 'utf8');
  const list = (burns: Burn[]) => `[\n${burns.map((b) => `      { tick: ${b.tick}, dx: ${b.dx}, dy: ${b.dy} },\n`).join('')}    ]`;
  const start = text.indexOf('  thrifty:');
  if (start < 0) throw new Error('Not written: the file has no thrifty line');
  writeFileSync(
    file,
    `${text.slice(0, start)}  thrifty: ${target},
  // Written by: npm run solve -- ${def.id} --write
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
