# Build "Orbit Courier", a browser game by Playgrain

You are the lead developer, puzzle designer and level designer on this project. Build the game described below from scratch. I will playtest it and steer by describing how it feels, so keep it running and easy to change at all times.

## 1. Where to work

- You are running in a parent folder that holds one subfolder per repository. Create a new subfolder named `orbit-courier` and do all work inside it. Do not read or change sibling folders.
- If `orbit-courier` already exists and is not empty, stop and ask me before touching it.
- Run `git init` inside `orbit-courier` with `main` as the default branch. Never make the parent folder a repository.
- Commit locally after each working step, with short, clear messages.
- The repo will live at `https://github.com/Playgrain/orbit-courier`. Do not create the remote, push or deploy until I ask.

## 2. The game in brief

- **Pitch:** You fly the smallest mail rocket in the galaxy. There is never enough fuel, so let gravity do the work.
- **Genre:** physics puzzle with short, handcrafted levels.
- **Platform:** modern desktop and mobile browsers, single player, fully offline after loading.
- **Session:** a level takes 1 to 5 minutes to solve, and a successful flight lasts 10 to 40 seconds.
- **Goal:** collect the packages in each star system and deliver them using limited fuel.
- **Content:** 40 levels in 5 chapters.

### Design pillars

When a decision is unclear, choose what serves these, in this order:

1. **One gesture does everything.** Drag to aim a burn, release to fire it. Never add a second flying control.
2. **Planning beats reflexes.** Time freezes while the player aims. No level may require fast reactions.
3. **Failure is cheap and useful.** Rewinding is instant and free, and every failed flight leaves a trail to learn from.
4. **Gravity is readable.** The player can see where gravity acts, and what they see predicted is exactly what happens.

## 3. Core loop

1. Read the order slip and look at the system.
2. Drag from anywhere to aim the first burn, and release to launch.
3. Watch gravity bend the path. Freeze time and burn again when needed.
4. Fly through packages to collect them, then through the matching mailboxes to deliver them.
5. Rewind or restart after a mistake. Earn stamps and open the next level.

## 4. Rules and starting numbers

All numbers here are untested starting values. Put shared ones in `src/config.ts`, with a comment giving the unit, and tune them as you test. The playfield is 1600 x 900 world units.

### Time

- A level opens frozen at tick 0. The ship is docked at the post office, a small station without gravity.
- Time starts with the first burn. The player can also press Play while docked, to wait for moving planets to line up. A docked ship moves with its station.
- Starting a drag freezes time completely. Releasing it fires the burn and resumes time. Cancelling it restores the previous state.
- The player may freeze and unfreeze time whenever they like, for free.
- Fast-forward runs the simulation at 3x while held.

### Burns and fuel

- A burn is an instant change in velocity. One unit of fuel changes speed by 1 unit per second.
- Drag length sets the strength: 1.6 world units of drag equal 1 fuel, up to 200 per burn. Aims under 8 fuel cancel.
- By default the ship burns in the direction of the drag. Offer a setting for slingshot style, where the player pulls back instead.
- The burn arrow stops at the fuel that remains. Show the cost as a number beside it and as a marked section of the fuel bar.
- Each level sets its own fuel, usually 150 to 400. There is no limit on the number of burns unless a level says so (3-5 allows one).

### Gravity

- Every body pulls with `strength / distance²`, where distance is measured from its center.
- The pull is at full value up to 70% of the body's field radius, then fades smoothly to zero at its edge. Outside all fields, the ship flies straight.
- Fields may overlap, and their pulls add up.
- Show each field as a faint disc with a visible edge.

| Body | Radius | Strength | Field radius | Notes |
|---|---|---|---|---|
| **Moon** | 14 | 96,000 | 80 | Usually orbits a planet |
| **Small planet** | 28 | 400,000 | 170 | |
| **Planet** | 45 | 1,120,000 | 270 | Circular orbit speed at distance 100 is about 106 |
| **Giant** | 75 | 3,200,000 | 450 | |
| **Star** | 90 | 4,800,000 | 600 | Burns the ship inside its heat ring, 150 from the center |
| **Black hole** | 30 | 9,600,000 | 650 | Destroys the ship on contact |

- Bodies move on fixed circular paths given by the level. They are never affected by the ship or by each other.
- **Design note:** flying past a still planet only bends the path. The ship leaves at the speed it arrived. Only a moving planet can give or take speed. Chapter 1 therefore teaches bending, and Chapter 2 teaches true slingshots.

### Path prediction

- Show the predicted path as dots while aiming, and more faintly while flying.
- Prediction covers the next 4 seconds in Chapter 1 and 2.5 seconds afterwards. The rest is left for the player to work out.
- Include the movement of bodies, and show faint copies of moving bodies where they will be at the end of the prediction.
- Mark a predicted crash, pickup or delivery directly on the path.
- Use exactly the same step function for prediction and flight, so they can never disagree.

### Winning and losing

- The ship is a circle of radius 8 for solid collisions. Packages and postcards are collected within 24 units, and mailboxes accept deliveries within 28.
- The level is won when every package is delivered. The ship does not need to return or stop.
- A late express package or a melted ice cream also ends the flight, with the same offer to rewind.
- The flight fails if the ship hits a solid body, enters a heat ring or stays more than 200 units outside the playfield for 3 seconds.
- On failure, freeze with the trail visible and offer Rewind and Restart at once. Show no separate "game over" screen.
- If the fuel is gone, let the flight continue, since it may still succeed. After 10 seconds without a pickup or delivery, show a gentle suggestion to rewind.

### Rewind

- **Rewind** returns to the moment just before the last burn, with time frozen and everything restored. Pressing it again goes back one more burn.
- **Restart** returns to tick 0.
- Both are instant, free and unlimited, and never affect stamps.
- Keep the trails of the last 3 attempts as faint lines, with a setting to hide them.

### Stamps

Each level has 3 stamps, which may be earned in separate flights:

1. **Delivered:** complete the level.
2. **Thrifty:** finish with at least the target amount of fuel left, at most 30 seconds after launch. Waiting at the dock does not count. Without the limit, crawling would always win, because it costs the least fuel.
3. **Scenic:** collect the postcard, placed somewhere risky or clever, and complete the level.

Delivering 5 of the 8 levels in a chapter opens the next one. Inside an open chapter, every level is available.

## 5. Packages and space objects

### Packages

| Package | Rule |
|---|---|
| **Standard** | Collect it and deliver it to the mailbox with the same symbol |
| **Fragile** | Must be delivered at a speed below 90, measured relative to the mailbox. The mailbox ring shows whether the ship is slow enough. Passing too fast does not deliver, but does not break it either |
| **Express** | Must be delivered before a visible countdown ends. It starts at launch, so waiting at the dock is free, and counts simulation time only, so frozen time is free |
| **Ice cream** | Melts inside a star's field once it is on board: 60% per second at the center, fading to nothing at the edge. A visible meter shows how much is left |

A ship can carry any number of packages. Every package and mailbox pair uses a symbol as well as a color.

### Objects

| Object | Rule |
|---|---|
| **Asteroid** | Solid, without gravity. Still or moving on a fixed path |
| **Gas cloud** | Slows the ship by 60% of its current speed per second. Useful as a free brake |
| **Fuel can** | Adds its printed amount of fuel once |
| **Wormhole pair** | Moves the ship to the partner, keeping speed and direction. It cannot be used again until the ship has left the exit |

## 6. Levels

Introduce one idea at a time: first alone and safely, then with a twist, then combined with older ideas. The last level of each chapter is a larger delivery that uses everything from that chapter. These are concepts. You choose the exact layout, and may replace an idea that does not work well.

### Chapter 1: First Shift (still planets, bending paths)

1. **Special Delivery:** a straight shot. Teaches drag and release.
2. **Around the Corner:** a planet blocks the direct route, and its gravity curves you around it.
3. **Second Thoughts:** one burn is not enough. Teaches freezing and burning in flight.
4. **Two for One:** two mailboxes on one curved path.
5. **U-Turn:** swing around a planet and come back with a single burn.
6. **Threading:** pass between two planets that pull in opposite directions.
7. **Parking Orbit:** circle a planet to reach mailboxes on all sides.
8. **Morning Rush:** three packages and three planets.

### Chapter 2: Moving Day (moving bodies, true slingshots)

1. **Moving Target:** the mailbox orbits a planet. Aim ahead of it.
2. **Wait for It:** wait at the dock until the planets line up.
3. **Free Ride:** pass behind a moving planet to gain speed. The fuel alone is not enough.
4. **Brakes:** pass in front of a moving planet to lose speed.
5. **Moonlighting:** use a moon to escape its planet.
6. **Changing Lanes:** switch from one moving planet to another.
7. **Double Assist:** two slingshots in a row.
8. **Grand Tour:** one delivery at every planet of a small system.

### Chapter 3: Handle With Care (fragile packages, gas clouds)

1. **Gently Now:** a simple slow delivery.
2. **Air Brake:** use a gas cloud to slow down for free.
3. **Too Much Air:** cross a cloud and keep enough speed.
4. **Matching Pace:** match the speed of a moving mailbox.
5. **Skipping Stone:** touch the edge of a cloud to enter orbit.
6. **Mixed Load:** one package needs speed and the other needs patience.
7. **Asteroid Alley:** a slow route through moving rocks.
8. **Grandma's China:** three fragile packages in one system.

### Chapter 4: Hot Routes (stars, express, ice cream, fuel cans)

1. **Sunscreen:** curve around a star and stay out of its heat.
2. **On the Clock:** a first express package.
3. **Two Scoops:** take the long cold route or the short hot one.
4. **Gas Station:** a detour for fuel that must pay for itself.
5. **Sundive:** use the star's pull for a very fast pass.
6. **Last Call:** choose the right order for two express packages.
7. **Melting Point:** ice cream, with a star between you and the customer.
8. **Heat Wave:** everything in the chapter at once.

### Chapter 5: Deep Space (wormholes, black holes)

1. **Shortcut:** one wormhole pair.
2. **Same Speed, New Place:** build speed before entering.
3. **Event Horizon:** a wide, careful turn around a black hole.
4. **Loop Line:** pass through the same wormhole more than once.
5. **Fragile Hole:** slow down after a black hole pass.
6. **Twin Gates:** two wormhole pairs, where order matters.
7. **The Long Way Home:** a full system with very little fuel.
8. **Return to Sender:** the finale, combining ideas from every chapter.

Each level opens with an order slip containing one or two short, funny lines from the customer. Keep the humor warm and original, and never put information needed for solving the level only in this text.

### Every level must be proven solvable

- Store each level as plain data in its own file, checked by a validator.
- Build a command-line solver that searches for sequences of burns. Use it to find solutions, unintended shortcuts and fair Thrifty targets.
- Store a working solution for each of the 3 stamps with every level, as a list of ticks and burns. An automated test replays all of them.
- In Chapters 1 and 2, the stored Delivered solution must still work when each burn is changed by 1 degree or 2% in strength, one at a time. If it does not, make the level more forgiving.
- Set the Thrifty target a little below the best result found, so it is demanding but does not require perfection. The solver ignores flights longer than about 20 seconds here, because crawling always costs the least fuel.
- Check that the idea a level teaches is really needed, or at least clearly the easiest route.
- A solver cannot judge fun. At each milestone, list the levels you are least sure about so I can play those first.

## 7. Controls

| Action | Mouse and keyboard | Touch |
|---|---|---|
| Aim and burn | Drag anywhere, then release | Drag anywhere, then release |
| Cancel a burn | Right-click or Esc while dragging | Drag back to the start, or add a second finger |
| Fine aim | Hold Shift while dragging | Move more slowly. Show a magnified readout |
| Freeze or play | Space | Button |
| Rewind | Z or Backspace | Button |
| Restart | R | Button |
| Fast-forward | Hold F | Hold button |
| Pause menu | Esc | Button |

- Offer a full keyboard alternative for aiming: left and right arrows to turn, up and down for strength, Enter to fire and Esc to cancel. Shift makes the steps smaller.
- A drag may start anywhere on the playfield, so a finger never has to cover the ship.
- Use physical key positions (`KeyboardEvent.code`) for letter keys.
- Prevent page scrolling, zooming, text selection and the right-click menu over the game.
- When the tab loses focus, cancel any drag and freeze time.

## 8. Look

All art is drawn with code. Use no image files except the Playgrain icon, and no copyrighted or third-party characters, art or sounds.

| Use | Color |
|---|---|
| Space | `#2A1E5C`, darker toward the edges |
| Ship, text, path dots | `#FFF3DC` |
| Packages, fuel, burns, highlights | `#FFC23D` |
| Success and deliveries | `#7BE0B0` |
| Danger | `#FF5A3C` |
| Planets | A small set of flat, friendly colors that stand out from the above |

- The style is a cheerful paper-and-stamps postal theme in space: flat shapes, clean edges and few details. Avoid realistic space art.
- The ship is a short, round mail rocket. It always points along its direction of travel and tilts toward the burn while aiming.
- Each planet has one simple recognizable feature, such as rings, stripes, craters or a tiny house.
- Keep background stars faint, so they are never confused with path dots or objects.
- The whole level is always visible. The camera does not need to be controlled.

### Feel

- A burn gives a satisfying kick: a puff of exhaust, a small squash and stretch, and a sound that scales with strength.
- The trail changes thickness with speed, so a slingshot visibly speeds the ship up.
- Show a small "+42" speed label after a moving planet adds or removes a noticeable amount of speed.
- A delivery lands with a rubber-stamp effect. The final one briefly slows down and zooms in slightly.
- After a win, replay the whole flight quickly in a small postcard picture on the results screen.
- Crashes are funny, not violent: the rocket pops into envelopes that drift away.

## 9. Sound

- Generate all sound with the Web Audio API. Use no audio files.
- Start audio only after the first player input, as browsers require.
- **Effects:** aiming, burn, cancel, pickup, delivery stamp, all delivered, crash, rewind, freeze, wormhole, cloud, fuel can, express ticking and menu taps.
- Add a soft hum that rises in pitch with the strength of gravity, so players can hear a close pass.
- **Music:** a calm generative loop with small differences per chapter. It becomes muffled while time is frozen.

## 10. Screens

- **Back to Playgrain:** a corner button on the title screen leads to the Playgrain homepage. That can be a Home Screen app, which has no browser back button.
- **Title:** the rocket orbits the game's name. "Play" continues at the next unsolved level. Also show "Levels" and "Settings". Show the Playgrain icon and "Playgrain" just above the game name. No separate splash screen.
- **Level select:** one page per chapter, styled as a route map, showing the stamps earned per level.
- **In game:** level name, fuel bar with its number, packages remaining, and the control buttons. Keep the playfield clear.
- **Results:** stamps earned, fuel left and best, number of burns, the flight picture, and "Next", "Replay" and "Levels".
- **Settings:** music volume, effects volume, drag direction, longer prediction, old trails, reduced motion, high contrast and resetting progress with a confirmation.
- **Teaching:** short hints inside the first levels that disappear once done. No tutorial pages. Until 1-1 is first delivered, an introduction names the rocket, parcel and mailbox, demonstrates the drag, draws the whole path, says whether the aim is right, and offers a rewind when a flight will miss. It is shown only once, even after resetting progress.
- **Hints:** after 5 failed flights on a level, quietly offer a hint. The first hint gives an idea in words, the second shows the direction of the first burn, and the third plays a stored solution. Using hints has no penalty, but watching a solution does not earn stamps.

Save settings, stamps, best results and the best flight for each level in `localStorage`. Include a version number in the saved data. Wrap all access in try/catch, and keep the game fully playable if storage is missing or corrupt.

## 11. Technology

- TypeScript in strict mode, Vite, and the Canvas 2D API. Use no game engine, no physics library, no UI framework and no runtime dependencies. Vitest and a linter are fine as development tools.
- Draw the playfield on canvas. Build menus and buttons as HTML and CSS over it, so text stays sharp and accessible.
- Target 60 fps on a mid-range laptop and a recent mid-range phone.
- Fit the 1600 x 900 playfield to any screen and fill the remaining space with more background. Support high-density displays, capped at 2x. On portrait phones, ask the player to rotate.
- Set Vite's `base` to `'./'` so the build works from any subfolder, including GitHub Pages.

### The simulation must be deterministic

Rewind, prediction, hints, replays and level tests all depend on this.

- Use a fixed 120 steps per second, with interpolated rendering. Speed changes run more or fewer steps, never longer ones.
- Use a stable integration method, such as velocity Verlet, that takes the movement of bodies into account.
- Calculate the position of every moving body directly from the tick number, and never add up small movements.
- Browsers may return slightly different results for `Math.sin`, `Math.cos` and similar functions. Do not use them in the simulation. Write one small sine and cosine function from basic arithmetic and use it everywhere there. `Math.sqrt` is safe.
- Round each burn to steps of 0.5 in x and y before applying it. Charge fuel for the rounded burn, and show the rounded burn in the prediction.
- A flight is fully described by the level, its version, and a list of ticks and burns. Rewind by simulating again from the start, or from a saved state if that is too slow.
- Check collisions, pickups and wormholes along the whole movement of a step, so a fast ship never skips through them.
- Keep the simulation free of rendering, audio, input, randomness and browser features.

Suggested layout, which you may improve if you have a good reason:

```text
orbit-courier/
  CLAUDE.md
  README.md
  index.html
  package.json
  public/icon.svg
  src/
    main.ts         startup and main loop
    config.ts       shared tunable numbers
    sim/            step, gravity, bodies, objects, packages, trig, replay
    levels/         one data file per level, plus the validator
    render/         playfield, bodies, ship, path, effects
    audio/          effects and music
    input/          drag, keyboard, touch
    ui/             title, level select, hud, results, settings
    storage.ts
  tools/            solver and level report
  tests/
```

### Playgrain icon

Save this exact SVG as `public/icon.svg`. Use it as the favicon and on the title screen.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" role="img" aria-label="Playgrain">
  <rect width="1000" height="1000" fill="#2A1E5C"/>
  <g stroke-width="30" stroke-linejoin="round">
    <path fill="#FFF3DC" stroke="#FFF3DC" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
    <path fill="#FFC23D" stroke="#FFC23D" transform="rotate(90 500 500)" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
    <path fill="#FFF3DC" stroke="#FFF3DC" transform="rotate(180 500 500)" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
    <path fill="#FFF3DC" stroke="#FFF3DC" transform="rotate(270 500 500)" d="M500 435C395 350 385 225 500 85C615 225 605 350 500 435Z"/>
  </g>
</svg>
```

## 12. Accessibility

- Never rely on color alone. Packages, mailboxes, dangers and fields also differ by symbol, shape or pattern.
- Reduced motion removes shake, zooms and background movement. Turn it on by default when the system asks for it.
- All menus and the whole game work by keyboard, with visible focus and readable text sizes.
- Touch buttons are at least 44 pixels in size.

## 13. Build in milestones

Finish each milestone completely, then stop. Tell me how to run it, what to try and what you would like feedback on. Wait for my reply before starting the next one.

1. **Core feel:** project setup, the deterministic simulation, drag to burn, prediction, freeze, rewind, restart, trails, crashes, and Chapter 1 levels 1 to 3. Use simple shapes and a few basic sounds. Flying past a planet must already feel good.
2. **Tools and Chapter 1:** the level validator, solver, replay tests and level editor, then all 8 levels of Chapter 1, with stamps, results and saving.
3. **Movement:** moving bodies, docked waiting, slingshots, the speed label, and Chapter 2.
4. **Variety:** fragile packages, clouds, asteroids, stars, express, ice cream and fuel cans, with Chapters 3 and 4.
5. **Finale:** wormholes, black holes, Chapter 5 and hints.
6. **Polish:** final art, full sound and music, title and level select, order slips, touch, accessibility and performance.
7. **Release:** README, a difficulty pass over all 40 levels, production build check, and a GitHub Actions workflow for GitHub Pages that runs only when I trigger it manually.

## 14. Quality checks

Before calling any milestone done:

- The type check, linter, tests and production build all pass.
- Test the important rules: fuel costs and limits, gravity fading at field edges, prediction matching the real flight exactly, rewind restoring the exact state, fast collisions, package rules, and loading corrupt saved data.
- Check the physics against known cases: a circular orbit stays circular for 10 turns within a small tolerance, a pass by a still planet keeps its speed, and a pass behind a moving planet gains speed.
- Replay the stored solutions for every finished level.
- If you have browser tools, play it yourself, look at screenshots and check the console for errors. If you don't, tell me exactly what you could not verify.
- Never say something works if you did not check it.

Add a development-only level editor, toggled with the backquote key or F2. It should let me drag objects, change their values, set fuel and targets, test-fly immediately, and copy the level as data ready to save. Keep it out of the production build.

## 15. How to work with me

- Make sensible decisions about small details yourself and mention them briefly. Ask only when a choice would be hard to reverse or would change the design pillars.
- When I describe a feeling, such as "gravity feels too weak" or "level 6 is annoying", translate it into specific changes, make them and tell me what you changed.
- If a change to shared numbers breaks levels that are already finished, fix or solve those levels again in the same step.
- If a rule here turns out not to be fun, say so and suggest a better one. Don't follow it silently, and don't change it silently either.
- Do not add online features, accounts, ads, analytics, purchases or network requests.
- Prefer simple, readable code over clever abstractions.
- Write a `CLAUDE.md` with the commands, the architecture, the design pillars and the conventions, and keep it current. Save this full brief as `docs/DESIGN.md`, and update it when we change the design.
- Write a `README.md` with the pitch, controls, and how to run, test and build. The project is all rights reserved, see `LICENSE`.

Start now with milestone 1. First give me a plan of no more than 10 lines, then build it without waiting for approval.
