import { STAMPS } from './sim/stamps.ts';
import type { Burn, LevelDef, SimState, StampName } from './sim/types.ts';

const KEY = 'orbit-courier';
const VERSION = 1;

export interface LevelSave {
  stamps: StampName[];
  bestFuel: number;
  /** The flight with the most fuel left, and the level version it was flown on. */
  flight: { version: number; burns: Burn[] };
}

export interface Settings {
  /** Pull back like a slingshot instead of dragging toward the burn. */
  slingshot: boolean;
  /** Volumes from 0 to 1. */
  music: number;
  effects: number;
  longer: boolean;
  trails: boolean;
  /** Null follows the system. */
  reducedMotion: boolean | null;
  contrast: boolean;
}

export interface Save {
  version: number;
  settings: Settings;
  /** The introduction on the first delivery is done. It never comes back, not even after erasing progress. */
  taught: boolean;
  levels: Record<string, LevelSave>;
}

function defaults(): Settings {
  return { slingshot: false, music: 0.6, effects: 0.8, longer: false, trails: true, reducedMotion: null, contrast: false };
}

export function emptySave(): Save {
  return { version: VERSION, settings: defaults(), taught: false, levels: {} };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Read saved text. Anything missing or damaged is left out, and the rest is kept. */
export function parseSave(text: string | null): Save {
  const save = emptySave();
  let data: unknown;
  try {
    data = JSON.parse(text ?? '');
  } catch {
    return save;
  }
  if (!isObject(data) || data.version !== VERSION) return save;
  if (isObject(data.settings)) save.settings = parseSettings(data.settings);
  if (isObject(data.levels)) {
    for (const [id, entry] of Object.entries(data.levels)) {
      const level = /^[1-5]-[1-8]$/.test(id) ? parseLevel(entry) : null;
      if (level) save.levels[id] = level;
    }
  }
  // Saves from before the introduction existed: who has delivered something knows how.
  save.taught = data.taught === true || Object.keys(save.levels).length > 0;
  return save;
}

function parseSettings(data: Record<string, unknown>): Settings {
  const settings = defaults();
  for (const key of ['slingshot', 'longer', 'trails', 'contrast', 'reducedMotion'] as const) {
    const value = data[key];
    if (typeof value === 'boolean') settings[key] = value;
  }
  for (const key of ['music', 'effects'] as const) {
    const value = data[key];
    if (isNumber(value)) settings[key] = Math.max(0, Math.min(1, value));
    else if (data.muted === true) settings[key] = 0; // saved by an early version
  }
  return settings;
}

function parseLevel(entry: unknown): LevelSave | null {
  if (!isObject(entry) || !Array.isArray(entry.stamps) || !isNumber(entry.bestFuel)) return null;
  const given: unknown[] = entry.stamps;
  const stamps = STAMPS.filter((s) => given.includes(s));
  if (!stamps.includes('delivered')) return null;
  const flight = isObject(entry.flight) ? entry.flight : {};
  const burns: unknown[] = Array.isArray(flight.burns) ? flight.burns : [];
  const good = burns.filter((b): b is Burn & Record<string, unknown> => isObject(b) && isNumber(b.tick) && isNumber(b.dx) && isNumber(b.dy));
  const whole = isNumber(flight.version) && good.length === burns.length;
  return {
    stamps,
    bestFuel: entry.bestFuel,
    flight: {
      version: whole ? (flight.version as number) : 0,
      burns: whole ? good.map(({ tick, dx, dy }) => ({ tick, dx, dy })) : [],
    },
  };
}

/** Add a won flight. Returns the stamps that are new. */
export function recordWin(save: Save, def: LevelDef, state: SimState, burns: Burn[], earned: StampName[]): StampName[] {
  const old = save.levels[def.id];
  const fresh = earned.filter((s) => !old?.stamps.includes(s));
  const better = !old || state.fuel > old.bestFuel;
  save.levels[def.id] = {
    stamps: STAMPS.filter((s) => earned.includes(s) || old?.stamps.includes(s)),
    bestFuel: better ? state.fuel : old.bestFuel,
    flight: better ? { version: def.version, burns: burns.map((b) => ({ ...b })) } : old.flight,
  };
  return fresh;
}

export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return emptySave(); // storage is blocked
  }
}

export function storeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage is full or blocked. Progress lasts until the page closes.
  }
}
