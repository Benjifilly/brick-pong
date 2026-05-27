import type { AABB } from '../core/types';
import { NORMAL_HP, REINFORCED_HP } from '../core/config';

export type BrickType = 'normal' | 'reinforced' | 'moving' | 'surprise';

/** Horizontal oscillation parameters for a moving brick. */
export interface BrickMotion {
  amplitude: number; // max horizontal offset from the anchor (units)
  speed: number;     // angular speed (radians/second)
  phase: number;     // initial phase (radians)
}

/** A single destructible brick; may oscillate horizontally (moving) or drop a capsule (surprise). */
export class Brick {
  hp: number;
  private readonly anchorX: number;
  private t = 0;

  constructor(public box: AABB, public type: BrickType, private motion?: BrickMotion) {
    this.hp = type === 'reinforced' ? REINFORCED_HP : NORMAL_HP;
    this.anchorX = box.x;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  /** True for a brick that oscillates horizontally. */
  get moving(): boolean {
    return this.motion !== undefined;
  }

  /** Advance the oscillation (no-op for a static brick). */
  update(dt: number): void {
    if (!this.motion) return;
    this.t += dt;
    this.box.x = this.anchorX + this.motion.amplitude * Math.sin(this.motion.speed * this.t + this.motion.phase);
  }

  /** Apply one hit. Returns true if this hit destroyed the brick. */
  hit(): boolean {
    this.hp -= 1;
    return this.hp <= 0;
  }
}
