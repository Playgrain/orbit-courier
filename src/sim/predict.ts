import { DOT_TICKS } from '../config.ts';
import { legalBurn } from './burn.ts';
import type { Level } from './level.ts';
import { applyBurn, canBurn, cloneState, step } from './step.ts';
import type { SimEvent, SimState, Vec } from './types.ts';

export interface Prediction {
  /** Positions at whole multiples of DOT_TICKS, so dots stay put while the ship flies. */
  dots: Vec[];
  events: SimEvent[];
  end: SimState;
}

/** Look ahead with the real step function. `burn` is the burn being aimed, if any. */
export function predict(level: Level, state: SimState, ticks: number, burn: Vec | null): Prediction {
  const end = cloneState(state);
  const dots: Vec[] = [];
  const events: SimEvent[] = [];
  if (burn && canBurn(level, end)) {
    const legal = legalBurn(burn.x, burn.y, end.fuel);
    if (legal) applyBurn(level, end, legal);
  }
  if (end.status === 'flying') {
    for (let i = 0; i < ticks && end.status === 'flying'; i++) {
      step(level, end, events);
      if (end.tick % DOT_TICKS === 0) dots.push({ x: end.x, y: end.y });
    }
  }
  return { dots, events, end };
}
