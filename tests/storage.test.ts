import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialState } from '../src/sim/step.ts';
import { emptySave, loadSave, parseSave, recordWin, storeSave } from '../src/storage.ts';
import { testLevel } from './helpers.ts';

const burns = [{ tick: 0, dx: 10, dy: -4.5 }];
const level = { stamps: ['delivered', 'scenic'], bestFuel: 42.5, flight: { version: 1, burns } };
const text = (changes: object) => JSON.stringify({ ...emptySave(), ...changes });

describe('saved data', () => {
  it('survives a round trip', () => {
    const save = { ...emptySave(), settings: { ...emptySave().settings, slingshot: true, music: 0, reducedMotion: false }, taught: true, levels: { '1-1': level } };
    expect(parseSave(JSON.stringify(save))).toEqual(save);
  });

  it('falls back to an empty save when unreadable', () => {
    for (const bad of [null, '', '{', 'null', '[]', '5', '"x"', '{"version":99}']) expect(parseSave(bad)).toEqual(emptySave());
  });

  it('keeps good parts and drops damaged ones', () => {
    const save = parseSave(
      text({
        settings: 'loud',
        levels: {
          '1-1': level,
          '1-2': null,
          '1-3': { stamps: 'all', bestFuel: 1 },
          '1-4': { stamps: ['delivered', 'gold'], bestFuel: 5, flight: { version: 1, burns: [{ tick: 'x' }] } },
          '1-5': { stamps: ['scenic'], bestFuel: 5 },
          __proto__x: level,
        },
      }),
    );
    expect(Object.keys(save.levels)).toEqual(['1-1', '1-4']);
    expect(save.levels['1-4']).toEqual({ stamps: ['delivered'], bestFuel: 5, flight: { version: 0, burns: [] } });
    expect(save.settings).toEqual(emptySave().settings);
  });

  it('shows the introduction once, and never to players from before it existed', () => {
    expect(parseSave(text({})).taught).toBe(false);
    expect(parseSave(text({ taught: true })).taught).toBe(true);
    expect(parseSave(text({ taught: undefined, levels: { '1-1': level } })).taught).toBe(true);
  });

  it('repairs settings one by one', () => {
    const { settings } = parseSave(text({ settings: { music: 7, effects: 'x', trails: false, contrast: 1, muted: true } }));
    expect(settings).toEqual({ ...emptySave().settings, music: 1, effects: 0, trails: false });
  });

  it('collects stamps over several flights and keeps the best one', () => {
    const save = emptySave();
    const { def } = testLevel();
    const state = { ...initialState(testLevel()), status: 'won' as const };
    expect(recordWin(save, def, { ...state, fuel: 50 }, burns, ['delivered', 'scenic'])).toEqual(['delivered', 'scenic']);
    expect(recordWin(save, def, { ...state, fuel: 30 }, [], ['delivered', 'thrifty'])).toEqual(['thrifty']);
    expect(save.levels.test).toEqual({
      stamps: ['delivered', 'thrifty', 'scenic'],
      bestFuel: 50,
      flight: { version: 1, burns },
    });
  });
});

describe('storage access', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('never throws when storage is missing or blocked', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadSave()).toEqual(emptySave());
    expect(() => storeSave(emptySave())).not.toThrow();
  });
});
