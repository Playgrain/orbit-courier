// Shared tunable numbers. World units are "u"; the playfield is 1600 x 900 u.

export const FIELD_W = 1600; // u
export const FIELD_H = 900; // u

// --- Time ---
export const TICKS_PER_SECOND = 120; // simulation steps per second
export const FAST_FORWARD = 3; // times normal speed while held

// --- Burns ---
export const MAX_BURN = 200; // fuel per burn (1 fuel = 1 u/s of speed)
export const DRAG_PER_FUEL = 1.6; // u of drag for 1 fuel. Higher turns and stretches the arrow more slowly
export const MIN_AIM = 8; // fuel, weaker aims cancel
export const BURN_STEP = 0.5; // u/s, burns are rounded to this grid in x and y
export const FINE_AIM = 0.2; // drag multiplier while Shift is held
export const KEY_TURN = { tap: 1, hold: 35, fineTap: 0.25, fineHold: 6 }; // degrees per tap, degrees/s while held
export const KEY_POWER = { tap: 2, hold: 60, fineTap: 0.5, fineHold: 8 }; // fuel per tap, fuel/s while held
export const KEY_HOLD_DELAY = 0.25; // s before a held arrow key starts to repeat
export const TOUCH_SLOW_GAIN = 0.4; // drag multiplier for a slowly moving finger
export const TOUCH_SLOW_SPEED = 0.05; // px per ms, at or below this a finger counts as slow
export const TOUCH_FAST_SPEED = 0.3; // px per ms, at or above this a finger moves the aim 1:1

// --- Gravity ---
export const FIELD_CORE = 0.7; // fraction of the field radius with the full pull
export const BODIES = {
  // radius u, strength u^3/s^2, field radius u
  moon: { radius: 14, strength: 96_000, field: 80 },
  small: { radius: 28, strength: 400_000, field: 170 },
  planet: { radius: 45, strength: 1_120_000, field: 270 },
  giant: { radius: 75, strength: 3_200_000, field: 450 },
  star: { radius: 90, strength: 4_800_000, field: 600 },
  blackhole: { radius: 30, strength: 9_600_000, field: 650 },
} as const;
export const HEAT_RING = 150; // u from a star's center, the ship burns inside

// --- Ship and objects ---
export const SHIP_RADIUS = 8; // u, for solid collisions
export const PICKUP_RADIUS = 24; // u, from ship center to package center
export const MAILBOX_RADIUS = 28; // u, from ship center to mailbox center
export const LOST_MARGIN = 200; // u outside the playfield
export const LOST_SECONDS = 3; // s beyond the margin before the flight fails
export const FRAGILE_SPEED = 90; // u/s relative to the mailbox, fragile packages need less
export const CLOUD_DRAG = 0.6; // share of the speed lost per second inside a gas cloud
export const ICE_MELT = 0.6; // share of an ice cream melted per second at a star's center, none at the field edge
export const CAN_RADIUS = 24; // u, from ship center to fuel can center
export const WORMHOLE_RADIUS = 26; // u, from ship center to the center of a mouth
export const STUCK_SECONDS = 10; // s without progress and fuel before suggesting a rewind

export const ASSIST_SHOWN = 8; // u/s a moving planet must add or take before a label shows it

export const THRIFTY_SECONDS = 30; // longest flight that earns Thrifty, counted from launch
export const HINT_AFTER = 5; // failed flights on a level before a hint is offered

export const COACH_SECONDS = 20; // s the introduction looks ahead, and how far its dots reach

// --- Path prediction ---
export const PREDICT_SECONDS_CH1 = 4; // s, in Chapter 1
export const PREDICT_SECONDS = 2.5; // s, in later chapters
export const PREDICT_LONGER = 2; // times as far, with the longer prediction setting
export const DOT_TICKS = 12; // ticks between path dots, so wide gaps mean high speed

// --- The last delivery ---
export const FINALE_TICKS = 42; // ticks before the last delivery at which time slows down
export const FINALE_SPEED = 0.35; // times normal speed
export const FINALE_ZOOM = 1.09; // times normal size

// --- Trails ---
export const TRAIL_TICKS = 2; // ticks between stored trail points
export const KEPT_ATTEMPTS = 3; // old trails shown as faint lines

export const COLORS = {
  space: '#2A1E5C',
  spaceEdge: '#1A123F',
  cream: '#FFF3DC',
  gold: '#FFC23D',
  mint: '#7BE0B0',
  danger: '#FF5A3C',
} as const;
