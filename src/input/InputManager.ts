import { KeyState, type Axis } from './KeyState';

/** Wires DOM keyboard events into a KeyState and exposes per-player intent. */
export class InputManager {
  private keys = new KeyState();

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => this.keys.down(e.key));
    target.addEventListener('keyup', (e) => this.keys.up(e.key));
    target.addEventListener('blur', () => this.keys.clear());
  }

  /** Player 1 horizontal axis (ArrowLeft / ArrowRight). */
  get player1Axis(): Axis {
    return this.keys.axis('ArrowLeft', 'ArrowRight');
  }

  isDown(key: string): boolean {
    return this.keys.isDown(key);
  }

  consumePress(key: string): boolean {
    return this.keys.consumePress(key);
  }
}
