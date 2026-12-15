import { BODIES, BURN_STEP, FIELD_H, FIELD_W, MAILBOX_RADIUS, PICKUP_RADIUS, SHIP_RADIUS } from '../config.ts';
import { positionAt, prepareLevel, type Level } from '../sim/level.ts';
import type { LevelDef, Vec } from '../sim/types.ts';

const EDGE = 30; // u that objects keep from the edge of the playfield
const CHECK_SECONDS = 60; // how long moving things are followed

/** Problems in a level's data, in plain words. An empty list means it is fine. */
export function validateLevel(def: LevelDef): string[] {
  const problems: string[] = [];
  const check = (ok: boolean, problem: string) => {
    if (!ok) problems.push(problem);
  };

  check(/^[1-5]-[1-8]$/.test(def.id), `id "${def.id}" should look like 1-1`);
  check(def.id.startsWith(`${def.chapter}-`), 'chapter does not match the id');
  check(Number.isInteger(def.version) && def.version >= 1, 'version must be a whole number from 1');
  check(def.name.trim() !== '', 'name is empty');
  check(def.slip.trim() !== '', 'order slip is empty');
  check(def.fuel >= 50 && def.fuel <= 600, 'fuel should be 50 to 600');
  check(def.thrifty > 0 && def.thrifty < def.fuel, 'thrifty target must be between 0 and the fuel');
  check(def.packages.length > 0, 'there are no packages');

  const unique = (what: string, values: string[]) =>
    check(new Set(values).size === values.length, `${what} must be unique`);
  unique('body ids', def.bodies.map((b) => b.id));
  unique('package symbols', def.packages.map((p) => p.symbol));
  unique('mailbox symbols', def.mailboxes.map((m) => m.symbol));
  for (const m of def.mailboxes) {
    check(def.packages.some((p) => p.symbol === m.symbol), `mailbox "${m.symbol}" has no package`);
  }
  for (const b of def.bodies) check(b.kind in BODIES, `body "${b.id}" has an unknown kind`);
  if (problems.some((p) => p.includes('unknown kind'))) return problems;

  let level: Level;
  try {
    level = prepareLevel(def);
  } catch (error) {
    return [...problems, String((error as Error).message)];
  }

  // Follow everything over time, so moving objects are checked as well.
  const found = new Set<string>();
  const things = [
    { name: 'station', path: level.station, radius: SHIP_RADIUS + 4 },
    { name: 'postcard', path: level.postcard, radius: PICKUP_RADIUS - 4 },
    ...level.packages.map((path, i) => ({ name: `package "${def.packages[i]!.symbol}"`, path, radius: PICKUP_RADIUS - 4 })),
    ...level.mailboxes.map((path, i) => ({ name: `mailbox "${def.mailboxes[i]!.symbol}"`, path, radius: MAILBOX_RADIUS - 4 })),
  ];
  const moves = [...things.map((t) => t.path), ...level.bodies.map((b) => b.path)].some((p) => !p.still);
  for (let tick = 0; tick <= (moves ? CHECK_SECONDS * 120 : 0); tick += 30) {
    const bodies = level.bodies.map((b) => ({ ...positionAt(b.path, tick), radius: b.radius, id: b.def.id }));
    for (const t of things) {
      const at = positionAt(t.path, tick);
      if (at.x < EDGE || at.y < EDGE || at.x > FIELD_W - EDGE || at.y > FIELD_H - EDGE) {
        found.add(`${t.name} leaves the playfield`);
      }
      for (const b of bodies) if (distance(at, b) < b.radius + t.radius) found.add(`${t.name} touches body "${b.id}"`);
    }
    bodies.forEach((a, i) => {
      if (a.x < 0 || a.y < 0 || a.x > FIELD_W || a.y > FIELD_H) found.add(`body "${a.id}" leaves the playfield`);
      for (const b of bodies.slice(i + 1)) {
        if (distance(a, b) < a.radius + b.radius) found.add(`bodies "${a.id}" and "${b.id}" collide`);
      }
    });
  }

  for (const [stamp, burns] of Object.entries(def.solutions)) {
    burns.forEach((b, i) => {
      const onGrid = Number.isInteger(b.dx / BURN_STEP) && Number.isInteger(b.dy / BURN_STEP);
      if (!onGrid) found.add(`${stamp} solution: burn ${i + 1} is off the burn grid`);
      if (!Number.isInteger(b.tick) || b.tick < (burns[i - 1]?.tick ?? 0)) {
        found.add(`${stamp} solution: burn ${i + 1} has a wrong tick`);
      }
    });
  }
  return [...problems, ...found];
}

function distance(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
