import { describe, it, expect } from 'vitest';
import { ScoreSystem } from './ScoreSystem';

describe('ScoreSystem', () => {
  it('starts at zero', () => {
    const s = new ScoreSystem();
    expect(s.score).toBe(0);
    expect(s.combo).toBe(0);
  });

  it('chains bricks with a growing combo multiplier', () => {
    const s = new ScoreSystem();
    expect(s.registerBrickHit()).toBe(10); // combo 1 -> 10
    expect(s.registerBrickHit()).toBe(20); // combo 2 -> 20
    expect(s.score).toBe(30);
    expect(s.combo).toBe(2);
  });

  it('resets the combo (not the score) when the paddle is hit', () => {
    const s = new ScoreSystem();
    s.registerBrickHit(); // combo 1, score 10
    s.registerBrickHit(); // combo 2, score 30
    s.registerPaddleHit();
    expect(s.combo).toBe(0);
    expect(s.score).toBe(30);
    expect(s.registerBrickHit()).toBe(10); // combo restarts at 1
  });

  it('reset clears score and combo', () => {
    const s = new ScoreSystem();
    s.registerBrickHit();
    s.reset();
    expect(s.score).toBe(0);
    expect(s.combo).toBe(0);
  });
});
