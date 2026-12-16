import { Sound } from './audio/audio.ts';
import { Game } from './game.ts';
import { listen } from './input/input.ts';
import { Effects } from './render/effects.ts';
import { Renderer } from './render/renderer.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

const effects = new Effects();
const renderer = new Renderer(canvas, effects);
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const sound = new Sound();
const game = new Game(ui, renderer, effects, sound);
document.addEventListener('visibilitychange', () => sound.setHidden(document.hidden));
listen(canvas, renderer.view, game);

let last = performance.now();
function loop(now: number): void {
  // A long pause, such as a hidden tab, must not turn into a burst of steps.
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  game.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if (import.meta.env.DEV) {
  // Not part of the production build: the level editor, and access for automated play tests.
  void import('./editor/editor.ts').then((m) => m.startEditor(game, renderer.view));
  Object.assign(window, { game });
}
