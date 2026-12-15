import type { LevelDef, SimState, StampName } from './types.ts';

export const STAMPS: StampName[] = ['delivered', 'thrifty', 'scenic'];

/** The stamps a finished flight earns. */
export function earnedStamps(def: LevelDef, state: SimState): StampName[] {
  if (state.status !== 'won') return [];
  const earned: StampName[] = ['delivered'];
  if (state.fuel >= def.thrifty) earned.push('thrifty');
  if (state.postcard) earned.push('scenic');
  return earned;
}
