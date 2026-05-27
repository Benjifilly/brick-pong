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
