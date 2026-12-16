import { COACH_SECONDS, COLORS, DRAG_PER_FUEL, FINALE_ZOOM, FRAGILE_SPEED, MAILBOX_RADIUS, PREDICT_LONGER, PREDICT_SECONDS, PREDICT_SECONDS_CH1, TICKS_PER_SECOND } from '../config.ts';
import type { Flight, TrailPoint } from '../flight.ts';
import { burnCost } from '../sim/burn.ts';
import { positionAt, type Level } from '../sim/level.ts';
import { secondsLeft, speedAgainst } from '../sim/step.ts';
import { predict, type Prediction } from '../sim/predict.ts';
import type { SimState, Vec } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import {
  circle,
  drawAsteroid,
  drawBody,
  drawCan,
  drawCloud,
  drawField,
  drawLabel,
  drawMailbox,
  drawPackage,
  drawPostcard,
  drawShip,
  drawStation,
  drawWormhole,
  FONT,
  look,
} from './shapes.ts';
import { drawTitle } from './title.ts';
import { View } from './view.ts';

export interface Frame {
  flight: Flight;
  /** 0 to 1 between the previous and the current tick. */
  blend: number;
  /** The rounded burn being aimed. */
  burn: Vec | null;
  fineAim: boolean;
  /** Direction of the first burn, shown as a hint at the dock. */
  hint: Vec | null;
  /** True during the introduction: names things and draws the whole path. */
  coaching: boolean;
  /** The drag to demonstrate, and 1 or -1 for dragging toward the burn or away from it. */
  demo: { burn: Vec; sign: number } | null;
  /** True around the last delivery. */
  finale: boolean;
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
  /** Radians. Flames, rocks and swirls turn while time runs. */
  private turn = 0;
  /** Settings of the player. */
  longer = false;
  trails = true;

  constructor(canvas: HTMLCanvasElement, effects: Effects) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.canvas = canvas;
    this.ctx = ctx;
    this.effects = effects;
  }

  resize(): void {
    this.view.resize(this.canvas);
    look.text = Math.max(1, Math.min(2, 0.72 / this.view.scale));
    this.paintBackdrop();
  }

  /** Squash and stretch after a burn. */
  burned(burn: Vec): void {
    this.kick = 0.65 + 0.55 * Math.min(1, Math.hypot(burn.x, burn.y) / 200);
  }

  setContrast(on: boolean): void {
    if (look.contrast === on) return;
    look.contrast = on;
    this.paintBackdrop();
  }

  /** The title screen. `name` is where the name of the game is, in css pixels. */
  drawTitle(name: DOMRect, time: number): void {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.drawImage(this.backdrop, 0, 0);
    drawTitle(this.ctx, this.view, name, time, this.effects.reducedMotion);
  }

  draw(frame: Frame): void {
    const { ctx, view, effects } = this;
    const { flight } = frame;
    const { level, state } = flight;
    const reduced = effects.reducedMotion;
    const moving = !flight.frozen && !flight.ended;
    if (moving && !reduced) {
      this.pulse = (this.pulse + frame.dt * 0.22) % 1;
      this.turn += frame.dt * 0.15;
    }

    // Lean in a little for the last delivery, then back.
    const zoom = frame.finale && !reduced ? FINALE_ZOOM : 1;
    if (zoom > 1) view.focus = { x: state.x, y: state.y };
    view.zoom += (zoom - view.zoom) * (1 - Math.exp(-6 * frame.dt));
    if (Math.abs(view.zoom - 1) < 0.0005) view.zoom = 1;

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
    for (const cloud of level.clouds) drawCloud(ctx, blended(cloud.path), cloud.radius);
    for (let i = 0; i < level.mouths.length; i += 2) this.drawTunnel(blended(level.mouths[i]!), blended(level.mouths[i + 1]!));

    if (this.trails) {
      flight.attempts.forEach((trail, i) => {
        this.drawOldTrail(trail, (look.contrast ? 2 : 1) * (0.12 + 0.06 * (i + 3 - flight.attempts.length)));
      });
    }

    const seconds = frame.coaching ? COACH_SECONDS : (level.def.chapter === 1 ? PREDICT_SECONDS_CH1 : PREDICT_SECONDS) * (this.longer ? PREDICT_LONGER : 1);
    const prediction = flight.ended ? null : predict(level, state, seconds * TICKS_PER_SECOND, frame.burn);
    if (prediction) this.drawGhosts(level, prediction, state.tick);

    const dock = blended(level.station);
    drawStation(ctx, dock);
    // How long the ship has waited, so a good moment can be found again.
    if (state.status === 'docked' && state.tick > 0) {
      drawLabel(ctx, `${(state.tick / TICKS_PER_SECOND).toFixed(1)} s`, dock.x, dock.y + 58, 17, COLORS.cream);
    }
    level.mailboxes.forEach((path, i) => {
      const states = state.packages.filter((_, p) => level.mailboxOf[p] === i);
      const done = states.every((s) => s === 'delivered');
      const at = blended(path);
      const mine = level.def.packages.findIndex((_, p) => level.mailboxOf[p] === i);
      const fragile = level.def.packages[mine]?.kind === 'fragile' && !done;
      const speed = speedAgainst(path, state);
      const tooFast = fragile && states.includes('carried') ? speed >= FRAGILE_SPEED : undefined;
      drawMailbox(ctx, at, level.def.mailboxes[i]!.symbol, MAILBOX_RADIUS, states.includes('carried'), done, tooFast);
      if (fragile) {
        const text = tooFast === undefined ? `under ${FRAGILE_SPEED}` : `${Math.floor(speed)} / ${FRAGILE_SPEED}`;
        drawLabel(ctx, text, at.x, at.y + MAILBOX_RADIUS + 15, 17, tooFast ? COLORS.danger : tooFast === false ? COLORS.mint : COLORS.cream);
      }
      if (level.def.packages[mine]?.kind === 'express' && !done) this.drawClock(level, state, mine, at, MAILBOX_RADIUS + 15);
    });
    level.mouths.forEach((path, i) => drawWormhole(ctx, blended(path), i >> 1, this.turn, state.mouth !== i));
    level.cans.forEach((path, i) => {
      if (!state.cans[i]) drawCan(ctx, blended(path), level.def.cans![i]!.fuel, reduced ? 0 : Math.sin(frame.time * 2 + i) * 2);
    });
    level.packages.forEach((path, i) => {
      if (state.packages[i] !== 'waiting') return;
      const bob = reduced ? 0 : Math.sin(frame.time * 2.2 + i) * 2.5;
      const { symbol, kind } = level.def.packages[i]!;
      const at = blended(path);
      drawPackage(ctx, at, symbol, 1, bob, kind, this.amountLeft(level, state, i));
      if (kind === 'express') this.drawClock(level, state, i, at, 31);
    });
    if (!state.postcard) {
      drawPostcard(ctx, blended(level.postcard), reduced ? 0 : Math.sin(frame.time * 1.7) * 2.5);
    }
    level.asteroids.forEach((rock, i) => drawAsteroid(ctx, blended(rock.path), rock.radius, i * 2 + this.turn * (i % 2 ? 3 : -3)));
    for (const body of level.bodies) drawBody(ctx, blended(body.path), body.def, this.turn);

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
    if (frame.coaching) this.drawNames(level, state, reduced ? 0 : frame.time);
    if (frame.demo) this.drawDemo(frame.demo.burn, frame.demo.sign, ship, frame.time, reduced);
    if (frame.hint && !frame.burn) this.drawHint(frame.hint, ship, reduced ? 0 : frame.time);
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

  /** What remains of an express package's time or of an ice cream, 1 to 0. */
  private amountLeft(level: Level, state: SimState, i: number): number {
    const { kind, seconds } = level.def.packages[i]!;
    return kind === 'express' ? secondsLeft(level, state, i) / seconds! : state.ice[i]!;
  }

  private drawClock(level: Level, state: SimState, i: number, at: Vec, below: number): void {
    const left = secondsLeft(level, state, i);
    drawLabel(this.ctx, `${left.toFixed(1)} s`, at.x, at.y + below, 17, left < 3 ? COLORS.danger : COLORS.gold);
  }

  /** A faint dotted line between the two mouths of a wormhole. */
  private drawTunnel(a: Vec, b: Vec): void {
    const { ctx } = this;
    ctx.strokeStyle = COLORS.cream + '30';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 14]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** How much ice cream is left, below the rocket. */
  private drawMelt(left: number, ship: Vec, row: number): void {
    const { ctx } = this;
    const y = ship.y + 27 + row * 11;
    ctx.fillStyle = COLORS.space;
    ctx.fillRect(ship.x - 24, y, 48, 9);
    ctx.fillStyle = left < 0.35 ? COLORS.danger : '#FF8FB1';
    ctx.fillRect(ship.x - 22, y + 2, 44 * Math.max(0, left), 5);
    ctx.strokeStyle = COLORS.cream;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ship.x - 24, y, 48, 9);
  }

  /** Small parcels follow the rocket while on board. */
  private drawCarried(flight: Flight, ship: Vec): void {
    const { def } = flight.level;
    let slot = 1;
    let meters = 0;
    flight.state.packages.forEach((s, i) => {
      if (s !== 'carried') return;
      const back = 18 + slot * 12;
      const at = { x: ship.x - Math.cos(this.angle) * back, y: ship.y - Math.sin(this.angle) * back };
      const { symbol, kind } = def.packages[i]!;
      drawPackage(this.ctx, at, symbol, 0.5, 0, kind, this.amountLeft(flight.level, flight.state, i));
      if (kind === 'icecream') this.drawMelt(flight.state.ice[i]!, ship, meters++);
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
      if (trail[i]?.jump) continue;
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
    for (const p of trail) if (p.jump) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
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
    const rest = [...level.mailboxes, ...level.packages, ...level.cans, ...level.mouths, level.postcard, level.station];
    for (const path of [...rest, ...level.asteroids.map((a) => a.path), ...level.clouds.map((c) => c.path)]) orbit(path, COLORS.cream + '20');
  }

  /** Where moving bodies and mailboxes will be when the prediction ends. */
  private drawGhosts(level: Level, prediction: Prediction, tick: number): void {
    if (prediction.end.tick === tick) return;
    this.ctx.globalAlpha = 0.25;
    for (const body of level.bodies) {
      if (!body.path.still) drawBody(this.ctx, positionAt(body.path, prediction.end.tick), body.def);
    }
    for (const rock of level.asteroids) {
      if (!rock.path.still) drawAsteroid(this.ctx, positionAt(rock.path, prediction.end.tick), rock.radius, 0);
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
    const strength = aiming ? 1 : look.contrast ? 0.8 : 0.45;
    const dot = look.contrast ? 1.35 : Math.max(1, look.text * 0.8);
    ctx.fillStyle = COLORS.cream;
    prediction.dots.forEach((p, i) => {
      const along = i / prediction.dots.length;
      ctx.globalAlpha = strength * (1 - along * 0.6);
      circle(ctx, p.x, p.y, (3.6 - along * 1.4) * dot);
      ctx.fill();
    });
    ctx.globalAlpha = aiming ? 1 : 0.6;
    for (const e of prediction.events) {
      if (e.type === 'won' || e.type === 'lost' || e.type === 'wormhole') continue;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      if (e.type === 'tooFast') {
        drawLabel(ctx, 'too fast', e.x, e.y - 24, 17, COLORS.danger);
      } else if (e.type === 'crash' || e.type === 'spoiled') {
        ctx.strokeStyle = COLORS.danger;
        ctx.beginPath();
        ctx.moveTo(e.x - 9, e.y - 9);
        ctx.lineTo(e.x + 9, e.y + 9);
        ctx.moveTo(e.x + 9, e.y - 9);
        ctx.lineTo(e.x - 9, e.y + 9);
        ctx.stroke();
      } else if (e.type === 'pickup' || e.type === 'postcard' || e.type === 'can') {
        ctx.strokeStyle = e.type === 'postcard' ? COLORS.cream : COLORS.gold;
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

  /** A dashed arrow that shows where to burn, but not how hard. */
  private drawHint(burn: Vec, ship: Vec, time: number): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(Math.atan2(burn.y, burn.x));
    ctx.strokeStyle = COLORS.mint;
    ctx.fillStyle = COLORS.mint;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    ctx.moveTo(38, 0);
    ctx.lineTo(112, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(136, 0);
    ctx.lineTo(118, -11);
    ctx.lineTo(118, 11);
    ctx.fill();
    ctx.restore();
  }

  /** Names the things of the first delivery, with a ring around the next goal. */
  private drawNames(level: Level, state: SimState, time: number): void {
    const { ctx } = this;
    const name = (text: string, at: Vec, radius: number, next: boolean) => {
      drawLabel(ctx, text, at.x, at.y + radius + 22, 20, next ? COLORS.gold : COLORS.cream);
      if (!next) return;
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      circle(ctx, at.x, at.y, radius + 4 + Math.sin(time * 4) * 3);
      ctx.stroke();
    };
    if (state.status === 'docked') name('You', positionAt(level.station, state.tick), 40, false);
    level.packages.forEach((path, i) => {
      const waiting = state.packages[i] === 'waiting';
      if (waiting) name('Parcel', positionAt(path, state.tick), 30, true);
      if (state.packages[i] !== 'delivered') {
        name('Mailbox', positionAt(level.mailboxes[level.mailboxOf[i]!]!, state.tick), MAILBOX_RADIUS + 6, !waiting);
      }
    });
  }

  /** A fingertip repeats the drag in empty space while a faint arrow grows from the rocket. */
  private drawDemo(burn: Vec, sign: number, ship: Vec, time: number, still: boolean): void {
    const { ctx } = this;
    const t = still ? 1.6 : time % 3; // s: press, drag until 1.6, hold, let go at 2
    const drag = Math.max(0, Math.min(1, (t - 0.5) / 1.1));
    const pulled = drag * drag * (3 - 2 * drag);
    const released = Math.max(0, t - 2);
    const alpha = Math.min(1, t / 0.3) * Math.max(0, 1 - released / 0.5);
    if (alpha <= 0) return;
    const pull = DRAG_PER_FUEL * pulled * sign;
    const from = { x: ship.x + 130 - (sign < 0 ? -110 : 0), y: ship.y + 130 };
    const at = { x: from.x + burn.x * pull, y: from.y + burn.y * pull };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = COLORS.cream;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(at.x, at.y);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.cream;
    circle(ctx, at.x, at.y, 15 + released * 30);
    ctx.fill();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(Math.atan2(burn.y, burn.x));
    const tip = 34 + Math.hypot(burn.x, burn.y) * pulled;
    ctx.strokeStyle = ctx.fillStyle = COLORS.gold;
    ctx.lineWidth = 5;
    if (pulled > 0.2) {
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(tip - 12, 0);
      ctx.stroke();
    }
    if (pulled > 0) {
      ctx.beginPath();
      ctx.moveTo(tip, 0);
      ctx.lineTo(tip - 15, -9);
      ctx.lineTo(tip - 15, 9);
      ctx.fill();
    }
    ctx.restore();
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
    const dark = look.contrast;
    fill.addColorStop(0, dark ? '#0B0620' : COLORS.space);
    fill.addColorStop(0.55, dark ? '#0B0620' : COLORS.space);
    fill.addColorStop(1, dark ? '#05030F' : COLORS.spaceEdge);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
    if (dark) return; // no stars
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
