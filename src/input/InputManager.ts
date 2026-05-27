/** Movement intent along one axis. */
export type Axis = -1 | 0 | 1;

/** Pure: derive an axis from the set of currently-held keys. */
export function axisFromKeys(held: Set<string>, negKey: string, posKey: string): Axis {
  const neg = held.has(negKey);
  const pos = held.has(posKey);
  if (neg === pos) return 0;
  return neg ? -1 : 1;
}

/** Tracks held keys and exposes per-player movement intent. */
export class InputManager {
  private held = new Set<string>();

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => this.held.add(e.key));
    target.addEventListener('keyup', (e) => this.held.delete(e.key));
    target.addEventListener('blur', () => this.held.clear());
  }

  /** Player 1 horizontal axis (ArrowLeft / ArrowRight). */
  get player1Axis(): Axis {
    return axisFromKeys(this.held, 'ArrowLeft', 'ArrowRight');
  }
}
