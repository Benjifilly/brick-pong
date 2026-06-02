/**
 * Fixed-timestep game loop with an accumulator and render interpolation.
 * `update(step)` runs zero or more times per frame; `render(alpha)` runs once,
 * where alpha ∈ [0,1) is the leftover step fraction for interpolating visuals.
 */
export class GameLoop {
  private accumulator = 0;
  private rafId = 0;
  private lastTime = 0;
  private running = false;
  paused = false;

  constructor(
    private readonly step: number,
    private readonly maxFrameDelta: number,
    private readonly update: (dt: number) => void,
    private readonly render: (alpha: number) => void,
  ) {}

  frame(frameDelta: number): number {
    if (this.paused) {
      this.render(0);
      return 0;
    }
    this.accumulator += Math.min(frameDelta, this.maxFrameDelta);
    let steps = 0;
    while (this.accumulator >= this.step) {
      this.update(this.step);
      this.accumulator -= this.step;
      steps++;
    }
    this.render(this.accumulator / this.step);
    return steps;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now: number): void => {
      if (!this.running) return;
      this.frame((now - this.lastTime) / 1000);
      this.lastTime = now;
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }
}
