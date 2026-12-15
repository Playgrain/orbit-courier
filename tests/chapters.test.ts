import { expect, it } from 'vitest';
import { levelsIn, missingFor, nextUnsolved } from '../src/levels/chapters.ts';
import { LEVELS } from '../src/levels/index.ts';
import { emptySave, type Save } from '../src/storage.ts';

const saveWith = (...ids: string[]): Save => {
  const entry = { stamps: ['delivered' as const], bestFuel: 1, flight: { version: 1, burns: [] } };
  return { ...emptySave(), levels: Object.fromEntries(ids.map((id) => [id, entry])) };
};

it('opens a chapter after 5 deliveries in the one before', () => {
  expect(missingFor(1, emptySave())).toBe(0);
  expect(missingFor(2, emptySave())).toBe(5);
  expect(missingFor(2, saveWith('1-1', '1-2', '1-5', '1-8'))).toBe(1);
  expect(missingFor(2, saveWith('1-1', '1-2', '1-4', '1-5', '1-8'))).toBe(0);
});

it('continues at the first unsolved level that is open', () => {
  const at = (save: Save) => LEVELS[nextUnsolved(save)]!.id;
  expect(at(emptySave())).toBe('1-1');
  expect(at(saveWith('1-1', '1-2'))).toBe('1-3');
  expect(at(saveWith(...levelsIn(1).map((l) => l.id)))).toBe('2-1');
});
