import { describe, it, expect } from 'vitest';
import { Vector2 } from './Vector2';

describe('Vector2', () => {
  it('adds and subtracts component-wise', () => {
    expect(new Vector2(1, 2).add(new Vector2(3, 4))).toEqual(new Vector2(4, 6));
    expect(new Vector2(5, 5).sub(new Vector2(2, 1))).toEqual(new Vector2(3, 4));
  });

  it('scales and dots', () => {
    expect(new Vector2(2, 3).scale(2)).toEqual(new Vector2(4, 6));
    expect(new Vector2(1, 2).dot(new Vector2(3, 4))).toBe(11);
  });

  it('computes length', () => {
    expect(new Vector2(3, 4).length()).toBe(5);
  });

  it('normalizes to unit length and handles zero', () => {
    const n = new Vector2(0, 5).normalize();
    expect(n.x).toBeCloseTo(0);
    expect(n.y).toBeCloseTo(1);
    expect(new Vector2(0, 0).normalize()).toEqual(new Vector2(0, 0));
  });

  it('clone is independent', () => {
    const a = new Vector2(1, 1);
    const b = a.clone();
    b.x = 9;
    expect(a.x).toBe(1);
  });
});

describe('Vector2.rotate', () => {
  it('rotates a vector counter-clockwise by an angle', () => {
    const v = new Vector2(1, 0).rotate(Math.PI / 2);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(1);
  });

  it('preserves length', () => {
    const v = new Vector2(3, 4).rotate(0.7);
    expect(v.length()).toBeCloseTo(5);
  });
});
