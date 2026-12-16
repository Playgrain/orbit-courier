import { THRIFTY_SECONDS, TICKS_PER_SECOND } from '../config.ts';
import type { Flight } from '../flight.ts';
import { STAMPS } from '../sim/stamps.ts';
import type { StampName } from '../sim/types.ts';
import { element, stamp, STAMP_NAMES, type Buttons } from './dom.ts';
import { FlightPicture } from './picture.ts';

export interface Results {
  flight: Flight;
  /** Stamps from this flight, the ones that are new, and all earned so far. */
  earned: StampName[];
  fresh: StampName[];
  all: StampName[];
  bestFuel: number;
  hasNext: boolean;
  /** The last level of the game. */
  finale: boolean;
  still: boolean;
}

interface ResultsActions {
  next(): void;
  restart(): void;
  openScreen(name: 'levels'): void;
}

export class ResultsScreen {
  private readonly panel = element('section', 'panel results');
  private readonly heading = element('h2');
  private readonly stamps = element('ul', 'stamps');
  private readonly facts = element('p');
  private readonly picture = new FlightPicture();
  private readonly nextButton: HTMLButtonElement;
  private readonly replayButton: HTMLButtonElement;

  constructor(root: HTMLElement, buttons: Buttons, actions: ResultsActions) {
    const box = element('div', 'wide scroll');
    const columns = element('div', 'columns');
    const side = element('div', 'facts');
    side.append(this.stamps, this.facts);
    columns.append(this.picture.canvas, side);
    const row = element('div', 'buttons');
    this.nextButton = buttons.text('Next', () => actions.next(), 'primary');
    this.replayButton = buttons.text('Replay', () => actions.restart());
    row.append(this.nextButton, this.replayButton, buttons.text('Levels', () => actions.openScreen('levels')));
    box.append(this.heading, columns, row);
    this.panel.append(box);
    this.panel.hidden = true;
    root.append(this.panel);
  }

  show(r: Results | null): void {
    const wasOpen = !this.panel.hidden;
    this.panel.hidden = r === null;
    if (!r) {
      this.picture.stop();
      if (wasOpen) (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    const { state, level, burns } = r.flight;
    this.heading.textContent = r.finale ? 'That was the last letter. Welcome home.' : 'Delivered!';
    this.picture.play(r.flight, r.still);
    this.stamps.replaceChildren(
      ...STAMPS.map((s) => {
        const item = element('li', r.earned.includes(s) ? 'earned' : '');
        const goal = s === 'thrifty' ? `keep ${level.def.thrifty} fuel within ${THRIFTY_SECONDS} s` : s === 'scenic' ? 'find the postcard' : 'deliver everything';
        const status = r.fresh.includes(s) ? 'new!' : r.all.includes(s) ? 'earned' : goal;
        const mark = stamp(s, r.all.includes(s));
        if (r.fresh.includes(s)) mark.classList.add('fresh');
        item.append(mark, element('span', '', `${STAMP_NAMES[s]}: ${status}`));
        return item;
      }),
    );
    const count = burns.length === 1 ? '1 burn' : `${burns.length} burns`;
    this.facts.textContent = `${Math.floor(state.fuel)} fuel left (best ${Math.floor(r.bestFuel)}), ${count}, ${((state.tick - state.launchTick) / TICKS_PER_SECOND).toFixed(1)} s`;
    this.nextButton.hidden = !r.hasNext;
    (r.hasNext ? this.nextButton : this.replayButton).focus();
  }
}
