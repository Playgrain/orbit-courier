import type { View } from '../render/view.ts';

export type AimKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

/** What the player can ask for. The game decides whether it applies. */
export interface InputTarget {
  /** False while a menu is open, so its buttons keep their normal keys. */
  readonly playing: boolean;
  readonly aiming: 'pointer' | 'keyboard' | null;
  anyInput(): void;
  dragStart(): boolean;
  dragMove(dx: number, dy: number, shift: boolean): void;
  touchMove(dx: number, dy: number, pxPerMs: number): void;
  release(): void;
  cancelAim(): void;
  aimKey(key: AimKey, down: boolean, fine: boolean): void;
  fineKeys(fine: boolean): void;
  toggleFreeze(): void;
  rewind(): void;
  restart(): void;
  fastForward(on: boolean): void;
  menu(): void;
  focusLost(): void;
}

/** Text fields of the level editor keep their keys. */
function isField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;
}

export function listen(canvas: HTMLCanvasElement, view: View, game: InputTarget): void {
  let pointer: number | null = null;
  let last = { x: 0, y: 0, time: 0 };

  const endDrag = () => {
    pointer = null;
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.anyInput();
    if (pointer !== null) {
      // A second finger cancels.
      game.cancelAim();
      endDrag();
      return;
    }
    if (e.button !== 0 || !e.isPrimary || !game.dragStart()) return;
    pointer = e.pointerId;
    last = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    if (e.buttons & 2) {
      game.cancelAim();
      endDrag();
      return;
    }
    const px = e.clientX - last.x;
    const py = e.clientY - last.y;
    const ms = Math.max(1, e.timeStamp - last.time);
    last = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    if (e.pointerType === 'touch') game.touchMove(px / view.scale, py / view.scale, Math.hypot(px, py) / ms);
    else game.dragMove(px / view.scale, py / view.scale, e.shiftKey);
  });

  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointer) return;
    endDrag();
    game.release();
  });

  canvas.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== pointer) return;
    endDrag();
    game.cancelAim();
  });

  window.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (pointer !== null) {
      game.cancelAim();
      endDrag();
    }
  });
  window.addEventListener(
    'wheel',
    (e) => {
      // Scrolling inside a menu is fine, zooming never is.
      const inMenu = e.target instanceof Element && e.target.closest('.scroll');
      if (!inMenu || e.ctrlKey) e.preventDefault();
    },
    { passive: false },
  );
  for (const name of ['gesturestart', 'dblclick', 'selectstart']) {
    window.addEventListener(name, (e) => {
      if (!isField(e.target)) e.preventDefault();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isField(e.target)) return;
    game.anyInput();
    if (e.key === 'Shift') game.fineKeys(true);
    if (!game.playing) {
      if (e.code === 'Escape' && !e.repeat) game.menu();
      return;
    }
    const onButton = document.activeElement instanceof HTMLButtonElement;
    let handled = true;
    switch (e.code) {
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        // The game repeats held keys itself, so the speed is the same on every computer.
        if (!e.repeat) game.aimKey(e.code, true, e.shiftKey);
        break;
      case 'Enter':
      case 'NumpadEnter':
        if (game.aiming === 'keyboard') game.release();
        else handled = !onButton;
        break;
      case 'Escape':
        if (e.repeat) break;
        if (game.aiming) {
          game.cancelAim();
          endDrag();
        } else game.menu();
        break;
      case 'Space':
        // A focused button keeps Space for itself.
        if (onButton) handled = false;
        else if (!e.repeat) game.toggleFreeze();
        break;
      case 'KeyZ':
      case 'Backspace':
        if (!e.repeat) {
          endDrag();
          game.rewind();
        }
        break;
      case 'KeyR':
        if (!e.repeat) {
          endDrag();
          game.restart();
        }
        break;
      case 'KeyF':
        game.fastForward(true);
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyF') game.fastForward(false);
    if (e.key === 'Shift') game.fineKeys(false);
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      game.aimKey(e.code, false, e.shiftKey);
    }
  });

  const lost = () => {
    endDrag();
    game.focusLost();
  };
  window.addEventListener('blur', lost);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lost();
  });
}
