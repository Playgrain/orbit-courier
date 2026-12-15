import { COLORS } from '../config.ts';
import type { Vec } from '../sim/types.ts';
import { circle, drawEnvelope, FONT } from './shapes.ts';

interface Particle {
  kind: 'puff' | 'envelope' | 'spark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  age: number;
  life: number;
  color: string;
}

interface Stamp extends Vec {
  text: string;
  age: number;
}

const LABEL_LIFE = 1.6; // s

/** Short-lived decoration. Nothing here can influence the simulation. */
export class Effects {
  reducedMotion = false;
  private particles: Particle[] = [];
  private stamps: Stamp[] = [];
  private labels: Stamp[] = [];
  private shakeLeft = 0;

  clear(): void {
    this.particles = [];
    this.stamps = [];
    this.labels = [];
    this.shakeLeft = 0;
  }

  /** Exhaust flies opposite to the burn. */
  burn(at: Vec, burn: Vec): void {
    const power = Math.hypot(burn.x, burn.y);
    const back = Math.atan2(-burn.y, -burn.x);
    const count = 10 + Math.round(power / 5);
    for (let i = 0; i < count; i++) {
      const angle = back + (Math.random() - 0.5) * 0.9;
      const speed = (0.3 + Math.random()) * (45 + power * 1.1);
      this.add('puff', at, angle, speed, 4 + Math.random() * 5 + power / 40, 0.45 + Math.random() * 0.4, i % 3 ? COLORS.cream : COLORS.gold);
    }
    this.shakeLeft = Math.max(this.shakeLeft, 0.08 + (power / 200) * 0.3);
  }

  pickup(at: Vec): void {
    for (let i = 0; i < 12; i++) this.add('spark', at, (i / 12) * Math.PI * 2, 110, 3.5, 0.45, COLORS.gold);
  }

  delivery(at: Vec, text: string): void {
    this.stamps.push({ x: at.x, y: at.y - 58, text, age: 0 });
    for (let i = 0; i < 16; i++) this.add('spark', at, (i / 16) * Math.PI * 2, 150, 4, 0.55, COLORS.mint);
    this.shakeLeft = Math.max(this.shakeLeft, 0.12);
  }

  /** "+42" after a slingshot. */
  speedChange(at: Vec, delta: number): void {
    const text = `${delta > 0 ? '+' : '\u2212'}${Math.round(Math.abs(delta))}`;
    this.labels.push({ x: at.x, y: at.y - 26, text, age: 0 });
  }

  /** A swirl at both ends of a wormhole. */
  wormhole(from: Vec, to: Vec): void {
    for (const at of [from, to]) {
      for (let i = 0; i < 14; i++) this.add('spark', at, (i / 14) * Math.PI * 2, 130, 4, 0.5, '#8CF0E4');
    }
  }

  note(at: Vec, text: string): void {
    this.labels.push({ x: at.x, y: at.y - 40, text, age: 0 });
  }

  crash(at: Vec, velocity: Vec): void {
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const p = this.add('envelope', at, angle, 25 + Math.random() * 75, 0.8 + Math.random() * 0.6, 3 + Math.random() * 1.5, COLORS.cream);
      p.vx -= velocity.x * 0.15;
      p.vy -= velocity.y * 0.15;
    }
    for (let i = 0; i < 10; i++) {
      this.add('puff', at, Math.random() * Math.PI * 2, 60 + Math.random() * 60, 9, 0.5, COLORS.cream);
    }
    this.shakeLeft = Math.max(this.shakeLeft, 0.25);
  }

  update(dt: number): void {
    this.shakeLeft = Math.max(0, this.shakeLeft - dt);
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      const drag = Math.exp(-(p.kind === 'envelope' ? 0.7 : 3) * dt);
      p.vx *= drag;
      p.vy *= drag;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const s of this.stamps) s.age += dt;
    this.stamps = this.stamps.filter((s) => s.age < 1.8);
    for (const l of this.labels) l.age += dt;
    this.labels = this.labels.filter((l) => l.age < LABEL_LIFE);
  }

  shake(): Vec {
    if (this.reducedMotion || this.shakeLeft <= 0) return { x: 0, y: 0 };
    const size = this.shakeLeft * 26;
    return { x: (Math.random() - 0.5) * size, y: (Math.random() - 0.5) * size };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const left = 1 - p.age / p.life;
      ctx.globalAlpha = p.kind === 'envelope' ? Math.min(1, left * 3) : left * 0.85;
      if (p.kind === 'envelope') {
        drawEnvelope(ctx, p.x, p.y, p.angle, p.size);
      } else {
        ctx.fillStyle = p.color;
        circle(ctx, p.x, p.y, p.kind === 'puff' ? p.size * (1.6 - left * 0.6) : p.size * left);
        ctx.fill();
      }
    }
    for (const s of this.stamps) {
      // Lands large, then settles, like a rubber stamp.
      const land = this.reducedMotion ? 1 : Math.min(1, s.age / 0.12);
      ctx.save();
      ctx.globalAlpha = Math.min(1, land + 0.2) * Math.min(1, (1.8 - s.age) * 3);
      ctx.translate(s.x, s.y);
      ctx.rotate(-0.12);
      ctx.scale(2.2 - 1.2 * land, 2.2 - 1.2 * land);
      ctx.font = `800 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const width = ctx.measureText(s.text).width + 22;
      ctx.strokeStyle = COLORS.mint;
      ctx.fillStyle = COLORS.mint;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-width / 2, -15, width, 30);
      ctx.fillText(s.text, 0, 1);
      ctx.restore();
    }
    for (const l of this.labels) {
      const rise = this.reducedMotion ? 0 : l.age * 22;
      ctx.globalAlpha = Math.min(1, (LABEL_LIFE - l.age) * 2.5);
      ctx.font = `800 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = COLORS.space;
      ctx.strokeText(l.text, l.x, l.y - rise);
      ctx.fillStyle = l.text.startsWith('+') ? COLORS.mint : COLORS.cream;
      ctx.fillText(l.text, l.x, l.y - rise);
    }
    ctx.globalAlpha = 1;
  }

  private add(kind: Particle['kind'], at: Vec, angle: number, speed: number, size: number, life: number, color: string): Particle {
    const p: Particle = {
      kind,
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle: Math.random() * 6,
      spin: (Math.random() - 0.5) * 5,
      size,
      age: 0,
      life,
      color,
    };
    this.particles.push(p);
    return p;
  }
}
