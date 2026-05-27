import { describe, it, expect } from 'vitest';
import { Brick } from './Brick';

describe('Brick', () => {
  it('a normal brick has 1 hp and dies in one hit', () => {
    const b = new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'normal');
    expect(b.hp).toBe(1);
    expect(b.alive).toBe(true);
    expect(b.hit()).toBe(true); // destroyed
    expect(b.alive).toBe(false);
  });

  it('a reinforced brick takes two hits', () => {
    const b = new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'reinforced');
    expect(b.hp).toBe(2);
    expect(b.hit()).toBe(false); // damaged, not destroyed
    expect(b.alive).toBe(true);
    expect(b.hit()).toBe(true);  // now destroyed
    expect(b.alive).toBe(false);
  });
});

describe('Brick special types', () => {
  it('moving and surprise bricks have 1 hp', () => {
    expect(new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'moving').hp).toBe(1);
    expect(new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'surprise').hp).toBe(1);
  });

  it('a moving brick oscillates horizontally around its anchor', () => {
    const b = new Brick({ x: 100, y: 0, width: 50, height: 20 }, 'moving', { amplitude: 40, speed: 1, phase: 0 });
    expect(b.moving).toBe(true);
    b.update(Math.PI / 2); // sin(1 * π/2) = 1
    expect(b.box.x).toBeCloseTo(140);
    b.update(Math.PI / 2); // t = π, sin(π) = 0
    expect(b.box.x).toBeCloseTo(100);
  });

  it('a static brick does not move on update', () => {
    const b = new Brick({ x: 100, y: 0, width: 50, height: 20 }, 'normal');
    expect(b.moving).toBe(false);
    b.update(0.5);
    expect(b.box.x).toBe(100);
  });
});
