import { Sound } from './audio/audio.ts';
import { Game } from './game.ts';
import { listen } from './input/input.ts';
import { Effects } from './render/effects.ts';
import { Renderer } from './render/renderer.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ui = document.querySelector<HTMLElement>('#ui')!;

const effects = new Effects();
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
effects.reducedMotion = motion.matches;
motion.addEventListener('change', () => (effects.reducedMotion = motion.matches));

const renderer = new Renderer(canvas, effects);
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const game = new Game(ui, renderer, effects, new Sound());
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

// For automated play tests. Not part of the production build.
if (import.meta.env.DEV) Object.assign(window, { game });
