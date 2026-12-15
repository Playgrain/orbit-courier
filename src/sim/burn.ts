import { BURN_STEP, MAX_BURN } from '../config.ts';
import type { Vec } from './types.ts';

export function burnCost(burn: Vec | { dx: number; dy: number }): number {
  const x = 'dx' in burn ? burn.dx : burn.x;
  const y = 'dy' in burn ? burn.dy : burn.y;
  return Math.sqrt(x * x + y * y);
}

/**
 * Turn a wanted speed change into a legal burn: limited by the fuel left and
 * the maximum per burn, and rounded to the burn grid. Null if nothing is left.
 */
export function legalBurn(x: number, y: number, fuel: number): Vec | null {
  const length = Math.sqrt(x * x + y * y);
  const limit = Math.min(MAX_BURN, fuel);
  if (length === 0 || limit <= 0) return null;
  const scale = length > limit ? limit / length : 1;
  let bx = Math.round((x * scale) / BURN_STEP) * BURN_STEP;
  let by = Math.round((y * scale) / BURN_STEP) * BURN_STEP;
  if (bx * bx + by * by > limit * limit) {
    // Rounding up went over the limit, so round toward zero instead.
    bx = Math.trunc((x * scale) / BURN_STEP) * BURN_STEP;
    by = Math.trunc((y * scale) / BURN_STEP) * BURN_STEP;
  }
  // "+ 0" turns -0 into 0, so stored flights compare cleanly.
  return bx === 0 && by === 0 ? null : { x: bx + 0, y: by + 0 };
}
