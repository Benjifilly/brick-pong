import type { AABB } from '../core/types';

/** A horizontal paddle. Tracks horizontal velocity to impart spin. */
export class Paddle {
  prevX: number;
  vx = 0;

  constructor(
    public centerX: number,
    public readonly y: number,
    public width: number,
    public readonly height: number,
  ) {
    this.prevX = centerX;
  }

  get halfWidth(): number { return this.width / 2; }

  /** Move toward `axis` intent, clamping the centre to [minX, maxX]. */
  update(axis: number, speed: number, dt: number, minX: number, maxX: number): void {
    this.prevX = this.centerX;
    const target = this.centerX + axis * speed * dt;
    this.centerX = Math.max(minX, Math.min(maxX, target));
    this.vx = (this.centerX - this.prevX) / dt;
  }

  get box(): AABB {
    return { x: this.centerX - this.halfWidth, y: this.y, width: this.width, height: this.height };
  }

  /** Interpolated centre X for smooth rendering. */
  renderX(alpha: number): number {
    return this.prevX + (this.centerX - this.prevX) * alpha;
  }
}
