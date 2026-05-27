import { describe, it, expect } from 'vitest';
import { SoloMode } from './SoloMode';
import { BrickField } from '../systems/BrickField';
import { Vector2 } from '../core/Vector2';
import { LOGICAL_HEIGHT, LAUNCH_KEY, STARTING_LIVES } from '../core/config';

/** Minimal InputState stub. */
class FakeInput {
  player1Axis: -1 | 0 | 1 = 0;
  private queued = new Set<string>();
  queuePress(key: string): void { this.queued.add(key); }
  consumePress(key: string): boolean {
    if (!this.queued.has(key)) return false;
    this.queued.delete(key);
    return true;
  }
}

describe('SoloMode', () => {
  it('starts ready with full lives and a full field', () => {
    const mode = new SoloMode(new FakeInput());
    expect(mode.state).toBe('ready');
    expect(mode.lives).toBe(STARTING_LIVES);
    expect(mode.field.remaining()).toBeGreaterThan(0);
  });

  it('launches the ball on the launch key', () => {
    const input = new FakeInput();
    const mode = new SoloMode(input);
    input.queuePress(LAUNCH_KEY);
    mode.update(1 / 120);
    expect(mode.state).toBe('playing');
    expect(mode.ball.vel.length()).toBeGreaterThan(0);
  });

  it('wins when the field is cleared', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.field = new BrickField([]); // already empty
    mode.update(1 / 120);
    expect(mode.state).toBe('won');
  });

  it('loses a life when the ball falls, and ends the game at zero lives', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 1;
    mode.ball.pos = new Vector2(400, LOGICAL_HEIGHT + 30);
    mode.ball.prev = mode.ball.pos.clone();
    mode.ball.vel = new Vector2(0, 200);
    mode.update(1 / 120);
    expect(mode.lives).toBe(0);
    expect(mode.state).toBe('gameover');
  });

  it('re-arms (ready) after losing a life when lives remain', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 2;
    mode.ball.pos = new Vector2(400, LOGICAL_HEIGHT + 30);
    mode.ball.prev = mode.ball.pos.clone();
    mode.ball.vel = new Vector2(0, 200);
    mode.update(1 / 120);
    expect(mode.lives).toBe(1);
    expect(mode.state).toBe('ready');
  });

  it('restarts from game over on the launch key', () => {
    const input = new FakeInput();
    const mode = new SoloMode(input);
    mode.state = 'gameover';
    mode.lives = 0;
    input.queuePress(LAUNCH_KEY);
    mode.update(1 / 120);
    expect(mode.state).toBe('ready');
    expect(mode.lives).toBe(STARTING_LIVES);
    expect(mode.field.remaining()).toBeGreaterThan(0);
  });
});
