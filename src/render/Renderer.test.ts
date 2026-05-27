import { describe, it, expect } from 'vitest';
import { computeViewport } from './Renderer';

describe('computeViewport', () => {
  it('scales uniformly and centres with no letterbox when aspect matches', () => {
    const vp = computeViewport(1600, 1200); // logical is 800x600 (4:3)
    expect(vp.scale).toBeCloseTo(2);
    expect(vp.offsetX).toBeCloseTo(0);
    expect(vp.offsetY).toBeCloseTo(0);
  });

  it('letterboxes horizontally when the area is too wide', () => {
    const vp = computeViewport(1600, 600); // height-limited -> scale 1
    expect(vp.scale).toBeCloseTo(1);
    expect(vp.offsetX).toBeCloseTo(400); // (1600 - 800) / 2
    expect(vp.offsetY).toBeCloseTo(0);
  });
});
