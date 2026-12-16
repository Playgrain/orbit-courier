import type { BODIES } from '../config.ts';

export interface Vec {
  readonly x: number;
  readonly y: number;
}

// --- Level data, as written in src/levels ---

export interface OrbitDef {
  /** A body id, or a fixed point. */
  center: string | Vec;
  /** u */
  radius: number;
  /** Seconds per turn. Negative turns counterclockwise on screen. */
  period: number;
  /** Degrees at tick 0. 0 is right, 90 is down. */
  phase: number;
}

/** A fixed point, or a circular path. */
export type Place = Vec | { orbit: OrbitDef };

export type BodyKind = keyof typeof BODIES;
export type PlanetLook = 'rings' | 'stripes' | 'craters' | 'house';
export type SymbolName = 'heart' | 'star' | 'diamond' | 'leaf' | 'bolt';

export interface BodyDef {
  id: string;
  kind: BodyKind;
  at: Place;
  color: string;
  look: PlanetLook;
}

/** Fragile: deliver slowly. Express: deliver in time. Icecream: keep away from stars. */
export type PackageKind = 'fragile' | 'express' | 'icecream';

export interface PackageDef {
  symbol: SymbolName;
  at: Place;
  /** Left out for a standard package. */
  kind?: PackageKind;
  /** Express only: seconds from launch to delivery. */
  seconds?: number;
}

/** Slows the ship down. */
export interface CloudDef {
  at: Place;
  radius: number;
}

/** Solid, without gravity. */
export interface AsteroidDef {
  at: Place;
  radius: number;
}

/** Adds fuel once. */
export interface CanDef {
  at: Place;
  fuel: number;
}

/** Two mouths. Entering one moves the ship to the other. */
export interface WormholeDef {
  a: Place;
  b: Place;
}

export interface MailboxDef {
  symbol: SymbolName;
  at: Place;
}

/** A burn at a tick. dx and dy are u/s, on the BURN_STEP grid. */
export interface Burn {
  tick: number;
  dx: number;
  dy: number;
}

/** A short hint inside a level, shown until the player has done the thing. */
export interface Tip {
  text: string;
  until: 'play' | 'launch' | 'pickup' | 'secondBurn' | 'win';
}

export type StampName = 'delivered' | 'thrifty' | 'scenic';

export interface LevelDef {
  id: string;
  /** Raise this whenever a change could alter a stored flight. */
  version: number;
  chapter: number;
  name: string;
  slip: string;
  /** The idea of the level in words, offered after several failed flights. */
  hint: string;
  fuel: number;
  /** Most burns allowed, for the rare level that limits them. */
  maxBurns?: number;
  station: Place;
  bodies: BodyDef[];
  packages: PackageDef[];
  mailboxes: MailboxDef[];
  clouds?: CloudDef[];
  asteroids?: AsteroidDef[];
  cans?: CanDef[];
  wormholes?: WormholeDef[];
  /** An optional extra. Collecting it and winning earns the Scenic stamp. */
  postcard: Place;
  tips: Tip[];
  /** Fuel that must be left for the Thrifty stamp, after a flight of at most THRIFTY_SECONDS. */
  thrifty: number;
  /** A working flight for each stamp, replayed by the tests. Written by `npm run solve`. */
  solutions: Record<StampName, Burn[]>;
}

// --- Simulation state ---

export type PackageState = 'waiting' | 'carried' | 'delivered';
/** Spoiled: an express package was late, or an ice cream melted. */
export type Status = 'docked' | 'flying' | 'won' | 'crashed' | 'lost' | 'spoiled';

export interface SimState {
  tick: number;
  status: Status;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Gravity at the current position, kept for the next Verlet step. */
  ax: number;
  ay: number;
  fuel: number;
  burns: number;
  /** One entry per package, in level order. */
  packages: PackageState[];
  postcard: boolean;
  /** What is left of each package, 1 to 0. Only ice cream ever melts. */
  ice: number[];
  /** Which fuel cans have been taken. */
  cans: boolean[];
  /** The wormhole mouth the ship just came out of, or -1. It stays shut until the ship has left it. */
  mouth: number;
  launchTick: number;
  /** Ticks in a row spent beyond the margin around the playfield. */
  outTicks: number;
  /** Tick of the last launch, pickup, delivery or fuel can. */
  progressTick: number;
}

export type SimEvent =
  /** tooFast: a fragile package reached its mailbox, but not slowly enough. */
  | { type: 'pickup' | 'delivery' | 'tooFast' | 'spoiled' | 'can'; index: number; tick: number; x: number; y: number }
  | { type: 'postcard' | 'won' | 'lost'; tick: number; x: number; y: number }
  /** x and y are the entrance. */
  | { type: 'wormhole'; tick: number; x: number; y: number; exit: Vec }
  | { type: 'crash'; into: 'body' | 'asteroid' | 'heat'; tick: number; x: number; y: number };
