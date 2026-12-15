import { describe, expect, it } from 'vitest';
import { BODIES } from '../src/config.ts';
import { gravityAt, pullAt } from '../src/sim/gravity.ts';
import { positionAt, velocityAt } from '../src/sim/level.ts';
import { applyBurn, entryTime, initialState, step } from '../src/sim/step.ts';
import { cos, sin } from '../src/sim/trig.ts';
import { planet, testLevel } from './helpers.ts';

const speedOf = (s: { vx: number; vy: number }) => Math.hypot(s.vx, s.vy);

describe('trig', () => {
  it('matches the true sine and cosine', () => {
    for (let x = -50; x <= 50; x += 0.013) {
      expect(Math.abs(sin(x) - Math.sin(x))).toBeLessThan(1e-12);
      expect(Math.abs(cos(x) - Math.cos(x))).toBeLessThan(1e-12);
    }
  });
});

describe('gravity', () => {
  const { strength, field } = BODIES.planet;

  it('is at full value up to 70% of the field and fades to zero at the edge', () => {
    expect(pullAt(100, strength, field)).toBe(strength / 10000);
    expect(pullAt(field * 0.7, strength, field)).toBeCloseTo(strength / (field * 0.7) ** 2, 9);
    expect(pullAt(field - 0.01, strength, field)).toBeLessThan(0.001);
    expect(pullAt(field, strength, field)).toBe(0);
    let last = Infinity;
    for (let d = 50; d <= field; d += 0.5) {
      const pull = pullAt(d, strength, field);
      expect(pull).toBeLessThan(last);
      last = pull;
    }
  });

  it('adds up where fields overlap and cancels halfway between equal planets', () => {
    const two = testLevel({ bodies: [planet({ x: 700, y: 450 }), planet({ x: 900, y: 450 })] });
    expect(gravityAt(two, 800, 450, 0).x).toBeCloseTo(0, 9);
    const one = testLevel({ bodies: [planet({ x: 700, y: 450 })] });
    expect(gravityAt(two, 800, 550, 0).y).toBeCloseTo(2 * gravityAt(one, 800, 550, 0).y, 9);
  });

  it('keeps a circular orbit circular for 10 turns', () => {
    const level = testLevel({ station: { x: 800, y: 350 }, bodies: [planet({ x: 800, y: 450 })] });
    const s = initialState(level);
    applyBurn(level, s, { x: 1, y: 0 });
    s.vx = Math.sqrt(strength / 100);
    s.vy = 0;
    const ticks = Math.ceil((10 * 2 * Math.PI * 100 * 120) / s.vx);
    for (let i = 0; i < ticks; i++) {
      step(level, s);
      expect(Math.abs(Math.hypot(s.x - 800, s.y - 450) - 100)).toBeLessThan(0.5);
    }
    expect(s.status).toBe('flying');
  });

  it('keeps the speed of a ship that passes a still planet', () => {
    const level = testLevel({ station: { x: 400, y: 330 }, bodies: [planet({ x: 800, y: 450 })] });
    const s = initialState(level);
    applyBurn(level, s, { x: 150, y: 0 });
    let fastest = 0;
    let entered = false;
    for (let i = 0; i < 1500; i++) {
      step(level, s);
      fastest = Math.max(fastest, speedOf(s));
      const d = Math.hypot(s.x - 800, s.y - 450);
      if (d < 270) entered = true;
      else if (entered) break;
    }
    expect(s.status).toBe('flying');
    expect(fastest).toBeGreaterThan(190);
    expect(Math.abs(s.vy)).toBeGreaterThan(50);
    expect(Math.abs(speedOf(s) - 150)).toBeLessThan(0.2);
  });

  it('gives speed for a pass behind a moving planet and takes it in front', () => {
    // A huge circle, so the planet moves almost straight up at about 52 u/s.
    const moving = planet({ orbit: { center: { x: -9200, y: 450 }, radius: 10000, period: -1200, phase: 0 } });
    const pass = (startY: number) => {
      const level = testLevel({ station: { x: 400, y: startY }, bodies: [moving] });
      const s = initialState(level);
      applyBurn(level, s, { x: 150, y: 0 });
      let entered = false;
      for (let i = 0; i < 2000 && s.status === 'flying'; i++) {
        step(level, s);
        const p = positionAt(level.bodies[0]!.path, s.tick);
        const inside = Math.hypot(s.x - p.x, s.y - p.y) < 270;
        if (inside) entered = true;
        else if (entered) break;
      }
      expect(entered && s.status).toBe('flying');
      return speedOf(s) - 150;
    };
    expect(pass(450)).toBeGreaterThan(20);
    expect(pass(170)).toBeLessThan(-10);
  });
});

describe('moving bodies', () => {
  it('calculates positions from the tick alone, repeating exactly every turn', () => {
    const level = testLevel({
      bodies: [planet({ orbit: { center: { x: 800, y: 450 }, radius: 200, period: 10, phase: 30 } })],
    });
    const path = level.bodies[0]!.path;
    expect(positionAt(path, 77)).toEqual(positionAt(path, 77 + 1200 * 50));
    const a = positionAt(path, 99);
    const b = positionAt(path, 101);
    const v = velocityAt(path, 100);
    expect((b.x - a.x) * 60).toBeCloseTo(v.x, 2);
    expect((b.y - a.y) * 60).toBeCloseTo(v.y, 2);
  });

  it('moves a docked ship with its station, and launches with its speed', () => {
    const level = testLevel({ station: { orbit: { center: { x: 800, y: 450 }, radius: 200, period: 20, phase: 0 } } });
    const s = initialState(level);
    for (let i = 0; i < 300; i++) step(level, s);
    expect({ x: s.x, y: s.y }).toEqual(positionAt(level.station, 300));
    expect(s.status).toBe('docked');
    applyBurn(level, s, { x: 10, y: 0 });
    expect(s.vx).toBeCloseTo(velocityAt(level.station, 300).x + 10, 9);
  });
});

describe('fast collisions', () => {
  it('finds the first contact anywhere along a step', () => {
    const still = { x: 0, y: 0 };
    expect(entryTime({ x: -100, y: 0 }, { x: 100, y: 0 }, still, still, 10)).toBeCloseTo(0.45, 9);
    expect(entryTime({ x: -100, y: 11 }, { x: 100, y: 11 }, still, still, 10)).toBe(Infinity);
    expect(entryTime({ x: -100, y: 0 }, { x: -100, y: 0 }, { x: 100, y: 0 }, { x: -300, y: 0 }, 10)).toBeCloseTo(0.475, 9);
  });

  it('does not let a very fast ship skip through a moon', () => {
    const level = testLevel({ bodies: [planet({ x: 800, y: 450 }, 'moon')] });
    const s = initialState(level);
    applyBurn(level, s, { x: 1, y: 0 });
    s.vx = 60000; // 500 u per tick
    for (let i = 0; i < 5; i++) step(level, s);
    expect(s.status).toBe('crashed');
    expect(s.x).toBeCloseTo(800 - 14 - 8, 0);
  });
});
