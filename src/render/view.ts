import { FIELD_H, FIELD_W } from '../config.ts';
import type { Vec } from '../sim/types.ts';

/** Maps the 1600 x 900 playfield onto the screen. */
export class View {
  width = 1; // css px
  height = 1; // css px
  ratio = 1; // device px per css px
  scale = 1; // css px per world unit
  left = 0; // css px
  top = 0; // css px

  resize(canvas: HTMLCanvasElement): void {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(this.width * this.ratio);
    canvas.height = Math.round(this.height * this.ratio);
    // Wide, short screens have room for the buttons beside the playfield.
    // Others get a strip above it.
    const strip = this.width / this.height > 1.95 ? 0 : 64;
    this.scale = Math.min(this.width / FIELD_W, (this.height - strip) / FIELD_H);
    this.left = (this.width - FIELD_W * this.scale) / 2;
    this.top = strip + (this.height - strip - FIELD_H * this.scale) / 2;
  }

  /** Draw in world units from here on. */
  apply(ctx: CanvasRenderingContext2D, shake: Vec): void {
    const s = this.scale * this.ratio;
    ctx.setTransform(s, 0, 0, s, this.left * this.ratio + shake.x * s, this.top * this.ratio + shake.y * s);
  }
}
