import type { Flight } from '../flight.ts';
import { CHAPTERS, levelsIn, missingFor } from '../levels/chapters.ts';
import { burnCost } from '../sim/burn.ts';
import { STAMPS } from '../sim/stamps.ts';
import type { LevelDef, StampName, Vec } from '../sim/types.ts';
import type { Save } from '../storage.ts';
import { FlightPicture } from './picture.ts';

const ICONS = {
  play: '<path d="M6 4l14 8-14 8z"/>',
  freeze: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  rewind: '<path d="M12 5v14L2 12zM22 5v14l-10-7z"/>',
  restart: '<path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v4l7-5.500-7-5.500z"/>',
  fast: '<path d="M2 5l10 7-10 7zM12 5l10 7-10 7z"/>',
  menu: '<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>',
};

const STAMP_ICONS: Record<StampName, string> = {
  delivered: '<path d="M4 12.500l5.500 5.500L20 7" fill="none" stroke="currentColor" stroke-width="3.500"/>',
  thrifty: '<path d="M12 3c4 5.500 6 8.500 6 11.500a6 6 0 0 1-12 0C6 11.500 8 8.500 12 3z"/>',
  scenic: '<path d="M2 19L9 7l5 8 2.500-3L22 19z"/><circle cx="17.500" cy="6.500" r="2.500"/>',
};
const STAMP_NAMES: Record<StampName, string> = { delivered: 'Delivered', thrifty: 'Thrifty', scenic: 'Scenic' };

export interface Results {
  flight: Flight;
  /** Stamps from this flight, the ones that are new, and all earned so far. */
  earned: StampName[];
  fresh: StampName[];
  all: StampName[];
  bestFuel: number;
  hasNext: boolean;
  still: boolean;
}

export interface HudActions {
  toggleFreeze(): void;
  rewind(): void;
  restart(): void;
  fastForward(on: boolean): void;
  menu(): void;
  openLevel(index: number): void;
  next(): void;
  toggleSlingshot(): void;
  toggleSound(): void;
  showLevels(): void;
  eraseProgress(): void;
  tap(): void;
}

/** What the message at the bottom of the screen says. */
export type Message = { slip?: string; text: string; buttons?: MessageButton[] } | null;

export interface MessageButton {
  label: string;
  run: () => void;
  primary?: boolean;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}

export class Hud {
  private readonly name = element('div', 'name');
  private readonly fuelLeft = element('i');
  private readonly fuelCost = element('i', 'cost');
  private readonly fuelNumber = element('output');
  private readonly fuelTarget = element('b');
  private readonly parcels = element('div', 'parcels');
  private readonly freezeButton: HTMLButtonElement;
  private readonly fastButton: HTMLButtonElement;
  private readonly message = element('div', 'message');
  private readonly menuPanel = element('section', 'panel');
  private readonly levelsPanel = element('section', 'panel');
  private readonly levelList = element('div', 'levels');
  private readonly chapterName = element('h2');
  private readonly chapterBack: HTMLButtonElement;
  private readonly chapterNext: HTMLButtonElement;
  private chapter = 1;
  private save: Save | null = null;
  private current = '';
  private readonly resultsPanel = element('section', 'panel results');
  private readonly resultsStamps = element('ul', 'stamps');
  private readonly resultsText = element('p');
  private readonly picture = new FlightPicture();
  private readonly eraseButton: HTMLButtonElement;
  private readonly levels: LevelDef[];
  private readonly nextButton: HTMLButtonElement;
  private readonly slingshotButton: HTMLButtonElement;
  private readonly soundButton: HTMLButtonElement;
  private readonly actions: HudActions;
  private shownMessage = '';
  private shownFrozen: boolean | null = null;

  constructor(root: HTMLElement, levels: LevelDef[], actions: HudActions) {
    this.actions = actions;
    this.levels = levels;
    const top = element('header', 'top');
    const fuel = element('div', 'fuel');
    const bar = element('div', 'bar');
    this.fuelTarget.title = 'Finish with this much fuel for the Thrifty stamp';
    bar.append(this.fuelLeft, this.fuelCost, this.fuelTarget);
    fuel.append(element('span', '', 'Fuel'), bar, this.fuelNumber);

    const controls = element('div', 'controls');
    this.freezeButton = this.icon('play', 'Play (Space)', () => actions.toggleFreeze());
    this.fastButton = this.icon('fast', 'Hold to fast-forward (F)');
    const hold = (on: boolean) => () => actions.fastForward(on);
    this.fastButton.addEventListener('pointerdown', hold(true));
    for (const name of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) {
      this.fastButton.addEventListener(name, hold(false));
    }
    this.fastButton.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') actions.fastForward(true);
    });
    this.fastButton.addEventListener('keyup', hold(false));
    controls.append(
      this.freezeButton,
      this.icon('rewind', 'Rewind one burn (Z)', () => actions.rewind()),
      this.icon('restart', 'Restart (R)', () => actions.restart()),
      this.fastButton,
      this.icon('menu', 'Menu (Esc)', () => actions.menu()),
    );
    top.append(this.name, fuel, this.parcels, controls);
    this.message.setAttribute('role', 'status');

    // Menu
    const menu = element('div', 'scroll');
    this.slingshotButton = this.button('', () => actions.toggleSlingshot());
    this.soundButton = this.button('', () => actions.toggleSound());
    this.eraseButton = this.button('', () => {
      // The first press asks, the second one erases.
      if (this.eraseButton.classList.toggle('danger')) this.eraseButton.textContent = 'Really erase all stamps?';
      else {
        actions.eraseProgress();
        this.eraseButton.textContent = 'Progress erased';
      }
    });
    menu.append(
      element('h2', '', 'Paused'),
      this.button('Resume', () => actions.menu(), 'primary'),
      this.button('Levels', () => actions.showLevels()),
      this.slingshotButton,
      this.soundButton,
      this.eraseButton,
    );
    this.menuPanel.append(menu);
    this.menuPanel.hidden = true;

    // Level select
    const select = element('div', 'wide scroll');
    const pages = element('div', 'pages');
    const turn = (by: number) => () => {
      this.chapter += by;
      this.fillLevels();
    };
    this.chapterBack = this.button('\u2039', turn(-1));
    this.chapterBack.setAttribute('aria-label', 'Previous chapter');
    this.chapterNext = this.button('\u203a', turn(1));
    this.chapterNext.setAttribute('aria-label', 'Next chapter');
    pages.append(this.chapterBack, this.chapterName, this.chapterNext);
    select.append(pages, this.levelList, this.button('Back', () => actions.menu()));
    this.levelsPanel.append(select);
    this.levelsPanel.hidden = true;

    // Results
    const results = element('div', 'wide scroll');
    const columns = element('div', 'columns');
    const facts = element('div', 'facts');
    facts.append(this.resultsStamps, this.resultsText);
    columns.append(this.picture.canvas, facts);
    const row = element('div', 'buttons');
    this.nextButton = this.button('Next', () => actions.next(), 'primary');
    row.append(
      this.nextButton,
      this.button('Replay', () => actions.restart()),
      this.button('Levels', () => actions.showLevels()),
    );
    results.append(element('h2', '', 'Delivered!'), columns, row);
    this.resultsPanel.append(results);
    this.resultsPanel.hidden = true;

    root.append(top, this.message, this.resultsPanel, this.menuPanel, this.levelsPanel);
  }

  setLevel(def: LevelDef): void {
    this.name.textContent = `${def.id}  ${def.name}`;
    this.fuelTarget.style.left = `${(100 * def.thrifty) / fuelRoom(def)}%`;
  }

  update(flight: Flight, burn: Vec | null, fast: boolean): void {
    const { state, level } = flight;
    const cost = burn ? burnCost(burn) : 0;
    const total = fuelRoom(level.def);
    const share = (n: number) => `${(100 * n) / total}%`;
    this.fuelLeft.style.width = share(state.fuel - cost);
    this.fuelCost.style.left = share(state.fuel - cost);
    this.fuelCost.style.width = share(cost);
    this.fuelNumber.textContent = String(Math.floor(state.fuel - cost));

    const left = state.packages.filter((p) => p !== 'delivered').length;
    const parcels = left === 0 ? 'All delivered' : left === 1 ? '1 parcel to deliver' : `${left} parcels to deliver`;
    const notes = [parcels];
    if (state.postcard) notes.push('postcard found');
    const { maxBurns } = level.def;
    if (maxBurns) notes.push(`${maxBurns - state.burns} of ${maxBurns} ${maxBurns === 1 ? 'burn' : 'burns'} left`);
    this.parcels.textContent = notes.join(', ');
    this.fastButton.classList.toggle('on', fast);
    if (this.shownFrozen !== flight.frozen) {
      this.shownFrozen = flight.frozen;
      this.freezeButton.innerHTML = svg(flight.frozen ? 'play' : 'freeze');
      this.freezeButton.setAttribute('aria-label', flight.frozen ? 'Play (Space)' : 'Freeze time (Space)');
      this.freezeButton.title = flight.frozen ? 'Play (Space)' : 'Freeze time (Space)';
    }
  }

  setMessage(message: Message): void {
    const key = JSON.stringify(message);
    if (key === this.shownMessage) return;
    this.shownMessage = key;
    this.message.replaceChildren();
    this.message.hidden = !message;
    if (!message) return;
    if (message.slip) this.message.append(element('p', 'slip', message.slip));
    const row = element('div', 'row');
    row.append(element('p', '', message.text));
    row.append(...(message.buttons ?? []).map((b) => this.button(b.label, b.run, b.primary ? 'primary' : '')));
    this.message.append(row);
  }

  showMenu(open: boolean, slingshot: boolean, muted: boolean): void {
    this.slingshotButton.textContent = slingshot ? 'Aim: pull back like a slingshot' : 'Aim: drag toward the burn';
    this.soundButton.textContent = muted ? 'Sound: off' : 'Sound: on';
    const wasOpen = !this.menuPanel.hidden;
    this.show(this.menuPanel, open);
    if (open && !wasOpen) {
      this.eraseButton.classList.remove('danger');
      this.eraseButton.textContent = 'Erase progress';
    }
  }

  showLevels(open: boolean, save: Save, current: LevelDef): void {
    if (open) {
      if (this.levelsPanel.hidden) this.chapter = current.chapter;
      this.save = save;
      this.current = current.id;
      this.fillLevels();
    }
    this.show(this.levelsPanel, open);
  }

  /** One page of the level select. */
  private fillLevels(): void {
    const { chapter, save } = this;
    if (!save) return;
    const missing = missingFor(chapter, save);
    const last = Math.max(...this.levels.map((l) => l.chapter));
    this.chapterName.textContent = `Chapter ${chapter}: ${CHAPTERS[chapter - 1]}`;
    this.chapterBack.disabled = chapter <= 1;
    this.chapterNext.disabled = chapter >= last;
    const buttons = levelsIn(chapter).map((def) => {
      const b = this.button('', () => this.actions.openLevel(this.levels.indexOf(def)));
      const earned = save.levels[def.id]?.stamps ?? [];
      b.append(element('span', '', `${def.id}  ${def.name}`), this.stampRow(earned));
      const names = earned.map((s) => STAMP_NAMES[s]).join(', ') || 'none';
      b.setAttribute('aria-label', `${def.id} ${def.name}. Stamps: ${names}`);
      if (def.id === this.current) b.classList.add('primary');
      b.disabled = missing > 0;
      return b;
    });
    const lock = element('p', 'lock', `Deliver ${missing} more in Chapter ${chapter - 1} to open this chapter.`);
    this.levelList.replaceChildren(...(missing > 0 ? [lock] : []), ...buttons);
  }

  showResults(r: Results | null): void {
    this.show(this.resultsPanel, r !== null);
    if (!r) {
      this.picture.stop();
      return;
    }
    const { state, level, burns } = r.flight;
    this.picture.play(r.flight, r.still);
    this.resultsStamps.replaceChildren(
      ...STAMPS.map((s) => {
        const item = element('li', r.earned.includes(s) ? 'earned' : '');
        const note =
          s === 'thrifty' ? `keep ${level.def.thrifty} fuel` : s === 'scenic' ? 'find the postcard' : 'deliver everything';
        const status = r.fresh.includes(s) ? 'new!' : r.earned.includes(s) || r.all.includes(s) ? 'earned' : note;
        item.append(this.stamp(s, r.all.includes(s)), element('span', '', `${STAMP_NAMES[s]}: ${status}`));
        return item;
      }),
    );
    const count = burns.length === 1 ? '1 burn' : `${burns.length} burns`;
    this.resultsText.textContent = `${Math.floor(state.fuel)} fuel left (best ${Math.floor(r.bestFuel)}), ${count}`;
    this.nextButton.hidden = !r.hasNext;
    (r.hasNext ? this.nextButton : this.resultsPanel.querySelector<HTMLElement>('button:not([hidden])'))?.focus();
  }

  /** Show or hide a panel, moving the keyboard focus along. */
  private show(panel: HTMLElement, open: boolean): void {
    if (panel.hidden !== open) return;
    panel.hidden = !open;
    if (open) (panel.querySelector<HTMLElement>('button.primary') ?? panel.querySelector<HTMLElement>('button'))?.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  }

  private stampRow(earned: StampName[]): HTMLElement {
    const row = element('span', 'stamp-row');
    row.append(...STAMPS.map((s) => this.stamp(s, earned.includes(s))));
    return row;
  }

  private stamp(name: StampName, earned: boolean): HTMLElement {
    const e = element('i', earned ? 'stamp earned' : 'stamp');
    e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${STAMP_ICONS[name]}</svg>`;
    return e;
  }

  private button(label: string, onClick: () => void, className = ''): HTMLButtonElement {
    const b = element('button', className, label);
    b.type = 'button';
    b.addEventListener('click', (e) => {
      this.actions.tap();
      onClick();
      // Mouse and touch clicks give the keyboard back to the game.
      if (e.detail > 0) b.blur();
    });
    return b;
  }

  private icon(name: keyof typeof ICONS, label: string, onClick: () => void = () => {}): HTMLButtonElement {
    const b = this.button('', onClick);
    b.innerHTML = svg(name);
    b.setAttribute('aria-label', label);
    b.title = label;
    return b;
  }
}

/** The bar has room for everything in the fuel cans as well. */
function fuelRoom(def: LevelDef): number {
  return def.fuel + (def.cans ?? []).reduce((sum, c) => sum + c.fuel, 0);
}

function svg(name: keyof typeof ICONS): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
}
