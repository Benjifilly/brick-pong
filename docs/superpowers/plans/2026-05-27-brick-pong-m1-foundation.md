# Brick Pong — M1: Foundation & Physics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Vite + TypeScript project and a 60 FPS fixed-timestep engine where a ball bounces off walls and a player-controlled paddle with correct arcade physics (angle depends on hit point + paddle motion).

**Architecture:** Fixed-timestep accumulator loop (`update(1/120)` + interpolated `render(alpha)`) on top of pure, unit-tested math modules (`Vector2`, `collision`). Swept circle↔AABB collision prevents tunneling. Logical coordinates (800×600) are letterboxed onto the canvas with DPR scaling.

**Tech Stack:** Vite, TypeScript (strict), HTML5 Canvas 2D, Vitest.

**Scope:** This plan covers **Milestone M1** from `docs/superpowers/specs/2026-05-27-brick-pong-design.md`. Bricks, power-ups, modes, audio, and UI polish are M2–M5 and get their own plans after M1 is validated.

**Conventions:** Tests live next to source as `*.test.ts`. Run all tests with `npm test`; a single file with `npx vitest run <path>`. Commit after each task.

---

### Task 0: Scaffold Vite + TypeScript + Vitest

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/styles.css`
- Create: `src/main.ts` (temporary stub)

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "brick-pong",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vite": "^5.4.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create `vite.config.ts`**

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 4: Create `index.html`**

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Brick Pong</title>
    <link rel="stylesheet" href="/src/styles.css" />
  </head>
  <body>
    <div id="app">
      <canvas id="game"></canvas>
    </div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Create `src/styles.css`**

```css
:root { color-scheme: dark; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body, #app { height: 100%; }
body { background: #06070a; overflow: hidden; font-family: system-ui, sans-serif; }
#app { display: grid; place-items: center; }
#game { width: 100vw; height: 100vh; display: block; touch-action: none; }
```

- [ ] **Step 6: Create temporary `src/main.ts` stub**

```ts
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d');
if (ctx) {
  ctx.fillStyle = '#a78bfa';
  ctx.fillRect(20, 20, 120, 40);
}
console.log('Brick Pong scaffold OK');
```

- [ ] **Step 7: Install dependencies**

Run: `npm install`
Expected: dependencies install with no errors; `node_modules/` created.

- [ ] **Step 8: Verify the test runner works (no tests yet)**

Run: `npm test`
Expected: Vitest runs and reports "No test files found" (exit code 0). This confirms the runner is wired.

- [ ] **Step 9: Verify the dev server boots**

Run: `npm run dev` (then stop it with Ctrl+C)
Expected: Vite prints a `http://localhost:5173/` URL with no errors.

- [ ] **Step 10: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src/styles.css src/main.ts
git commit -m "chore: scaffold Vite + TypeScript + Vitest project"
```

---

### Task 1: Vector2 math helper (TDD)

**Files:**
- Create: `src/core/Vector2.ts`
- Test: `src/core/Vector2.test.ts`

- [ ] **Step 1: Write the failing test**

`src/core/Vector2.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { Vector2 } from './Vector2';

describe('Vector2', () => {
  it('adds and subtracts component-wise', () => {
    expect(new Vector2(1, 2).add(new Vector2(3, 4))).toEqual(new Vector2(4, 6));
    expect(new Vector2(5, 5).sub(new Vector2(2, 1))).toEqual(new Vector2(3, 4));
  });

  it('scales and dots', () => {
    expect(new Vector2(2, 3).scale(2)).toEqual(new Vector2(4, 6));
    expect(new Vector2(1, 2).dot(new Vector2(3, 4))).toBe(11);
  });

  it('computes length', () => {
    expect(new Vector2(3, 4).length()).toBe(5);
  });

  it('normalizes to unit length and handles zero', () => {
    const n = new Vector2(0, 5).normalize();
    expect(n.x).toBeCloseTo(0);
    expect(n.y).toBeCloseTo(1);
    expect(new Vector2(0, 0).normalize()).toEqual(new Vector2(0, 0));
  });

  it('clone is independent', () => {
    const a = new Vector2(1, 1);
    const b = a.clone();
    b.x = 9;
    expect(a.x).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/Vector2.test.ts`
Expected: FAIL — cannot find module `./Vector2`.

- [ ] **Step 3: Write the implementation**

`src/core/Vector2.ts`:
```ts
/** Small 2D vector. Arithmetic methods return new instances. */
export class Vector2 {
  constructor(public x = 0, public y = 0) {}

  add(v: Vector2): Vector2 { return new Vector2(this.x + v.x, this.y + v.y); }
  sub(v: Vector2): Vector2 { return new Vector2(this.x - v.x, this.y - v.y); }
  scale(s: number): Vector2 { return new Vector2(this.x * s, this.y * s); }
  dot(v: Vector2): number { return this.x * v.x + this.y * v.y; }
  length(): number { return Math.hypot(this.x, this.y); }
  clone(): Vector2 { return new Vector2(this.x, this.y); }

  /** Unit vector; returns (0,0) for a zero-length vector. */
  normalize(): Vector2 {
    const len = this.length();
    return len === 0 ? new Vector2(0, 0) : new Vector2(this.x / len, this.y / len);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/Vector2.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/Vector2.ts src/core/Vector2.test.ts
git commit -m "feat: add Vector2 math helper"
```

---

### Task 2: Config constants and shared types

**Files:**
- Create: `src/core/config.ts`
- Create: `src/core/types.ts`

No tests — this is pure data consumed by later tasks.

- [ ] **Step 1: Create `src/core/config.ts`**

```ts
/** Tunable game constants. Logical units; time in seconds. */
export const LOGICAL_WIDTH = 800;
export const LOGICAL_HEIGHT = 600;

export const PHYSICS_STEP = 1 / 120;   // fixed timestep
export const MAX_FRAME_DELTA = 0.25;   // clamp to avoid the spiral of death

export const BALL_RADIUS = 8;
export const BALL_SPEED = 420;         // units/s

export const PADDLE_WIDTH = 110;
export const PADDLE_HEIGHT = 16;
export const PADDLE_SPEED = 620;       // units/s
export const PADDLE_Y = LOGICAL_HEIGHT - 48;
export const PADDLE_MARGIN = 10;       // min gap from the side walls

export const MAX_BOUNCE_ANGLE = (60 * Math.PI) / 180; // radians from paddle normal
export const PADDLE_SPIN_FACTOR = 0.25;               // how much paddle motion bends the ball
```

- [ ] **Step 2: Create `src/core/types.ts`**

```ts
/** Axis-aligned bounding box, anchored at its top-left corner. */
export interface AABB {
  x: number;
  y: number;
  width: number;
  height: number;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/core/config.ts src/core/types.ts
git commit -m "feat: add game config constants and shared types"
```

---

### Task 3: collision.reflect (TDD)

**Files:**
- Create: `src/physics/collision.ts`
- Test: `src/physics/collision.test.ts`

- [ ] **Step 1: Write the failing test**

`src/physics/collision.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { reflect } from './collision';

describe('reflect', () => {
  it('flips the component along the normal', () => {
    // moving right, hit a wall whose normal points left
    const r = reflect(new Vector2(5, 3), new Vector2(-1, 0));
    expect(r.x).toBeCloseTo(-5);
    expect(r.y).toBeCloseTo(3);
  });

  it('reflects off a floor (normal up)', () => {
    const r = reflect(new Vector2(2, 4), new Vector2(0, -1));
    expect(r.x).toBeCloseTo(2);
    expect(r.y).toBeCloseTo(-4);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/physics/collision.test.ts`
Expected: FAIL — `reflect` is not exported / module missing.

- [ ] **Step 3: Write the implementation**

`src/physics/collision.ts`:
```ts
import { Vector2 } from '../core/Vector2';
import type { AABB } from '../core/types';

export interface SweptHit {
  t: number;        // fraction of the step [0,1] at first contact
  normal: Vector2;  // surface normal at contact
}

/** Reflect velocity `v` across a unit surface normal `n`: v − 2(v·n)n */
export function reflect(v: Vector2, n: Vector2): Vector2 {
  return v.sub(n.scale(2 * v.dot(n)));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/physics/collision.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/physics/collision.ts src/physics/collision.test.ts
git commit -m "feat: add reflect() collision helper"
```

---

### Task 4: collision.sweptCircleAABB (TDD)

**Files:**
- Modify: `src/physics/collision.ts`
- Modify: `src/physics/collision.test.ts`

- [ ] **Step 1: Add the failing tests**

Append to `src/physics/collision.test.ts`:
```ts
import { sweptCircleAABB } from './collision';

describe('sweptCircleAABB', () => {
  const box = { x: 100, y: 100, width: 50, height: 50 };

  it('detects a hit on the left face when moving right', () => {
    const hit = sweptCircleAABB(new Vector2(0, 120), new Vector2(200, 0), 10, box);
    expect(hit).not.toBeNull();
    // contact when centre reaches x = 100 - radius(10) = 90 → t = 90/200
    expect(hit!.t).toBeCloseTo(0.45);
    expect(hit!.normal).toEqual(new Vector2(-1, 0));
  });

  it('detects a hit on the top face when moving down', () => {
    const hit = sweptCircleAABB(new Vector2(120, 0), new Vector2(0, 200), 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.normal).toEqual(new Vector2(0, -1));
  });

  it('returns null when the path misses the box', () => {
    const hit = sweptCircleAABB(new Vector2(0, 0), new Vector2(200, 0), 10, box);
    expect(hit).toBeNull();
  });

  it('catches fast movement that would tunnel through', () => {
    // a single huge step that jumps past the box still registers a hit
    const hit = sweptCircleAABB(new Vector2(0, 120), new Vector2(2000, 0), 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.normal).toEqual(new Vector2(-1, 0));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/physics/collision.test.ts`
Expected: FAIL — `sweptCircleAABB` is not exported.

- [ ] **Step 3: Implement `sweptCircleAABB`**

Append to `src/physics/collision.ts`:
```ts
/**
 * Swept collision of a moving circle against an axis-aligned box.
 * Uses the Minkowski-expanded-box approximation (box grown by the radius;
 * rounded corners approximated as square). Good enough for arcade feel and,
 * crucially, prevents tunneling for fast balls.
 *
 * @param pos    circle centre at the start of the step
 * @param vel    displacement over the step (velocity × dt)
 * @param radius circle radius
 * @param box    target AABB
 * @returns the first contact within the step, or null if none
 */
export function sweptCircleAABB(
  pos: Vector2, vel: Vector2, radius: number, box: AABB,
): SweptHit | null {
  const minX = box.x - radius;
  const minY = box.y - radius;
  const maxX = box.x + box.width + radius;
  const maxY = box.y + box.height + radius;

  const invX = vel.x !== 0 ? 1 / vel.x : Infinity;
  const invY = vel.y !== 0 ? 1 / vel.y : Infinity;

  let tx1 = (minX - pos.x) * invX;
  let tx2 = (maxX - pos.x) * invX;
  if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }

  let ty1 = (minY - pos.y) * invY;
  let ty2 = (maxY - pos.y) * invY;
  if (ty1 > ty2) { const tmp = ty1; ty1 = ty2; ty2 = tmp; }

  const tEnter = Math.max(tx1, ty1);
  const tExit = Math.min(tx2, ty2);

  // No overlap, contact is behind us, started inside, or beyond this step.
  if (tEnter > tExit || tExit < 0 || tEnter < 0 || tEnter > 1) return null;

  // The axis with the later entry time is the face we struck.
  const normal = tx1 > ty1
    ? new Vector2(vel.x > 0 ? -1 : 1, 0)
    : new Vector2(0, vel.y > 0 ? -1 : 1);

  return { t: tEnter, normal };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/physics/collision.test.ts`
Expected: PASS (all `reflect` + `sweptCircleAABB` tests).

- [ ] **Step 5: Commit**

```bash
git add src/physics/collision.ts src/physics/collision.test.ts
git commit -m "feat: add swept circle-AABB collision (anti-tunneling)"
```

---

### Task 5: collision.paddleBounce — angle + spin (TDD)

**Files:**
- Modify: `src/physics/collision.ts`
- Modify: `src/physics/collision.test.ts`

- [ ] **Step 1: Add the failing tests**

Append to `src/physics/collision.test.ts`:
```ts
import { paddleBounce } from './collision';

describe('paddleBounce', () => {
  const speed = 400;
  const maxAngle = (60 * Math.PI) / 180;
  const halfWidth = 55;

  it('bounces straight up from the paddle centre', () => {
    const v = paddleBounce(200, 200, halfWidth, 0, speed, maxAngle, 0.25);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(-speed);
  });

  it('bounces to the right when hit on the right half', () => {
    const v = paddleBounce(255, 200, halfWidth, 0, speed, maxAngle, 0.25);
    expect(v.x).toBeGreaterThan(0);
    expect(v.y).toBeLessThan(0); // still travelling upward
  });

  it('preserves speed magnitude', () => {
    const v = paddleBounce(230, 200, halfWidth, 0, speed, maxAngle, 0.25);
    expect(v.length()).toBeCloseTo(speed);
  });

  it('adds spin from paddle motion', () => {
    const still = paddleBounce(200, 200, halfWidth, 0, speed, maxAngle, 0.25);
    const moving = paddleBounce(200, 200, halfWidth, 600, speed, maxAngle, 0.25);
    expect(moving.x).toBeGreaterThan(still.x);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/physics/collision.test.ts`
Expected: FAIL — `paddleBounce` is not exported.

- [ ] **Step 3: Implement `paddleBounce`**

Append to `src/physics/collision.ts`:
```ts
/**
 * Velocity after the ball bounces off a paddle whose flat face points up.
 * The exit angle depends on WHERE the ball struck the paddle, plus spin
 * contributed by the paddle's horizontal motion. Magnitude is normalised
 * back to `speed`.
 *
 * @returns a velocity of magnitude `speed`, pointing upward (negative y)
 */
export function paddleBounce(
  ballX: number,
  paddleCenterX: number,
  paddleHalfWidth: number,
  paddleVx: number,
  speed: number,
  maxAngle: number,
  spinFactor: number,
): Vector2 {
  const offset = clamp((ballX - paddleCenterX) / paddleHalfWidth, -1, 1);
  const angle = offset * maxAngle;
  const vx = Math.sin(angle) * speed + paddleVx * spinFactor;
  const vy = -Math.cos(angle) * speed;
  return new Vector2(vx, vy).normalize().scale(speed);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/physics/collision.test.ts`
Expected: PASS (all collision tests).

- [ ] **Step 5: Commit**

```bash
git add src/physics/collision.ts src/physics/collision.test.ts
git commit -m "feat: add paddleBounce with hit-position angle and spin"
```

---

### Task 6: GameLoop fixed-timestep accumulator (TDD)

**Files:**
- Create: `src/core/GameLoop.ts`
- Test: `src/core/GameLoop.test.ts`

- [ ] **Step 1: Write the failing test**

`src/core/GameLoop.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/GameLoop.test.ts`
Expected: FAIL — module `./GameLoop` not found.

- [ ] **Step 3: Write the implementation**

`src/core/GameLoop.ts`:
```ts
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

  constructor(
    private readonly step: number,
    private readonly maxFrameDelta: number,
    private readonly update: (dt: number) => void,
    private readonly render: (alpha: number) => void,
  ) {}

  /** Advance the simulation by one wall-clock frame. Returns the step count. */
  frame(frameDelta: number): number {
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/GameLoop.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/GameLoop.ts src/core/GameLoop.test.ts
git commit -m "feat: add fixed-timestep GameLoop with render interpolation"
```

---

### Task 7: Renderer with letterbox viewport + DPR (TDD on viewport math)

**Files:**
- Create: `src/render/Renderer.ts`
- Test: `src/render/Renderer.test.ts`

- [ ] **Step 1: Write the failing test for the pure viewport math**

`src/render/Renderer.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/render/Renderer.test.ts`
Expected: FAIL — `computeViewport` not found.

- [ ] **Step 3: Write the implementation**

`src/render/Renderer.ts`:
```ts
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../core/config';

export interface Viewport {
  scale: number;   // logical units -> CSS pixels
  offsetX: number; // letterbox offset (CSS pixels)
  offsetY: number;
}

/** Fit the fixed logical canvas into the available CSS area, letterboxed. */
export function computeViewport(cssWidth: number, cssHeight: number): Viewport {
  const scale = Math.min(cssWidth / LOGICAL_WIDTH, cssHeight / LOGICAL_HEIGHT);
  const offsetX = (cssWidth - LOGICAL_WIDTH * scale) / 2;
  const offsetY = (cssHeight - LOGICAL_HEIGHT * scale) / 2;
  return { scale, offsetX, offsetY };
}

/** Owns the canvas, its transform, and basic clearing. Draws in logical units. */
export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  private viewport: Viewport = { scale: 1, offsetX: 0, offsetY: 0 };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** Match the backing store to CSS size × DPR and rebuild the transform. */
  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const cssW = this.canvas.clientWidth;
    const cssH = this.canvas.clientHeight;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.viewport = computeViewport(cssW, cssH);
    // logical units -> device pixels: DPR × scale, offset by the letterbox.
    const k = dpr * this.viewport.scale;
    this.ctx.setTransform(k, 0, 0, k, dpr * this.viewport.offsetX, dpr * this.viewport.offsetY);
  }

  /** Fill the logical play area with the background colour. */
  clear(background: string): void {
    this.ctx.save();
    this.ctx.fillStyle = background;
    this.ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.ctx.restore();
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/render/Renderer.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/render/Renderer.ts src/render/Renderer.test.ts
git commit -m "feat: add Renderer with letterbox viewport and DPR scaling"
```

---

### Task 8: InputManager keyboard axis (TDD on pure axis fn)

**Files:**
- Create: `src/input/InputManager.ts`
- Test: `src/input/InputManager.test.ts`

- [ ] **Step 1: Write the failing test**

`src/input/InputManager.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/input/InputManager.test.ts`
Expected: FAIL — `axisFromKeys` not found.

- [ ] **Step 3: Write the implementation**

`src/input/InputManager.ts`:
```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/input/InputManager.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/input/InputManager.ts src/input/InputManager.test.ts
git commit -m "feat: add InputManager with keyboard axis"
```

---

### Task 9: Ball and Paddle entities (TDD)

**Files:**
- Create: `src/entities/Ball.ts`
- Create: `src/entities/Paddle.ts`
- Test: `src/entities/entities.test.ts`

- [ ] **Step 1: Write the failing test**

`src/entities/entities.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { Ball } from './Ball';
import { Paddle } from './Paddle';

describe('Ball', () => {
  it('integrates position by velocity × dt and stores the previous position', () => {
    const ball = new Ball(new Vector2(0, 0), new Vector2(100, -50), 8);
    ball.integrate(0.1);
    expect(ball.pos.x).toBeCloseTo(10);
    expect(ball.pos.y).toBeCloseTo(-5);
    expect(ball.prev).toEqual(new Vector2(0, 0));
  });

  it('interpolates render position by alpha', () => {
    const ball = new Ball(new Vector2(0, 0), new Vector2(100, 0), 8);
    ball.integrate(0.1); // prev (0,0) -> pos (10,0)
    expect(ball.renderPos(0.5).x).toBeCloseTo(5);
  });
});

describe('Paddle', () => {
  it('moves toward intent and clamps within bounds', () => {
    const p = new Paddle(100, 500, 80, 16);
    p.update(1, 600, 1 / 60, 40, 760); // +10 -> 110
    expect(p.centerX).toBeCloseTo(110);
    p.update(-1, 600, 1 / 60, 108, 760); // wants 100, clamped to minX 108
    expect(p.centerX).toBe(108);
  });

  it('reports horizontal velocity for spin', () => {
    const p = new Paddle(100, 500, 80, 16);
    p.update(1, 600, 0.1, 40, 760); // +60 units in 0.1s -> vx 600
    expect(p.vx).toBeCloseTo(600);
  });

  it('exposes its AABB anchored at the top-left', () => {
    const p = new Paddle(100, 500, 80, 16);
    expect(p.box).toEqual({ x: 60, y: 500, width: 80, height: 16 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/entities/entities.test.ts`
Expected: FAIL — modules `./Ball` / `./Paddle` not found.

- [ ] **Step 3: Write `src/entities/Ball.ts`**

```ts
import { Vector2 } from '../core/Vector2';

/** A ball with position, velocity, and a remembered previous position. */
export class Ball {
  prev: Vector2;

  constructor(public pos: Vector2, public vel: Vector2, public radius: number) {
    this.prev = pos.clone();
  }

  /** Integrate position; remembers the previous position for interpolation. */
  integrate(dt: number): void {
    this.prev = this.pos.clone();
    this.pos = this.pos.add(this.vel.scale(dt));
  }

  /** Interpolated position for smooth rendering between physics steps. */
  renderPos(alpha: number): Vector2 {
    return this.prev.add(this.pos.sub(this.prev).scale(alpha));
  }
}
```

- [ ] **Step 4: Write `src/entities/Paddle.ts`**

```ts
import type { AABB } from '../core/types';

/** A horizontal paddle. Tracks horizontal velocity to impart spin. */
export class Paddle {
  prevX: number;
  vx = 0;

  constructor(
    public centerX: number,
    public readonly y: number,
    public width: number,
    public readonly height: number,
  ) {
    this.prevX = centerX;
  }

  get halfWidth(): number { return this.width / 2; }

  /** Move toward `axis` intent, clamping the centre to [minX, maxX]. */
  update(axis: number, speed: number, dt: number, minX: number, maxX: number): void {
    this.prevX = this.centerX;
    const target = this.centerX + axis * speed * dt;
    this.centerX = Math.max(minX, Math.min(maxX, target));
    this.vx = (this.centerX - this.prevX) / dt;
  }

  get box(): AABB {
    return { x: this.centerX - this.halfWidth, y: this.y, width: this.width, height: this.height };
  }

  /** Interpolated centre X for smooth rendering. */
  renderX(alpha: number): number {
    return this.prevX + (this.centerX - this.prevX) * alpha;
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/entities/entities.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 6: Commit**

```bash
git add src/entities/Ball.ts src/entities/Paddle.ts src/entities/entities.test.ts
git commit -m "feat: add Ball and Paddle entities"
```

---

### Task 10: Physics step — walls + paddle (TDD)

**Files:**
- Create: `src/physics/Physics.ts`
- Test: `src/physics/Physics.test.ts`

- [ ] **Step 1: Write the failing test**

`src/physics/Physics.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { Vector2 } from '../core/Vector2';
import { Ball } from '../entities/Ball';
import { Paddle } from '../entities/Paddle';
import { stepBall } from './Physics';
import { LOGICAL_HEIGHT } from '../core/config';

function farPaddle(): Paddle {
  // a paddle parked off-screen so wall tests are unaffected
  return new Paddle(-1000, LOGICAL_HEIGHT - 48, 110, 16);
}

describe('stepBall', () => {
  it('reflects off the left wall', () => {
    const ball = new Ball(new Vector2(5, 300), new Vector2(-200, 0), 8);
    stepBall(ball, farPaddle(), 1 / 120);
    expect(ball.vel.x).toBeGreaterThan(0);
    expect(ball.pos.x).toBeGreaterThanOrEqual(8);
  });

  it('reflects off the top wall', () => {
    const ball = new Ball(new Vector2(400, 5), new Vector2(0, -200), 8);
    stepBall(ball, farPaddle(), 1 / 120);
    expect(ball.vel.y).toBeGreaterThan(0);
  });

  it('bounces upward off the paddle', () => {
    const paddle = new Paddle(400, 500, 110, 16);
    // ball above the paddle (clear of it) moving down fast enough to reach it this step
    const ball = new Ball(new Vector2(400, 488), new Vector2(0, 400), 8);
    stepBall(ball, paddle, 1 / 60);
    expect(ball.vel.y).toBeLessThan(0); // now travelling up
  });

  it('reports a lost ball when it passes the floor', () => {
    const ball = new Ball(new Vector2(400, LOGICAL_HEIGHT + 20), new Vector2(0, 200), 8);
    const result = stepBall(ball, farPaddle(), 1 / 120);
    expect(result.lostBall).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/physics/Physics.test.ts`
Expected: FAIL — `stepBall` not found.

- [ ] **Step 3: Write the implementation**

`src/physics/Physics.ts`:
```ts
import { Vector2 } from '../core/Vector2';
import { reflect, sweptCircleAABB, paddleBounce } from './collision';
import { Ball } from '../entities/Ball';
import { Paddle } from '../entities/Paddle';
import {
  LOGICAL_WIDTH, LOGICAL_HEIGHT, BALL_SPEED,
  MAX_BOUNCE_ANGLE, PADDLE_SPIN_FACTOR,
} from '../core/config';

export interface StepResult {
  lostBall: boolean; // the ball fell past the bottom edge
}

/**
 * Advance one ball by a single fixed step: integrate, bounce off the left,
 * right, and top walls, and bounce off the paddle (swept, so it cannot tunnel
 * through at speed). Returns whether the ball was lost off the bottom.
 */
export function stepBall(ball: Ball, paddle: Paddle, dt: number): StepResult {
  ball.integrate(dt);

  if (ball.pos.x - ball.radius < 0) {
    ball.pos.x = ball.radius;
    ball.vel = reflect(ball.vel, new Vector2(1, 0));
  } else if (ball.pos.x + ball.radius > LOGICAL_WIDTH) {
    ball.pos.x = LOGICAL_WIDTH - ball.radius;
    ball.vel = reflect(ball.vel, new Vector2(-1, 0));
  }

  if (ball.pos.y - ball.radius < 0) {
    ball.pos.y = ball.radius;
    ball.vel = reflect(ball.vel, new Vector2(0, 1));
  }

  // Paddle only matters while the ball is descending.
  if (ball.vel.y > 0) {
    const displacement = ball.pos.sub(ball.prev);
    const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, paddle.box);
    if (hit && hit.normal.y < 0) {
      ball.pos = ball.prev.add(displacement.scale(hit.t));
      ball.vel = paddleBounce(
        ball.pos.x, paddle.centerX, paddle.halfWidth, paddle.vx,
        BALL_SPEED, MAX_BOUNCE_ANGLE, PADDLE_SPIN_FACTOR,
      );
    }
  }

  if (ball.pos.y - ball.radius > LOGICAL_HEIGHT) {
    return { lostBall: true };
  }
  return { lostBall: false };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/physics/Physics.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/physics/Physics.ts src/physics/Physics.test.ts
git commit -m "feat: add physics step for walls and paddle bounce"
```

---

### Task 11: Wire it together in main.ts (manual validation checkpoint)

**Files:**
- Modify: `src/main.ts` (replace the Task 0 stub entirely)

- [ ] **Step 1: Replace `src/main.ts`**

```ts
import { GameLoop } from './core/GameLoop';
import { Renderer } from './render/Renderer';
import { InputManager } from './input/InputManager';
import { Ball } from './entities/Ball';
import { Paddle } from './entities/Paddle';
import { stepBall } from './physics/Physics';
import { Vector2 } from './core/Vector2';
import {
  PHYSICS_STEP, MAX_FRAME_DELTA, LOGICAL_WIDTH,
  BALL_RADIUS, BALL_SPEED, PADDLE_WIDTH, PADDLE_HEIGHT,
  PADDLE_Y, PADDLE_SPEED, PADDLE_MARGIN,
} from './core/config';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const input = new InputManager();

const paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
const ball = new Ball(new Vector2(0, 0), new Vector2(0, 0), BALL_RADIUS);

function launchVelocity(): Vector2 {
  // up and slightly to the side, normalised to the configured speed
  return new Vector2(0.4, -0.92).normalize().scale(BALL_SPEED);
}

function resetBall(): void {
  ball.pos = new Vector2(LOGICAL_WIDTH / 2, PADDLE_Y - 40);
  ball.prev = ball.pos.clone();
  ball.vel = launchVelocity();
}
resetBall();

function update(dt: number): void {
  const minX = PADDLE_MARGIN + paddle.halfWidth;
  const maxX = LOGICAL_WIDTH - PADDLE_MARGIN - paddle.halfWidth;
  paddle.update(input.player1Axis, PADDLE_SPEED, dt, minX, maxX);

  if (stepBall(ball, paddle, dt).lostBall) resetBall();
}

function render(alpha: number): void {
  renderer.clear('#0b0d12');
  const ctx = renderer.ctx;

  ctx.fillStyle = '#7ef0d0';
  const px = paddle.renderX(alpha) - paddle.halfWidth;
  ctx.fillRect(px, paddle.y, paddle.width, paddle.height);

  const bp = ball.renderPos(alpha);
  ctx.fillStyle = '#a78bfa';
  ctx.beginPath();
  ctx.arc(bp.x, bp.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
}

new GameLoop(PHYSICS_STEP, MAX_FRAME_DELTA, update, render).start();
```

- [ ] **Step 2: Type-check the whole project**

Run: `npx tsc --noEmit`
Expected: no type errors.

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: PASS — all suites (Vector2, collision, GameLoop, Renderer, InputManager, entities, Physics).

- [ ] **Step 4: Manual validation in the browser**

Run: `npm run dev` and open the printed URL.
Verify ALL of the following (this is the M1 physics checkpoint):
- A purple ball bounces off the left, right, and top edges; it never leaves the play area or sticks to a wall.
- Left/Right arrow keys move the teal paddle smoothly; it stops at both side margins.
- Hitting the ball on the **left** part of the paddle sends it left; the **right** part sends it right; the **centre** sends it nearly straight up.
- Moving the paddle sideways at the moment of contact visibly bends the ball's trajectory (spin).
- Motion is smooth with no stutter; resizing the window keeps the field centred and correctly proportioned (letterboxed, not stretched).
- Letting the ball fall past the bottom respawns it above the paddle.

If anything is off, debug before committing (use superpowers:systematic-debugging).

- [ ] **Step 5: Commit**

```bash
git add src/main.ts
git commit -m "feat: wire engine into a playable ball-and-paddle demo (M1 checkpoint)"
```

---

## End of M1

At this point the engine, fixed-timestep loop, rendering, input, and core physics are working and tested. **Next:** validate the checkpoint, then write the M2 plan (bricks, brick field, score/combo, HUD, Game Over) as a separate document.
