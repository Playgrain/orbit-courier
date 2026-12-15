# Orbit Courier

Browser physics puzzle by Playgrain. The full brief is `docs/DESIGN.md`. Update it when the design changes.

## Status

Milestone 1 (core feel) is built: levels 1-1 to 1-3. Next is milestone 2: validator, solver, replay tests, level editor, the rest of Chapter 1, stamps, results and saving. Finish one milestone, then stop and wait for feedback.

## Commands

- `npm run dev`: dev server. In development `window.game` is the running `Game`, for automated play tests.
- `npm run check`: type check, linter, tests and production build. Must pass before every commit.
- `npm run scan -- 1-2`: tries every single burn on a level and lists the most forgiving wins.

Tools run directly in Node, so imports need the `.ts` extension and only erasable TypeScript syntax is allowed.

## Design pillars, in order

1. One gesture does everything. Never add a second flying control.
2. Planning beats reflexes. Time freezes while aiming.
3. Failure is cheap and useful. Rewind is instant and free.
4. Gravity is readable. What is predicted is exactly what happens.

## Architecture

- `src/config.ts`: shared tunable numbers with units.
- `src/sim/`: the deterministic simulation. `step.ts` holds the only step function, used by flight, prediction and replay. `level.ts` turns level data into paths. `burn.ts` limits and rounds burns.
- `src/levels/`: one plain data file per level, with stored solutions.
- `src/flight.ts`: one level being played: freeze, burn log, rewind saves, trails. No browser features.
- `src/game.ts`: connects the flight to input, drawing, sound and menus. Owns the fixed-step loop.
- `src/render/`, `src/audio/`, `src/input/`, `src/ui/`: canvas, Web Audio, pointer and keys, HTML over the canvas.

## Conventions

- The simulation uses no rendering, audio, input, randomness, clock or browser features, and no `Math.sin`, `cos`, `pow`, `hypot` or `**`. Use `src/sim/trig.ts`. The linter checks this.
- Positions of moving things come from the tick number and are never accumulated.
- Every burn goes through `legalBurn`, so the prediction shows the rounded burn.
- A change to shared numbers must keep all stored solutions passing. Solve broken levels again in the same step.
- Raise a level's `version` when its layout changes after release.
- In Chapters 1 and 2, the Delivered solution must survive 1 degree or 2% off on each burn.
- No runtime dependencies, network requests, image files (except `public/icon.svg`) or audio files.
- Do not push, deploy or create the remote until asked.
