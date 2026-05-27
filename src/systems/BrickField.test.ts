import { describe, it, expect } from 'vitest';
import { BrickField } from './BrickField';
import { Brick } from '../entities/Brick';
import { BRICK_ROWS, BRICK_COLS, REINFORCED_ROWS } from '../core/config';

describe('BrickField.grid', () => {
  it('builds a full grid of bricks', () => {
    const field = BrickField.grid();
    expect(field.bricks.length).toBe(BRICK_ROWS * BRICK_COLS);
    expect(field.remaining()).toBe(BRICK_ROWS * BRICK_COLS);
  });

  it('makes the top rows reinforced and the rest normal', () => {
    const field = BrickField.grid();
    expect(field.bricks[0].type).toBe('reinforced'); // first row
    const lastRowFirst = field.bricks[(BRICK_ROWS - 1) * BRICK_COLS];
    expect(lastRowFirst.type).toBe('normal');
    expect(REINFORCED_ROWS).toBeGreaterThan(0);
  });
});

describe('BrickField.remaining', () => {
  it('counts only alive bricks', () => {
    const field = new BrickField([
      new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal'),
      new Brick({ x: 20, y: 0, width: 10, height: 10 }, 'normal'),
    ]);
    expect(field.remaining()).toBe(2);
    field.bricks[0].hit(); // destroy first
    expect(field.remaining()).toBe(1);
  });
});
