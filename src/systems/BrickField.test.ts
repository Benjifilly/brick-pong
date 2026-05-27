import { describe, it, expect } from 'vitest';
import { BrickField } from './BrickField';
import { Brick } from '../entities/Brick';
import { BRICK_ROWS, BRICK_COLS, REINFORCED_ROWS } from '../core/config';
import { Ball } from '../entities/Ball';
import { Vector2 } from '../core/Vector2';

describe('BrickField.grid', () => {
  it('builds a full grid of bricks', () => {
    const field = BrickField.grid();
    expect(field.bricks.length).toBe(BRICK_ROWS * BRICK_COLS);
    expect(field.remaining()).toBe(BRICK_ROWS * BRICK_COLS);
  });

  it('makes the top rows reinforced and the rest normal', () => {
    const field = BrickField.grid();
    expect(field.bricks[0].type).toBe('reinforced'); // first row
    const lastRowFirst = field.bricks[(BRICK_ROWS - 1) * BRICK_COLS];
    expect(lastRowFirst.type).toBe('normal');
    expect(REINFORCED_ROWS).toBeGreaterThan(0);
  });
});

describe('BrickField.remaining', () => {
  it('counts only alive bricks', () => {
    const field = new BrickField([
      new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal'),
      new Brick({ x: 20, y: 0, width: 10, height: 10 }, 'normal'),
    ]);
    expect(field.remaining()).toBe(2);
    field.bricks[0].hit(); // destroy first
    expect(field.remaining()).toBe(1);
  });
});

describe('BrickField.collideBall', () => {
  function ballMovingInto(): Ball {
    // ball whose step goes from y=80 down to y=95 (displacement (0,15))
    const ball = new Ball(new Vector2(130, 95), new Vector2(0, 300), 8);
    ball.prev = new Vector2(130, 80);
    return ball;
  }

  it('reflects the ball and destroys a normal brick on contact', () => {
    const field = new BrickField([new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'normal')]);
    const ball = ballMovingInto();
    const hit = field.collideBall(ball);
    expect(hit).not.toBeNull();
    expect(hit!.destroyed).toBe(true);
    expect(field.bricks[0].alive).toBe(false);
    expect(ball.vel.y).toBeLessThan(0); // reflected upward off the top face
  });

  it('damages but does not destroy a reinforced brick in one hit', () => {
    const field = new BrickField([new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'reinforced')]);
    const hit = field.collideBall(ballMovingInto());
    expect(hit!.destroyed).toBe(false);
    expect(field.bricks[0].alive).toBe(true);
    expect(field.bricks[0].hp).toBe(1);
  });

  it('returns null and leaves the ball untouched when nothing is hit', () => {
    const field = new BrickField([new Brick({ x: 400, y: 400, width: 60, height: 20 }, 'normal')]);
    const ball = ballMovingInto();
    const velBefore = ball.vel.clone();
    expect(field.collideBall(ball)).toBeNull();
    expect(ball.vel).toEqual(velBefore);
  });

  it('ignores already-destroyed bricks', () => {
    const dead = new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'normal');
    dead.hit(); // destroyed
    const field = new BrickField([dead]);
    expect(field.collideBall(ballMovingInto())).toBeNull();
  });
});

describe('BrickField.grid special bricks', () => {
  it('includes moving and surprise bricks', () => {
    const field = BrickField.grid();
    expect(field.bricks.some((b) => b.type === 'moving')).toBe(true);
    expect(field.bricks.some((b) => b.type === 'surprise')).toBe(true);
  });
});

describe('BrickField.update', () => {
  it('moves moving bricks and leaves static ones', () => {
    const moving = new Brick({ x: 100, y: 0, width: 50, height: 20 }, 'moving', { amplitude: 30, speed: 1, phase: 0 });
    const still = new Brick({ x: 100, y: 30, width: 50, height: 20 }, 'normal');
    const field = new BrickField([moving, still]);
    field.update(Math.PI / 2); // moving: +30
    expect(moving.box.x).toBeCloseTo(130);
    expect(still.box.x).toBe(100);
  });

  it('clamps moving bricks inside the side walls', () => {
    const b = new Brick({ x: 5, y: 0, width: 50, height: 20 }, 'moving', { amplitude: 50, speed: 1, phase: -Math.PI / 2 });
    const field = new BrickField([b]);
    field.update(0); // sin(-π/2) = -1 -> x = 5 - 50 = -45 -> clamp to 0
    expect(b.box.x).toBeGreaterThanOrEqual(0);
  });
});

describe('BrickField.pierceBall', () => {
  it('damages every brick along the path without reflecting', () => {
    const top = new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'normal');
    const bot = new Brick({ x: 100, y: 130, width: 60, height: 20 }, 'normal');
    const field = new BrickField([top, bot]);
    const ball = new Ball(new Vector2(130, 165), new Vector2(0, 600), 8);
    ball.prev = new Vector2(130, 85); // start above both bricks (not overlapping)
    const velBefore = ball.vel.clone();
    const hits = field.pierceBall(ball);
    expect(hits.length).toBe(2);
    expect(ball.vel).toEqual(velBefore); // not reflected
    expect(top.alive).toBe(false);
    expect(bot.alive).toBe(false);
  });

  it('returns an empty array when nothing is hit', () => {
    const field = new BrickField([new Brick({ x: 400, y: 400, width: 60, height: 20 }, 'normal')]);
    const ball = new Ball(new Vector2(130, 95), new Vector2(0, 300), 8);
    ball.prev = new Vector2(130, 80);
    expect(field.pierceBall(ball)).toEqual([]);
  });
});
