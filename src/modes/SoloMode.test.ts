import { describe, it, expect } from 'vitest';
import { SoloMode } from './SoloMode';
import { BrickField } from '../systems/BrickField';
import { Ball } from '../entities/Ball';
import { Brick } from '../entities/Brick';
import { PowerUp } from '../entities/PowerUp';
import { Vector2 } from '../core/Vector2';
import { LOGICAL_HEIGHT, LAUNCH_KEY, STARTING_LIVES } from '../core/config';

class FakeInput {
  player1Axis: -1 | 0 | 1 = 0;
  private queued = new Set<string>();
  queuePress(key: string): void { this.queued.add(key); }
  consumePress(key: string): boolean {
    if (!this.queued.has(key)) return false;
    this.queued.delete(key);
    return true;
  }
}

describe('SoloMode', () => {
  it('starts ready with full lives and a full field', () => {
    const mode = new SoloMode(new FakeInput());
    expect(mode.state).toBe('ready');
    expect(mode.lives).toBe(STARTING_LIVES);
    expect(mode.field.remaining()).toBeGreaterThan(0);
  });

  it('launches the ball on the launch key', () => {
    const input = new FakeInput();
    const mode = new SoloMode(input);
    input.queuePress(LAUNCH_KEY);
    mode.update(1 / 120);
    expect(mode.state).toBe('playing');
    expect(mode.balls[0].vel.length()).toBeGreaterThan(0);
  });

  it('wins when the field is cleared', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.field = new BrickField([]);
    mode.update(1 / 120);
    expect(mode.state).toBe('won');
  });

  it('loses a life when all balls fall, ending at zero lives', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 1;
    const ball = mode.balls[0];
    ball.pos = new Vector2(400, LOGICAL_HEIGHT + 30);
    ball.prev = ball.pos.clone();
    ball.vel = new Vector2(0, 200);
    mode.update(1 / 120);
    expect(mode.lives).toBe(0);
    expect(mode.state).toBe('gameover');
  });

  it('re-arms (ready) after losing a life when lives remain', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 2;
    const ball = mode.balls[0];
    ball.pos = new Vector2(400, LOGICAL_HEIGHT + 30);
    ball.prev = ball.pos.clone();
    ball.vel = new Vector2(0, 200);
    mode.update(1 / 120);
    expect(mode.lives).toBe(1);
    expect(mode.state).toBe('ready');
  });

  it('keeps the life while at least one ball survives', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 1;
    const falling = new Ball(new Vector2(400, LOGICAL_HEIGHT + 30), new Vector2(0, 200), 8);
    const alive = new Ball(new Vector2(400, 300), new Vector2(0, -200), 8);
    mode.balls = [falling, alive];
    mode.update(1 / 120);
    expect(mode.balls.length).toBe(1);
    expect(mode.lives).toBe(1);
    expect(mode.state).toBe('playing');
  });

  it('restarts from game over on the launch key', () => {
    const input = new FakeInput();
    const mode = new SoloMode(input);
    mode.state = 'gameover';
    mode.lives = 0;
    input.queuePress(LAUNCH_KEY);
    mode.update(1 / 120);
    expect(mode.state).toBe('ready');
    expect(mode.lives).toBe(STARTING_LIVES);
    expect(mode.field.remaining()).toBeGreaterThan(0);
  });
});

describe('SoloMode power-ups', () => {
  it('a destroyed surprise brick drops a capsule', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    const brick = new Brick({ x: 380, y: 150, width: 60, height: 20 }, 'surprise');
    mode.field = new BrickField([brick]);
    const ball = new Ball(new Vector2(410, 120), new Vector2(0, 6000), 8);
    mode.balls = [ball];
    mode.update(1 / 120);
    expect(mode.capsules.length).toBe(1);
  });

  it('catching a multiball capsule adds balls', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.field = new BrickField([new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal')]);
    mode.balls = [new Ball(new Vector2(400, 300), new Vector2(0, -200), 8)];
    mode.capsules = [new PowerUp(new Vector2(mode.paddle.centerX, mode.paddle.y), 'multiball')];
    mode.update(1 / 120);
    expect(mode.balls.length).toBeGreaterThan(1);
  });

  it('catching a grow capsule widens the paddle (next frame)', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.field = new BrickField([new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal')]);
    mode.balls = [new Ball(new Vector2(400, 300), new Vector2(0, -200), 8)];
    const before = mode.paddle.width;
    mode.capsules = [new PowerUp(new Vector2(mode.paddle.centerX, mode.paddle.y), 'grow')];
    mode.update(1 / 120);
    mode.update(1 / 120);
    expect(mode.paddle.width).toBeGreaterThan(before);
  });

  it('magnet sticks the ball to the paddle, released on launch', () => {
    const input = new FakeInput();
    const mode = new SoloMode(input);
    mode.state = 'playing';
    mode.field = new BrickField([new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal')]);
    mode.powerups.activate('magnet');
    const ball = new Ball(new Vector2(mode.paddle.centerX, 540), new Vector2(0, 600), 8);
    mode.balls = [ball];
    mode.update(1 / 60);
    expect(mode.balls[0].stuck).toBe(true);
    expect(mode.balls[0].vel.length()).toBe(0);
    input.queuePress(LAUNCH_KEY);
    mode.update(1 / 60);
    expect(mode.balls[0].stuck).toBe(false);
    expect(mode.balls[0].vel.length()).toBeGreaterThan(0);
  });
});
