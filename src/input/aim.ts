import { DRAG_PER_FUEL, FINE_AIM, MIN_AIM, TOUCH_FAST_SPEED, TOUCH_SLOW_GAIN, TOUCH_SLOW_SPEED } from '../config.ts';
import type { Vec } from '../sim/types.ts';

/**
 * The aim vector in fuel while a drag or keyboard aim is active. Pointer
 * movement is added up, so fine aim can slow it down without a jump.
 */
export class Aim {
  x = 0;
  y = 0;
  fine = false;
  readonly source: 'pointer' | 'keyboard';

  constructor(source: 'pointer' | 'keyboard', start: Vec = { x: 0, y: 0 }) {
    this.source = source;
    this.x = start.x;
    this.y = start.y;
  }

  get length(): number {
    return Math.hypot(this.x, this.y);
  }

  /** Too short to count as a burn. */
  get cancels(): boolean {
    return this.length < MIN_AIM;
  }

  /** A mouse or pen moved by world units. */
  drag(dx: number, dy: number, shift: boolean): void {
    this.fine = shift;
    const gain = (shift ? FINE_AIM : 1) / DRAG_PER_FUEL;
    this.x += dx * gain;
    this.y += dy * gain;
  }

  /** A finger moved. Slow movement aims more finely. */
  touch(dx: number, dy: number, pxPerMs: number): void {
    const t = Math.max(0, Math.min(1, (pxPerMs - TOUCH_SLOW_SPEED) / (TOUCH_FAST_SPEED - TOUCH_SLOW_SPEED)));
    const gain = (TOUCH_SLOW_GAIN + (1 - TOUCH_SLOW_GAIN) * t) / DRAG_PER_FUEL;
    this.fine = true; // always show the large readout, since a finger hides detail
    this.x += dx * gain;
    this.y += dy * gain;
  }

  turn(degrees: number): void {
    const angle = Math.atan2(this.y, this.x) + (degrees * Math.PI) / 180;
    const length = this.length;
    this.x = Math.cos(angle) * length;
    this.y = Math.sin(angle) * length;
  }

  stretch(amount: number, max: number): void {
    const length = this.length;
    const next = Math.max(MIN_AIM, Math.min(max, length + amount));
    this.x *= next / length;
    this.y *= next / length;
  }
}
