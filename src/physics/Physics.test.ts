import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { Ball } from '../entities/Ball';
import { Paddle } from '../entities/Paddle';
import { stepBall } from './Physics';
import { LOGICAL_HEIGHT } from '../core/config';

function farPaddle(): Paddle {
  // a paddle parked off-screen so wall tests are unaffected
  return new Paddle(-1000, LOGICAL_HEIGHT - 48, 110, 16);
}

describe('stepBall', () => {
  it('reflects off the left wall (no paddle contact)', () => {
    const ball = new Ball(new Vector2(5, 300), new Vector2(-200, 0), 8);
    const result = stepBall(ball, farPaddle(), 1 / 120);
    expect(ball.vel.x).toBeGreaterThan(0);
    expect(ball.pos.x).toBeGreaterThanOrEqual(8);
    expect(result.paddleHit).toBe(false);
  });

  it('reflects off the top wall', () => {
    const ball = new Ball(new Vector2(400, 5), new Vector2(0, -200), 8);
    stepBall(ball, farPaddle(), 1 / 120);
    expect(ball.vel.y).toBeGreaterThan(0);
  });

  it('bounces upward off the paddle and reports paddleHit', () => {
    const paddle = new Paddle(400, 500, 110, 16);
    const ball = new Ball(new Vector2(400, 488), new Vector2(0, 400), 8);
    const result = stepBall(ball, paddle, 1 / 60);
    expect(ball.vel.y).toBeLessThan(0); // now travelling up
    expect(result.paddleHit).toBe(true);
  });

  it('reports a lost ball when it passes the floor', () => {
    const ball = new Ball(new Vector2(400, LOGICAL_HEIGHT + 20), new Vector2(0, 200), 8);
    const result = stepBall(ball, farPaddle(), 1 / 120);
    expect(result.lostBall).toBe(true);
  });
});
