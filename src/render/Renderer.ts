import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../core/config';

export interface Viewport {
  scale: number;   // logical units -> CSS pixels
  offsetX: number; // letterbox offset (CSS pixels)
  offsetY: number;
}

/** Fit the fixed logical canvas into the available CSS area, letterboxed. */
export function computeViewport(cssWidth: number, cssHeight: number): Viewport {
  const scale = Math.min(cssWidth / LOGICAL_WIDTH, cssHeight / LOGICAL_HEIGHT);
  const offsetX = (cssWidth - LOGICAL_WIDTH * scale) / 2;
  const offsetY = (cssHeight - LOGICAL_HEIGHT * scale) / 2;
  return { scale, offsetX, offsetY };
}

/** Owns the canvas, its transform, and basic clearing. Draws in logical units. */
export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  private viewport: Viewport = { scale: 1, offsetX: 0, offsetY: 0 };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** Match the backing store to CSS size × DPR and rebuild the transform. */
  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const cssW = this.canvas.clientWidth;
    const cssH = this.canvas.clientHeight;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.viewport = computeViewport(cssW, cssH);
    // logical units -> device pixels: DPR × scale, offset by the letterbox.
    const k = dpr * this.viewport.scale;
    this.ctx.setTransform(k, 0, 0, k, dpr * this.viewport.offsetX, dpr * this.viewport.offsetY);
  }

  /** Fill the logical play area and set a clip to prevent overdraw. */
  clear(background: string): void {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.ctx.clip();
    this.ctx.fillStyle = background;
    this.ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  /** Call after all drawing is done for the frame to release the clip. */
  endFrame(): void {
    this.ctx.restore();
  }
}
