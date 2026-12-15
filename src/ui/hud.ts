import type { Flight } from '../flight.ts';
import { burnCost } from '../sim/burn.ts';
import type { LevelDef, Vec } from '../sim/types.ts';

const ICONS = {
  play: '<path d="M6 4l14 8-14 8z"/>',
  freeze: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  rewind: '<path d="M12 5v14L2 12zM22 5v14l-10-7z"/>',
  restart: '<path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v4l7-5.500-7-5.500z"/>',
  fast: '<path d="M2 5l10 7-10 7zM12 5l10 7-10 7z"/>',
  menu: '<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>',
};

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
  tap(): void;
}

/** What the message at the bottom of the screen says. */
export type Message = { slip?: string; text: string; retry?: boolean } | null;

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
  private readonly parcels = element('div', 'parcels');
  private readonly freezeButton: HTMLButtonElement;
  private readonly fastButton: HTMLButtonElement;
  private readonly message = element('div', 'message');
  private readonly menuPanel = element('section', 'panel');
  private readonly resultsPanel = element('section', 'panel results');
  private readonly resultsText = element('p');
  private readonly nextButton: HTMLButtonElement;
  private readonly slingshotButton: HTMLButtonElement;
  private readonly soundButton: HTMLButtonElement;
  private readonly actions: HudActions;
  private shownMessage = '';
  private shownFrozen: boolean | null = null;

  constructor(root: HTMLElement, levels: LevelDef[], actions: HudActions) {
    this.actions = actions;
    const top = element('header', 'top');
    const fuel = element('div', 'fuel');
    const bar = element('div', 'bar');
    bar.append(this.fuelLeft, this.fuelCost);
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
    const menu = element('div');
    const list = element('div', 'levels');
    levels.forEach((l, i) => list.append(this.button(`${l.id}  ${l.name}`, () => actions.openLevel(i))));
    this.slingshotButton = this.button('', () => actions.toggleSlingshot());
    this.soundButton = this.button('', () => actions.toggleSound());
    menu.append(
      element('h2', '', 'Paused'),
      this.button('Resume', () => actions.menu(), 'primary'),
      list,
      this.slingshotButton,
      this.soundButton,
    );
    this.menuPanel.append(menu);
    this.menuPanel.hidden = true;

    // Results
    const results = element('div');
    const row = element('div', 'row');
    row.style.cssText = 'display:flex;gap:10px;justify-content:center';
    this.nextButton = this.button('Next level', () => actions.next(), 'primary');
    row.append(this.button('Replay', () => actions.restart()), this.nextButton);
    results.append(element('h2', '', 'Delivered!'), this.resultsText, row);
    this.resultsPanel.append(results);
    this.resultsPanel.hidden = true;

    root.append(top, this.message, this.resultsPanel, this.menuPanel);
  }

  setLevel(def: LevelDef): void {
    this.name.textContent = `${def.id}  ${def.name}`;
  }

  update(flight: Flight, burn: Vec | null, fast: boolean): void {
    const { state, level } = flight;
    const cost = burn ? burnCost(burn) : 0;
    const total = level.def.fuel;
    const share = (n: number) => `${(100 * n) / total}%`;
    this.fuelLeft.style.width = share(state.fuel - cost);
    this.fuelCost.style.left = share(state.fuel - cost);
    this.fuelCost.style.width = share(cost);
    this.fuelNumber.textContent = String(Math.floor(state.fuel - cost));

    const left = state.packages.filter((p) => p !== 'delivered').length;
    this.parcels.textContent = left === 0 ? 'All delivered' : left === 1 ? '1 parcel to deliver' : `${left} parcels to deliver`;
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
    if (message.retry) {
      row.append(
        this.button('Rewind', () => this.actions.rewind(), 'primary'),
        this.button('Restart', () => this.actions.restart()),
      );
    }
    this.message.append(row);
  }

  showMenu(open: boolean, slingshot: boolean, muted: boolean): void {
    this.slingshotButton.textContent = slingshot ? 'Aim: pull back like a slingshot' : 'Aim: drag toward the burn';
    this.soundButton.textContent = muted ? 'Sound: off' : 'Sound: on';
    const wasOpen = !this.menuPanel.hidden;
    this.menuPanel.hidden = !open;
    if (open && !wasOpen) this.menuPanel.querySelector('button')?.focus();
    if (!open && wasOpen) (document.activeElement as HTMLElement | null)?.blur();
  }

  showResults(result: { fuel: number; burns: number; seconds: number; hasNext: boolean } | null): void {
    this.resultsPanel.hidden = !result;
    if (!result) return;
    const burns = result.burns === 1 ? '1 burn' : `${result.burns} burns`;
    this.resultsText.textContent = `${Math.floor(result.fuel)} fuel left, ${burns}, ${result.seconds.toFixed(1)} seconds`;
    this.nextButton.hidden = !result.hasNext;
    (result.hasNext ? this.nextButton : this.resultsPanel.querySelector('button'))?.focus({ focusVisible: false } as FocusOptions);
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

function svg(name: keyof typeof ICONS): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
}
