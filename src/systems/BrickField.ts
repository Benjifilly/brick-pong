import { Brick } from '../entities/Brick';
import {
  LOGICAL_WIDTH, BRICK_ROWS, BRICK_COLS, BRICK_GAP,
  BRICK_TOP, BRICK_SIDE_PADDING, BRICK_HEIGHT, REINFORCED_ROWS,
  MOVING_ROW, MOVING_AMPLITUDE, MOVING_SPEED, SURPRISE_EVERY,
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

  /** Build the default solo grid: reinforced top rows, a moving row, scattered surprise, normal elsewhere. */
  static grid(): BrickField {
    const bricks: Brick[] = [];
    const available = LOGICAL_WIDTH - 2 * BRICK_SIDE_PADDING - (BRICK_COLS - 1) * BRICK_GAP;
    const bw = available / BRICK_COLS;
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const x = BRICK_SIDE_PADDING + c * (bw + BRICK_GAP);
        const y = BRICK_TOP + r * (BRICK_HEIGHT + BRICK_GAP);
        const box = { x, y, width: bw, height: BRICK_HEIGHT };
        if (r < REINFORCED_ROWS) {
          bricks.push(new Brick(box, 'reinforced'));
        } else if (r === MOVING_ROW) {
          bricks.push(new Brick(box, 'moving', { amplitude: MOVING_AMPLITUDE, speed: MOVING_SPEED, phase: c * 0.6 }));
        } else if ((r * BRICK_COLS + c) % SURPRISE_EVERY === 0) {
          bricks.push(new Brick(box, 'surprise'));
        } else {
          bricks.push(new Brick(box, 'normal'));
        }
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

  /** Advance moving bricks one step, keeping them inside the side walls. */
  update(dt: number): void {
    for (const b of this.bricks) {
      if (!b.alive || !b.moving) continue;
      b.update(dt);
      if (b.box.x < 0) b.box.x = 0;
      const maxX = LOGICAL_WIDTH - b.box.width;
      if (b.box.x > maxX) b.box.x = maxX;
    }
  }

  /**
   * Fireball mode: damage every alive brick the swept ball passes through this
   * step, WITHOUT reflecting or repositioning the ball. Returns all hits.
   */
  pierceBall(ball: Ball): BrickHit[] {
    const displacement = ball.pos.sub(ball.prev);
    const hits: BrickHit[] = [];
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, brick.box);
      if (hit) hits.push({ brick, destroyed: brick.hit() });
    }
    return hits;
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
