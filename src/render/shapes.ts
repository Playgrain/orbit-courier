import { BODIES, COLORS } from '../config.ts';
import type { BodyDef, SymbolName, Vec } from '../sim/types.ts';

type Ctx = CanvasRenderingContext2D;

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
  const fill = ctx.createRadialGradient(at.x, at.y, radius, at.x, at.y, field);
  fill.addColorStop(0, body.color + '4D');
  fill.addColorStop(0.7, body.color + '1F');
  fill.addColorStop(1, body.color + '0F');
  ctx.fillStyle = fill;
  circle(ctx, at.x, at.y, field);
  ctx.fill();

  ctx.strokeStyle = body.color + '80';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 9]);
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

export function drawBody(ctx: Ctx, at: Vec, body: BodyDef): void {
  const r = BODIES[body.kind].radius;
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

export function drawPackage(ctx: Ctx, at: Vec, symbol: SymbolName, scale: number, bob: number): void {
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
  ctx.restore();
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

/** `ready` means the matching package is on board. */
export function drawMailbox(ctx: Ctx, at: Vec, symbol: SymbolName, radius: number, ready: boolean, done: boolean): void {
  const color = done ? COLORS.mint : SYMBOL_COLORS[symbol];
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.fillStyle = color + (ready ? '3D' : '1A');
  ctx.strokeStyle = color;
  ctx.lineWidth = ready ? 3.5 : 2;
  circle(ctx, 0, 0, radius);
  ctx.fill();
  ctx.stroke();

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
