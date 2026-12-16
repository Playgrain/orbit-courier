import { BODIES, CAN_RADIUS, COLORS, HEAT_RING, WORMHOLE_RADIUS } from '../config.ts';
import type { BodyDef, PackageKind, SymbolName, Vec } from '../sim/types.ts';

type Ctx = CanvasRenderingContext2D;

/** Changed by settings and screen size. */
export const look = {
  contrast: false,
  /** Makes labels larger on small screens. */
  text: 1,
};

export const FONT = '"Avenir Next", "Nunito", "Segoe UI", system-ui, sans-serif';

export const SYMBOL_COLORS: Record<SymbolName, string> = {
  heart: '#FF8FB1',
  star: '#FFD98A',
  diamond: '#7CC8FF',
  leaf: '#A6E08A',
  bolt: '#D9A8FF',
};

export function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

/** Fill a package symbol of about 2 x size across. */
export function drawSymbol(ctx: Ctx, symbol: SymbolName, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (symbol === 'heart') {
    ctx.moveTo(0, 0.95);
    ctx.bezierCurveTo(-1.5, -0.1, -0.85, -1.15, 0, -0.4);
    ctx.bezierCurveTo(0.85, -1.15, 1.5, -0.1, 0, 0.95);
  } else if (symbol === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 1.1 : 0.5;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  } else if (symbol === 'diamond') {
    ctx.moveTo(0, -1.1);
    ctx.lineTo(0.8, 0);
    ctx.lineTo(0, 1.1);
    ctx.lineTo(-0.8, 0);
  } else if (symbol === 'leaf') {
    ctx.moveTo(-0.8, 0.8);
    ctx.quadraticCurveTo(-1, -0.9, 0.9, -0.9);
    ctx.quadraticCurveTo(0.9, 1, -0.8, 0.8);
  } else {
    ctx.moveTo(0.3, -1.1);
    ctx.lineTo(-0.7, 0.15);
    ctx.lineTo(-0.05, 0.15);
    ctx.lineTo(-0.3, 1.1);
    ctx.lineTo(0.7, -0.2);
    ctx.lineTo(0.05, -0.2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawField(ctx: Ctx, at: Vec, body: BodyDef, pulse: number): void {
  const { radius, field } = BODIES[body.kind];
  const strong = look.contrast;
  const fill = ctx.createRadialGradient(at.x, at.y, radius, at.x, at.y, field);
  fill.addColorStop(0, body.color + '4D');
  fill.addColorStop(0.7, body.color + '1F');
  fill.addColorStop(1, body.color + '0F');
  ctx.fillStyle = strong ? body.color + '14' : fill;
  circle(ctx, at.x, at.y, field);
  ctx.fill();

  ctx.strokeStyle = strong ? body.color : body.color + '80';
  ctx.lineWidth = strong ? 3 : 1.5;
  ctx.setLineDash(strong ? [10, 8] : [3, 9]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rings that sink toward the planet show which way the pull goes.
  for (let i = 0; i < 3; i++) {
    const t = (i + pulse) / 3;
    const r = field - (field - radius) * t;
    ctx.globalAlpha = 0.28 * Math.sin(t * Math.PI);
    ctx.strokeStyle = body.color;
    circle(ctx, at.x, at.y, r);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** `turn` slowly spins flames and swirls, in radians. */
export function drawBody(ctx: Ctx, at: Vec, body: BodyDef, turn = 0): void {
  const r = BODIES[body.kind].radius;
  if (body.kind === 'star') return drawStar(ctx, at, body.color, turn);
  if (body.kind === 'blackhole') return drawBlackHole(ctx, at, body.color, turn);
  ctx.save();
  ctx.translate(at.x, at.y);

  const ring = (from: number, to: number) => {
    ctx.strokeStyle = COLORS.cream;
    ctx.lineWidth = r * 0.12;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.42, -0.3, from, to);
    ctx.stroke();
  };
  if (body.look === 'rings') ring(Math.PI, Math.PI * 2);

  if (body.look === 'house') {
    ctx.save();
    ctx.rotate(0.45);
    ctx.fillStyle = COLORS.cream;
    ctx.fillRect(-r * 0.2, -r * 1.3, r * 0.4, r * 0.4);
    ctx.fillStyle = '#B4557F';
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 1.28);
    ctx.lineTo(0, -r * 1.6);
    ctx.lineTo(r * 0.3, -r * 1.28);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = body.color;
  circle(ctx, 0, 0, r);
  ctx.fill();

  ctx.save();
  circle(ctx, 0, 0, r);
  ctx.clip();
  if (body.look === 'stripes') {
    ctx.fillStyle = '#FFFFFF40';
    ctx.rotate(-0.25);
    ctx.fillRect(-r, -r * 0.55, r * 2, r * 0.24);
    ctx.fillRect(-r, -r * 0.05, r * 2, r * 0.34);
    ctx.fillRect(-r, r * 0.55, r * 2, r * 0.16);
    ctx.rotate(0.25);
  }
  if (body.look === 'craters') {
    ctx.fillStyle = '#2A1E5C33';
    for (const [x, y, size] of [[-0.35, -0.3, 0.26], [0.4, 0.05, 0.18], [-0.1, 0.5, 0.2], [0.35, -0.55, 0.12]]) {
      circle(ctx, x! * r, y! * r, size! * r);
      ctx.fill();
    }
  }
  // One flat shadow, the same on every planet.
  ctx.fillStyle = '#2A1E5C2E';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(-r * 0.22, -r * 0.22, r, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.restore();

  if (body.look === 'rings') ring(0, Math.PI);
  ctx.restore();
}

/** The spiked edge is the heat ring. Its points face outward and touch the real limit. */
function drawStar(ctx: Ctx, at: Vec, color: string, turn: number): void {
  const r = BODIES.star.radius;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn);
  ctx.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    const edge = i % 2 ? HEAT_RING - 12 : HEAT_RING;
    ctx.lineTo(Math.cos(a) * edge, Math.sin(a) * edge);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.danger + '38';
  ctx.fill();
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.rotate(-2 * turn);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const edge = i % 2 ? r * 0.94 : r * 1.16;
    ctx.lineTo(Math.cos(a) * edge, Math.sin(a) * edge);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF38';
  circle(ctx, 0, 0, r * 0.72);
  ctx.fill();
  ctx.restore();
}

function drawBlackHole(ctx: Ctx, at: Vec, color: string, turn: number): void {
  const r = BODIES.blackhole.radius;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn * 3);
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) {
    ctx.rotate((Math.PI * 2) / 3);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = color + ['E6', '99', '4D'][i];
      ctx.lineWidth = 7 - i * 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9 + i * 12, i * 0.35, i * 0.35 + 1.7);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#0A0618';
  circle(ctx, 0, 0, r);
  ctx.fill();
  ctx.strokeStyle = COLORS.cream;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** Puffs along the edge, so the outline matches the real radius. */
export function drawCloud(ctx: Ctx, at: Vec, radius: number): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  const puffs = Math.max(8, Math.round(radius / 9));
  ctx.beginPath();
  for (let i = 0; i < puffs; i++) {
    const a = (i * Math.PI * 2) / puffs;
    const size = radius * (i % 2 ? 0.2 : 0.16);
    const x = Math.cos(a) * (radius - size);
    const y = Math.sin(a) * (radius - size);
    ctx.moveTo(x + size, y);
    ctx.arc(x, y, size, 0, Math.PI * 2);
  }
  ctx.moveTo(radius * 0.86, 0);
  ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
  ctx.fillStyle = '#A9C6D8';
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.4;
  ctx.fill('nonzero');
  // Curls tell clouds from gravity fields without color.
  ctx.globalAlpha = alpha * 0.55;
  ctx.strokeStyle = '#E4F1F7';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [x, y] of [[-0.4, -0.25], [0.25, -0.45], [0.35, 0.2], [-0.2, 0.42]]) {
    ctx.beginPath();
    ctx.arc(x! * radius, y! * radius, Math.min(16, radius * 0.16), Math.PI * 0.9, Math.PI * 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAsteroid(ctx: Ctx, at: Vec, radius: number, turn: number): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn);
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const r = radius * [1, 0.9, 1, 0.86, 0.98, 0.92, 1, 0.88, 0.96][i]!;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = '#9C8FA8';
  ctx.fill();
  ctx.strokeStyle = '#D8CCE0';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = '#2A1E5C50';
  circle(ctx, -radius * 0.25, -radius * 0.2, radius * 0.24);
  ctx.fill();
  circle(ctx, radius * 0.35, radius * 0.3, radius * 0.16);
  ctx.fill();
  ctx.restore();
}

export function drawCan(ctx: Ctx, at: Vec, fuel: number, bob: number): void {
  ctx.save();
  ctx.translate(at.x, at.y + bob);
  ctx.strokeStyle = COLORS.gold + '70';
  ctx.lineWidth = 1.5;
  circle(ctx, 0, 0, CAN_RADIUS);
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.roundRect(-12, -11, 24, 26, 4);
  ctx.fill();
  ctx.fillRect(5, -17, 6, 7);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(-8, -15, 9, 6);
  ctx.fillStyle = COLORS.space;
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (look.text < 1.25) ctx.fillText(String(fuel), 0, 3);
  ctx.restore();
  // On a small screen the number does not fit inside.
  if (look.text >= 1.25) drawLabel(ctx, `+${fuel}`, at.x, at.y + 34, 17, COLORS.gold);
}

/** Pairs differ by color and by the number of arms. `open` is false for the mouth just used. */
export function drawWormhole(ctx: Ctx, at: Vec, pair: number, turn: number, open: boolean): void {
  const color = ['#8CF0E4', '#FFB3E6'][pair % 2]!;
  const arms = 2 + pair * 2;
  const r = WORMHOLE_RADIUS;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.globalAlpha *= open ? 1 : 0.45;
  ctx.fillStyle = '#140C33';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  circle(ctx, 0, 0, r);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(turn * 4);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let arm = 0; arm < arms; arm++) {
    ctx.rotate((Math.PI * 2) / arms);
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      ctx.lineTo(Math.cos(t * 2.6) * r * (0.12 + 0.78 * t), Math.sin(t * 2.6) * r * (0.12 + 0.78 * t));
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStation(ctx: Ctx, at: Vec): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.strokeStyle = COLORS.cream;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  circle(ctx, 0, 0, 26);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(-20, 30, 40, 13);
  ctx.fillStyle = COLORS.space;
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POST', 0, 37);
  ctx.restore();
}

/** `left` is what remains of the time or the ice cream, from 1 to 0. */
export function drawPackage(ctx: Ctx, at: Vec, symbol: SymbolName, scale: number, bob: number, kind?: PackageKind, left = 1): void {
  ctx.save();
  ctx.translate(at.x, at.y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.roundRect(-16, -13, 32, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#D99A1F';
  ctx.fillRect(-16, -13 + 4, 32, 2.5);
  circle(ctx, 0, 1.5, 9.5);
  ctx.fillStyle = COLORS.space;
  ctx.fill();
  drawSymbol(ctx, symbol, 0, 1.5, 5.5, SYMBOL_COLORS[symbol]);
  if (kind) {
    ctx.translate(17, -15);
    drawKind(ctx, kind, left);
  }
  ctx.restore();
}

/** A round badge: a glass, a clock or an ice cream. */
export function drawKind(ctx: Ctx, kind: PackageKind, left: number): void {
  ctx.fillStyle = COLORS.cream;
  circle(ctx, 0, 0, 11.5);
  ctx.fill();
  ctx.fillStyle = COLORS.space;
  ctx.strokeStyle = COLORS.space;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kind === 'fragile') {
    ctx.moveTo(-5, -7);
    ctx.lineTo(5, -7);
    ctx.quadraticCurveTo(5, 1, 0, 1);
    ctx.quadraticCurveTo(-5, 1, -5, -7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 7);
    ctx.moveTo(-4, 7);
    ctx.lineTo(4, 7);
    ctx.stroke();
  } else if (kind === 'express') {
    // The dark slice of the clock is the time that is left.
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left));
    ctx.fill();
    circle(ctx, 0, 0, 8);
    ctx.stroke();
  } else {
    ctx.moveTo(-4.5, 0);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(0, 8);
    ctx.fill();
    ctx.fillStyle = '#FF8FB1';
    ctx.beginPath();
    ctx.arc(0, -1, 5 * Math.sqrt(Math.max(0.05, left)), Math.PI, 0);
    ctx.fill();
  }
}

/** Text that stays readable on any background. */
export function drawLabel(ctx: Ctx, text: string, x: number, y: number, size: number, color: string): void {
  // Grow downward, away from the thing above.
  y += (size * (look.text - 1)) / 2;
  ctx.font = `800 ${size * look.text}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.space;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** A tilted card with a little landscape, so it never looks like a package. */
export function drawPostcard(ctx: Ctx, at: Vec, bob: number): void {
  ctx.save();
  ctx.translate(at.x, at.y + bob);
  ctx.rotate(-0.2);
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(-19, -14, 38, 28);
  ctx.fillStyle = '#7CC8FF';
  ctx.fillRect(-16, -11, 32, 22);
  ctx.fillStyle = COLORS.gold;
  circle(ctx, 8, -5, 3.5);
  ctx.fill();
  ctx.fillStyle = '#3E8E6A';
  ctx.beginPath();
  ctx.moveTo(-16, 11);
  ctx.lineTo(-6, -5);
  ctx.lineTo(2, 6);
  ctx.lineTo(7, 1);
  ctx.lineTo(16, 11);
  ctx.fill();
  ctx.restore();
}

/**
 * `ready` means the matching package is on board. `tooFast` is set while a
 * fragile package is, and tells whether the ship must slow down first.
 */
export function drawMailbox(ctx: Ctx, at: Vec, symbol: SymbolName, radius: number, ready: boolean, done: boolean, tooFast?: boolean): void {
  const color = done || tooFast === false ? COLORS.mint : tooFast ? COLORS.danger : SYMBOL_COLORS[symbol];
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.fillStyle = color + (ready ? '3D' : '1A');
  ctx.strokeStyle = color;
  ctx.lineWidth = ready ? 3.5 : 2;
  circle(ctx, 0, 0, radius);
  ctx.fill();
  if (tooFast) ctx.setLineDash([8, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Post, box with a round top, and a flag that goes up when mail is on its way.
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(-2, 8, 4, 13);
  ctx.beginPath();
  ctx.roundRect(-13, -12, 26, 21, [10, 10, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = done ? COLORS.mint : COLORS.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 2);
  if (ready || done) {
    ctx.lineTo(14, -14);
    ctx.lineTo(20, -14);
  } else {
    ctx.lineTo(22, 2);
  }
  ctx.stroke();
  drawSymbol(ctx, symbol, 0, -1.5, 6, COLORS.space);
  ctx.restore();
}

export interface ShipPose extends Vec {
  angle: number;
  /** Above 1 stretches along the flight direction, below 1 squashes. */
  stretch: number;
  flame: number;
}

export function drawShip(ctx: Ctx, pose: ShipPose): void {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle);
  ctx.scale(pose.stretch, 1 / pose.stretch);
  if (pose.flame > 0.02) {
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.quadraticCurveTo(-14 - 60 * pose.flame, 0, -11, 5);
    ctx.fill();
  }
  // Fins
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(-3, -8);
  ctx.lineTo(-14, -13);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-14, 13);
  ctx.lineTo(-3, 8);
  ctx.fill();
  // Round body
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.bezierCurveTo(11, -11, -4, -12, -12, -6);
  ctx.lineTo(-12, 6);
  ctx.bezierCurveTo(-4, 12, 11, 11, 17, 0);
  ctx.fill();
  // Envelope mark
  ctx.strokeStyle = COLORS.space;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-7, -4, 11, 8);
  ctx.beginPath();
  ctx.moveTo(4, -4);
  ctx.lineTo(-1.5, 0);
  ctx.lineTo(4, 4);
  ctx.stroke();
  ctx.restore();
}

export function drawEnvelope(ctx: Ctx, x: number, y: number, angle: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(-8, -5.5, 16, 11);
  ctx.strokeStyle = COLORS.space;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-8, -5.5);
  ctx.lineTo(0, 1.5);
  ctx.lineTo(8, -5.5);
  ctx.stroke();
  ctx.restore();
}
