import type { Level } from './level.ts';
import { applyBurn, initialState, step } from './step.ts';
import type { Burn, SimEvent, SimState } from './types.ts';

/** Simulate a stored flight from tick 0 until it ends or `maxTicks` is reached. */
export function replay(level: Level, burns: Burn[], maxTicks: number, events?: SimEvent[]): SimState {
  const state = initialState(level);
  let next = 0;
  while (state.tick <= maxTicks) {
    while (next < burns.length && burns[next]!.tick === state.tick) {
      const burn = burns[next]!;
      applyBurn(level, state, { x: burn.dx, y: burn.dy });
      next += 1;
    }
    if (state.tick === maxTicks || (state.status !== 'docked' && state.status !== 'flying')) break;
    step(level, state, events);
  }
  return state;
}
