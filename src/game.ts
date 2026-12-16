import type { Sound } from './audio/audio.ts';
import { coach, type Coaching } from './coach.ts';
import { FAST_FORWARD, FINALE_SPEED, FINALE_TICKS, HINT_AFTER, KEY_HOLD_DELAY, KEY_POWER, KEY_TURN, MAX_BURN, MIN_AIM, STUCK_SECONDS, TICKS_PER_SECOND } from './config.ts';
import { Flight } from './flight.ts';
import { Aim } from './input/aim.ts';
import type { AimKey, InputTarget } from './input/input.ts';
import { missingFor, nextUnsolved } from './levels/chapters.ts';
import { LEVELS } from './levels/index.ts';
import type { Effects } from './render/effects.ts';
import type { Renderer } from './render/renderer.ts';
import { burnCost, legalBurn } from './sim/burn.ts';
import type { Assist } from './sim/assist.ts';
import { positionAt, prepareLevel } from './sim/level.ts';
import { secondsLeft } from './sim/step.ts';
import { earnedStamps } from './sim/stamps.ts';
import type { Burn, LevelDef, SimEvent, Tip, Vec } from './sim/types.ts';
import { predict } from './sim/predict.ts';
import { emptySave, loadSave, recordWin, storeSave, type Save, type Settings } from './storage.ts';
import { Hud, type HudActions, type Message, type MessageButton } from './ui/hud.ts';
import { Screens, type ScreenActions, type ScreenName } from './ui/screens.ts';

const RESULTS_DELAY = 1.1; // s between the last stamp and the results
const KEY_AIM_START = 60; // fuel, when aiming starts with the keyboard

/** Connects the flight to input, drawing, sound and menus. */
export class Game implements InputTarget, HudActions, ScreenActions {
  flight: Flight;
  private levelIndex = 0;
  private aim: Aim | null = null;
  private aimStep = 0;
  /** Arrow keys held down, with the seconds each has been held. */
  private heldKeys = new Map<AimKey, number>();
  /** Open screens, the one on top last. Empty while a level is on screen. */
  private stack: ScreenName[] = ['title'];
  private finale = false;
  private save: Save = loadSave();
  /** True while the level editor is open. It takes over the screen. */
  editing = false;
  /** An edited level that must not count toward progress. */
  private trial = false;
  private fast = false;
  private ticksDue = 0;
  private time = 0;
  private wonFor = 0;
  private resultsShown = false;
  /** Teaching tips already dealt with in this level. */
  private tipsDone = new Set<Tip>();
  /** Per level: failed flights in earlier visits, and how many of the three hints were taken. */
  private help = new Map<string, { failures: number; hints: number }>();
  /** True while a stored solution flies by itself. */
  private demo = false;
  private readonly hud: Hud;
  private readonly screens: Screens;
  private readonly systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly renderer: Renderer;
  private readonly effects: Effects;
  private readonly sound: Sound;

  constructor(root: HTMLElement, renderer: Renderer, effects: Effects, sound: Sound) {
    this.renderer = renderer;
    this.effects = effects;
    this.sound = sound;
    this.hud = new Hud(root, this);
    this.screens = new Screens(root, this);
    this.systemMotion.addEventListener('change', () => this.applySettings());
    this.applySettings();
    this.flight = new Flight(prepareLevel(LEVELS[0]!));
    this.openLevel(nextUnsolved(this.save));
    this.openScreen('title');
  }

  // --- Main loop ---

  frame(dt: number): void {
    this.time += dt;
    this.repeatHeldKeys(dt);
    if (this.stack[0] === 'title') {
      this.sound.update(false);
      this.renderer.drawTitle(this.screens.title.getBoundingClientRect(), this.time);
      return;
    }
    const { flight } = this;
    this.finale = this.nearFinale();
    if (!flight.frozen) {
      const speed = this.fast ? FAST_FORWARD : this.finale ? FINALE_SPEED : 1;
      this.ticksDue += dt * TICKS_PER_SECOND * speed;
      while (this.ticksDue >= 1 && !flight.frozen) {
        this.ticksDue -= 1;
        this.flyDemo();
        for (const event of flight.tick()) this.onEvent(event);
        this.tickClocks();
      }
    }
    if (flight.frozen) this.ticksDue = 0;
    this.effects.update(dt);

    if (flight.state.status === 'won' && !this.resultsShown && !this.demo) {
      this.wonFor += dt;
      if (this.wonFor >= RESULTS_DELAY) {
        this.resultsShown = true;
        this.showResults();
      }
    }

    this.sound.update(flight.frozen && flight.state.status !== 'won');
    const burn = this.aimedBurn();
    const { ax, ay, status } = flight.state;
    this.sound.gravity(status === 'flying' && !flight.frozen ? Math.hypot(ax, ay) : 0);
    this.sound.cloud(status === 'flying' && !flight.frozen && this.inCloud() ? Math.hypot(flight.state.vx, flight.state.vy) / 200 : 0);
    this.hud.update(flight, burn, this.fast);
    const coaching = this.coaching(burn);
    this.hud.setMessage(this.message(coaching));
    this.renderer.draw({
      flight,
      blend: this.ticksDue,
      burn,
      fineAim: this.aim?.fine ?? false,
      hint: this.hintArrow(),
      coaching: coaching !== null,
      demo: coaching?.demo ? { burn: coaching.demo, sign: this.dragSign } : null,
      finale: this.finale || (flight.state.status === 'won' && this.wonFor < RESULTS_DELAY - 0.35),
      dt,
      time: this.time,
    });
  }

  /** Express packages tick once per second, louder near the end. */
  private tickClocks(): void {
    const { level, state } = this.flight;
    if (state.status !== 'flying') return;
    level.def.packages.forEach((p, i) => {
      if (p.kind !== 'express' || state.packages[i] === 'delivered') return;
      if ((state.tick - state.launchTick) % TICKS_PER_SECOND === 0) this.sound.clock(secondsLeft(level, state, i) <= 3);
    });
  }

  private inCloud(): boolean {
    const { level, state } = this.flight;
    return level.clouds.some((c) => {
      const at = positionAt(c.path, state.tick);
      return Math.hypot(at.x - state.x, at.y - state.y) < c.radius;
    });
  }

  /** Time slows down just before the last delivery. Only the clock on the wall changes, never the flight. */
  private nearFinale(): boolean {
    const { state, level, frozen } = this.flight;
    if (frozen || this.fast || this.effects.reducedMotion || state.status !== 'flying') return false;
    if (state.packages.filter((p) => p !== 'delivered').length !== 1 || !state.packages.includes('carried')) return false;
    return predict(level, state, FINALE_TICKS, null).end.status === 'won';
  }

  private showResults(): void {
    const { flight } = this;
    const { def } = flight.level;
    const earned = earnedStamps(def, flight.state);
    const save = this.trial ? emptySave() : this.save;
    if (!this.trial) save.taught = true;
    const fresh = recordWin(save, def, flight.state, flight.burns, earned);
    if (!this.trial) storeSave(save);
    this.screens.showResults({
      flight,
      earned,
      fresh,
      all: save.levels[def.id]!.stamps,
      bestFuel: save.levels[def.id]!.bestFuel,
      hasNext: !this.trial && this.nextIsOpen(),
      finale: !this.trial && this.levelIndex === LEVELS.length - 1,
      still: this.effects.reducedMotion,
    });
  }

  private nextIsOpen(): boolean {
    const next = LEVELS[this.levelIndex + 1];
    return next !== undefined && missingFor(next.chapter, this.save) === 0;
  }

  private onEvent(event: SimEvent | Assist): void {
    const { flight, effects, sound } = this;
    if (event.type === 'pickup') {
      effects.pickup(event);
      sound.pickup();
      this.finishTips('pickup');
    } else if (event.type === 'assist') {
      effects.speedChange(event, event.delta);
      sound.assist(event.delta);
    } else if (event.type === 'postcard') {
      effects.pickup(event);
      sound.postcard();
    } else if (event.type === 'delivery') {
      effects.delivery(event, 'DELIVERED');
      sound.delivery();
    } else if (event.type === 'can') {
      effects.pickup(event);
      effects.note(event, `+${flight.level.def.cans![event.index]!.fuel} fuel`);
      sound.can();
    } else if (event.type === 'tooFast') {
      effects.note(event, 'Too fast');
      sound.tooFast();
    } else if (event.type === 'wormhole') {
      effects.wormhole(event, event.exit);
      sound.wormhole();
    } else if (event.type === 'spoiled') {
      effects.note(event, flight.level.def.packages[event.index]!.kind === 'express' ? 'Too late' : 'Melted');
      sound.spoiled();
    } else if (event.type === 'won') {
      sound.allDelivered();
      this.finishTips('win');
    } else if (event.type === 'crash') {
      effects.crash(event, { x: flight.state.vx, y: flight.state.vy });
      sound.crash();
    } else {
      sound.cancel();
    }
  }

  /** The one-time introduction, on the first level until it is delivered. */
  private coaching(burn: Vec | null): Coaching | null {
    if (this.save.taught || this.levelIndex !== 0 || this.trial || this.editing || this.demo || this.hintsTaken > 0) return null;
    return coach(this.flight, burn);
  }

  private message(coaching: Coaching | null): Message {
    const { flight } = this;
    const { state, level } = flight;
    if (this.editing) return null;
    const stop = { label: 'My turn', run: () => this.restart(), primary: true };
    if (this.demo) return { text: state.status === 'won' ? 'That is one way to do it.' : 'Watch one way to do it.', buttons: [stop] };
    if (state.status === 'won') return null;
    const retry = [
      { label: 'Rewind', run: () => this.rewind(), primary: true },
      { label: 'Restart', run: () => this.restart() },
      ...this.hintButtons(),
    ];
    if (state.status === 'spoiled') {
      const late = level.def.packages.some((p, i) => p.kind === 'express' && secondsLeft(level, state, i) <= 0);
      return { text: late ? 'Too late. The customer has gone to bed.' : 'The ice cream is soup now.', buttons: retry };
    }
    if (state.status === 'crashed') return { text: 'Mail everywhere. Try that again?', buttons: retry };
    if (state.status === 'lost') return { text: 'Too far out. Nobody lives there.', buttons: retry };
    const stuck = state.status === 'flying' && (state.fuel < 1 || state.burns === level.def.maxBurns);
    if (stuck && state.tick - state.progressTick > STUCK_SECONDS * TICKS_PER_SECOND) {
      return { text: state.fuel < 1 ? 'The tank is empty. Rewind whenever you like.' : 'No burns left. Rewind whenever you like.', buttons: retry };
    }
    if (coaching) {
      const buttons = coaching.rewind ? [{ label: 'Rewind', run: () => this.rewind(), primary: true }] : this.hintButtons();
      return { text: coaching.text, buttons };
    }
    const tip = level.def.tips.find((t) => !this.tipsDone.has(t));
    if (state.status === 'docked') {
      const hints = this.hintsTaken;
      const wait = Math.round(this.firstBurn.tick / 12) / 10;
      const when = wait >= 0.3 ? `Wait ${wait} s at the dock, then burn this way.` : 'Start with a burn this way.';
      const text = hints >= 2 ? `${level.def.hint} ${when}` : hints === 1 ? level.def.hint : (tip?.text ?? '');
      return { slip: level.def.slip, text, buttons: this.hintButtons() };
    }
    return tip ? { text: tip.text } : null;
  }

  // --- Hints ---

  private get hintsTaken(): number {
    return this.help.get(this.flight.level.def.id)?.hints ?? 0;
  }

  private get firstBurn(): Burn {
    return this.flight.level.def.solutions.delivered[0] ?? { tick: 0, dx: 0, dy: 0 };
  }

  /** First the idea, then the first burn, then a whole flight. Offered quietly after several failures. */
  private hintButtons(): MessageButton[] {
    const { flight, hintsTaken } = this;
    const { id, solutions } = flight.level.def;
    const failures = (this.help.get(id)?.failures ?? 0) + flight.failures + (flight.ended ? 1 : 0);
    if (this.trial || solutions.delivered.length === 0 || (failures < HINT_AFTER && hintsTaken === 0)) return [];
    const label = ['Hint', 'Show the first burn', 'Watch a solution', 'Watch again'][hintsTaken]!;
    return [{ label, run: () => this.takeHint() }];
  }

  private takeHint(): void {
    const { id } = this.flight.level.def;
    const help = this.help.get(id) ?? { failures: 0, hints: 0 };
    const hints = Math.min(3, help.hints + 1);
    this.help.set(id, { ...help, hints });
    if (this.flight.state.status !== 'docked' || this.flight.state.tick > 0) this.restart();
    if (hints < 3) return;
    this.demo = true;
    this.flight.frozen = false;
  }

  private hintArrow(): Vec | null {
    if (this.hintsTaken < 2 || this.demo || this.flight.state.status !== 'docked') return null;
    return { x: this.firstBurn.dx, y: this.firstBurn.dy };
  }

  /** Fire the burns of the stored solution at their ticks. */
  private flyDemo(): void {
    if (!this.demo) return;
    const { flight } = this;
    const next = flight.level.def.solutions.delivered[flight.burns.length];
    if (next && flight.state.tick === next.tick) this.fire({ x: next.dx, y: next.dy });
  }

  private finishTips(until: Tip['until']): void {
    for (const tip of this.flight.level.def.tips) if (tip.until === until) this.tipsDone.add(tip);
  }

  /** The rounded burn the current aim would fire, or null. */
  private aimedBurn(): Vec | null {
    if (!this.aim || this.aim.cancels) return null;
    const sign = this.aim.source === 'pointer' ? this.dragSign : 1;
    return legalBurn(this.aim.x * sign, this.aim.y * sign, this.flight.state.fuel);
  }

  /** -1 when the player pulls back like a slingshot. */
  private get dragSign(): number {
    return this.save.settings.slingshot ? -1 : 1;
  }

  /** Quiet clicks while the strength changes. */
  private aimSound(): void {
    const burn = this.aimedBurn();
    const step = burn ? Math.floor(burnCost(burn) / 20) : 0;
    if (step !== this.aimStep) this.sound.aimTick(step / 10);
    this.aimStep = step;
  }

  // --- Input ---

  get playing(): boolean {
    return this.stack.length === 0 && !this.editing;
  }

  get aiming(): 'pointer' | 'keyboard' | null {
    return this.aim?.source ?? null;
  }

  anyInput(): void {
    this.sound.start();
  }

  dragStart(): boolean {
    if (!this.playing || this.demo || !this.flight.startAim()) return false;
    this.aim = new Aim('pointer');
    this.aimStep = 0;
    this.sound.aimStart();
    return true;
  }

  dragMove(dx: number, dy: number, shift: boolean): void {
    if (this.aim?.source !== 'pointer') return;
    this.aim.drag(dx, dy, shift);
    this.aimSound();
  }

  touchMove(dx: number, dy: number, pxPerMs: number): void {
    if (this.aim?.source !== 'pointer') return;
    this.aim.touch(dx, dy, pxPerMs);
    this.aimSound();
  }

  aimKey(key: AimKey, down: boolean, fine: boolean): void {
    if (!down) {
      this.heldKeys.delete(key);
      return;
    }
    if (this.aim?.source === 'pointer') return;
    if (!this.aim) {
      if (this.demo || !this.flight.startAim()) return;
      const { status, vx, vy } = this.flight.state;
      const speed = Math.hypot(vx, vy);
      const start =
        status === 'flying' && speed > 0
          ? { x: (vx / speed) * KEY_AIM_START, y: (vy / speed) * KEY_AIM_START }
          : { x: KEY_AIM_START, y: 0 };
      this.aim = new Aim('keyboard', start);
      this.sound.aimStart();
    }
    this.aim.fine = fine;
    this.heldKeys.set(key, 0);
    this.moveAim(key, fine ? KEY_TURN.fineTap : KEY_TURN.tap, fine ? KEY_POWER.fineTap : KEY_POWER.tap);
  }

  fineKeys(fine: boolean): void {
    if (this.aim?.source === 'keyboard') this.aim.fine = fine;
  }

  private repeatHeldKeys(dt: number): void {
    if (this.aim?.source !== 'keyboard') {
      this.heldKeys.clear();
      return;
    }
    const { fine } = this.aim;
    for (const [key, held] of this.heldKeys) {
      this.heldKeys.set(key, held + dt);
      if (held < KEY_HOLD_DELAY) continue;
      this.moveAim(key, (fine ? KEY_TURN.fineHold : KEY_TURN.hold) * dt, (fine ? KEY_POWER.fineHold : KEY_POWER.hold) * dt);
    }
  }

  private moveAim(key: AimKey, degrees: number, power: number): void {
    if (!this.aim) return;
    if (key === 'ArrowLeft') this.aim.turn(-degrees);
    else if (key === 'ArrowRight') this.aim.turn(degrees);
    else {
      const most = Math.min(MAX_BURN, Math.max(this.flight.state.fuel, MIN_AIM));
      this.aim.stretch(key === 'ArrowUp' ? power : -power, most);
    }
    this.aimSound();
  }

  release(): void {
    const burn = this.aimedBurn();
    if (!burn) {
      this.cancelAim();
      return;
    }
    this.aim = null;
    this.fire(burn);
  }

  private fire(burn: Vec): void {
    const { flight } = this;
    flight.fire(burn);
    this.effects.burn(flight.state, burn);
    this.renderer.burned(burn);
    this.sound.burn(burnCost(burn) / MAX_BURN);
    this.finishTips('launch');
    if (flight.state.burns > 1) this.finishTips('secondBurn');
  }

  cancelAim(): void {
    if (!this.aim) return;
    this.aim = null;
    this.flight.cancelAim();
    this.sound.cancel();
  }

  toggleFreeze(): void {
    if (this.flight.ended || this.flight.aiming) return;
    this.flight.toggleFreeze();
    this.finishTips('play');
    this.sound.freeze(this.flight.frozen);
  }

  rewind(): void {
    this.aim = null;
    if (this.demo) this.flight.restart();
    else this.flight.rewind();
    this.afterRewind();
  }

  restart(): void {
    this.aim = null;
    this.flight.restart();
    this.afterRewind();
  }

  private afterRewind(): void {
    if (this.demo) {
      // A watched flight is not an attempt of the player.
      this.demo = false;
      this.flight.attempts = [];
      this.flight.failures = 0;
    }
    this.ticksDue = 0;
    this.wonFor = 0;
    this.resultsShown = false;
    this.screens.showResults(null);
    this.effects.clear();
    this.sound.rewind();
  }

  fastForward(on: boolean): void {
    this.fast = on;
  }

  focusLost(): void {
    this.cancelAim();
    this.fast = false;
    this.heldKeys.clear();
    if (!this.flight.ended) this.flight.frozen = true;
  }

  // --- Menus ---

  /** Opens the menu, or closes the top screen. */
  menu(): void {
    if (this.editing || this.stack.at(-1) === 'title') return;
    if (this.stack.length > 0) this.back();
    else this.openScreen('menu');
  }

  openScreen(name: ScreenName): void {
    this.cancelAim();
    if (!this.flight.ended) this.flight.frozen = true;
    if (name === 'title') {
      this.stack = [];
      this.sound.gravity(0);
      this.sound.cloud(0);
      this.sound.setChapter(0);
    }
    this.stack.push(name);
    this.refreshScreens();
  }

  back(): void {
    this.stack.pop();
    this.refreshScreens();
  }

  /** From the title screen: go on at the next unsolved level. */
  play(): void {
    this.openLevel(nextUnsolved(this.save));
  }

  openLevel(index: number): void {
    this.levelIndex = index;
    this.trial = false;
    this.load(LEVELS[index]!);
  }

  /** Fly an edited level without touching saved progress. Throws if its data is broken. */
  openTrial(def: LevelDef): void {
    const level = prepareLevel(def);
    this.trial = true;
    this.load(level.def);
  }

  private load(def: LevelDef): void {
    const old = this.flight.level.def.id;
    const help = this.help.get(old) ?? { failures: 0, hints: 0 };
    this.help.set(old, { ...help, failures: help.failures + this.flight.failures });
    this.demo = false;
    this.flight = new Flight(prepareLevel(def));
    this.aim = null;
    this.tipsDone.clear();
    this.ticksDue = 0;
    this.wonFor = 0;
    this.resultsShown = false;
    this.stack = [];
    this.sound.setChapter(def.chapter);
    this.effects.clear();
    this.hud.setLevel(def);
    this.screens.showResults(null);
    this.refreshScreens();
  }

  next(): void {
    if (this.nextIsOpen()) this.openLevel(this.levelIndex + 1);
  }

  changeSettings(changes: Partial<Settings>): void {
    Object.assign(this.save.settings, changes);
    storeSave(this.save);
    this.applySettings();
    this.refreshScreens();
  }

  private applySettings(): void {
    const { settings } = this.save;
    this.effects.reducedMotion = settings.reducedMotion ?? this.systemMotion.matches;
    this.sound.setVolumes(settings.music, settings.effects);
    this.renderer.longer = settings.longer;
    this.renderer.trails = settings.trails;
    this.renderer.setContrast(settings.contrast);
    document.documentElement.classList.toggle('contrast', settings.contrast);
    document.documentElement.classList.toggle('still', this.effects.reducedMotion);
  }

  eraseProgress(): void {
    this.save.levels = {};
    storeSave(this.save);
  }

  tap(): void {
    this.sound.start();
    this.sound.tap();
  }

  private refreshScreens(): void {
    this.screens.show(this.stack.at(-1) ?? null, this.save, this.flight.level.def, this.effects.reducedMotion);
    this.hud.show(this.stack[0] !== 'title');
  }
}
