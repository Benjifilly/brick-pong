import { Brick, type BrickType } from '../entities/Brick';
import {
  LOGICAL_WIDTH, BRICK_ROWS, BRICK_COLS, BRICK_GAP,
  BRICK_TOP, BRICK_SIDE_PADDING, BRICK_HEIGHT, REINFORCED_ROWS,
} from '../core/config';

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
}
