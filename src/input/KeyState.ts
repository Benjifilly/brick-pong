/** Movement intent along one axis. */
export type Axis = -1 | 0 | 1;

/** Pure keyboard state: which keys are held, plus edge-detected presses. */
export class KeyState {
  private held = new Set<string>();
  private pressed = new Set<string>();

  down(key: string): void {
    if (!this.held.has(key)) this.pressed.add(key); // only the initial press is an edge
    this.held.add(key);
  }

  up(key: string): void {
    this.held.delete(key);
  }

  clear(): void {
    this.held.clear();
    this.pressed.clear();
  }

  isDown(key: string): boolean {
    return this.held.has(key);
  }

  /** True once per physical key press; clears the edge so it won't fire again until re-pressed. */
  consumePress(key: string): boolean {
    if (!this.pressed.has(key)) return false;
    this.pressed.delete(key);
    return true;
  }

  axis(negKey: string, posKey: string): Axis {
    const neg = this.held.has(negKey);
    const pos = this.held.has(posKey);
    if (neg === pos) return 0;
    return neg ? -1 : 1;
  }
}
