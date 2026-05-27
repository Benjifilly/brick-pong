import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { Ball } from './Ball';
import { Paddle } from './Paddle';

describe('Ball', () => {
  it('integrates position by velocity × dt and stores the previous position', () => {
    const ball = new Ball(new Vector2(0, 0), new Vector2(100, -50), 8);
    ball.integrate(0.1);
    expect(ball.pos.x).toBeCloseTo(10);
    expect(ball.pos.y).toBeCloseTo(-5);
    expect(ball.prev).toEqual(new Vector2(0, 0));
  });

  it('interpolates render position by alpha', () => {
    const ball = new Ball(new Vector2(0, 0), new Vector2(100, 0), 8);
    ball.integrate(0.1); // prev (0,0) -> pos (10,0)
    expect(ball.renderPos(0.5).x).toBeCloseTo(5);
  });
});

describe('Paddle', () => {
  it('moves toward intent and clamps within bounds', () => {
    const p = new Paddle(100, 500, 80, 16);
    p.update(1, 600, 1 / 60, 40, 760); // +10 -> 110
    expect(p.centerX).toBeCloseTo(110);
    p.update(-1, 600, 1 / 60, 108, 760); // wants 100, clamped to minX 108
    expect(p.centerX).toBe(108);
  });

  it('reports horizontal velocity for spin', () => {
    const p = new Paddle(100, 500, 80, 16);
    p.update(1, 600, 0.1, 40, 760); // +60 units in 0.1s -> vx 600
    expect(p.vx).toBeCloseTo(600);
  });

  it('exposes its AABB anchored at the top-left', () => {
    const p = new Paddle(100, 500, 80, 16);
    expect(p.box).toEqual({ x: 60, y: 500, width: 80, height: 16 });
  });
});
