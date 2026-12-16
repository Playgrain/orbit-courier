import { COACH_SECONDS, TICKS_PER_SECOND } from './config.ts';
import type { Flight } from './flight.ts';
import { predict } from './sim/predict.ts';
import type { Vec } from './sim/types.ts';

/** What the one-time introduction shows on the first delivery. */
export interface Coaching {
  text: string;
  /** Offer a rewind next to the text. */
  rewind: boolean;
  /** The burn of the repeating drag demonstration, or null when the player is busy. */
  demo: Vec | null;
}

/** Reads the situation and says the one thing that helps now. `burn` is the burn being aimed. */
export function coach(flight: Flight, burn: Vec | null): Coaching | null {
  const { level, state } = flight;
  if (flight.ended) return null;
  const say = (text: string, rewind = false, demo: Vec | null = null): Coaching => ({ text, rewind, demo });
  if (state.status === 'docked' && !flight.aiming) {
    const first = level.def.solutions.delivered[0];
    return say('Drag from anywhere toward the parcel, then let go to launch.', false, first ? { x: first.dx, y: first.dy } : null);
  }
  if (flight.aiming && !burn) return say('Drag farther for a stronger launch.');
  const { end } = predict(level, state, COACH_SECONDS * TICKS_PER_SECOND, burn);
  const hits = end.status === 'won';
  const picksUp = !end.packages.includes('waiting');
  if (flight.aiming) {
    if (hits) return say('Right on target. Let go!');
    if (picksUp) return say('That gets the parcel. Now bend the dots to the mailbox too.');
    return say('The dots show your path. Aim them through the parcel and the mailbox.');
  }
  if (!hits) return say('This one will miss. Rewind and try again, it is always free.', true);
  return say(state.packages.includes('waiting') ? 'Good launch! First the parcel...' : 'Got it! Now to the mailbox with the same symbol.');
}
