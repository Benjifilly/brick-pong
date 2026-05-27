import { Vector2 } from '../core/Vector2';

/** A ball with position, velocity, and a remembered previous position. */
export class Ball {
  prev: Vector2;
  stuck = false;
  stuckOffsetX = 0;

  constructor(public pos: Vector2, public vel: Vector2, public radius: number) {
    this.prev = pos.clone();
  }

  /** Integrate position; remembers the previous position for interpolation. */
  integrate(dt: number): void {
    this.prev = this.pos.clone();
    this.pos = this.pos.add(this.vel.scale(dt));
  }

  /** Interpolated position for smooth rendering between physics steps. */
  renderPos(alpha: number): Vector2 {
    return this.prev.add(this.pos.sub(this.prev).scale(alpha));
  }
}
