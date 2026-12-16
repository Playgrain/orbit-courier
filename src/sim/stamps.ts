import { THRIFTY_SECONDS, TICKS_PER_SECOND } from '../config.ts';
import type { LevelDef, SimState, StampName } from './types.ts';

export const STAMPS: StampName[] = ['delivered', 'thrifty', 'scenic'];

/** Seconds left to earn Thrifty. Waiting at the dock is free. */
export function thriftySecondsLeft(state: SimState): number {
  return state.status === 'docked' ? THRIFTY_SECONDS : THRIFTY_SECONDS - (state.tick - state.launchTick) / TICKS_PER_SECOND;
}

/** The stamps a finished flight earns. */
export function earnedStamps(def: LevelDef, state: SimState): StampName[] {
  if (state.status !== 'won') return [];
  const earned: StampName[] = ['delivered'];
  if (state.fuel >= def.thrifty && thriftySecondsLeft(state) >= 0) earned.push('thrifty');
  if (state.postcard) earned.push('scenic');
  return earned;
}
