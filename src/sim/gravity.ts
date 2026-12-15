import { FIELD_CORE } from '../config.ts';
import { positionAt, type Level } from './level.ts';
import type { Vec } from './types.ts';

/** Pull in u/s^2 at a distance from a body's center, including the fade at the field edge. */
export function pullAt(distance: number, strength: number, field: number): number {
  if (distance >= field || distance <= 0) return 0;
  const full = strength / (distance * distance);
  const core = field * FIELD_CORE;
  if (distance <= core) return full;
  const t = (distance - core) / (field - core);
  return full * (1 - t * t * (3 - 2 * t));
}

/** Total gravity at a point and tick. */
export function gravityAt(level: Level, x: number, y: number, tick: number): Vec {
  let ax = 0;
  let ay = 0;
  for (const body of level.bodies) {
    const p = positionAt(body.path, tick);
    const dx = p.x - x;
    const dy = p.y - y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const pull = pullAt(distance, body.strength, body.field);
    if (pull === 0) continue;
    ax += (pull * dx) / distance;
    ay += (pull * dy) / distance;
  }
  return { x: ax, y: ay };
}
