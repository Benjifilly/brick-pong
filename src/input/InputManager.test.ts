import { describe, it, expect } from 'vitest';
import { axisFromKeys } from './InputManager';

describe('axisFromKeys', () => {
  it('returns 0 when neither or both keys are held', () => {
    expect(axisFromKeys(new Set(), 'ArrowLeft', 'ArrowRight')).toBe(0);
    expect(axisFromKeys(new Set(['ArrowLeft', 'ArrowRight']), 'ArrowLeft', 'ArrowRight')).toBe(0);
  });

  it('returns -1 for the negative key and +1 for the positive key', () => {
    expect(axisFromKeys(new Set(['ArrowLeft']), 'ArrowLeft', 'ArrowRight')).toBe(-1);
    expect(axisFromKeys(new Set(['ArrowRight']), 'ArrowLeft', 'ArrowRight')).toBe(1);
  });
});
