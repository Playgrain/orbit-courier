import { BODIES, BURN_STEP, CAN_RADIUS, FIELD_H, FIELD_W, HEAT_RING, MAILBOX_RADIUS, PICKUP_RADIUS, SHIP_RADIUS, WORMHOLE_RADIUS } from '../config.ts';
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
  check(def.hint.trim() !== '', 'hint is empty');
  check(def.fuel >= 50 && def.fuel <= 600, 'fuel should be 50 to 600');
  check(def.maxBurns === undefined || (Number.isInteger(def.maxBurns) && def.maxBurns >= 1), 'maxBurns must be a whole number from 1');
  const cans = def.cans ?? [];
  const most = def.fuel + cans.reduce((sum, c) => sum + c.fuel, 0);
  for (const c of cans) check(c.fuel >= 10 && c.fuel <= 150, 'a fuel can should hold 10 to 150');
  for (const c of def.clouds ?? []) check(c.radius >= 40 && c.radius <= 260, 'a cloud radius should be 40 to 260');
  for (const a of def.asteroids ?? []) check(a.radius >= 8 && a.radius <= 60, 'an asteroid radius should be 8 to 60');
  for (const p of def.packages) {
    check((p.kind === 'express') === (p.seconds !== undefined), `package "${p.symbol}": express, and only express, needs seconds`);
    check(p.seconds === undefined || (p.seconds >= 3 && p.seconds <= 60), `package "${p.symbol}": seconds should be 3 to 60`);
  }
  check(def.thrifty > 0 && def.thrifty < most, 'thrifty target must be between 0 and the fuel');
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
    ...level.cans.map((path, i) => ({ name: `fuel can ${i + 1}`, path, radius: CAN_RADIUS - 4 })),
    ...level.mouths.map((path, i) => ({ name: `wormhole ${Math.floor(i / 2) + 1}${i % 2 ? 'b' : 'a'}`, path, radius: WORMHOLE_RADIUS })),
    ...level.mailboxes.map((path, i) => ({ name: `mailbox "${def.mailboxes[i]!.symbol}"`, path, radius: MAILBOX_RADIUS - 4 })),
  ];
  const solids = [
    ...level.bodies.map((b) => ({ path: b.path, radius: b.def.kind === 'star' ? HEAT_RING : b.radius, id: `body "${b.def.id}"` })),
    ...level.asteroids.map((a, i) => ({ path: a.path, radius: a.radius, id: `asteroid ${i + 1}` })),
  ];
  const moves = [...things, ...solids].map((t) => t.path).some((p) => !p.still);
  for (let tick = 0; tick <= (moves ? CHECK_SECONDS * 120 : 0); tick += 30) {
    const bodies = solids.map((b) => ({ ...positionAt(b.path, tick), radius: b.radius, id: b.id }));
    for (const t of things) {
      const at = positionAt(t.path, tick);
      if (at.x < EDGE || at.y < EDGE || at.x > FIELD_W - EDGE || at.y > FIELD_H - EDGE) {
        found.add(`${t.name} leaves the playfield`);
      }
      for (const b of bodies) if (distance(at, b) < b.radius + t.radius) found.add(`${t.name} touches ${b.id}`);
    }
    // A mouth next to a goal would swallow the ship first.
    const spots = things.map((t) => ({ name: t.name, at: positionAt(t.path, tick) }));
    for (const mouth of spots.filter((s) => s.name.startsWith('wormhole'))) {
      for (const s of spots) if (s !== mouth && distance(s.at, mouth.at) < 56) found.add(`${s.name} is too close to ${mouth.name}`);
    }
    if (tick === 0) {
      spots.forEach((a, i) => {
        for (const b of spots.slice(i + 1)) if (distance(a.at, b.at) < 44) found.add(`${a.name} covers ${b.name}`);
      });
    }
    bodies.forEach((a, i) => {
      if (a.x < 0 || a.y < 0 || a.x > FIELD_W || a.y > FIELD_H) found.add(`${a.id} leaves the playfield`);
      for (const b of bodies.slice(i + 1)) {
        if (distance(a, b) < a.radius + b.radius) found.add(`${a.id} and ${b.id} collide`);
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
