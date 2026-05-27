# Brick Pong — M2: Playable Solo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the M1 physics engine into a playable solo game: a wall of destructible bricks (normal + reinforced), score with a combo multiplier, lives, a HUD, and Ready/Playing/Won/Game-Over states.

**Architecture:** A new `SoloMode` orchestrator owns the paddle, ball, `BrickField`, and `ScoreSystem`, and runs a small state machine. The M1 `stepBall` is extended to report paddle contact (for combo reset); brick collisions reuse the M1 swept circle↔AABB primitive inside `BrickField`. Keyboard edge-detection (launch/restart) is added via a pure `KeyState`. The HUD and overlays are drawn on the canvas (DOM/iOS UI polish is deferred to M5).

**Tech Stack:** Vite, TypeScript (strict), HTML5 Canvas 2D, Vitest.

**Scope:** Milestone **M2** of `docs/superpowers/specs/2026-05-27-brick-pong-design.md`. Deferred: moving/surprise bricks & power-ups (M3), Versus mode (M4), DOM/iOS UI + transitions + sound + particles + screenshake + localStorage high scores (M5).

**Baseline:** Branch `feat/brick-pong-m2` off `master` (M1 merged, 33 tests passing). Tests: `npx vitest run <path>` for one file, `npm test` for all. Commit after each task with the trailer `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>`. Windows: use PowerShell (Bash is broken).

---

## File Structure

**New:**
- `src/entities/Brick.ts` — one brick: type, hp, `hit()`, `alive`.
- `src/systems/BrickField.ts` — builds the brick grid; swept ball↔brick collision; remaining count.
- `src/systems/ScoreSystem.ts` — score + combo multiplier.
- `src/input/KeyState.ts` — pure key tracking: held axis + edge-detected presses.
- `src/modes/SoloMode.ts` — solo game orchestrator + state machine; `InputState` interface.
- `src/render/hud.ts` — canvas HUD, overlay, and brick colour helpers.

**Modified:**
- `src/core/config.ts` — brick/score/lives/input constants (append).
- `src/physics/Physics.ts` — `StepResult` gains `paddleHit`.
- `src/input/InputManager.ts` — delegate to `KeyState`; expose `consumePress`/`isDown`.
- `src/main.ts` — wire `SoloMode` instead of the M1 demo.
- `src/input/InputManager.test.ts` — **deleted** (its `axisFromKeys` coverage moves to `KeyState.test.ts`).

---

### Task 1: M2 config constants

**Files:**
- Modify: `src/core/config.ts` (append)

No tests — pure data consumed by later tasks.

- [ ] **Step 1: Append to `src/core/config.ts`**

```ts

// --- M2: bricks ---
export const BRICK_ROWS = 5;
export const BRICK_COLS = 9;
export const BRICK_GAP = 6;
export const BRICK_TOP = 70;            // y of the first brick row
export const BRICK_SIDE_PADDING = 40;   // left/right margin of the grid
export const BRICK_HEIGHT = 24;
export const NORMAL_HP = 1;
export const REINFORCED_HP = 2;
export const REINFORCED_ROWS = 2;       // the top N rows are reinforced

// --- M2: scoring & lives ---
export const POINTS_PER_HIT = 10;       // base points per brick hit, scaled by combo
export const STARTING_LIVES = 3;

// --- M2: input ---
export const LAUNCH_KEY = ' ';          // Space launches the ball / restarts
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```
git add src/core/config.ts
git commit -m "feat: add M2 config (bricks, scoring, lives, input)"
```

---

### Task 2: Brick entity (TDD)

**Files:**
- Create: `src/entities/Brick.ts`
- Test: `src/entities/Brick.test.ts`

- [ ] **Step 1: Write the failing test**

`src/entities/Brick.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { Brick } from './Brick';

describe('Brick', () => {
  it('a normal brick has 1 hp and dies in one hit', () => {
    const b = new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'normal');
    expect(b.hp).toBe(1);
    expect(b.alive).toBe(true);
    expect(b.hit()).toBe(true); // destroyed
    expect(b.alive).toBe(false);
  });

  it('a reinforced brick takes two hits', () => {
    const b = new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'reinforced');
    expect(b.hp).toBe(2);
    expect(b.hit()).toBe(false); // damaged, not destroyed
    expect(b.alive).toBe(true);
    expect(b.hit()).toBe(true);  // now destroyed
    expect(b.alive).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/entities/Brick.test.ts`
Expected: FAIL — module `./Brick` not found.

- [ ] **Step 3: Write `src/entities/Brick.ts`**

```ts
import type { AABB } from '../core/types';
import { NORMAL_HP, REINFORCED_HP } from '../core/config';

export type BrickType = 'normal' | 'reinforced';

/** A single destructible brick. */
export class Brick {
  hp: number;

  constructor(public box: AABB, public type: BrickType) {
    this.hp = type === 'reinforced' ? REINFORCED_HP : NORMAL_HP;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  /** Apply one hit. Returns true if this hit destroyed the brick. */
  hit(): boolean {
    this.hp -= 1;
    return this.hp <= 0;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/entities/Brick.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```
git add src/entities/Brick.ts src/entities/Brick.test.ts
git commit -m "feat: add Brick entity"
```

---

### Task 3: ScoreSystem (TDD)

**Files:**
- Create: `src/systems/ScoreSystem.ts`
- Test: `src/systems/ScoreSystem.test.ts`

- [ ] **Step 1: Write the failing test**

`src/systems/ScoreSystem.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { ScoreSystem } from './ScoreSystem';

describe('ScoreSystem', () => {
  it('starts at zero', () => {
    const s = new ScoreSystem();
    expect(s.score).toBe(0);
    expect(s.combo).toBe(0);
  });

  it('chains bricks with a growing combo multiplier', () => {
    const s = new ScoreSystem();
    expect(s.registerBrickHit()).toBe(10); // combo 1 -> 10
    expect(s.registerBrickHit()).toBe(20); // combo 2 -> 20
    expect(s.score).toBe(30);
    expect(s.combo).toBe(2);
  });

  it('resets the combo (not the score) when the paddle is hit', () => {
    const s = new ScoreSystem();
    s.registerBrickHit(); // combo 1, score 10
    s.registerBrickHit(); // combo 2, score 30
    s.registerPaddleHit();
    expect(s.combo).toBe(0);
    expect(s.score).toBe(30);
    expect(s.registerBrickHit()).toBe(10); // combo restarts at 1
  });

  it('reset clears score and combo', () => {
    const s = new ScoreSystem();
    s.registerBrickHit();
    s.reset();
    expect(s.score).toBe(0);
    expect(s.combo).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/systems/ScoreSystem.test.ts`
Expected: FAIL — module `./ScoreSystem` not found.

- [ ] **Step 3: Write `src/systems/ScoreSystem.ts`**

```ts
import { POINTS_PER_HIT } from '../core/config';

/** Tracks score and the combo multiplier (chained brick hits without paddle contact). */
export class ScoreSystem {
  score = 0;
  combo = 0;

  /** Register a brick hit: bump the combo, award POINTS_PER_HIT × combo. Returns points gained. */
  registerBrickHit(): number {
    this.combo += 1;
    const gained = POINTS_PER_HIT * this.combo;
    this.score += gained;
    return gained;
  }

  /** Ball touched the paddle: the combo chain ends. */
  registerPaddleHit(): void {
    this.combo = 0;
  }

  reset(): void {
    this.score = 0;
    this.combo = 0;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/systems/ScoreSystem.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```
git add src/systems/ScoreSystem.ts src/systems/ScoreSystem.test.ts
git commit -m "feat: add ScoreSystem with combo multiplier"
```

---

### Task 4: KeyState + InputManager refactor (TDD)

Extract key tracking into a pure, testable `KeyState` (held axis + edge-detected presses), and make `InputManager` a thin DOM adapter over it. The old `axisFromKeys` and its test are removed — equivalent coverage lives in `KeyState.test.ts`.

**Files:**
- Create: `src/input/KeyState.ts`
- Test: `src/input/KeyState.test.ts`
- Modify: `src/input/InputManager.ts`
- Delete: `src/input/InputManager.test.ts`

- [ ] **Step 1: Write the failing test**

`src/input/KeyState.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/input/KeyState.test.ts`
Expected: FAIL — module `./KeyState` not found.

- [ ] **Step 3: Write `src/input/KeyState.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/input/KeyState.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Replace `src/input/InputManager.ts` entirely**

```ts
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
```

- [ ] **Step 6: Delete the obsolete test**

Run: `git rm src/input/InputManager.test.ts`
(`axisFromKeys` no longer exists; its behaviour is covered by `KeyState.test.ts`.)

- [ ] **Step 7: Type-check and run the full suite**

Run: `npx tsc --noEmit` → expected: no errors.
Run: `npm test` → expected: all suites pass (the old InputManager axis test is gone; KeyState tests are present).

- [ ] **Step 8: Commit**

```
git add src/input/KeyState.ts src/input/KeyState.test.ts src/input/InputManager.ts
git commit -m "refactor: extract KeyState with edge detection; InputManager delegates"
```

---

### Task 5: Physics reports paddle contact (TDD)

`SoloMode` needs to know when the ball touched the paddle so it can reset the combo. Add `paddleHit` to `StepResult`.

**Files:**
- Modify: `src/physics/Physics.ts`
- Modify: `src/physics/Physics.test.ts`

- [ ] **Step 1: Update the tests in `src/physics/Physics.test.ts`**

Replace the existing `'reflects off the left wall'` test and the `'bounces upward off the paddle'` test with these versions (they additionally assert `paddleHit`):
```ts
  it('reflects off the left wall (no paddle contact)', () => {
    const ball = new Ball(new Vector2(5, 300), new Vector2(-200, 0), 8);
    const result = stepBall(ball, farPaddle(), 1 / 120);
    expect(ball.vel.x).toBeGreaterThan(0);
    expect(ball.pos.x).toBeGreaterThanOrEqual(8);
    expect(result.paddleHit).toBe(false);
  });

  it('bounces upward off the paddle and reports paddleHit', () => {
    const paddle = new Paddle(400, 500, 110, 16);
    const ball = new Ball(new Vector2(400, 488), new Vector2(0, 400), 8);
    const result = stepBall(ball, paddle, 1 / 60);
    expect(ball.vel.y).toBeLessThan(0); // now travelling up
    expect(result.paddleHit).toBe(true);
  });
```
Leave the `'reflects off the top wall'` and `'reports a lost ball when it passes the floor'` tests unchanged.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/physics/Physics.test.ts`
Expected: FAIL — `result.paddleHit` is `undefined` (property doesn't exist yet).

- [ ] **Step 3: Update `src/physics/Physics.ts`**

Change the `StepResult` interface to:
```ts
export interface StepResult {
  lostBall: boolean;  // the ball fell past the bottom edge
  paddleHit: boolean; // the ball bounced off the paddle this step
}
```

Replace the body of `stepBall` (keep the imports and JSDoc) with this version, which tracks `paddleHit` and returns a single result object:
```ts
export function stepBall(ball: Ball, paddle: Paddle, dt: number): StepResult {
  ball.integrate(dt);
  let paddleHit = false;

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
      paddleHit = true;
    }
  }

  const lostBall = ball.pos.y - ball.radius > LOGICAL_HEIGHT;
  return { lostBall, paddleHit };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/physics/Physics.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```
git add src/physics/Physics.ts src/physics/Physics.test.ts
git commit -m "feat: report paddle contact from stepBall (for combo reset)"
```

---

### Task 6: BrickField grid + remaining (TDD)

**Files:**
- Create: `src/systems/BrickField.ts`
- Test: `src/systems/BrickField.test.ts`

- [ ] **Step 1: Write the failing test**

`src/systems/BrickField.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/systems/BrickField.test.ts`
Expected: FAIL — module `./BrickField` not found.

- [ ] **Step 3: Write `src/systems/BrickField.ts`**

```ts
import { Brick, type BrickType } from '../entities/Brick';
import {
  LOGICAL_WIDTH, BRICK_ROWS, BRICK_COLS, BRICK_GAP,
  BRICK_TOP, BRICK_SIDE_PADDING, BRICK_HEIGHT, REINFORCED_ROWS,
} from '../core/config';

/** A wall of bricks plus ball-collision and bookkeeping. */
export class BrickField {
  constructor(public bricks: Brick[]) {}

  /** Build the default solo grid: reinforced top rows, normal below. */
  static grid(): BrickField {
    const bricks: Brick[] = [];
    const available = LOGICAL_WIDTH - 2 * BRICK_SIDE_PADDING - (BRICK_COLS - 1) * BRICK_GAP;
    const bw = available / BRICK_COLS;
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const x = BRICK_SIDE_PADDING + c * (bw + BRICK_GAP);
        const y = BRICK_TOP + r * (BRICK_HEIGHT + BRICK_GAP);
        const type: BrickType = r < REINFORCED_ROWS ? 'reinforced' : 'normal';
        bricks.push(new Brick({ x, y, width: bw, height: BRICK_HEIGHT }, type));
      }
    }
    return new BrickField(bricks);
  }

  /** Number of bricks still alive. */
  remaining(): number {
    let n = 0;
    for (const b of this.bricks) if (b.alive) n++;
    return n;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/systems/BrickField.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```
git add src/systems/BrickField.ts src/systems/BrickField.test.ts
git commit -m "feat: add BrickField grid builder and remaining count"
```

---

### Task 7: BrickField ball collision (TDD)

**Files:**
- Modify: `src/systems/BrickField.ts`
- Modify: `src/systems/BrickField.test.ts`

- [ ] **Step 1: Append the failing tests**

Add these imports and describe block to `src/systems/BrickField.test.ts`:
```ts
import { Ball } from '../entities/Ball';
import { Vector2 } from '../core/Vector2';

describe('BrickField.collideBall', () => {
  function ballMovingInto(): Ball {
    // ball whose step goes from y=80 down to y=95 (displacement (0,15))
    const ball = new Ball(new Vector2(130, 95), new Vector2(0, 300), 8);
    ball.prev = new Vector2(130, 80);
    return ball;
  }

  it('reflects the ball and destroys a normal brick on contact', () => {
    const field = new BrickField([new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'normal')]);
    const ball = ballMovingInto();
    const hit = field.collideBall(ball);
    expect(hit).not.toBeNull();
    expect(hit!.destroyed).toBe(true);
    expect(field.bricks[0].alive).toBe(false);
    expect(ball.vel.y).toBeLessThan(0); // reflected upward off the top face
  });

  it('damages but does not destroy a reinforced brick in one hit', () => {
    const field = new BrickField([new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'reinforced')]);
    const hit = field.collideBall(ballMovingInto());
    expect(hit!.destroyed).toBe(false);
    expect(field.bricks[0].alive).toBe(true);
    expect(field.bricks[0].hp).toBe(1);
  });

  it('returns null and leaves the ball untouched when nothing is hit', () => {
    const field = new BrickField([new Brick({ x: 400, y: 400, width: 60, height: 20 }, 'normal')]);
    const ball = ballMovingInto();
    const velBefore = ball.vel.clone();
    expect(field.collideBall(ball)).toBeNull();
    expect(ball.vel).toEqual(velBefore);
  });

  it('ignores already-destroyed bricks', () => {
    const dead = new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'normal');
    dead.hit(); // destroyed
    const field = new BrickField([dead]);
    expect(field.collideBall(ballMovingInto())).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/systems/BrickField.test.ts`
Expected: FAIL — `collideBall` is not a function.

- [ ] **Step 3: Add the collision code to `src/systems/BrickField.ts`**

Add these imports at the top (next to the existing imports):
```ts
import { Ball } from '../entities/Ball';
import { reflect, sweptCircleAABB, type SweptHit } from '../physics/collision';
```

Add this exported interface above the class:
```ts
export interface BrickHit {
  brick: Brick;
  destroyed: boolean;
}
```

Add this method inside the `BrickField` class (e.g. after `remaining`):
```ts
  /**
   * Swept-collide the ball against the nearest alive brick over this step.
   * On contact: reposition the ball to the contact point, reflect its velocity,
   * and damage the brick. Returns the hit (and whether it destroyed the brick),
   * or null if nothing was hit.
   */
  collideBall(ball: Ball): BrickHit | null {
    const displacement = ball.pos.sub(ball.prev);
    let best: { brick: Brick; hit: SweptHit } | null = null;
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, brick.box);
      if (hit && (best === null || hit.t < best.hit.t)) best = { brick, hit };
    }
    if (best === null) return null;

    ball.pos = ball.prev.add(displacement.scale(best.hit.t));
    ball.vel = reflect(ball.vel, best.hit.normal);
    const destroyed = best.brick.hit();
    return { brick: best.brick, destroyed };
  }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/systems/BrickField.test.ts`
Expected: PASS (all BrickField tests — grid, remaining, collideBall).

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```
git add src/systems/BrickField.ts src/systems/BrickField.test.ts
git commit -m "feat: add swept ball-vs-brick collision to BrickField"
```

---

### Task 8: HUD, overlay, and brick-colour render helpers

Canvas drawing helpers. Rendering is validated visually (Task 10), so there is no unit test here — but the code must be complete and type-clean.

**Files:**
- Create: `src/render/hud.ts`

- [ ] **Step 1: Write `src/render/hud.ts`**

```ts
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../core/config';
import type { Brick } from '../entities/Brick';

/** Fill colour for a brick based on its type and remaining hp. */
export function brickColor(brick: Brick): string {
  if (brick.type === 'reinforced') return brick.hp > 1 ? '#f0a07e' : '#f7c9b0';
  return '#7ec8f0';
}

/** Top bar: score (left), combo (centre, only when chaining), lives (right). */
export function drawHud(
  ctx: CanvasRenderingContext2D, score: number, combo: number, lives: number,
): void {
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.font = '16px system-ui, sans-serif';

  ctx.fillStyle = '#e8ecf4';
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${score}`, 14, 12);

  if (combo > 1) {
    ctx.fillStyle = '#7ef0d0';
    ctx.textAlign = 'center';
    ctx.fillText(`Combo x${combo}`, LOGICAL_WIDTH / 2, 12);
  }

  ctx.fillStyle = '#e8ecf4';
  ctx.textAlign = 'right';
  ctx.fillText(`Vies ${lives}`, LOGICAL_WIDTH - 14, 12);
  ctx.restore();
}

/** Dim the field and show a centred title + subtitle (Ready / Won / Game Over). */
export function drawOverlay(
  ctx: CanvasRenderingContext2D, title: string, subtitle: string,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 7, 10, 0.62)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e8ecf4';
  ctx.font = '600 44px system-ui, sans-serif';
  ctx.fillText(title, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 18);

  ctx.fillStyle = '#aab2c5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(subtitle, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 28);
  ctx.restore();
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (Unused exports are fine; Task 9 consumes them.)

- [ ] **Step 3: Commit**

```
git add src/render/hud.ts
git commit -m "feat: add canvas HUD, overlay, and brick-colour helpers"
```

---

### Task 9: SoloMode orchestrator + state machine (TDD)

**Files:**
- Create: `src/modes/SoloMode.ts`
- Test: `src/modes/SoloMode.test.ts`

The transition logic is unit-tested with a fake input; `render` (canvas) is validated in Task 10.

- [ ] **Step 1: Write the failing test**

`src/modes/SoloMode.test.ts`:
```ts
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
    // place the ball below the floor, moving down, so stepBall reports it lost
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/modes/SoloMode.test.ts`
Expected: FAIL — module `./SoloMode` not found.

- [ ] **Step 3: Write `src/modes/SoloMode.ts`**

```ts
import { Ball } from '../entities/Ball';
import { Paddle } from '../entities/Paddle';
import { BrickField } from '../systems/BrickField';
import { ScoreSystem } from '../systems/ScoreSystem';
import { stepBall } from '../physics/Physics';
import { Vector2 } from '../core/Vector2';
import type { Renderer } from '../render/Renderer';
import type { Axis } from '../input/KeyState';
import { brickColor, drawHud, drawOverlay } from '../render/hud';
import {
  LOGICAL_WIDTH, BALL_RADIUS, BALL_SPEED,
  PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y, PADDLE_SPEED, PADDLE_MARGIN,
  STARTING_LIVES, LAUNCH_KEY,
} from '../core/config';

/** What SoloMode needs from the input layer (InputManager satisfies this structurally). */
export interface InputState {
  player1Axis: Axis;
  consumePress(key: string): boolean;
}

export type SoloState = 'ready' | 'playing' | 'won' | 'gameover';

/** Solo game: paddle vs a wall of bricks, with lives, score/combo, and a state machine. */
export class SoloMode {
  paddle: Paddle;
  ball: Ball;
  field: BrickField;
  score: ScoreSystem;
  lives: number;
  state: SoloState = 'ready';

  constructor(private input: InputState) {
    this.paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
    this.ball = new Ball(new Vector2(0, 0), new Vector2(0, 0), BALL_RADIUS);
    this.score = new ScoreSystem();
    this.field = BrickField.grid();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  /** Park the ball on the paddle and wait for launch. */
  private armBall(): void {
    this.ball.pos = new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2);
    this.ball.prev = this.ball.pos.clone();
    this.ball.vel = new Vector2(0, 0);
    this.state = 'ready';
  }

  private launch(): void {
    this.ball.vel = new Vector2(0.4, -0.92).normalize().scale(BALL_SPEED);
    this.state = 'playing';
  }

  private restart(): void {
    this.field = BrickField.grid();
    this.score.reset();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  update(dt: number): void {
    const minX = PADDLE_MARGIN + this.paddle.halfWidth;
    const maxX = LOGICAL_WIDTH - PADDLE_MARGIN - this.paddle.halfWidth;
    this.paddle.update(this.input.player1Axis, PADDLE_SPEED, dt, minX, maxX);

    if (this.state === 'ready') {
      // ball rides the paddle until launched
      this.ball.pos = new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2);
      this.ball.prev = this.ball.pos.clone();
      if (this.input.consumePress(LAUNCH_KEY)) this.launch();
      return;
    }

    if (this.state === 'won' || this.state === 'gameover') {
      if (this.input.consumePress(LAUNCH_KEY)) this.restart();
      return;
    }

    // playing
    const result = stepBall(this.ball, this.paddle, dt);
    if (result.paddleHit) this.score.registerPaddleHit();

    if (this.field.collideBall(this.ball)) this.score.registerBrickHit();

    if (this.field.remaining() === 0) {
      this.state = 'won';
      return;
    }

    if (result.lostBall) {
      this.lives -= 1;
      if (this.lives <= 0) this.state = 'gameover';
      else this.armBall();
    }
  }

  render(renderer: Renderer, alpha: number): void {
    renderer.clear('#0b0d12');
    const ctx = renderer.ctx;

    for (const b of this.field.bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = brickColor(b);
      ctx.fillRect(b.box.x, b.box.y, b.box.width, b.box.height);
    }

    ctx.fillStyle = '#7ef0d0';
    const px = this.paddle.renderX(alpha) - this.paddle.halfWidth;
    ctx.fillRect(px, this.paddle.y, this.paddle.width, this.paddle.height);

    const bp = this.ball.renderPos(alpha);
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, this.ball.radius, 0, Math.PI * 2);
    ctx.fill();

    drawHud(ctx, this.score.score, this.score.combo, this.lives);

    if (this.state === 'ready') {
      drawOverlay(ctx, 'Brick Pong', 'Espace pour lancer · ←/→ pour bouger');
    } else if (this.state === 'won') {
      drawOverlay(ctx, 'Gagné !', `Score ${this.score.score} · Espace pour rejouer`);
    } else if (this.state === 'gameover') {
      drawOverlay(ctx, 'Game Over', `Score ${this.score.score} · Espace pour rejouer`);
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/modes/SoloMode.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```
git add src/modes/SoloMode.ts src/modes/SoloMode.test.ts
git commit -m "feat: add SoloMode orchestrator and state machine"
```

---

### Task 10: Wire SoloMode into main.ts (manual validation checkpoint)

**Files:**
- Modify: `src/main.ts` (replace the M1 demo wiring entirely)

- [ ] **Step 1: Replace `src/main.ts` with:**

```ts
import { GameLoop } from './core/GameLoop';
import { Renderer } from './render/Renderer';
import { InputManager } from './input/InputManager';
import { SoloMode } from './modes/SoloMode';
import { PHYSICS_STEP, MAX_FRAME_DELTA } from './core/config';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const input = new InputManager();
const mode = new SoloMode(input);

new GameLoop(
  PHYSICS_STEP,
  MAX_FRAME_DELTA,
  (dt) => mode.update(dt),
  (alpha) => mode.render(renderer, alpha),
).start();
```

- [ ] **Step 2: Type-check the whole project**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: ALL suites pass (Vector2, collision, GameLoop, Renderer, KeyState, entities, Brick, Physics, ScoreSystem, BrickField, SoloMode). The removed InputManager test is gone.

- [ ] **Step 4: Verify the production build**

Run: `npm run build`
Expected: completes with no errors and emits `dist/` (gitignored — do NOT commit it).

- [ ] **Step 5: Manual validation in the browser**

Run: `npm run dev` and open the printed URL. Verify the M2 acceptance:
- A grid of bricks shows at the top: top two rows in a warm/orange tone (reinforced), the rest blue (normal).
- The ball rides the paddle in the "Ready" overlay; pressing **Space** launches it.
- The ball destroys normal bricks in one hit; reinforced bricks need two hits and lighten after the first.
- Score rises; chaining bricks without touching the paddle shows a rising "Combo x N"; touching the paddle resets the combo.
- "Vies" decreases when the ball falls; the ball re-arms on the paddle. At 0 lives the "Game Over" overlay appears.
- Clearing every brick shows the "Gagné !" overlay. Pressing **Space** on either end screen restarts a fresh game.
- Motion stays smooth; resizing the window keeps the field centred and proportioned.

If anything is off, debug before committing (use superpowers:systematic-debugging).

- [ ] **Step 6: Commit**

```
git add src/main.ts
git commit -m "feat: wire SoloMode into main (M2 playable solo)"
```

---

## End of M2

The game is now a playable solo breakout with bricks, score/combo, lives, and end states. **Next (M3):** moving bricks, surprise bricks, and power-ups (multiball, paddle size, fireball, magnet) — a separate plan.

**Note for M3 review:** when ball speed scales up (fireball), revisit the point-based floor-loss and the wall-clamp-vs-swept ordering in `stepBall`, and the single-bounce-per-step assumption in `BrickField.collideBall` (a very fast ball could pass a second brick in one step). All are safe at the current 3.5 units/step.
