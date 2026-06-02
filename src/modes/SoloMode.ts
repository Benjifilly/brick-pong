import { Ball } from '../entities/Ball';
import { Brick } from '../entities/Brick';
import { Paddle } from '../entities/Paddle';
import { BrickField, type BrickHit } from '../systems/BrickField';
import { ScoreSystem } from '../systems/ScoreSystem';
import { PowerUpSystem } from '../systems/PowerUpSystem';
import { PowerUp, pickPowerUpType, type PowerUpType } from '../entities/PowerUp';
import { stepBall } from '../physics/Physics';
import { sweptCircleAABB, reflect, type SweptHit } from '../physics/collision';
import { Vector2 } from '../core/Vector2';
import type { Renderer } from '../render/Renderer';
import type { Axis } from '../input/KeyState';
import { drawBrick, drawHud, drawLaunchGuide, drawOverlay, drawPowerUpCapsule } from '../render/hud';
import {
  LOGICAL_WIDTH, LOGICAL_HEIGHT, BALL_RADIUS, BALL_SPEED,
  PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y, PADDLE_SPEED, PADDLE_MARGIN,
  STARTING_LIVES, LAUNCH_KEY, MULTIBALL_SPREAD, MAX_BALLS,
} from '../core/config';

export interface InputState {
  player1Axis: Axis;
  consumePress(key: string): boolean;
}

export type SoloState = 'ready' | 'playing' | 'won' | 'gameover';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const wrap = (hit: BrickHit | null): BrickHit[] => (hit ? [hit] : []);
const LAUNCH_AIM_MAX_ANGLE = (42 * Math.PI) / 180;
const LAUNCH_AIM_SPEED = 1.55;
const launchVel = (phase: number): Vector2 => {
  const angle = Math.sin(phase) * LAUNCH_AIM_MAX_ANGLE;
  return new Vector2(Math.sin(angle), -Math.cos(angle)).scale(BALL_SPEED);
};
const releaseVel = (sign: number): Vector2 => new Vector2(sign * 0.4, -0.92).normalize().scale(BALL_SPEED);

export class SoloMode {
  paddle: Paddle;
  balls: Ball[] = [];
  capsules: PowerUp[] = [];
  field: BrickField;
  score: ScoreSystem;
  powerups = new PowerUpSystem();
  lives: number;
  state: SoloState = 'ready';
  private aimPhase = 0;

  botMode = false;
  onMenuHit?: (id: 'title' | 'play' | 'settings' | 'shop') => void;

  readonly menuColliders = [
    { id: 'title' as const, box: { x: 180, y: 60, width: 440, height: 120 } },
    { id: 'play' as const, box: { x: 240, y: 220, width: 320, height: 54 } },
    { id: 'settings' as const, box: { x: 240, y: 290, width: 320, height: 54 } },
    { id: 'shop' as const, box: { x: 240, y: 360, width: 320, height: 54 } },
  ];

  constructor(private input: InputState) {
    this.paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
    this.score = new ScoreSystem();
    this.field = BrickField.grid();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  private armBall(): void {
    const ball = new Ball(new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2), new Vector2(0, 0), BALL_RADIUS);
    this.balls = [ball];
    this.aimPhase = 0;
    this.state = 'ready';
  }

  private launch(): void {
    for (const b of this.balls) {
      b.stuck = false;
      b.vel = launchVel(this.aimPhase);
    }
    this.state = 'playing';
  }

  restart(): void {
    this.field = BrickField.grid();
    this.score.reset();
    this.powerups.reset();
    this.capsules = [];
    this.paddle.width = PADDLE_WIDTH;
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  private stick(ball: Ball): void {
    ball.stuck = true;
    ball.stuckOffsetX = clamp(ball.pos.x - this.paddle.centerX, -this.paddle.halfWidth, this.paddle.halfWidth);
    ball.vel = new Vector2(0, 0);
  }

  private glue(ball: Ball): void {
    ball.pos = new Vector2(
      clamp(this.paddle.centerX + ball.stuckOffsetX, this.paddle.halfWidth, LOGICAL_WIDTH - this.paddle.halfWidth),
      this.paddle.y - ball.radius - 2,
    );
    ball.prev = ball.pos.clone();
  }

  private releaseStuck(): void {
    for (const b of this.balls) {
      if (!b.stuck) continue;
      b.stuck = false;
      b.vel = releaseVel(b.stuckOffsetX >= 0 ? 1 : -1);
    }
  }

  private collect(type: PowerUpType): void {
    if (type === 'multiball') this.splitBalls();
    else this.powerups.activate(type);
  }

  private splitBalls(): void {
    const added: Ball[] = [];
    for (const b of this.balls) {
      if (this.balls.length + added.length >= MAX_BALLS) break;
      const base = b.vel.length() > 0 ? b.vel : launchVel(this.aimPhase);
      b.vel = base;
      b.stuck = false;
      for (const sign of [-1, 1]) {
        if (this.balls.length + added.length >= MAX_BALLS) break;
        added.push(new Ball(b.pos.clone(), base.rotate(sign * MULTIBALL_SPREAD), b.radius));
      }
    }
    this.balls.push(...added);
    if (this.state === 'ready') this.state = 'playing';
  }

  private spawnCapsule(brick: Brick): void {
    const cx = brick.box.x + brick.box.width / 2;
    const cy = brick.box.y + brick.box.height / 2;
    this.capsules.push(new PowerUp(new Vector2(cx, cy), pickPowerUpType(Math.random())));
  }

  update(dt: number): void {
    this.powerups.update(dt);
    this.paddle.width = PADDLE_WIDTH * this.powerups.paddleScale;
    const minX = PADDLE_MARGIN + this.paddle.halfWidth;
    const maxX = LOGICAL_WIDTH - PADDLE_MARGIN - this.paddle.halfWidth;
    this.paddle.centerX = clamp(this.paddle.centerX, minX, maxX);
    if (this.botMode) {
      let targetBall = this.balls[0];
      let minDist = Infinity;
      for (const b of this.balls) {
        if (b.vel.y > 0) {
          const dist = this.paddle.y - b.pos.y;
          if (dist > 0 && dist < minDist) {
            minDist = dist;
            targetBall = b;
          }
        }
      }
      if (!targetBall) {
        targetBall = this.balls[0];
      }
      if (targetBall) {
        const diff = targetBall.pos.x - this.paddle.centerX;
        const aiSpeed = PADDLE_SPEED * 0.95;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), aiSpeed * dt);
        this.paddle.centerX = clamp(this.paddle.centerX + step, minX, maxX);
      }
    } else {
      this.paddle.update(this.input.player1Axis, PADDLE_SPEED, dt, minX, maxX);
    }

    this.field.update(dt);

    if (this.state === 'ready') {
      this.aimPhase += dt * LAUNCH_AIM_SPEED;
      this.glue(this.balls[0]);
      if (this.botMode) {
        this.launch();
      } else if (this.input.consumePress(LAUNCH_KEY)) {
        this.launch();
      }
      return;
    }

    if (this.state === 'won' || this.state === 'gameover') {
      if (this.input.consumePress(LAUNCH_KEY)) this.restart();
      return;
    }

    if (this.input.consumePress(LAUNCH_KEY)) this.releaseStuck();

    for (const ball of this.balls) {
      if (ball.stuck) { this.glue(ball); continue; }
      const result = stepBall(ball, this.paddle, dt);
      if (result.paddleHit) {
        this.score.registerPaddleHit();
        if (this.powerups.magnet) this.stick(ball);
      }

      if (this.botMode) {
        const displacement = ball.pos.sub(ball.prev);
        let bestHit: { collider: typeof this.menuColliders[number], hit: SweptHit } | null = null;
        for (const col of this.menuColliders) {
          const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, col.box);
          if (hit && (bestHit === null || hit.t < bestHit.hit.t)) {
            bestHit = { collider: col, hit };
          }
        }
        if (bestHit) {
          ball.pos = ball.prev.add(displacement.scale(bestHit.hit.t));
          ball.vel = reflect(ball.vel, bestHit.hit.normal);
          ball.pos = ball.pos.add(bestHit.hit.normal.scale(0.1));
          this.onMenuHit?.(bestHit.collider.id);
        }
      }

      const hits = this.powerups.fireball ? this.field.pierceBall(ball) : wrap(this.field.collideBall(ball));
      for (const h of hits) {
        this.score.registerBrickHit();
        if (h.destroyed && h.brick.type === 'surprise') this.spawnCapsule(h.brick);
      }
    }

    this.balls = this.balls.filter((b) => b.stuck || b.pos.y - b.radius <= LOGICAL_HEIGHT);

    for (const cap of this.capsules) cap.integrate(dt);
    this.capsules = this.capsules.filter((cap) => {
      if (cap.intersects(this.paddle.box)) { this.collect(cap.type); return false; }
      return !cap.isOffscreen();
    });

    if (this.field.remaining() === 0) {
      if (this.botMode) {
        this.restart();
        this.botMode = true;
      } else {
        this.state = 'won';
      }
      return;
    }

    if (this.balls.length === 0) {
      if (this.botMode) {
        this.armBall();
        this.launch();
      } else {
        this.lives -= 1;
        if (this.lives <= 0) this.state = 'gameover';
        else this.armBall();
      }
    }
  }

  render(renderer: Renderer, alpha: number): void {
    renderer.clear('#0b0d12');
    const ctx = renderer.ctx;

    for (const b of this.field.bricks) {
      if (!b.alive) continue;
      drawBrick(ctx, b);
    }

    ctx.fillStyle = '#7ef0d0';
    const px = this.paddle.renderX(alpha) - this.paddle.halfWidth;
    ctx.fillRect(px, this.paddle.y, this.paddle.width, this.paddle.height);

    ctx.fillStyle = this.powerups.fireball ? '#ff7a59' : '#a78bfa';
    for (const ball of this.balls) {
      const bp = ball.renderPos(alpha);
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const cap of this.capsules) {
      const cp = cap.renderPos(alpha);
      drawPowerUpCapsule(ctx, cap.type, cp.x, cp.y, cap.size);
    }

    if (this.state === 'ready' && !this.botMode) {
      drawLaunchGuide(ctx, this.balls[0].renderPos(alpha), launchVel(this.aimPhase), this.aimPhase);
    }

    if (!this.botMode) {
      drawHud(ctx, this.score.score, this.score.combo, this.lives, this.powerups.activeEffects());
    }

    if (!this.botMode) {
      if (this.state === 'ready') {
        drawOverlay(ctx, 'Brick Pong', 'Espace pour lancer · ←/→ pour bouger');
      } else if (this.state === 'won') {
        drawOverlay(ctx, 'Gagné !', `Score ${this.score.score} · Espace pour rejouer`);
      } else if (this.state === 'gameover') {
        drawOverlay(ctx, 'Game Over', `Score ${this.score.score} · Espace pour rejouer`);
      }
    }

    renderer.endFrame();
  }
}
