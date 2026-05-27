import { POINTS_PER_HIT } from '../core/config';

/** Tracks score and the combo multiplier (chained brick hits without paddle contact). */
export class ScoreSystem {
  score = 0;
  combo = 0;

  /** Register a brick hit: bump the combo, award POINTS_PER_HIT × combo. Returns points gained. */
  registerBrickHit(): number {
    this.combo += 1;
    const gained = POINTS_PER_HIT * this.combo;
    this.score += gained;
    return gained;
  }

  /** Ball touched the paddle: the combo chain ends. */
  registerPaddleHit(): void {
    this.combo = 0;
  }

  reset(): void {
    this.score = 0;
    this.combo = 0;
  }
}
