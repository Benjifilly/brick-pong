import { describe, it, expect } from 'vitest';
import { GameLoop } from './GameLoop';

// Step/delta values are chosen to be exact in floating point (0.25, 2, 0.5)
// so the asserted integer step counts are not subject to rounding drift.
describe('GameLoop.frame', () => {
  function make(step: number, maxDelta: number) {
    let updates = 0;
    let lastAlpha = -1;
    const loop = new GameLoop(step, maxDelta, () => { updates++; }, (a) => { lastAlpha = a; });
    return {
      loop,
      get updates() { return updates; },
      get lastAlpha() { return lastAlpha; },
    };
  }

  it('runs the right number of fixed steps for a frame', () => {
    const h = make(0.25, 2);
    expect(h.loop.frame(0.5)).toBe(2); // 0.5 / 0.25
    expect(h.updates).toBe(2);
  });

  it('accumulates leftover time across frames', () => {
    const h = make(0.25, 2);
    expect(h.loop.frame(0.3)).toBe(1);  // 1 step, ~0.05 left
    expect(h.loop.frame(0.25)).toBe(1); // ~0.05 + 0.25 -> 1 step
  });

  it('clamps huge frame deltas to maxFrameDelta', () => {
    const h = make(0.25, 2);
    expect(h.loop.frame(10)).toBe(8); // clamped to 2 -> 2 / 0.25
    expect(h.updates).toBe(8);
  });

  it('reports render interpolation alpha in [0,1)', () => {
    const h = make(0.25, 2);
    h.loop.frame(0.3); // ~0.05 leftover / 0.25 = ~0.2
    expect(h.lastAlpha).toBeCloseTo(0.2);
  });
});
