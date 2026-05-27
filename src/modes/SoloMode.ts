import { Ball } from '../entities/Ball';
import { Paddle } from '../entities/Paddle';
import { BrickField } from '../systems/BrickField';
import { ScoreSystem } from '../systems/ScoreSystem';
import { stepBall } from '../physics/Physics';
import { Vector2 } from '../core/Vector2';
import type { Renderer } from '../render/Renderer';
import type { Axis } from '../input/KeyState';
import { brickColor, drawHud, drawOverlay } from '../render/hud';
import {
  LOGICAL_WIDTH, BALL_RADIUS, BALL_SPEED,
  PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y, PADDLE_SPEED, PADDLE_MARGIN,
  STARTING_LIVES, LAUNCH_KEY,
} from '../core/config';

/** What SoloMode needs from the input layer (InputManager satisfies this structurally). */
export interface InputState {
  player1Axis: Axis;
  consumePress(key: string): boolean;
}

export type SoloState = 'ready' | 'playing' | 'won' | 'gameover';

/** Solo game: paddle vs a wall of bricks, with lives, score/combo, and a state machine. */
export class SoloMode {
  paddle: Paddle;
  ball: Ball;
  field: BrickField;
  score: ScoreSystem;
  lives: number;
  state: SoloState = 'ready';

  constructor(private input: InputState) {
    this.paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
    this.ball = new Ball(new Vector2(0, 0), new Vector2(0, 0), BALL_RADIUS);
    this.score = new ScoreSystem();
    this.field = BrickField.grid();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  /** Park the ball on the paddle and wait for launch. */
  private armBall(): void {
    this.ball.pos = new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2);
    this.ball.prev = this.ball.pos.clone();
    this.ball.vel = new Vector2(0, 0);
    this.state = 'ready';
  }

  private launch(): void {
    this.ball.vel = new Vector2(0.4, -0.92).normalize().scale(BALL_SPEED);
    this.state = 'playing';
  }

  private restart(): void {
    this.field = BrickField.grid();
    this.score.reset();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  update(dt: number): void {
    const minX = PADDLE_MARGIN + this.paddle.halfWidth;
    const maxX = LOGICAL_WIDTH - PADDLE_MARGIN - this.paddle.halfWidth;
    this.paddle.update(this.input.player1Axis, PADDLE_SPEED, dt, minX, maxX);

    if (this.state === 'ready') {
      // ball rides the paddle until launched
      this.ball.pos = new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2);
      this.ball.prev = this.ball.pos.clone();
      if (this.input.consumePress(LAUNCH_KEY)) this.launch();
      return;
    }

    if (this.state === 'won' || this.state === 'gameover') {
      if (this.input.consumePress(LAUNCH_KEY)) this.restart();
      return;
    }

    // playing
    const result = stepBall(this.ball, this.paddle, dt);
    if (result.paddleHit) this.score.registerPaddleHit();

    if (this.field.collideBall(this.ball)) this.score.registerBrickHit();

    if (this.field.remaining() === 0) {
      this.state = 'won';
      return;
    }

    if (result.lostBall) {
      this.lives -= 1;
      if (this.lives <= 0) this.state = 'gameover';
      else this.armBall();
    }
  }

  render(renderer: Renderer, alpha: number): void {
    renderer.clear('#0b0d12');
    const ctx = renderer.ctx;

    for (const b of this.field.bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = brickColor(b);
      ctx.fillRect(b.box.x, b.box.y, b.box.width, b.box.height);
    }

    ctx.fillStyle = '#7ef0d0';
    const px = this.paddle.renderX(alpha) - this.paddle.halfWidth;
    ctx.fillRect(px, this.paddle.y, this.paddle.width, this.paddle.height);

    const bp = this.ball.renderPos(alpha);
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, this.ball.radius, 0, Math.PI * 2);
    ctx.fill();

    drawHud(ctx, this.score.score, this.score.combo, this.lives);

    if (this.state === 'ready') {
      drawOverlay(ctx, 'Brick Pong', 'Espace pour lancer · ←/→ pour bouger');
    } else if (this.state === 'won') {
      drawOverlay(ctx, 'Gagné !', `Score ${this.score.score} · Espace pour rejouer`);
    } else if (this.state === 'gameover') {
      drawOverlay(ctx, 'Game Over', `Score ${this.score.score} · Espace pour rejouer`);
    }
  }
}
