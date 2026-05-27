import { Brick, type BrickType } from '../entities/Brick';
import {
  LOGICAL_WIDTH, BRICK_ROWS, BRICK_COLS, BRICK_GAP,
  BRICK_TOP, BRICK_SIDE_PADDING, BRICK_HEIGHT, REINFORCED_ROWS,
} from '../core/config';
import { Ball } from '../entities/Ball';
import { reflect, sweptCircleAABB, type SweptHit } from '../physics/collision';

export interface BrickHit {
  brick: Brick;
  destroyed: boolean;
}

/** A wall of bricks plus ball-collision and bookkeeping. */
export class BrickField {
  constructor(public bricks: Brick[]) {}

  /** Build the default solo grid: reinforced top rows, normal below. */
  static grid(): BrickField {
    const bricks: Brick[] = [];
    const available = LOGICAL_WIDTH - 2 * BRICK_SIDE_PADDING - (BRICK_COLS - 1) * BRICK_GAP;
    const bw = available / BRICK_COLS;
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const x = BRICK_SIDE_PADDING + c * (bw + BRICK_GAP);
        const y = BRICK_TOP + r * (BRICK_HEIGHT + BRICK_GAP);
        const type: BrickType = r < REINFORCED_ROWS ? 'reinforced' : 'normal';
        bricks.push(new Brick({ x, y, width: bw, height: BRICK_HEIGHT }, type));
      }
    }
    return new BrickField(bricks);
  }

  /** Number of bricks still alive. */
  remaining(): number {
    let n = 0;
    for (const b of this.bricks) if (b.alive) n++;
    return n;
  }

  /**
   * Swept-collide the ball against the nearest alive brick over this step.
   * On contact: reposition the ball to the contact point, reflect its velocity,
   * and damage the brick. Returns the hit (and whether it destroyed the brick),
   * or null if nothing was hit.
   */
  collideBall(ball: Ball): BrickHit | null {
    const displacement = ball.pos.sub(ball.prev);
    let best: { brick: Brick; hit: SweptHit } | null = null;
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, brick.box);
      if (hit && (best === null || hit.t < best.hit.t)) best = { brick, hit };
    }
    if (best === null) return null;

    ball.pos = ball.prev.add(displacement.scale(best.hit.t));
    ball.vel = reflect(ball.vel, best.hit.normal);
    const destroyed = best.brick.hit();
    return { brick: best.brick, destroyed };
  }
}
