# Orbit Courier

You fly the smallest mail rocket in the galaxy. There is never enough fuel, so let gravity do the work.

A physics puzzle for the browser, by Playgrain. In development: Chapters 1 and 2, the first 16 of 40 levels, are playable.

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
npm run preview  # serves the production build
```
