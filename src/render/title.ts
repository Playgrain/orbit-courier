import { COLORS } from '../config.ts';
import { circle, drawBody, drawField, drawPostcard, drawShip } from './shapes.ts';
import type { BodyDef } from '../sim/types.ts';
import type { View } from './view.ts';

const LAP = 14; // s for the rocket to fly around the name

const PLANETS: { body: BodyDef; x: number; y: number; size: number }[] = [
  { body: { id: '', kind: 'giant', at: { x: 0, y: 0 }, color: '#6FB7E9', look: 'rings' }, x: 0.06, y: 0.9, size: 1.7 },
  { body: { id: '', kind: 'planet', at: { x: 0, y: 0 }, color: '#E88FB4', look: 'house' }, x: 0.9, y: 0.16, size: 1.5 },
  { body: { id: '', kind: 'small', at: { x: 0, y: 0 }, color: '#D9B98A', look: 'craters' }, x: 0.84, y: 0.86, size: 1.6 },
];

/** Planets in the corners and the rocket circling the name of the game. `name` is where the text is, in css pixels. */
export function drawTitle(ctx: CanvasRenderingContext2D, view: View, name: DOMRect, time: number, still: boolean): void {
  const { ratio, width, height } = view;
  const unit = Math.min(width / 1440, height / 860);
  const reset = () => ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  for (const p of PLANETS) {
    ctx.setTransform(ratio * unit * p.size, 0, 0, ratio * unit * p.size, p.x * width * ratio, p.y * height * ratio);
    drawField(ctx, { x: 0, y: 0 }, p.body, still ? 0.5 : (time * 0.12) % 1);
    drawBody(ctx, { x: 0, y: 0 }, p.body);
  }

  // An oval around the name, tilted a little.
  reset();
  const rx = name.width / 2 + 70 * unit + 24;
  const ry = name.height / 2 + 56 * unit + 22;
  const tilt = -0.07;
  const cx = name.left + name.width / 2;
  const cy = name.top + name.height / 2;
  const at = (angle: number) => {
    const x = Math.cos(angle) * rx;
    const y = Math.sin(angle) * ry;
    return { x: cx + x * Math.cos(tilt) - y * Math.sin(tilt), y: cy + x * Math.sin(tilt) + y * Math.cos(tilt) };
  };
  const now = still ? -0.9 : ((time / LAP) * Math.PI * 2) % (Math.PI * 2);
  // Dots ahead and a trail behind, as in the game.
  ctx.fillStyle = COLORS.cream;
  for (let i = 1; i <= 26; i++) {
    const p = at(now + i * 0.075);
    ctx.globalAlpha = 0.75 * (1 - i / 27);
    circle(ctx, p.x, p.y, 2.6);
    ctx.fill();
  }
  ctx.strokeStyle = COLORS.cream;
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const a = at(now - i * 0.04);
    const b = at(now - (i + 1.2) * 0.04);
    ctx.globalAlpha = 0.5 * (1 - i / 70);
    ctx.lineWidth = 1 + 4 * (1 - i / 70);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const ship = at(now);
  const ahead = at(now + 0.02);
  const size = Math.max(1.1, 1.9 * unit);
  ctx.setTransform(ratio * size, 0, 0, ratio * size, ship.x * ratio, ship.y * ratio);
  drawShip(ctx, { x: 0, y: 0, angle: Math.atan2(ahead.y - ship.y, ahead.x - ship.x), stretch: 1, flame: still ? 0.1 : 0.22 + 0.05 * Math.sin(time * 17) });
  ctx.setTransform(ratio * unit * 1.6, 0, 0, ratio * unit * 1.6, 0.14 * width * ratio, 0.17 * height * ratio);
  drawPostcard(ctx, { x: 0, y: 0 }, still ? 0 : Math.sin(time * 1.2) * 3);
}
