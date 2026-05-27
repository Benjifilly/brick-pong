import { GameLoop } from './core/GameLoop';
import { Renderer } from './render/Renderer';
import { InputManager } from './input/InputManager';
import { Ball } from './entities/Ball';
import { Paddle } from './entities/Paddle';
import { stepBall } from './physics/Physics';
import { Vector2 } from './core/Vector2';
import {
  PHYSICS_STEP, MAX_FRAME_DELTA, LOGICAL_WIDTH,
  BALL_RADIUS, BALL_SPEED, PADDLE_WIDTH, PADDLE_HEIGHT,
  PADDLE_Y, PADDLE_SPEED, PADDLE_MARGIN,
} from './core/config';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const input = new InputManager();

const paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
const ball = new Ball(new Vector2(0, 0), new Vector2(0, 0), BALL_RADIUS);

function launchVelocity(): Vector2 {
  // up and slightly to the side, normalised to the configured speed
  return new Vector2(0.4, -0.92).normalize().scale(BALL_SPEED);
}

function resetBall(): void {
  ball.pos = new Vector2(LOGICAL_WIDTH / 2, PADDLE_Y - 40);
  ball.prev = ball.pos.clone();
  ball.vel = launchVelocity();
}
resetBall();

function update(dt: number): void {
  const minX = PADDLE_MARGIN + paddle.halfWidth;
  const maxX = LOGICAL_WIDTH - PADDLE_MARGIN - paddle.halfWidth;
  paddle.update(input.player1Axis, PADDLE_SPEED, dt, minX, maxX);

  if (stepBall(ball, paddle, dt).lostBall) resetBall();
}

function render(alpha: number): void {
  renderer.clear('#0b0d12');
  const ctx = renderer.ctx;

  ctx.fillStyle = '#7ef0d0';
  const px = paddle.renderX(alpha) - paddle.halfWidth;
  ctx.fillRect(px, paddle.y, paddle.width, paddle.height);

  const bp = ball.renderPos(alpha);
  ctx.fillStyle = '#a78bfa';
  ctx.beginPath();
  ctx.arc(bp.x, bp.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
}

new GameLoop(PHYSICS_STEP, MAX_FRAME_DELTA, update, render).start();
