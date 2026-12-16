import type { StampName } from '../sim/types.ts';

const ICONS = {
  play: '<path d="M6 4l14 8-14 8z"/>',
  freeze: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  rewind: '<path d="M12 5v14L2 12zM22 5v14l-10-7z"/>',
  restart: '<path d="M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v4l7-5.500-7-5.500z"/>',
  fast: '<path d="M2 5l10 7-10 7zM12 5l10 7-10 7z"/>',
  menu: '<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>',
  back: '<path d="M15 4l3 3-5 5 5 5-3 3-8-8z"/>',
  next: '<path d="M9 4L6 7l5 5-5 5 3 3 8-8z"/>',
};
export type IconName = keyof typeof ICONS;

const STAMP_ICONS: Record<StampName, string> = {
  delivered: '<path d="M4 12.500l5.500 5.500L20 7" fill="none" stroke="currentColor" stroke-width="3.500"/>',
  thrifty: '<path d="M12 3c4 5.500 6 8.500 6 11.500a6 6 0 0 1-12 0C6 11.500 8 8.500 12 3z"/>',
  scenic: '<path d="M2 19L9 7l5 8 2.500-3L22 19z"/><circle cx="17.500" cy="6.500" r="2.500"/>',
};
export const STAMP_NAMES: Record<StampName, string> = { delivered: 'Delivered', thrifty: 'Thrifty', scenic: 'Scenic' };

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}

export function iconSvg(name: IconName): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
}

export function stamp(name: StampName, earned: boolean): HTMLElement {
  const e = element('i', earned ? 'stamp earned' : 'stamp');
  e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${STAMP_ICONS[name]}</svg>`;
  return e;
}

/** Makes buttons that click and give the keyboard back to the game. */
export class Buttons {
  private readonly tap: () => void;

  constructor(tap: () => void) {
    this.tap = tap;
  }

  text(label: string, onClick: () => void, className = ''): HTMLButtonElement {
    const b = element('button', className, label);
    b.type = 'button';
    b.addEventListener('click', (e) => {
      this.tap();
      onClick();
      if (e.detail > 0) b.blur();
    });
    return b;
  }

  icon(name: IconName, label: string, onClick: () => void = () => {}): HTMLButtonElement {
    const b = this.text('', onClick, 'icon');
    b.innerHTML = iconSvg(name);
    b.setAttribute('aria-label', label);
    b.title = label;
    return b;
  }
}
