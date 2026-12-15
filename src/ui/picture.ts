import { COLORS, FIELD_H, FIELD_W, MAILBOX_RADIUS, TRAIL_TICKS } from '../config.ts';
import type { Flight } from '../flight.ts';
import { drawAsteroid, drawBody, drawCloud, drawField, drawMailbox, drawShip, drawStation, drawWormhole } from '../render/shapes.ts';
import { positionAt } from '../sim/level.ts';

const SECONDS = 2.5; // length of the quick replay

/** A small postcard of the flight that was just flown, drawn as a quick replay. */
export class FlightPicture {
  readonly canvas = document.createElement('canvas');
  private run = 0;

  constructor() {
    this.canvas.width = 640;
    this.canvas.height = 360;
    this.canvas.className = 'picture';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Picture of your flight');
  }

  play(flight: Flight, atOnce: boolean): void {
    const run = ++this.run;
    const { level } = flight;
    const trail = [...flight.trail];
    const launch = flight.burns[0]?.tick ?? 0;
    const start = performance.now();
    const frame = (now: number) => {
      if (run !== this.run) return; // stopped, or a newer picture has started
      const share = atOnce ? 1 : Math.min(1, Math.max(0, now - start) / 1000 / SECONDS);
      this.draw(level, trail, Math.max(2, Math.ceil(trail.length * share)), launch);
      if (share < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  stop(): void {
    this.run += 1;
  }

  private draw(level: Flight['level'], trail: Flight['trail'], count: number, launch: number): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const scale = this.canvas.width / FIELD_W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = COLORS.space;
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
    const tick = launch + count * TRAIL_TICKS;
    for (const b of level.bodies) drawField(ctx, positionAt(b.path, tick), b.def, 0.5);
    for (const c of level.clouds) drawCloud(ctx, positionAt(c.path, tick), c.radius);
    for (const a of level.asteroids) drawAsteroid(ctx, positionAt(a.path, tick), a.radius, 0);
    level.mouths.forEach((path, i) => drawWormhole(ctx, positionAt(path, tick), i >> 1, 0, true));
    for (const b of level.bodies) drawBody(ctx, positionAt(b.path, tick), b.def);
    drawStation(ctx, positionAt(level.station, tick));
    level.mailboxes.forEach((path, i) => {
      drawMailbox(ctx, positionAt(path, tick), level.def.mailboxes[i]!.symbol, MAILBOX_RADIUS, false, count >= trail.length);
    });
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const p of trail.slice(0, count)) if (p.jump) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    ctx.stroke();
    const tip = trail[Math.min(count, trail.length) - 1];
    const before = trail[Math.min(count, trail.length) - 2];
    if (!tip || !before) return;
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.scale(1.8, 1.8);
    drawShip(ctx, { x: 0, y: 0, angle: Math.atan2(tip.y - before.y, tip.x - before.x), stretch: 1, flame: 0 });
    ctx.restore();
  }
}
