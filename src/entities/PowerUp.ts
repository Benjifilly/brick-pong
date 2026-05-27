import { Vector2 } from '../core/Vector2';
import type { AABB } from '../core/types';
import { POWERUP_SIZE, POWERUP_FALL_SPEED, LOGICAL_HEIGHT } from '../core/config';

export type PowerUpType = 'multiball' | 'grow' | 'shrink' | 'fireball' | 'magnet';

/** A capsule that falls from a destroyed surprise brick and is caught by the paddle. */
export class PowerUp {
  prev: Vector2;

  constructor(
    public pos: Vector2,
    public type: PowerUpType,
    public size: number = POWERUP_SIZE,
    public speed: number = POWERUP_FALL_SPEED,
  ) {
    this.prev = pos.clone();
  }

  integrate(dt: number): void {
    this.prev = this.pos.clone();
    this.pos = new Vector2(this.pos.x, this.pos.y + this.speed * dt);
  }

  get box(): AABB {
    return {
      x: this.pos.x - this.size / 2,
      y: this.pos.y - this.size / 2,
      width: this.size,
      height: this.size,
    };
  }

  intersects(other: AABB): boolean {
    const b = this.box;
    return b.x < other.x + other.width && b.x + b.width > other.x
        && b.y < other.y + other.height && b.y + b.height > other.y;
  }

  isOffscreen(): boolean {
    return this.pos.y - this.size / 2 > LOGICAL_HEIGHT;
  }

  renderPos(alpha: number): Vector2 {
    return this.prev.add(this.pos.sub(this.prev).scale(alpha));
  }
}

/** Map a uniform random value in [0,1) to a (weighted) power-up type. */
export function pickPowerUpType(r: number): PowerUpType {
  if (r < 0.25) return 'multiball';
  if (r < 0.45) return 'grow';
  if (r < 0.65) return 'fireball';
  if (r < 0.80) return 'magnet';
  return 'shrink';
}
