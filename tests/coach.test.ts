import { describe, expect, it } from 'vitest';
import { coach } from '../src/coach.ts';
import { Flight } from '../src/flight.ts';
import { LEVELS } from '../src/levels/index.ts';
import { prepareLevel } from '../src/sim/level.ts';

const good = { x: LEVELS[0]!.solutions.delivered[0]!.dx, y: LEVELS[0]!.solutions.delivered[0]!.dy };
const bad = { x: -60, y: 0 };
const flight = () => new Flight(prepareLevel(LEVELS[0]!));

describe('the introduction', () => {
  it('demonstrates the drag until the player starts one', () => {
    const f = flight();
    expect(coach(f, null)).toMatchObject({ demo: good, rewind: false });
    f.startAim();
    expect(coach(f, null)?.demo).toBeNull();
  });

  it('tells a good aim from a bad one', () => {
    const f = flight();
    f.startAim();
    expect(coach(f, good)?.text).toContain('Let go');
    expect(coach(f, bad)?.text).toContain('The dots show your path');
  });

  it('follows a good flight to the end', () => {
    const f = flight();
    f.startAim();
    f.fire(good);
    expect(coach(f, null)?.text).toContain('parcel');
    const texts = new Set<string>();
    while (!f.ended) {
      f.tick();
      const c = coach(f, null);
      if (c) texts.add(c.text);
      expect(c?.rewind ?? false).toBe(false);
    }
    expect(f.state.status).toBe('won');
    expect([...texts].at(-1)).toContain('mailbox');
    expect(coach(f, null)).toBeNull();
  });

  it('offers a rewind as soon as a flight will miss', () => {
    const f = flight();
    f.startAim();
    f.fire(bad);
    f.tick();
    expect(coach(f, null)?.rewind).toBe(true);
    f.rewind();
    expect(coach(f, null)?.demo).toEqual(good);
  });
});
