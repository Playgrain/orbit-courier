import type { Save } from '../storage.ts';
import { LEVELS } from './index.ts';

export const CHAPTERS = ['First Shift', 'Moving Day', 'Handle With Care', 'Hot Routes', 'Deep Space'];
const NEEDED = 5; // deliveries in a chapter that open the next one

export function levelsIn(chapter: number): typeof LEVELS {
  return LEVELS.filter((l) => l.chapter === chapter);
}

/** Deliveries still needed before a chapter opens. 0 means it is open. */
export function missingFor(chapter: number, save: Save): number {
  if (chapter <= 1) return 0;
  const done = levelsIn(chapter - 1).filter((l) => save.levels[l.id]).length;
  // A chapter that holds a delivery stays open, even if earlier data was lost.
  if (levelsIn(chapter).some((l) => save.levels[l.id])) return 0;
  return Math.max(0, NEEDED - done);
}

/** Where "continue" leads: the first unsolved level that is open, or the first level. */
export function nextUnsolved(save: Save): number {
  const i = LEVELS.findIndex((l) => !save.levels[l.id] && missingFor(l.chapter, save) === 0);
  return Math.max(0, i);
}
