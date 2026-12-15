import { COLORS, MAILBOX_RADIUS, PREDICT_SECONDS, PREDICT_SECONDS_CH1, TICKS_PER_SECOND } from '../config.ts';
import type { Flight, TrailPoint } from '../flight.ts';
import { burnCost } from '../sim/burn.ts';
import { positionAt, type Level } from '../sim/level.ts';
import { predict, type Prediction } from '../sim/predict.ts';
import type { Vec } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { circle, drawBody, drawField, drawMailbox, drawPackage, drawPostcard, drawShip, drawStation, FONT } from './shapes.ts';
import { View } from './view.ts';

export interface Frame {
  flight: Flight;
  /** 0 to 1 between the previous and the current tick. */
  blend: number;
  /** The rounded burn being aimed. */
  burn: Vec | null;
  fineAim: boolean;
  /** Seconds since the last frame, and since the page opened. */
  dt: number;
  time: number;
}

const TRAIL_SLOW = 40; // u/s drawn at the thinnest
const TRAIL_FAST = 320; // u/s drawn at the thickest

export class Renderer {
  readonly view = new View();
  private readonly ctx: CanvasRenderingContext2D;
  private readonly backdrop = document.createElement('canvas');
  private readonly canvas: HTMLCanvasElement;
  private readonly effects: Effects;
  private angle = 0;
  private kick = 0;
  private pulse = 0;
  private shipWasVisible = false;

  constructor(canvas: HTMLCanvasElement, effects: Effects) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.canvas = canvas;
    this.ctx = ctx;
    this.effects = effects;
  }

  resize(): void {
    this.view.resize(this.canvas);
    this.paintBackdrop();
  }

  /** Squash and stretch after a burn. */
  burned(burn: Vec): void {
    this.kick = 0.65 + 0.55 * Math.min(1, Math.hypot(burn.x, burn.y) / 200);
  }

  draw(frame: Frame): void {
    const { ctx, view, effects } = this;
    const { flight } = frame;
    const { level, state } = flight;
    const reduced = effects.reducedMotion;
    const moving = !flight.frozen && !flight.ended;
    if (moving && !reduced) this.pulse = (this.pulse + frame.dt * 0.22) % 1;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.backdrop, 0, 0);
    view.apply(ctx, effects.shake());

    const now = flight.frozen ? state.tick : state.tick - 1 + frame.blend;
    const blended = (path: Level['station']): Vec => {
      const tick = Math.max(0, Math.floor(now));
      const a = positionAt(path, tick);
      const b = positionAt(path, tick + 1);
      const t = Math.max(0, now - tick);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    };

    this.drawOrbits(level, blended);
    for (const body of level.bodies) drawField(ctx, blended(body.path), body.def, reduced ? 0.5 : this.pulse);

    flight.attempts.forEach((trail, i) => {
      this.drawOldTrail(trail, 0.12 + 0.06 * (i + 3 - flight.attempts.length));
    });

    const seconds = level.def.chapter === 1 ? PREDICT_SECONDS_CH1 : PREDICT_SECONDS;
    const prediction = flight.ended ? null : predict(level, state, seconds * TICKS_PER_SECOND, frame.burn);
    if (prediction) this.drawGhosts(level, prediction, state.tick);

    drawStation(ctx, blended(level.station));
    level.mailboxes.forEach((path, i) => {
      const states = state.packages.filter((_, p) => level.mailboxOf[p] === i);
      const done = states.every((s) => s === 'delivered');
      drawMailbox(ctx, blended(path), level.def.mailboxes[i]!.symbol, MAILBOX_RADIUS, states.includes('carried'), done);
    });
    level.packages.forEach((path, i) => {
      if (state.packages[i] !== 'waiting') return;
      const bob = reduced ? 0 : Math.sin(frame.time * 2.2 + i) * 2.5;
      drawPackage(ctx, blended(path), level.def.packages[i]!.symbol, 1, bob);
    });
    if (!state.postcard) {
      drawPostcard(ctx, blended(level.postcard), reduced ? 0 : Math.sin(frame.time * 1.7) * 2.5);
    }
    for (const body of level.bodies) drawBody(ctx, blended(body.path), body.def);

    const ship = flight.frozen
      ? { x: state.x, y: state.y }
      : {
          x: flight.previous.x + (state.x - flight.previous.x) * frame.blend,
          y: flight.previous.y + (state.y - flight.previous.y) * frame.blend,
        };
    this.drawTrail(flight.trail, ship);
    if (prediction) this.drawPath(prediction, frame.burn !== null);

    if (state.status !== 'crashed') {
      this.drawRocket(frame, ship);
      this.drawCarried(flight, ship);
      if (state.status === 'flying') this.drawOffscreenMarker(ship);
      this.shipWasVisible = true;
    } else {
      this.shipWasVisible = false;
    }
    if (frame.burn) this.drawAim(frame.burn, ship, frame.fineAim);
    effects.draw(ctx);
  }

  private drawRocket(frame: Frame, ship: Vec): void {
    const { flight, burn, dt } = frame;
    const { state } = flight;
    let target = this.angle;
    if (state.status === 'docked') target = burn ? Math.atan2(burn.y, burn.x) : -0.5;
    else {
      target = Math.atan2(state.vy, state.vx);
      if (burn) {
        // Lean part of the way toward the burn, up to half a right angle.
        const off = wrap(Math.atan2(burn.y, burn.x) - target);
        target += Math.max(-0.8, Math.min(0.8, off * 0.5));
      }
    }
    const follow = this.shipWasVisible ? 1 - Math.exp(-22 * dt) : 1;
    this.angle += wrap(target - this.angle) * follow;
    this.kick = Math.max(0, this.kick - dt * 2);
    const bounce = this.effects.reducedMotion ? 0 : Math.sin(this.kick * 9) * this.kick * 0.5;
    drawShip(this.ctx, { ...ship, angle: this.angle, stretch: 1 + bounce, flame: this.kick });
  }

  /** Small parcels follow the rocket while on board. */
  private drawCarried(flight: Flight, ship: Vec): void {
    const { def } = flight.level;
    let slot = 1;
    flight.state.packages.forEach((s, i) => {
      if (s !== 'carried') return;
      const back = 18 + slot * 12;
      const at = { x: ship.x - Math.cos(this.angle) * back, y: ship.y - Math.sin(this.angle) * back };
      drawPackage(this.ctx, at, def.packages[i]!.symbol, 0.5, 0);
      slot += 1;
    });
  }

  private drawTrail(trail: TrailPoint[], ship: Vec): void {
    const { ctx } = this;
    if (trail.length === 0) return;
    ctx.lineCap = 'round';
    for (let i = 1; i <= trail.length; i++) {
      const a = trail[i - 1]!;
      const b = trail[i] ?? ship;
      // Fades to a solid color, because see-through pieces would show their overlaps.
      const fresh = Math.max(0, 1 - (trail.length - i) / 260);
      ctx.strokeStyle = `rgb(${142 + 113 * fresh} ${132 + 111 * fresh} ${168 + 52 * fresh})`;
      ctx.lineWidth = 1.5 + 10 * speedShare(a.speed);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  private drawOldTrail(trail: TrailPoint[], alpha: number): void {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = COLORS.cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const p of trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Thin circles show where moving things will go. */
  private drawOrbits(level: Level, where: (path: Level['station']) => Vec): void {
    const { ctx } = this;
    ctx.lineWidth = 1.5;
    const orbit = (path: Level['station'], color: string) => {
      if (path.still) return;
      const center = where(path.parent);
      ctx.strokeStyle = color;
      circle(ctx, center.x, center.y, path.radius);
      ctx.stroke();
    };
    for (const body of level.bodies) orbit(body.path, body.def.color + '55');
    for (const path of [...level.mailboxes, ...level.packages, level.postcard, level.station]) orbit(path, COLORS.cream + '20');
  }

  /** Where moving bodies and mailboxes will be when the prediction ends. */
  private drawGhosts(level: Level, prediction: Prediction, tick: number): void {
    if (prediction.end.tick === tick) return;
    this.ctx.globalAlpha = 0.25;
    for (const body of level.bodies) {
      if (!body.path.still) drawBody(this.ctx, positionAt(body.path, prediction.end.tick), body.def);
    }
    level.mailboxes.forEach((path, i) => {
      if (path.still) return;
      drawMailbox(this.ctx, positionAt(path, prediction.end.tick), level.def.mailboxes[i]!.symbol, MAILBOX_RADIUS, false, false);
    });
    level.packages.forEach((path, i) => {
      if (path.still || prediction.end.packages[i] !== 'waiting') return;
      drawPackage(this.ctx, positionAt(path, prediction.end.tick), level.def.packages[i]!.symbol, 1, 0);
    });
    this.ctx.globalAlpha = 1;
  }

  private drawPath(prediction: Prediction, aiming: boolean): void {
    const { ctx } = this;
    const strength = aiming ? 1 : 0.45;
    ctx.fillStyle = COLORS.cream;
    prediction.dots.forEach((p, i) => {
      const along = i / prediction.dots.length;
      ctx.globalAlpha = strength * (1 - along * 0.6);
      circle(ctx, p.x, p.y, 3.6 - along * 1.4);
      ctx.fill();
    });
    ctx.globalAlpha = aiming ? 1 : 0.6;
    for (const e of prediction.events) {
      if (e.type === 'won' || e.type === 'lost') continue;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      if (e.type === 'crash') {
        ctx.strokeStyle = COLORS.danger;
        ctx.beginPath();
        ctx.moveTo(e.x - 9, e.y - 9);
        ctx.lineTo(e.x + 9, e.y + 9);
        ctx.moveTo(e.x + 9, e.y - 9);
        ctx.lineTo(e.x - 9, e.y + 9);
        ctx.stroke();
      } else if (e.type === 'pickup' || e.type === 'postcard') {
        ctx.strokeStyle = e.type === 'pickup' ? COLORS.gold : COLORS.cream;
        circle(ctx, e.x, e.y, 8);
        ctx.stroke();
      } else {
        ctx.strokeStyle = COLORS.mint;
        ctx.beginPath();
        ctx.moveTo(e.x - 9, e.y);
        ctx.lineTo(e.x - 2, e.y + 8);
        ctx.lineTo(e.x + 11, e.y - 9);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawAim(burn: Vec, ship: Vec, fine: boolean): void {
    const { ctx } = this;
    const length = Math.hypot(burn.x, burn.y);
    const ux = burn.x / length;
    const uy = burn.y / length;
    const tip = { x: ship.x + burn.x, y: ship.y + burn.y };
    const head = Math.min(16, length * 0.5);
    ctx.strokeStyle = COLORS.gold;
    ctx.fillStyle = COLORS.gold;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const start = 21; // leaves the rocket visible
    if (length - head > start) {
      ctx.beginPath();
      ctx.moveTo(ship.x + ux * start, ship.y + uy * start);
      ctx.lineTo(tip.x - ux * head, tip.y - uy * head);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x - ux * head - uy * head * 0.6, tip.y - uy * head + ux * head * 0.6);
    ctx.lineTo(tip.x - ux * head + uy * head * 0.6, tip.y - uy * head - ux * head * 0.6);
    ctx.fill();

    const size = (fine ? 30 : 20) * Math.max(1, 0.75 / this.view.scale);
    const degrees = (Math.round((Math.atan2(-burn.y, burn.x) * 1800) / Math.PI) / 10 + 360) % 360;
    const text = fine ? `${burnCost(burn).toFixed(1)}  ${degrees.toFixed(1)}°` : String(Math.round(burnCost(burn)));
    ctx.font = `800 ${size}px ${FONT}`;
    // Behind the rocket, where it never covers the path ahead.
    ctx.textAlign = Math.abs(ux) < 0.4 ? 'center' : ux > 0 ? 'right' : 'left';
    ctx.textBaseline = 'middle';
    const x = ship.x - ux * 42;
    const y = ship.y - uy * (48 + size * 0.5);
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COLORS.space;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  /** Points at the ship while it is outside the visible screen. */
  private drawOffscreenMarker(ship: Vec): void {
    const { ctx, view } = this;
    const margin = 26;
    const left = -view.left / view.scale + margin;
    const right = (view.width - view.left) / view.scale - margin;
    const top = -view.top / view.scale + margin;
    const bottom = (view.height - view.top) / view.scale - margin;
    if (ship.x > left - margin && ship.x < right + margin && ship.y > top - margin && ship.y < bottom + margin) return;
    const x = Math.max(left, Math.min(right, ship.x));
    const y = Math.max(top, Math.min(bottom, ship.y));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(ship.y - y, ship.x - x));
    ctx.fillStyle = COLORS.danger;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -13);
    ctx.lineTo(-10, 13);
    ctx.fill();
    ctx.restore();
  }

  private paintBackdrop(): void {
    const { width, height } = this.canvas;
    const { backdrop, view } = this;
    backdrop.width = width;
    backdrop.height = height;
    const ctx = backdrop.getContext('2d')!;
    const fill = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.hypot(width, height) / 2);
    fill.addColorStop(0, COLORS.space);
    fill.addColorStop(0.55, COLORS.space);
    fill.addColorStop(1, COLORS.spaceEdge);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
    // Faint and tiny, so they never look like path dots.
    ctx.fillStyle = '#B9A8F0';
    const count = Math.round((view.width * view.height) / 9000);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < count; i++) {
      ctx.globalAlpha = 0.1 + random() * 0.22;
      circle(ctx, random() * width, random() * height, (0.5 + random() * 0.6) * view.ratio);
      ctx.fill();
    }
  }
}

function speedShare(speed: number): number {
  return Math.max(0, Math.min(1, (speed - TRAIL_SLOW) / (TRAIL_FAST - TRAIL_SLOW)));
}

function wrap(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
