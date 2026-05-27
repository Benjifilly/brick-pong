import { describe, it, expect } from 'vitest';
import { PowerUpSystem } from './PowerUpSystem';
import { FIREBALL_DURATION, PADDLE_GROW_FACTOR, PADDLE_SHRINK_FACTOR } from '../core/config';

describe('PowerUpSystem', () => {
  it('activates and expires fireball', () => {
    const p = new PowerUpSystem();
    expect(p.fireball).toBe(false);
    p.activate('fireball');
    expect(p.fireball).toBe(true);
    p.update(FIREBALL_DURATION + 1);
    expect(p.fireball).toBe(false);
  });

  it('grow then shrink set the paddle scale, reverting on expiry', () => {
    const p = new PowerUpSystem();
    expect(p.paddleScale).toBe(1);
    p.activate('grow');
    expect(p.paddleScale).toBe(PADDLE_GROW_FACTOR);
    p.activate('shrink');
    expect(p.paddleScale).toBe(PADDLE_SHRINK_FACTOR);
    p.update(1000);
    expect(p.paddleScale).toBe(1);
  });

  it('ignores multiball (instant; handled by the mode) and reset clears everything', () => {
    const p = new PowerUpSystem();
    p.activate('multiball');
    expect(p.fireball).toBe(false);
    expect(p.magnet).toBe(false);
    p.activate('magnet');
    expect(p.magnet).toBe(true);
    p.reset();
    expect(p.magnet).toBe(false);
  });
});
