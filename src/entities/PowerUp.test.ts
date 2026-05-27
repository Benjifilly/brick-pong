import { describe, it, expect } from 'vitest';
import { PowerUp, pickPowerUpType } from './PowerUp';
import { Vector2 } from '../core/Vector2';
import { LOGICAL_HEIGHT } from '../core/config';

describe('PowerUp', () => {
  it('falls straight down at a constant speed', () => {
    const p = new PowerUp(new Vector2(100, 100), 'grow', 20, 200);
    p.integrate(0.5);
    expect(p.pos.x).toBe(100);
    expect(p.pos.y).toBeCloseTo(200);
  });

  it('intersects a box it overlaps and not one it misses', () => {
    const p = new PowerUp(new Vector2(100, 100), 'grow', 20);
    expect(p.intersects({ x: 95, y: 95, width: 40, height: 10 })).toBe(true);
    expect(p.intersects({ x: 300, y: 300, width: 40, height: 10 })).toBe(false);
  });

  it('reports offscreen once fully past the floor', () => {
    const p = new PowerUp(new Vector2(100, LOGICAL_HEIGHT + 100), 'grow', 20);
    expect(p.isOffscreen()).toBe(true);
  });
});

describe('pickPowerUpType', () => {
  it('maps ranges of [0,1) to types', () => {
    expect(pickPowerUpType(0)).toBe('multiball');
    expect(pickPowerUpType(0.3)).toBe('grow');
    expect(pickPowerUpType(0.5)).toBe('fireball');
    expect(pickPowerUpType(0.7)).toBe('magnet');
    expect(pickPowerUpType(0.95)).toBe('shrink');
  });
});
