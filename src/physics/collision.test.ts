import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { reflect, sweptCircleAABB, paddleBounce } from './collision';

describe('reflect', () => {
  it('flips the component along the normal', () => {
    // moving right, hit a wall whose normal points left
    const r = reflect(new Vector2(5, 3), new Vector2(-1, 0));
    expect(r.x).toBeCloseTo(-5);
    expect(r.y).toBeCloseTo(3);
  });

  it('reflects off a floor (normal up)', () => {
    const r = reflect(new Vector2(2, 4), new Vector2(0, -1));
    expect(r.x).toBeCloseTo(2);
    expect(r.y).toBeCloseTo(-4);
  });
});

describe('sweptCircleAABB', () => {
  const box = { x: 100, y: 100, width: 50, height: 50 };

  it('detects a hit on the left face when moving right', () => {
    const hit = sweptCircleAABB(new Vector2(0, 120), new Vector2(200, 0), 10, box);
    expect(hit).not.toBeNull();
    // contact when centre reaches x = 100 - radius(10) = 90 -> t = 90/200
    expect(hit!.t).toBeCloseTo(0.45);
    expect(hit!.normal).toEqual(new Vector2(-1, 0));
  });

  it('detects a hit on the top face when moving down', () => {
    const hit = sweptCircleAABB(new Vector2(120, 0), new Vector2(0, 200), 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.normal).toEqual(new Vector2(0, -1));
  });

  it('returns null when the path misses the box', () => {
    const hit = sweptCircleAABB(new Vector2(0, 0), new Vector2(200, 0), 10, box);
    expect(hit).toBeNull();
  });

  it('catches fast movement that would tunnel through', () => {
    // a single huge step that jumps past the box still registers a hit
    const hit = sweptCircleAABB(new Vector2(0, 120), new Vector2(2000, 0), 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.normal).toEqual(new Vector2(-1, 0));
  });

  it('returns null when grazing exactly along an expanded edge (degenerate)', () => {
    // vel.x = 0 and pos.x exactly on the expanded left edge (box.x - radius = 90)
    const hit = sweptCircleAABB(new Vector2(90, 0), new Vector2(0, 200), 10, box);
    expect(hit).toBeNull();
  });
});

describe('paddleBounce', () => {
  const speed = 400;
  const maxAngle = (60 * Math.PI) / 180;
  const halfWidth = 55;

  it('bounces straight up from the paddle centre', () => {
    const v = paddleBounce(200, 200, halfWidth, 0, speed, maxAngle, 0.25);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(-speed);
  });

  it('bounces to the right when hit on the right half', () => {
    const v = paddleBounce(255, 200, halfWidth, 0, speed, maxAngle, 0.25);
    expect(v.x).toBeGreaterThan(0);
    expect(v.y).toBeLessThan(0); // still travelling upward
  });

  it('preserves speed magnitude', () => {
    const v = paddleBounce(230, 200, halfWidth, 0, speed, maxAngle, 0.25);
    expect(v.length()).toBeCloseTo(speed);
  });

  it('adds spin from paddle motion', () => {
    const still = paddleBounce(200, 200, halfWidth, 0, speed, maxAngle, 0.25);
    const moving = paddleBounce(200, 200, halfWidth, 600, speed, maxAngle, 0.25);
    expect(moving.x).toBeGreaterThan(still.x);
  });
});
