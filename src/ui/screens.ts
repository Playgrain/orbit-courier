import { CHAPTERS, levelsIn, missingFor } from '../levels/chapters.ts';
import { LEVELS } from '../levels/index.ts';
import { STAMPS } from '../sim/stamps.ts';
import type { LevelDef } from '../sim/types.ts';
import type { Save, Settings } from '../storage.ts';
import { Buttons, element, stamp, STAMP_NAMES } from './dom.ts';
import { ResultsScreen, type Results } from './results.ts';

export type ScreenName = 'title' | 'menu' | 'levels' | 'settings';

export interface ScreenActions {
  play(): void;
  openScreen(name: ScreenName): void;
  back(): void;
  openLevel(index: number): void;
  next(): void;
  restart(): void;
  changeSettings(changes: Partial<Settings>): void;
  eraseProgress(): void;
  tap(): void;
}

// Where the 8 stops of a route map lie, in percent of its width and height.
const STOPS = [
  [7, 62], [19, 24], [32, 66], [44, 30], [56, 70], [68, 28], [81, 64], [93, 26],
] as const;

/** Every screen except the level itself. Only the top one of the stack is shown. */
export class Screens {
  /** The rocket on the title screen flies around this. */
  readonly title = element('div', 'title-lockup');
  private readonly panels: Record<ScreenName, HTMLElement>;
  private readonly results: ResultsScreen;
  private readonly actions: ScreenActions;
  private readonly buttons: Buttons;
  private chapter = 1;
  private save: Save | null = null;
  private current = '';
  private readonly chapterName = element('h2');
  private readonly chapterStamps = element('p', 'count');
  private readonly map = element('div', 'map');
  private chapterBack!: HTMLButtonElement;
  private chapterNext!: HTMLButtonElement;
  private readonly settingInputs: ((s: Settings, reduced: boolean) => void)[] = [];
  private eraseButton!: HTMLButtonElement;

  constructor(root: HTMLElement, actions: ScreenActions) {
    this.actions = actions;
    this.buttons = new Buttons(() => actions.tap());
    this.results = new ResultsScreen(root, this.buttons, actions);
    this.panels = {
      title: this.titlePanel(),
      menu: this.menuPanel(),
      levels: this.levelsPanel(),
      settings: this.settingsPanel(),
    };
    for (const [name, panel] of Object.entries(this.panels)) {
      panel.hidden = true;
      panel.setAttribute('aria-label', name);
      root.append(panel);
    }
  }

  /** `reduced` tells whether motion is reduced now, by choice or by the system. */
  show(name: ScreenName | null, save: Save, current: LevelDef, reduced: boolean): void {
    if (name === 'levels') {
      if (this.panels.levels.hidden) this.chapter = current.chapter;
      this.save = save;
      this.current = current.id;
      this.fillMap();
    }
    if (name === 'settings') {
      for (const update of this.settingInputs) update(save.settings, reduced);
      if (this.panels.settings.hidden) this.askErase('Reset progress');
    }
    for (const [key, panel] of Object.entries(this.panels)) {
      const open = key === name;
      if (panel.hidden !== open) continue;
      panel.hidden = !open;
      if (open) (panel.querySelector<HTMLElement>('button.primary, .stop.here') ?? panel.querySelector<HTMLElement>('button'))?.focus();
      else if (name === null) (document.activeElement as HTMLElement | null)?.blur();
    }
  }

  showResults(results: Results | null): void {
    this.results.show(results);
  }

  private titlePanel(): HTMLElement {
    const { actions, buttons } = this;
    const panel = element('section', 'title-screen');
    const row = element('nav', 'title-buttons');
    row.append(
      buttons.text('Play', () => actions.play(), 'primary'),
      buttons.text('Levels', () => actions.openScreen('levels')),
      buttons.text('Settings', () => actions.openScreen('settings')),
    );
    const maker = element('p', 'maker');
    const icon = element('img');
    icon.src = './icon.svg';
    icon.alt = '';
    maker.append(icon, 'Playgrain');
    this.title.replaceChildren(maker, element('h1', 'title-name', 'Orbit Courier'));
    // The Playgrain homepage is one folder up.
    const home = buttons.text('Back to Playgrain', () => location.assign('../'), 'home');
    panel.append(this.title, row, home);
    return panel;
  }

  private menuPanel(): HTMLElement {
    const { actions, buttons } = this;
    const panel = element('section', 'panel');
    const box = element('div', 'scroll');
    box.append(
      element('h2', '', 'Paused'),
      buttons.text('Resume', () => actions.back(), 'primary'),
      buttons.text('Levels', () => actions.openScreen('levels')),
      buttons.text('Settings', () => actions.openScreen('settings')),
      buttons.text('Title screen', () => actions.openScreen('title')),
    );
    panel.append(box);
    return panel;
  }

  // --- Level select ---

  private levelsPanel(): HTMLElement {
    const panel = element('section', 'panel');
    const box = element('div', 'route scroll');
    const turn = (by: number) => () => {
      this.chapter += by;
      this.fillMap();
    };
    this.chapterBack = this.buttons.icon('back', 'Previous chapter', turn(-1));
    this.chapterNext = this.buttons.icon('next', 'Next chapter', turn(1));
    const heading = element('div');
    heading.append(this.chapterName, this.chapterStamps);
    const pages = element('div', 'pages');
    pages.append(this.chapterBack, heading, this.chapterNext);
    box.append(pages, this.map, this.buttons.text('Back', () => this.actions.back()));
    box.addEventListener('keydown', (e) => {
      // Left and right follow the route.
      if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
      const stops = [...this.map.querySelectorAll<HTMLElement>('.stop:not(:disabled)')];
      const next = stops[stops.indexOf(document.activeElement as HTMLElement) + (e.code === 'ArrowRight' ? 1 : -1)];
      next?.focus();
    });
    panel.append(box);
    return panel;
  }

  private fillMap(): void {
    const { chapter, save } = this;
    if (!save) return;
    const levels = levelsIn(chapter);
    const missing = missingFor(chapter, save);
    const count = levels.reduce((n, l) => n + (save.levels[l.id]?.stamps.length ?? 0), 0);
    this.chapterName.textContent = `${chapter}. ${CHAPTERS[chapter - 1]}`;
    this.chapterStamps.textContent =
      missing > 0 ? `Deliver ${missing} more in Chapter ${chapter - 1} to open this route` : `${count} of ${levels.length * 3} stamps`;
    this.chapterBack.disabled = chapter <= 1;
    this.chapterNext.disabled = chapter >= CHAPTERS.length;
    this.map.className = `map chapter-${chapter}${missing > 0 ? ' locked' : ''}`;

    const stops = levels.map((def, i) => {
      const earned = save.levels[def.id]?.stamps ?? [];
      const stop = this.buttons.text('', () => this.actions.openLevel(LEVELS.indexOf(def)), 'stop');
      stop.style.left = `${STOPS[i]![0]}%`;
      stop.style.top = `${STOPS[i]![1]}%`;
      const row = element('span', 'stamp-row');
      row.append(...STAMPS.map((s) => stamp(s, earned.includes(s))));
      stop.append(element('b', earned.length > 0 ? 'disc done' : 'disc', String(i + 1)), element('span', 'stop-name', def.name), row);
      const names = earned.map((s) => STAMP_NAMES[s]).join(', ') || 'none';
      stop.setAttribute('aria-label', `${def.id} ${def.name}. Stamps: ${names}`);
      stop.classList.toggle('here', def.id === this.current);
      stop.disabled = missing > 0;
      return stop;
    });
    this.map.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${routePath()}"/></svg>`;
    this.map.append(...stops);
  }

  // --- Settings ---

  private settingsPanel(): HTMLElement {
    const { actions } = this;
    const panel = element('section', 'panel');
    const box = element('div', 'settings scroll');
    const list = element('div', 'setting-list');
    list.append(
      this.slider('Music', (s) => s.music, (music) => actions.changeSettings({ music })),
      this.slider('Effects', (s) => s.effects, (effects) => actions.changeSettings({ effects })),
      this.toggle('Pull back to aim, like a slingshot', (s) => s.slingshot, (slingshot) => actions.changeSettings({ slingshot })),
      this.toggle('Longer path prediction', (s) => s.longer, (longer) => actions.changeSettings({ longer })),
      this.toggle('Show trails of old attempts', (s) => s.trails, (trails) => actions.changeSettings({ trails })),
      this.toggle('Reduced motion', (_, reduced) => reduced, (reducedMotion) => actions.changeSettings({ reducedMotion })),
      this.toggle('High contrast', (s) => s.contrast, (contrast) => actions.changeSettings({ contrast })),
    );
    this.eraseButton = this.buttons.text('', () => {
      // The first press asks, the second one erases.
      if (this.eraseButton.classList.contains('danger')) {
        actions.eraseProgress();
        this.askErase('Progress erased');
      } else {
        this.askErase('Really erase all stamps?');
        this.eraseButton.classList.add('danger');
      }
    });
    const row = element('div', 'buttons');
    row.append(this.buttons.text('Done', () => actions.back(), 'primary'), this.eraseButton);
    box.append(element('h2', '', 'Settings'), list, row);
    panel.append(box);
    return panel;
  }

  private askErase(label: string): void {
    this.eraseButton.textContent = label;
    this.eraseButton.classList.remove('danger');
  }

  private slider(label: string, get: (s: Settings) => number, set: (v: number) => void): HTMLElement {
    const row = element('label', 'setting');
    const input = element('input');
    input.type = 'range';
    input.max = '100';
    input.step = '5';
    input.addEventListener('input', () => set(input.valueAsNumber / 100));
    input.addEventListener('change', () => this.actions.tap());
    this.settingInputs.push((s) => (input.value = String(Math.round(get(s) * 100))));
    row.append(element('span', '', label), input);
    return row;
  }

  private toggle(label: string, get: (s: Settings, reduced: boolean) => boolean, set: (v: boolean) => void): HTMLElement {
    const row = element('button', 'setting');
    row.type = 'button';
    row.setAttribute('role', 'switch');
    const state = element('span', 'switch');
    row.append(element('span', '', label), state);
    row.addEventListener('click', () => {
      this.actions.tap();
      set(row.getAttribute('aria-checked') !== 'true');
    });
    this.settingInputs.push((s, reduced) => {
      const on = get(s, reduced);
      row.setAttribute('aria-checked', String(on));
      state.textContent = on ? 'On' : 'Off';
    });
    return row;
  }
}

/** A smooth line through all stops. */
function routePath(): string {
  let d = `M${STOPS[0][0]} ${STOPS[0][1]}`;
  for (let i = 1; i < STOPS.length; i++) {
    const [x, y] = STOPS[i]!;
    const [px, py] = STOPS[i - 1]!;
    const mid = (x + px) / 2;
    d += ` C${mid} ${py} ${mid} ${y} ${x} ${y}`;
  }
  return d;
}
