import { BODIES, TICKS_PER_SECOND } from '../config.ts';
import { cos, sin, TAU } from './trig.ts';
import type { BodyDef, LevelDef, Place, Vec } from './types.ts';

/** Where something is at any tick: a fixed point, or a circle around a parent path. */
export type Path =
  | { still: Vec }
  | { still: null; parent: Path; radius: number; periodTicks: number; phase: number };

export interface SimBody {
  def: BodyDef;
  path: Path;
  radius: number;
  strength: number;
  field: number;
}

/** A level prepared for the simulation. */
export interface Level {
  def: LevelDef;
  station: Path;
  bodies: SimBody[];
  packages: Path[];
  mailboxes: Path[];
  postcard: Path;
  /** For each package, the index of its mailbox. */
  mailboxOf: number[];
}

/** Position at a tick, always calculated directly and never accumulated. */
export function positionAt(path: Path, tick: number): Vec {
  if (path.still) return path.still;
  const center = positionAt(path.parent, tick);
  const angle = path.phase + (TAU * (tick % path.periodTicks)) / path.periodTicks;
  return { x: center.x + path.radius * cos(angle), y: center.y + path.radius * sin(angle) };
}

/** Velocity in u/s at a tick. */
export function velocityAt(path: Path, tick: number): Vec {
  if (path.still) return { x: 0, y: 0 };
  const center = velocityAt(path.parent, tick);
  const angle = path.phase + (TAU * (tick % path.periodTicks)) / path.periodTicks;
  const speed = (path.radius * TAU * TICKS_PER_SECOND) / path.periodTicks;
  return { x: center.x - speed * sin(angle), y: center.y + speed * cos(angle) };
}

export function prepareLevel(def: LevelDef): Level {
  const bodies: SimBody[] = [];

  const toPath = (place: Place): Path => {
    if (!('orbit' in place)) return { still: place };
    const { center, radius, period, phase } = place.orbit;
    let parent: Path;
    if (typeof center === 'string') {
      const body = bodies.find((b) => b.def.id === center);
      if (!body) throw new Error(`${def.id}: orbit center "${center}" must be a body listed earlier`);
      parent = body.path;
    } else {
      parent = { still: center };
    }
    const periodTicks = Math.round(period * TICKS_PER_SECOND);
    if (periodTicks === 0) throw new Error(`${def.id}: orbit period must not be 0`);
    return { still: null, parent, radius, periodTicks, phase: (phase * TAU) / 360 };
  };

  for (const body of def.bodies) {
    bodies.push({ def: body, path: toPath(body.at), ...BODIES[body.kind] });
  }
  const mailboxOf = def.packages.map((p) => {
    const index = def.mailboxes.findIndex((m) => m.symbol === p.symbol);
    if (index < 0) throw new Error(`${def.id}: package "${p.symbol}" has no mailbox`);
    return index;
  });
  return {
    def,
    station: toPath(def.station),
    bodies,
    packages: def.packages.map((p) => toPath(p.at)),
    mailboxes: def.mailboxes.map((m) => toPath(m.at)),
    postcard: toPath(def.postcard),
    mailboxOf,
  };
}
