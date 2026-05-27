import { Vector2 } from '../core/Vector2';
import { reflect, sweptCircleAABB, paddleBounce } from './collision';
import { Ball } from '../entities/Ball';
import { Paddle } from '../entities/Paddle';
import {
  LOGICAL_WIDTH, LOGICAL_HEIGHT, BALL_SPEED,
  MAX_BOUNCE_ANGLE, PADDLE_SPIN_FACTOR,
} from '../core/config';

export interface StepResult {
  lostBall: boolean;  // the ball fell past the bottom edge
  paddleHit: boolean; // the ball bounced off the paddle this step
}

/**
 * Advance one ball by a single fixed step: integrate, bounce off the left,
 * right, and top walls, and bounce off the paddle (swept, so it cannot tunnel
 * through at speed). Returns whether the ball was lost off the bottom.
 */
export function stepBall(ball: Ball, paddle: Paddle, dt: number): StepResult {
  ball.integrate(dt);
  let paddleHit = false;

  if (ball.pos.x - ball.radius < 0) {
    ball.pos.x = ball.radius;
    ball.vel = reflect(ball.vel, new Vector2(1, 0));
  } else if (ball.pos.x + ball.radius > LOGICAL_WIDTH) {
    ball.pos.x = LOGICAL_WIDTH - ball.radius;
    ball.vel = reflect(ball.vel, new Vector2(-1, 0));
  }

  if (ball.pos.y - ball.radius < 0) {
    ball.pos.y = ball.radius;
    ball.vel = reflect(ball.vel, new Vector2(0, 1));
  }

  // Paddle only matters while the ball is descending.
  if (ball.vel.y > 0) {
    const displacement = ball.pos.sub(ball.prev);
    const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, paddle.box);
    if (hit && hit.normal.y < 0) {
      ball.pos = ball.prev.add(displacement.scale(hit.t));
      ball.vel = paddleBounce(
        ball.pos.x, paddle.centerX, paddle.halfWidth, paddle.vx,
        BALL_SPEED, MAX_BOUNCE_ANGLE, PADDLE_SPIN_FACTOR,
      );
      paddleHit = true;
    }
  }

  const lostBall = ball.pos.y - ball.radius > LOGICAL_HEIGHT;
  return { lostBall, paddleHit };
}
