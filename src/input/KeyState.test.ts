import { describe, it, expect } from 'vitest';
import { KeyState } from './KeyState';

describe('KeyState', () => {
  it('derives an axis from held keys', () => {
    const k = new KeyState();
    expect(k.axis('ArrowLeft', 'ArrowRight')).toBe(0);
    k.down('ArrowRight');
    expect(k.axis('ArrowLeft', 'ArrowRight')).toBe(1);
    k.down('ArrowLeft'); // both held -> neutral
    expect(k.axis('ArrowLeft', 'ArrowRight')).toBe(0);
    k.up('ArrowRight');
    expect(k.axis('ArrowLeft', 'ArrowRight')).toBe(-1);
  });

  it('isDown reflects held state', () => {
    const k = new KeyState();
    expect(k.isDown(' ')).toBe(false);
    k.down(' ');
    expect(k.isDown(' ')).toBe(true);
    k.up(' ');
    expect(k.isDown(' ')).toBe(false);
  });

  it('consumePress fires once per physical press (edge), ignoring auto-repeat', () => {
    const k = new KeyState();
    k.down(' ');
    k.down(' '); // auto-repeat while held -> not a new press
    expect(k.consumePress(' ')).toBe(true);
    expect(k.consumePress(' ')).toBe(false); // already consumed
    k.up(' ');
    k.down(' '); // pressed again after release -> new edge
    expect(k.consumePress(' ')).toBe(true);
  });

  it('clear forgets held keys and pending presses', () => {
    const k = new KeyState();
    k.down('ArrowLeft');
    k.down(' ');
    k.clear();
    expect(k.axis('ArrowLeft', 'ArrowRight')).toBe(0);
    expect(k.consumePress(' ')).toBe(false);
  });
});
