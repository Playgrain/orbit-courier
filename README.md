# Orbit Courier

You fly the smallest mail rocket in the galaxy. There is never enough fuel, so let gravity do the work.

A physics puzzle for the browser, by Playgrain. Drag to burn, fall around planets, and drop each parcel at its mailbox. Time stands still while you aim, and you can rewind any burn, so a crash costs nothing but a few envelopes.

- 40 levels in 5 chapters, from a first quiet delivery to wormholes and a black hole
- Three stamps per level: Delivered, Thrifty (save fuel, within 30 seconds) and Scenic (find the postcard)
- Hints when a level will not give in
- Mouse, touch or keyboard, with reduced motion and high contrast
- Nothing to install, no account, no network requests. Progress stays in your browser

## Controls

| Action | Mouse and keyboard | Touch |
|---|---|---|
| Aim and burn | Drag anywhere, then release | Drag anywhere, then release |
| Cancel a burn | Right-click or Esc while dragging | Drag back to the start, or add a second finger |
| Fine aim | Hold Shift while dragging | Move more slowly |
| Freeze or play | Space | Button |
| Rewind one burn | Z or Backspace | Button |
| Restart | R | Button |
| Fast-forward | Hold F | Hold button |
| Menu | Esc | Button |

Aiming by keyboard: left and right arrows turn, up and down change the strength, Enter fires, Esc cancels. Shift makes the steps smaller.

## Level editor

In `npm run dev`, press F2 or the backquote key. Drag objects, change their values, press F2 again to test-fly, and copy the level as data. The editor is not part of the production build.

## Run, test and build

Needs Node 24 or newer.

```sh
npm install
npm run dev      # play at the printed address
npm test         # physics, rules and stored level solutions
npm run check    # type check, linter, tests and production build
npm run build    # writes dist/, which works from any subfolder
npm run solve -- 1-5  # searches for solutions to a level
npm run report   # compares the difficulty of all levels
npm run preview  # serves the production build
```

## Publish

`.github/workflows/pages.yml` checks, builds and publishes the game to GitHub Pages. It never runs by itself:

1. In the repository settings, under Pages, set the source to "GitHub Actions". This is needed once.
2. Under Actions, choose "Deploy to GitHub Pages", then "Run workflow".

## How it works

The simulation runs 120 fixed steps per second and gives the same result in every browser. The dotted path, the real flight, rewinding, hints and the level tests all use the same step function. [docs/DESIGN.md](docs/DESIGN.md) is the full design, and [CLAUDE.md](CLAUDE.md) explains the code.

## License

Copyright (c) 2026 Playgrain. All rights reserved. See [LICENSE](LICENSE).
