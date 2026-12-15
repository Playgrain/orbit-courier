import { TICKS_PER_SECOND } from '../config.ts';
import { pullAt } from './gravity.ts';
import { positionAt, type Level } from './level.ts';
import type { SimState } from './types.ts';

/**
 * Work done on the ship by each body during the current visit to its field, per
 * unit of mass. Null outside the field. Over a whole visit a still body does no
 * work, so whatever is left at the exit was given or taken by its movement.
 */
export type Visits = (number | null)[];

export interface Assist {
  type: 'assist';
  /** Speed gained or lost, in u/s. */
  delta: number;
  x: number;
  y: number;
}

export function noVisits(level: Level): Visits {
  return level.bodies.map(() => null);
}

/** Follow one tick of flight. Returns the slingshots that ended in it. */
export function trackAssists(level: Level, state: SimState, visits: Visits, launched: boolean): Assist[] {
  const ended: Assist[] = [];
  level.bodies.forEach((body, i) => {
    if (body.path.still) return;
    const at = positionAt(body.path, state.tick);
    const dx = at.x - state.x;
    const dy = at.y - state.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const work = visits[i]!;
    if (distance < body.field) {
      // A ship that launches inside a field has no speed to compare with.
      const before = work ?? (launched ? NaN : 0);
      const pull = pullAt(distance, body.strength, body.field) / distance;
      visits[i] = before + ((pull * (dx * state.vx + dy * state.vy)) / TICKS_PER_SECOND);
    } else if (work !== null) {
      visits[i] = null;
      const speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
      const delta = speed - Math.sqrt(Math.max(0, speed * speed - 2 * work));
      if (!Number.isNaN(delta)) ended.push({ type: 'assist', delta, x: state.x, y: state.y });
    }
  });
  return ended;
}
