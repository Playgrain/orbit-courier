// Development-only level editor, toggled with ` or F2. Not in the production build.
import { BODIES, CAN_RADIUS, FIELD_H, FIELD_W, WORMHOLE_RADIUS } from '../config.ts';
import type { Game } from '../game.ts';
import { validateLevel } from '../levels/validate.ts';
import type { View } from '../render/view.ts';
import { positionAt, prepareLevel } from '../sim/level.ts';
import type { BodyDef, LevelDef, PackageDef, Place, SymbolName, Vec } from '../sim/types.ts';
import { levelSource } from './source.ts';
import './editor.css';

type Draft = { -readonly [K in keyof LevelDef]: LevelDef[K] };
type Holder = { at: Place };
/** Lists of objects that only some levels have. */
type Extra = 'clouds' | 'asteroids' | 'cans' | 'wormholes';

interface Item {
  label: string;
  holder: Holder;
  /** u, for picking and the outline */
  radius: number;
  body?: BodyDef;
  symbolOf?: { symbol: SymbolName };
  parcel?: PackageDef;
  /** A number of its own, such as a radius or an amount of fuel. */
  size?: { name: string; get: () => number; set: (v: number) => void };
  remove?: () => void;
}

const SYMBOLS: SymbolName[] = ['heart', 'star', 'diamond', 'leaf', 'bolt'];
const LOOKS: BodyDef['look'][] = ['house', 'rings', 'stripes', 'craters'];
const KINDS = Object.keys(BODIES) as BodyDef['kind'][];
const PALETTE = ['#E88FB4', '#6FB7E9', '#F29E6D', '#8FA8F0', '#5FC4BE', '#D9B98A', '#B98FE8'];

export function startEditor(game: Game, view: View): void {
  let draft: Draft = structuredClone(game.flight.level.def);
  let selected = 0;
  let grab: Vec | null = null;

  const overlay = document.createElement('canvas');
  overlay.className = 'editor-overlay';
  const panel = document.createElement('aside');
  panel.className = 'editor scroll';
  overlay.hidden = panel.hidden = true;
  document.body.append(overlay, panel);

  // The station and postcard are stored without a wrapper, so give them one.
  const direct = (key: 'station' | 'postcard'): Holder => ({
    get at() {
      return draft[key];
    },
    set at(place: Place) {
      draft[key] = place;
    },
  });

  const items = (): Item[] => [
    { label: 'Station', holder: direct('station'), radius: 26 },
    { label: 'Postcard', holder: direct('postcard'), radius: 24 },
    ...draft.bodies.map((b) => ({
      label: `Body ${b.id}`,
      holder: b,
      radius: BODIES[b.kind].radius,
      body: b,
      remove: () => (draft.bodies = draft.bodies.filter((x) => x !== b)),
    })),
    ...draft.packages.map((p) => ({ label: `Package ${p.symbol}`, holder: p, radius: 24, symbolOf: p, parcel: p, remove: () => removePair(p.symbol) })),
    ...draft.mailboxes.map((m) => ({ label: `Mailbox ${m.symbol}`, holder: m, radius: 28, symbolOf: m, remove: () => removePair(m.symbol) })),
    ...(draft.clouds ?? []).map((c, i) => disc(`Cloud ${i + 1}`, c, 'clouds')),
    ...(draft.asteroids ?? []).map((a, i) => disc(`Asteroid ${i + 1}`, a, 'asteroids')),
    ...(draft.cans ?? []).map((c, i) => ({
      label: `Fuel can ${i + 1}`,
      holder: c,
      radius: CAN_RADIUS,
      size: { name: 'Fuel inside', get: () => c.fuel, set: (v: number) => void (c.fuel = v) },
      remove: () => removeExtra('cans', c),
    })),
    ...(draft.wormholes ?? []).flatMap((w, i) =>
      (['a', 'b'] as const).map((end) => ({
        label: `Wormhole ${i + 1}${end}`,
        holder: {
          get at() {
            return w[end];
          },
          set at(place: Place) {
            w[end] = place;
          },
        },
        radius: WORMHOLE_RADIUS,
        remove: () => removeExtra('wormholes', w),
      })),
    ),
  ];

  const disc = (label: string, d: { at: Place; radius: number }, list: Extra): Item => ({
    label,
    holder: d,
    radius: d.radius,
    size: { name: 'Size', get: () => d.radius, set: (v) => void (d.radius = v) },
    remove: () => removeExtra(list, d),
  });

  const removeExtra = (list: Extra, thing: object) => {
    const left = (draft[list] as object[]).filter((x) => x !== thing);
    if (left.length > 0) Object.assign(draft, { [list]: left });
    else delete draft[list];
  };

  const addExtra = (list: Extra, thing: object) => {
    Object.assign(draft, { [list]: [...(draft[list] ?? []), thing] });
    selected = items().length - 1;
    changed();
  };

  const removePair = (symbol: SymbolName) => {
    draft.packages = draft.packages.filter((p) => p.symbol !== symbol);
    draft.mailboxes = draft.mailboxes.filter((m) => m.symbol !== symbol);
  };

  /** Rebuild the level on screen. Broken data keeps the last good one. */
  function apply(): void {
    try {
      game.openTrial(structuredClone(draft));
    } catch {
      // Listed under problems.
    }
    drawOverlay();
  }

  function changed(): void {
    apply();
    buildPanel();
  }

  /** Where a place is at tick 0. */
  function locate(place: Place): Vec {
    if (!('orbit' in place)) return place;
    try {
      return positionAt(prepareLevel({ ...draft, postcard: place }).postcard, 0);
    } catch {
      return { x: FIELD_W / 2, y: FIELD_H / 2 };
    }
  }

  function centerOf(place: Place): Vec {
    if (!('orbit' in place)) return place;
    const { center } = place.orbit;
    if (typeof center !== 'string') return center;
    const body = draft.bodies.find((b) => b.id === center);
    return body ? locate(body.at) : { x: FIELD_W / 2, y: FIELD_H / 2 };
  }

  function moveTo(holder: Holder, to: Vec): void {
    if (!('orbit' in holder.at)) {
      holder.at = { x: Math.round(to.x), y: Math.round(to.y) };
      return;
    }
    const center = centerOf(holder.at);
    const radius = Math.max(1, Math.round(Math.hypot(to.x - center.x, to.y - center.y)));
    const phase = Math.round((Math.atan2(to.y - center.y, to.x - center.x) * 180) / Math.PI);
    holder.at = { orbit: { ...holder.at.orbit, radius, phase } };
  }

  function drawOverlay(): void {
    overlay.width = view.width * view.ratio;
    overlay.height = view.height * view.ratio;
    const ctx = overlay.getContext('2d')!;
    view.apply(ctx, { x: 0, y: 0 });
    ctx.strokeStyle = '#ffffff40';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, FIELD_W, FIELD_H);
    items().forEach((item, i) => {
      const at = locate(item.holder.at);
      if ('orbit' in item.holder.at) {
        const center = centerOf(item.holder.at);
        ctx.strokeStyle = '#ffffff60';
        ctx.beginPath();
        ctx.arc(center.x, center.y, item.holder.at.orbit.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = i === selected ? '#FFC23D' : '#ffffff50';
      ctx.setLineDash(i === selected ? [] : [4, 5]);
      ctx.beginPath();
      ctx.arc(at.x, at.y, item.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  // --- Panel ---

  function row(label: string, input: HTMLElement): HTMLLabelElement {
    const e = document.createElement('label');
    e.append(label, input);
    return e;
  }

  function input(label: string, value: string | number, set: (v: string) => void, type = 'text'): HTMLLabelElement {
    const e = document.createElement('input');
    e.type = type;
    e.value = String(value);
    if (type === 'number') e.step = 'any';
    e.addEventListener('change', () => {
      if (type === 'number' && !Number.isFinite(e.valueAsNumber)) return buildPanel();
      set(e.value);
      changed();
    });
    return row(label, e);
  }

  function choice<T extends string>(label: string, value: T, options: readonly T[], set: (v: T) => void): HTMLLabelElement {
    const e = document.createElement('select');
    e.append(...options.map((o) => new Option(o, o, false, o === value)));
    e.addEventListener('change', () => {
      set(e.value as T);
      changed();
    });
    return row(label, e);
  }

  function button(label: string, onClick: () => void): HTMLButtonElement {
    const e = document.createElement('button');
    e.type = 'button';
    e.textContent = label;
    e.addEventListener('click', onClick);
    return e;
  }

  function placeInputs(holder: Holder): HTMLElement[] {
    const { at } = holder;
    const mode = choice('Moves', 'orbit' in at ? 'on a circle' : 'never', ['never', 'on a circle'], (v) => {
      const here = locate(at);
      if (v === 'never') holder.at = { x: Math.round(here.x), y: Math.round(here.y) };
      else holder.at = { orbit: { center: { x: Math.round(here.x) - 100, y: Math.round(here.y) }, radius: 100, period: 20, phase: 0 } };
    });
    if (!('orbit' in at)) {
      return [
        mode,
        input('x', at.x, (v) => (holder.at = { x: Number(v), y: at.y }), 'number'),
        input('y', at.y, (v) => (holder.at = { x: at.x, y: Number(v) }), 'number'),
      ];
    }
    const { orbit } = at;
    const set = (changes: Partial<typeof orbit>) => (holder.at = { orbit: { ...orbit, ...changes } });
    const center = typeof orbit.center === 'string' ? orbit.center : `${orbit.center.x}, ${orbit.center.y}`;
    return [
      mode,
      input('Center (body id or x, y)', center, (v) => {
        const point = /^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/.exec(v);
        set({ center: point ? { x: Number(point[1]), y: Number(point[2]) } : v.trim() });
      }),
      input('Radius', orbit.radius, (v) => set({ radius: Number(v) }), 'number'),
      input('Seconds per turn', orbit.period, (v) => set({ period: Number(v) }), 'number'),
      input('Start angle', orbit.phase, (v) => set({ phase: Number(v) }), 'number'),
    ];
  }

  function buildPanel(): void {
    const list = items();
    selected = Math.min(selected, list.length - 1);
    const item = list[selected]!;
    const title = (text: string) => Object.assign(document.createElement('h3'), { textContent: text });

    const problems = document.createElement('ul');
    // Solutions are written by the solver after saving, so they are not judged here.
    const found = validateLevel({ ...draft, solutions: { delivered: [], thrifty: [], scenic: [] } });
    problems.append(...found.map((p) => Object.assign(document.createElement('li'), { textContent: p })));

    const picker = document.createElement('select');
    picker.append(...list.map((it, i) => new Option(it.label, String(i), false, i === selected)));
    picker.addEventListener('change', () => {
      selected = Number(picker.value);
      buildPanel();
      drawOverlay();
    });

    const own: HTMLElement[] = [];
    const { body, symbolOf, parcel, size } = item;
    if (size) own.push(input(size.name, size.get(), (v) => size.set(Number(v)), 'number'));
    if (parcel) {
      own.push(
        choice('Contents', parcel.kind ?? 'standard', ['standard', 'fragile', 'express', 'icecream'], (v) => {
          if (v === 'standard') delete parcel.kind;
          else parcel.kind = v;
          if (v === 'express') parcel.seconds = 15;
          else delete parcel.seconds;
        }),
      );
      if (parcel.seconds !== undefined) own.push(input('Seconds', parcel.seconds, (v) => (parcel.seconds = Number(v)), 'number'));
    }
    if (body) {
      own.push(
        input('Id', body.id, (v) => (body.id = v)),
        choice('Kind', body.kind, KINDS, (v) => (body.kind = v)),
        choice('Look', body.look, LOOKS, (v) => (body.look = v)),
        input('Color', body.color, (v) => (body.color = v.toUpperCase()), 'color'),
      );
    }
    if (symbolOf) {
      own.push(
        choice('Symbol', symbolOf.symbol, SYMBOLS, (v) => {
          // Both halves of a pair change together, swapping with a pair that has it already.
          const old = symbolOf.symbol;
          for (const x of [...draft.packages, ...draft.mailboxes]) {
            if (x.symbol === old) x.symbol = v;
            else if (x.symbol === v) x.symbol = old;
          }
        }),
      );
    }

    const copy = button('Copy level as data', () => {
      const text = levelSource(draft);
      navigator.clipboard.writeText(text).then(
        () => (copy.textContent = `Copied. Save as src/levels/${draft.id}.ts`),
        () => {
          console.log(text);
          copy.textContent = 'Could not copy. Printed to the console';
        },
      );
    });

    panel.replaceChildren(
      title(`Editing ${draft.id}`),
      button('Test-fly (F2)', toggle),
      button('Move panel to the other side', () => panel.classList.toggle('left')),
      input('Name', draft.name, (v) => (draft.name = v)),
      input('Order slip', draft.slip, (v) => (draft.slip = v)),
      input('Hint', draft.hint, (v) => (draft.hint = v)),
      input('Fuel', draft.fuel, (v) => (draft.fuel = Number(v)), 'number'),
      input('Thrifty target', draft.thrifty, (v) => (draft.thrifty = Number(v)), 'number'),
      title('Selected'),
      picker,
      ...own,
      ...placeInputs(item.holder),
      ...(item.remove
        ? [
            button(item.symbolOf ? 'Delete package and mailbox' : 'Delete', () => {
              item.remove!();
              selected = 0;
              changed();
            }),
          ]
        : []),
      title('Add'),
      button('Body', () => {
        let n = draft.bodies.length + 1;
        while (draft.bodies.some((b) => b.id === `body${n}`)) n += 1;
        const color = PALETTE[n % PALETTE.length]!;
        draft.bodies = [...draft.bodies, { id: `body${n}`, kind: 'planet', at: { x: 800, y: 450 }, color, look: 'stripes' }];
        selected = 1 + draft.bodies.length;
        changed();
      }),
      button('Package and mailbox', () => {
        const symbol = SYMBOLS.find((s) => !draft.packages.some((p) => p.symbol === s));
        if (!symbol) return;
        draft.packages = [...draft.packages, { symbol, at: { x: 700, y: 200 } }];
        draft.mailboxes = [...draft.mailboxes, { symbol, at: { x: 900, y: 200 } }];
        selected = 1 + draft.bodies.length + draft.packages.length;
        changed();
      }),
      button('Gas cloud', () => addExtra('clouds', { at: { x: 800, y: 300 }, radius: 100 })),
      button('Asteroid', () => addExtra('asteroids', { at: { x: 800, y: 300 }, radius: 20 })),
      button('Fuel can', () => addExtra('cans', { at: { x: 800, y: 300 }, fuel: 50 })),
      button('Wormhole pair', () => addExtra('wormholes', { a: { x: 600, y: 300 }, b: { x: 1000, y: 300 } })),
      title(found.length ? 'Problems' : 'No problems found'),
      problems,
      copy,
    );
  }

  // --- Mouse and keys ---

  const toWorld = (e: PointerEvent): Vec => ({
    x: (e.clientX - view.left) / view.scale,
    y: (e.clientY - view.top) / view.scale,
  });

  overlay.addEventListener('pointerdown', (e) => {
    const at = toWorld(e);
    let best = -1;
    let bestDistance = Infinity;
    items().forEach((item, i) => {
      const p = locate(item.holder.at);
      const d = Math.hypot(p.x - at.x, p.y - at.y);
      if (d < item.radius + 12 && d < bestDistance) {
        best = i;
        bestDistance = d;
      }
    });
    if (best < 0) return;
    selected = best;
    const p = locate(items()[best]!.holder.at);
    grab = { x: p.x - at.x, y: p.y - at.y };
    overlay.setPointerCapture(e.pointerId);
    buildPanel();
    drawOverlay();
  });
  overlay.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const at = toWorld(e);
    moveTo(items()[selected]!.holder, { x: at.x + grab.x, y: at.y + grab.y });
    apply();
  });
  overlay.addEventListener('pointerup', () => {
    if (!grab) return;
    grab = null;
    buildPanel();
  });

  function toggle(): void {
    // Only from inside a level, never from the title screen or a menu.
    if (!game.editing && !game.playing) return;
    if (!game.editing) {
      draft = structuredClone(game.flight.level.def);
      game.editing = true;
      apply();
      buildPanel();
    } else {
      game.editing = false;
    }
    overlay.hidden = panel.hidden = !game.editing;
    (document.activeElement as HTMLElement | null)?.blur();
  }

  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLInputElement;
    if (e.code !== 'F2' && (e.code !== 'Backquote' || typing)) return;
    e.preventDefault();
    toggle();
  });
  window.addEventListener('resize', drawOverlay);
}
