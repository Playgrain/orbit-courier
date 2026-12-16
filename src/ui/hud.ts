import type { Flight } from '../flight.ts';
import { burnCost } from '../sim/burn.ts';
import { THRIFTY_SECONDS } from '../config.ts';
import { thriftySecondsLeft } from '../sim/stamps.ts';
import type { LevelDef, Vec } from '../sim/types.ts';
import { Buttons, element, iconSvg } from './dom.ts';

export interface HudActions {
  toggleFreeze(): void;
  rewind(): void;
  restart(): void;
  fastForward(on: boolean): void;
  menu(): void;
  tap(): void;
}

/** What the note at the bottom of the screen says. With a slip, it looks like an order slip. */
export type Message = { slip?: string; text: string; buttons?: MessageButton[] } | null;

export interface MessageButton {
  label: string;
  run: () => void;
  primary?: boolean;
}

/** The row above the playfield and the note below it. */
export class Hud {
  readonly top = element('header', 'top');
  readonly message = element('div', 'message');
  private readonly name = element('div', 'name');
  private readonly fuelLeft = element('i');
  private readonly fuelCost = element('i', 'cost');
  private readonly fuelNumber = element('output');
  private readonly fuelTarget = element('b');
  private readonly parcels = element('div', 'parcels');
  private readonly freezeButton: HTMLButtonElement;
  private readonly fastButton: HTMLButtonElement;
  private readonly buttons: Buttons;
  private shownMessage = '';
  private shownFrozen: boolean | null = null;

  constructor(root: HTMLElement, actions: HudActions) {
    this.buttons = new Buttons(() => actions.tap());
    const fuel = element('div', 'fuel');
    const bar = element('div', 'bar');
    this.fuelTarget.title = `For the Thrifty stamp, finish within ${THRIFTY_SECONDS} seconds and keep this much fuel`;
    bar.append(this.fuelLeft, this.fuelCost, this.fuelTarget);
    fuel.append(element('span', '', 'Fuel'), bar, this.fuelNumber);

    const controls = element('div', 'controls');
    this.freezeButton = this.buttons.icon('play', 'Play (Space)', () => actions.toggleFreeze());
    this.fastButton = this.buttons.icon('fast', 'Hold to fast-forward (F)');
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
      this.buttons.icon('rewind', 'Rewind one burn (Z)', () => actions.rewind()),
      this.buttons.icon('restart', 'Restart (R)', () => actions.restart()),
      this.fastButton,
      this.buttons.icon('menu', 'Menu (Esc)', () => actions.menu()),
    );
    this.top.append(this.name, fuel, this.parcels, controls);
    this.message.setAttribute('role', 'status');
    root.append(this.top, this.message);
  }

  /** The title screen hides everything that belongs to a level. */
  show(visible: boolean): void {
    this.top.hidden = !visible;
    this.message.classList.toggle('away', !visible);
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
    setText(this.fuelNumber, String(Math.floor(state.fuel - cost)));

    const left = state.packages.filter((p) => p !== 'delivered').length;
    const notes = [left === 0 ? 'All delivered' : left === 1 ? '1 parcel to deliver' : `${left} parcels to deliver`];
    if (state.postcard) notes.push('postcard found');
    const { maxBurns } = level.def;
    if (maxBurns) notes.push(`${maxBurns - state.burns} of ${maxBurns} ${maxBurns === 1 ? 'burn' : 'burns'} left`);
    // Thrifty runs out quietly: a short countdown, then its mark on the fuel bar goes away.
    const time = thriftySecondsLeft(state);
    const canEarn = time >= 0 && state.fuel >= level.def.thrifty - cansLeft(flight);
    if (state.status === 'flying' && canEarn && time <= 10) notes.push(`${Math.ceil(time)} s left for Thrifty`);
    this.fuelTarget.hidden = time < 0;
    setText(this.parcels, notes.join(', '));
    this.fastButton.classList.toggle('on', fast);
    // The note must not hide what the player is aiming at.
    this.message.classList.toggle('faint', flight.aiming);
    if (this.shownFrozen !== flight.frozen) {
      this.shownFrozen = flight.frozen;
      const label = flight.frozen ? 'Play (Space)' : 'Freeze time (Space)';
      this.freezeButton.innerHTML = iconSvg(flight.frozen ? 'play' : 'freeze');
      this.freezeButton.setAttribute('aria-label', label);
      this.freezeButton.title = label;
    }
  }

  setMessage(message: Message): void {
    const key = JSON.stringify(message);
    if (key === this.shownMessage) return;
    this.shownMessage = key;
    this.message.replaceChildren();
    this.message.hidden = !message;
    if (!message) return;
    this.message.classList.toggle('paper', message.slip !== undefined);
    if (message.slip) this.message.append(element('p', 'slip', message.slip));
    const row = element('div', 'row');
    if (message.text) row.append(element('p', '', message.text));
    row.append(...(message.buttons ?? []).map((b) => this.buttons.text(b.label, b.run, b.primary ? 'primary' : '')));
    if (row.childElementCount > 0) this.message.append(row);
  }
}

/** Writing the same text again would make the browser lay out the page each frame. */
function setText(e: HTMLElement, text: string): void {
  if (e.textContent !== text) e.textContent = text;
}

/** Fuel that can still be collected. */
function cansLeft({ state, level }: Flight): number {
  return (level.def.cans ?? []).reduce((sum, c, i) => sum + (state.cans[i] ? 0 : c.fuel), 0);
}

/** The bar has room for everything in the fuel cans as well. */
function fuelRoom(def: LevelDef): number {
  return def.fuel + (def.cans ?? []).reduce((sum, c) => sum + c.fuel, 0);
}
