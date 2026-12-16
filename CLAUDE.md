# Orbit Courier

Browser physics puzzle by Playgrain. The full brief is `docs/DESIGN.md`. Update it when the design changes.

## Status

All 7 milestones are built. The repo is public and the game is live at https://playgrain.github.io/orbit-courier/. Pushing does not update it: the Pages workflow runs only by hand, when the user asks. All rights reserved, see `LICENSE`. The user asked on 2026-12-16 to build milestones 4 to 7 without stopping, with a commit and push after each.

## Commands

- `npm run dev`: dev server. In development `window.game` is the running `Game`, for automated play tests.
- `npm run check`: type check, linter, tests and production build. Must pass before every commit.
- `npm run solve -- 1-5`: checks a level's data and searches for wins by number of burns, the thriftiest, steadiest and scenic flights. Add `--write` to save the target and the three solutions in the level file. The file notes the options last used. `--postcard` also picks a postcard place, and `--without <body>` shows whether a level needs that body.
- `npm run report`: compares the difficulty of all levels side by side. Takes about a minute.

Tools run directly in Node, so imports need the `.ts` extension and only erasable TypeScript syntax is allowed.

## Design pillars, in order

1. One gesture does everything. Never add a second flying control.
2. Planning beats reflexes. Time freezes while aiming.
3. Failure is cheap and useful. Rewind is instant and free.
4. Gravity is readable. What is predicted is exactly what happens.

## Architecture

- `src/config.ts`: shared tunable numbers with units.
- `src/sim/`: the deterministic simulation. `step.ts` holds the only step function, used by flight, prediction and replay. `level.ts` turns level data into paths. `burn.ts` limits and rounds burns.
- `src/levels/`: one plain data file per level, with stored solutions. `validate.ts` checks the data.
- `src/sim/assist.ts`: measures the speed a moving body gave or took, for the label.
- `src/levels/chapters.ts`: chapter names and which chapters are open.
- `src/storage.ts`: saved stamps, best flights and settings. Damaged parts are dropped, and it never throws.
- `src/editor/`: level editor, loaded only in development.
- `tools/solver.ts`: beam search and local improvement over burns, in two steps: find wins, then make them cheaper or steadier.
- `src/flight.ts`: one level being played: freeze, burn log, rewind saves, trails. No browser features.
- `src/coach.ts`: the one-time introduction on 1-1. Says what helps in the current situation; `renderer.ts` draws the names and the drag demonstration. `save.taught` ends it. To see it again, remove `orbit-courier` from localStorage.
- `src/game.ts`: connects the flight to input, drawing, sound and menus. Owns the fixed-step loop.
- `src/render/`, `src/audio/`, `src/input/`, `src/ui/`: canvas, Web Audio, pointer and keys, HTML over the canvas. `ui/screens.ts` holds title, menu, route map and settings as a stack in `Game`; `audio/music.ts` is the generative music.

## Conventions

- The simulation uses no rendering, audio, input, randomness, clock or browser features, and no `Math.sin`, `cos`, `pow`, `hypot` or `**`. Use `src/sim/trig.ts`. The linter checks this.
- Positions of moving things come from the tick number and are never accumulated.
- Every burn goes through `legalBurn`, so the prediction shows the rounded burn.
- A change to shared numbers must keep all stored solutions passing. Solve broken levels again in the same step.
- Raise a level's `version` when its layout changes after release.
- After changing a level's layout or shared physics, run the solver with `--write` again.
- Errors in an early burn add up over a long route. Keep forgiving levels short, or let planets refocus the path.
- In Chapters 1 and 2, the Delivered solution must survive 1 degree or 2% off on each burn.
- No runtime dependencies, network requests, image files (except `public/icon.svg`) or audio files.
- The remote is the private repository `Playgrain/orbit-courier`. Never deploy, start the Pages workflow or make it public until asked.
