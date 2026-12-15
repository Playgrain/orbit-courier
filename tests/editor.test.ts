import { expect, it } from 'vitest';
import { levelSource } from '../src/editor/source.ts';
import { LEVELS } from '../src/levels/index.ts';

it('writes a level as data that reads back the same', () => {
  const odd = {
    ...LEVELS[0]!,
    slip: 'It\'s a \\ "test"\nwith two lines',
    station: { orbit: { center: 'plum', radius: 200, period: -20.5, phase: 90 } },
  };
  for (const def of [...LEVELS, odd]) {
    const body = levelSource(def).split('LevelDef = ')[1]!.replace(/;\s*$/, '');
    expect(new Function(`return (${body})`)()).toEqual(def);
  }
});
