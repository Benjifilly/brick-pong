import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { reflect } from './collision';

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
