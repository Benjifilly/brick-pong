# Brick Pong — M3: Special Bricks & Power-Ups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add gameplay variety on top of the M2 solo game: **moving** bricks (horizontal oscillation), **surprise** bricks (drop a falling capsule when destroyed), and the four power-ups — **MultiBall**, **Paddle grow/shrink**, **Fireball** (ball pierces bricks), and **Magnet** (ball sticks to the paddle until launched).

**Architecture:** The single ball becomes a **ball array** owned by `SoloMode`; a life is lost only when the array empties. A pure `PowerUpSystem` tracks the timed effects (fireball, magnet, paddle size); MultiBall is instantaneous and handled by the mode. A `PowerUp` capsule entity falls and is caught on paddle overlap. `Brick` gains a fourth-type union plus optional horizontal oscillation; `BrickField` gains `update(dt)` (move bricks) and `pierceBall` (fireball, damages all swept bricks without reflecting). The existing reflecting `collideBall` is left untouched. Magnet and fireball are wired at the `SoloMode` level so `stepBall` stays unchanged.

**Tech Stack:** Vite, TypeScript (strict), HTML5 Canvas 2D, Vitest.

**Scope:** Milestone **M3** of `docs/superpowers/specs/2026-05-27-brick-pong-design.md`. Deferred: Versus mode (M4); DOM/iOS UI + transitions + sound + particles + screenshake + localStorage high scores + touch (M5).

**Baseline:** Branch `feat/brick-pong-m3` off `feat/brick-pong-m2` (M2: 54 tests passing, build clean). If the user merges M2 to `master` first, branch off `master` instead — the diff is identical. Tests: `npx vitest run <path>` for one file, `npm test` for all. Commit after each task with the trailer `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>`. Windows: use **PowerShell only** (Bash is broken in this environment). **No helper scripts, no report/summary files.**

**Speed note (resolves the M2 "Note for M3 review"):** Fireball does **not** increase ball speed — it only changes brick handling from "reflect off nearest" to "pierce all". MultiBall clones launch at `BALL_SPEED`. So every ball stays at the M2 speed (~3.5 units/step) and the wall-clamp-vs-swept ordering and single-bounce-per-step assumptions remain safe. No `stepBall` change is needed in M3.

---

## File Structure

**New:**
- `src/entities/PowerUp.ts` — falling capsule (`PowerUp`) + `PowerUpType` + `pickPowerUpType(r)`.
- `src/entities/PowerUp.test.ts`
- `src/systems/PowerUpSystem.ts` — timed effects: fireball, magnet, paddle size.
- `src/systems/PowerUpSystem.test.ts`

**Modified:**
- `src/core/config.ts` — special-brick + power-up constants (append).
- `src/core/Vector2.ts` — add `rotate(angle)`; `src/core/Vector2.test.ts` — add a case.
- `src/entities/Brick.ts` — 4-type union + optional oscillation + `update(dt)`; `src/entities/Brick.test.ts` — add cases.
- `src/entities/Ball.ts` — magnet attachment fields (`stuck`, `stuckOffsetX`).
- `src/systems/BrickField.ts` — `update(dt)`, special-brick grid layout, `pierceBall`; `src/systems/BrickField.test.ts` — add cases.
- `src/render/hud.ts` — moving/surprise brick colours, `capsuleColor`, HUD effect labels.
- `src/modes/SoloMode.ts` — ball array, capsules, power-up wiring; `src/modes/SoloMode.test.ts` — updated + new cases.
- `src/main.ts` — **unchanged** (constructor signature is stable); verified in Task 10.

---

### Task 1: M3 config constants

**Files:**
- Modify: `src/core/config.ts` (append)

No tests — pure data consumed by later tasks.

- [ ] **Step 1: Append to `src/core/config.ts`**

```ts

// --- M3: special bricks ---
export const MOVING_ROW = 2;            // this grid row oscillates horizontally
export const MOVING_AMPLITUDE = 30;     // units of horizontal oscillation
export const MOVING_SPEED = 1.4;        // radians/second of the sine
export const SURPRISE_EVERY = 7;        // every Nth non-special brick drops a capsule

// --- M3: power-up capsules ---
export const POWERUP_SIZE = 26;         // capsule square side (units)
export const POWERUP_FALL_SPEED = 160;  // units/s downward

// --- M3: power-up effects ---
export const FIREBALL_DURATION = 8;     // seconds the ball pierces bricks
export const MAGNET_DURATION = 10;      // seconds the paddle catches balls
export const PADDLE_SIZE_DURATION = 10; // seconds a grow/shrink lasts
export const PADDLE_GROW_FACTOR = 1.6;
export const PADDLE_SHRINK_FACTOR = 0.6;

// --- M3: multiball ---
export const MULTIBALL_SPREAD = (18 * Math.PI) / 180; // angle between split balls
export const MAX_BALLS = 9;             // safety cap on simultaneous balls
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```
git add src/core/config.ts
git commit -m "feat: add M3 config (special bricks, power-ups, multiball)"
```

---

### Task 2: Vector2.rotate (TDD)

MultiBall spreads clone velocities by an angle; add a pure rotation to `Vector2`.

**Files:**
- Modify: `src/core/Vector2.ts`
- Modify: `src/core/Vector2.test.ts`

- [ ] **Step 1: Append the failing test to `src/core/Vector2.test.ts`**

```ts
import { Vector2 } from './Vector2';

describe('Vector2.rotate', () => {
  it('rotates a vector counter-clockwise by an angle', () => {
    const v = new Vector2(1, 0).rotate(Math.PI / 2);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(1);
  });

  it('preserves length', () => {
    const v = new Vector2(3, 4).rotate(0.7);
    expect(v.length()).toBeCloseTo(5);
  });
});
```
(If `Vector2` / `describe` / `it` / `expect` are already imported at the top of the file, do not duplicate the imports — keep only the new `describe` block.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/core/Vector2.test.ts`
Expected: FAIL — `rotate` is not a function.

- [ ] **Step 3: Add `rotate` to `src/core/Vector2.ts`**

Add this method inside the `Vector2` class (e.g. next to `scale`):
```ts
  /** Rotate counter-clockwise by `angle` radians; returns a new vector. */
  rotate(angle: number): Vector2 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Vector2(this.x * c - this.y * s, this.x * s + this.y * c);
  }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/core/Vector2.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```
git add src/core/Vector2.ts src/core/Vector2.test.ts
git commit -m "feat: add Vector2.rotate"
```

---

### Task 3: Brick — moving/surprise types + oscillation (TDD)

**Files:**
- Modify: `src/entities/Brick.ts`
- Modify: `src/entities/Brick.test.ts`

- [ ] **Step 1: Append the failing tests to `src/entities/Brick.test.ts`**

```ts
describe('Brick special types', () => {
  it('moving and surprise bricks have 1 hp', () => {
    expect(new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'moving').hp).toBe(1);
    expect(new Brick({ x: 0, y: 0, width: 50, height: 20 }, 'surprise').hp).toBe(1);
  });

  it('a moving brick oscillates horizontally around its anchor', () => {
    const b = new Brick({ x: 100, y: 0, width: 50, height: 20 }, 'moving', { amplitude: 40, speed: 1, phase: 0 });
    expect(b.moving).toBe(true);
    b.update(Math.PI / 2); // sin(1 * π/2) = 1
    expect(b.box.x).toBeCloseTo(140);
    b.update(Math.PI / 2); // t = π, sin(π) = 0
    expect(b.box.x).toBeCloseTo(100);
  });

  it('a static brick does not move on update', () => {
    const b = new Brick({ x: 100, y: 0, width: 50, height: 20 }, 'normal');
    expect(b.moving).toBe(false);
    b.update(0.5);
    expect(b.box.x).toBe(100);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/entities/Brick.test.ts`
Expected: FAIL — type `'moving'` not assignable / `update`/`moving` missing.

- [ ] **Step 3: Replace `src/entities/Brick.ts` with:**

```ts
import type { AABB } from '../core/types';
import { NORMAL_HP, REINFORCED_HP } from '../core/config';

export type BrickType = 'normal' | 'reinforced' | 'moving' | 'surprise';

/** Horizontal oscillation parameters for a moving brick. */
export interface BrickMotion {
  amplitude: number; // max horizontal offset from the anchor (units)
  speed: number;     // angular speed (radians/second)
  phase: number;     // initial phase (radians)
}

/** A single destructible brick; may oscillate horizontally (moving) or drop a capsule (surprise). */
export class Brick {
  hp: number;
  private readonly anchorX: number;
  private t = 0;

  constructor(public box: AABB, public type: BrickType, private motion?: BrickMotion) {
    this.hp = type === 'reinforced' ? REINFORCED_HP : NORMAL_HP;
    this.anchorX = box.x;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  /** True for a brick that oscillates horizontally. */
  get moving(): boolean {
    return this.motion !== undefined;
  }

  /** Advance the oscillation (no-op for a static brick). */
  update(dt: number): void {
    if (!this.motion) return;
    this.t += dt;
    this.box.x = this.anchorX + this.motion.amplitude * Math.sin(this.motion.speed * this.t + this.motion.phase);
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
Expected: PASS (the M2 normal/reinforced cases plus the 3 new ones).

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (`BrickField.grid` still only builds normal/reinforced — valid.)

- [ ] **Step 6: Commit**

```
git add src/entities/Brick.ts src/entities/Brick.test.ts
git commit -m "feat: add moving/surprise brick types and oscillation"
```

---

### Task 4: BrickField — update(dt), special-brick grid, pierceBall (TDD)

`update(dt)` advances moving bricks (clamped to the side walls); `grid()` seeds a moving row and scattered surprise bricks; `pierceBall` is the fireball collision (damage all swept bricks, no reflection). The existing reflecting `collideBall` is left **unchanged**.

**Files:**
- Modify: `src/systems/BrickField.ts`
- Modify: `src/systems/BrickField.test.ts`

- [ ] **Step 1: Append the failing tests to `src/systems/BrickField.test.ts`**

Add `MOVING_ROW`, `MOVING_AMPLITUDE`, `MOVING_SPEED` to the config import line, then append:
```ts
describe('BrickField.grid special bricks', () => {
  it('includes moving and surprise bricks', () => {
    const field = BrickField.grid();
    expect(field.bricks.some((b) => b.type === 'moving')).toBe(true);
    expect(field.bricks.some((b) => b.type === 'surprise')).toBe(true);
  });
});

describe('BrickField.update', () => {
  it('moves moving bricks and leaves static ones', () => {
    const moving = new Brick({ x: 100, y: 0, width: 50, height: 20 }, 'moving', { amplitude: 30, speed: 1, phase: 0 });
    const still = new Brick({ x: 100, y: 30, width: 50, height: 20 }, 'normal');
    const field = new BrickField([moving, still]);
    field.update(Math.PI / 2); // moving: +30
    expect(moving.box.x).toBeCloseTo(130);
    expect(still.box.x).toBe(100);
  });

  it('clamps moving bricks inside the side walls', () => {
    const b = new Brick({ x: 5, y: 0, width: 50, height: 20 }, 'moving', { amplitude: 50, speed: 1, phase: -Math.PI / 2 });
    const field = new BrickField([b]);
    field.update(0); // sin(-π/2) = -1 -> x = 5 - 50 = -45 -> clamp to 0
    expect(b.box.x).toBeGreaterThanOrEqual(0);
  });
});

describe('BrickField.pierceBall', () => {
  it('damages every brick along the path without reflecting', () => {
    const top = new Brick({ x: 100, y: 100, width: 60, height: 20 }, 'normal');
    const bot = new Brick({ x: 100, y: 130, width: 60, height: 20 }, 'normal');
    const field = new BrickField([top, bot]);
    const ball = new Ball(new Vector2(130, 165), new Vector2(0, 600), 8);
    ball.prev = new Vector2(130, 95);
    const velBefore = ball.vel.clone();
    const hits = field.pierceBall(ball);
    expect(hits.length).toBe(2);
    expect(ball.vel).toEqual(velBefore); // not reflected
    expect(top.alive).toBe(false);
    expect(bot.alive).toBe(false);
  });

  it('returns an empty array when nothing is hit', () => {
    const field = new BrickField([new Brick({ x: 400, y: 400, width: 60, height: 20 }, 'normal')]);
    const ball = new Ball(new Vector2(130, 95), new Vector2(0, 300), 8);
    ball.prev = new Vector2(130, 80);
    expect(field.pierceBall(ball)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/systems/BrickField.test.ts`
Expected: FAIL — `update`/`pierceBall` missing; grid has no moving/surprise bricks.

- [ ] **Step 3: Update `src/systems/BrickField.ts`**

Extend the config import to add `MOVING_ROW, MOVING_AMPLITUDE, MOVING_SPEED, SURPRISE_EVERY`:
```ts
import {
  LOGICAL_WIDTH, BRICK_ROWS, BRICK_COLS, BRICK_GAP,
  BRICK_TOP, BRICK_SIDE_PADDING, BRICK_HEIGHT, REINFORCED_ROWS,
  MOVING_ROW, MOVING_AMPLITUDE, MOVING_SPEED, SURPRISE_EVERY,
} from '../core/config';
```

Replace the body of `grid()` with this layout (reinforced top rows, one moving row, scattered surprise, normal elsewhere):
```ts
  static grid(): BrickField {
    const bricks: Brick[] = [];
    const available = LOGICAL_WIDTH - 2 * BRICK_SIDE_PADDING - (BRICK_COLS - 1) * BRICK_GAP;
    const bw = available / BRICK_COLS;
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const x = BRICK_SIDE_PADDING + c * (bw + BRICK_GAP);
        const y = BRICK_TOP + r * (BRICK_HEIGHT + BRICK_GAP);
        const box = { x, y, width: bw, height: BRICK_HEIGHT };
        if (r < REINFORCED_ROWS) {
          bricks.push(new Brick(box, 'reinforced'));
        } else if (r === MOVING_ROW) {
          bricks.push(new Brick(box, 'moving', { amplitude: MOVING_AMPLITUDE, speed: MOVING_SPEED, phase: c * 0.6 }));
        } else if ((r * BRICK_COLS + c) % SURPRISE_EVERY === 0) {
          bricks.push(new Brick(box, 'surprise'));
        } else {
          bricks.push(new Brick(box, 'normal'));
        }
      }
    }
    return new BrickField(bricks);
  }
```

Add these two methods inside the class (e.g. after `remaining()`):
```ts
  /** Advance moving bricks one step, keeping them inside the side walls. */
  update(dt: number): void {
    for (const b of this.bricks) {
      if (!b.alive || !b.moving) continue;
      b.update(dt);
      if (b.box.x < 0) b.box.x = 0;
      const maxX = LOGICAL_WIDTH - b.box.width;
      if (b.box.x > maxX) b.box.x = maxX;
    }
  }

  /**
   * Fireball mode: damage every alive brick the swept ball passes through this
   * step, WITHOUT reflecting or repositioning the ball. Returns all hits.
   */
  pierceBall(ball: Ball): BrickHit[] {
    const displacement = ball.pos.sub(ball.prev);
    const hits: BrickHit[] = [];
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      const hit = sweptCircleAABB(ball.prev, displacement, ball.radius, brick.box);
      if (hit) hits.push({ brick, destroyed: brick.hit() });
    }
    return hits;
  }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/systems/BrickField.test.ts`
Expected: PASS (existing grid/remaining/collideBall cases plus the new ones).

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (`reflect` is still used by `collideBall`; `SweptHit` import unchanged.)

- [ ] **Step 6: Commit**

```
git add src/systems/BrickField.ts src/systems/BrickField.test.ts
git commit -m "feat: BrickField moving-brick update, special-brick grid, pierceBall"
```

---

### Task 5: PowerUp capsule entity + pickPowerUpType (TDD)

**Files:**
- Create: `src/entities/PowerUp.ts`
- Test: `src/entities/PowerUp.test.ts`

- [ ] **Step 1: Write the failing test**

`src/entities/PowerUp.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { PowerUp, pickPowerUpType } from './PowerUp';
import { Vector2 } from '../core/Vector2';
import { LOGICAL_HEIGHT } from '../core/config';

describe('PowerUp', () => {
  it('falls straight down at a constant speed', () => {
    const p = new PowerUp(new Vector2(100, 100), 'grow', 20, 200);
    p.integrate(0.5);
    expect(p.pos.x).toBe(100);
    expect(p.pos.y).toBeCloseTo(200);
  });

  it('intersects a box it overlaps and not one it misses', () => {
    const p = new PowerUp(new Vector2(100, 100), 'grow', 20);
    expect(p.intersects({ x: 95, y: 95, width: 40, height: 10 })).toBe(true);
    expect(p.intersects({ x: 300, y: 300, width: 40, height: 10 })).toBe(false);
  });

  it('reports offscreen once fully past the floor', () => {
    const p = new PowerUp(new Vector2(100, LOGICAL_HEIGHT + 100), 'grow', 20);
    expect(p.isOffscreen()).toBe(true);
  });
});

describe('pickPowerUpType', () => {
  it('maps ranges of [0,1) to types', () => {
    expect(pickPowerUpType(0)).toBe('multiball');
    expect(pickPowerUpType(0.3)).toBe('grow');
    expect(pickPowerUpType(0.5)).toBe('fireball');
    expect(pickPowerUpType(0.7)).toBe('magnet');
    expect(pickPowerUpType(0.95)).toBe('shrink');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/entities/PowerUp.test.ts`
Expected: FAIL — module `./PowerUp` not found.

- [ ] **Step 3: Write `src/entities/PowerUp.ts`**

```ts
import { Vector2 } from '../core/Vector2';
import type { AABB } from '../core/types';
import { POWERUP_SIZE, POWERUP_FALL_SPEED, LOGICAL_HEIGHT } from '../core/config';

export type PowerUpType = 'multiball' | 'grow' | 'shrink' | 'fireball' | 'magnet';

/** A capsule that falls from a destroyed surprise brick and is caught by the paddle. */
export class PowerUp {
  prev: Vector2;

  constructor(
    public pos: Vector2,
    public type: PowerUpType,
    public size: number = POWERUP_SIZE,
    public speed: number = POWERUP_FALL_SPEED,
  ) {
    this.prev = pos.clone();
  }

  /** Fall straight down at a constant speed. */
  integrate(dt: number): void {
    this.prev = this.pos.clone();
    this.pos = new Vector2(this.pos.x, this.pos.y + this.speed * dt);
  }

  get box(): AABB {
    return {
      x: this.pos.x - this.size / 2,
      y: this.pos.y - this.size / 2,
      width: this.size,
      height: this.size,
    };
  }

  /** Axis-aligned overlap test against another box (e.g. the paddle). */
  intersects(other: AABB): boolean {
    const b = this.box;
    return b.x < other.x + other.width && b.x + b.width > other.x
        && b.y < other.y + other.height && b.y + b.height > other.y;
  }

  /** True once the capsule has fully fallen past the floor. */
  isOffscreen(): boolean {
    return this.pos.y - this.size / 2 > LOGICAL_HEIGHT;
  }

  /** Interpolated position for smooth rendering between physics steps. */
  renderPos(alpha: number): Vector2 {
    return this.prev.add(this.pos.sub(this.prev).scale(alpha));
  }
}

/** Map a uniform random value in [0,1) to a (weighted) power-up type. */
export function pickPowerUpType(r: number): PowerUpType {
  if (r < 0.25) return 'multiball';
  if (r < 0.45) return 'grow';
  if (r < 0.65) return 'fireball';
  if (r < 0.80) return 'magnet';
  return 'shrink';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/entities/PowerUp.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```
git add src/entities/PowerUp.ts src/entities/PowerUp.test.ts
git commit -m "feat: add PowerUp capsule entity and weighted type picker"
```

---

### Task 6: PowerUpSystem — timed effects (TDD)

**Files:**
- Create: `src/systems/PowerUpSystem.ts`
- Test: `src/systems/PowerUpSystem.test.ts`

- [ ] **Step 1: Write the failing test**

`src/systems/PowerUpSystem.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { PowerUpSystem } from './PowerUpSystem';
import { FIREBALL_DURATION, PADDLE_GROW_FACTOR, PADDLE_SHRINK_FACTOR } from '../core/config';

describe('PowerUpSystem', () => {
  it('activates and expires fireball', () => {
    const p = new PowerUpSystem();
    expect(p.fireball).toBe(false);
    p.activate('fireball');
    expect(p.fireball).toBe(true);
    p.update(FIREBALL_DURATION + 1);
    expect(p.fireball).toBe(false);
  });

  it('grow then shrink set the paddle scale, reverting on expiry', () => {
    const p = new PowerUpSystem();
    expect(p.paddleScale).toBe(1);
    p.activate('grow');
    expect(p.paddleScale).toBe(PADDLE_GROW_FACTOR);
    p.activate('shrink'); // replaces the size effect
    expect(p.paddleScale).toBe(PADDLE_SHRINK_FACTOR);
    p.update(1000);
    expect(p.paddleScale).toBe(1);
  });

  it('ignores multiball (instant; handled by the mode) and reset clears everything', () => {
    const p = new PowerUpSystem();
    p.activate('multiball');
    expect(p.fireball).toBe(false);
    expect(p.magnet).toBe(false);
    p.activate('magnet');
    expect(p.magnet).toBe(true);
    p.reset();
    expect(p.magnet).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/systems/PowerUpSystem.test.ts`
Expected: FAIL — module `./PowerUpSystem` not found.

- [ ] **Step 3: Write `src/systems/PowerUpSystem.ts`**

```ts
import {
  FIREBALL_DURATION, MAGNET_DURATION, PADDLE_SIZE_DURATION,
  PADDLE_GROW_FACTOR, PADDLE_SHRINK_FACTOR,
} from '../core/config';
import type { PowerUpType } from '../entities/PowerUp';

/**
 * Tracks the active timed power-up effects (fireball, magnet, paddle size).
 * MultiBall is instantaneous and handled by the mode, so it is ignored here.
 */
export class PowerUpSystem {
  private fireballTimer = 0;
  private magnetTimer = 0;
  private sizeTimer = 0;
  private sizeKind: 'grow' | 'shrink' | null = null;

  get fireball(): boolean { return this.fireballTimer > 0; }
  get magnet(): boolean { return this.magnetTimer > 0; }

  /** Paddle width multiplier from the active size effect (1 when none). */
  get paddleScale(): number {
    if (this.sizeTimer <= 0 || this.sizeKind === null) return 1;
    return this.sizeKind === 'grow' ? PADDLE_GROW_FACTOR : PADDLE_SHRINK_FACTOR;
  }

  /** Start (or refresh) a timed effect. MultiBall is ignored (the mode splits balls). */
  activate(type: PowerUpType): void {
    switch (type) {
      case 'fireball': this.fireballTimer = FIREBALL_DURATION; break;
      case 'magnet':   this.magnetTimer = MAGNET_DURATION; break;
      case 'grow':     this.sizeKind = 'grow';  this.sizeTimer = PADDLE_SIZE_DURATION; break;
      case 'shrink':   this.sizeKind = 'shrink'; this.sizeTimer = PADDLE_SIZE_DURATION; break;
      case 'multiball': break;
    }
  }

  update(dt: number): void {
    this.fireballTimer = Math.max(0, this.fireballTimer - dt);
    this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    this.sizeTimer = Math.max(0, this.sizeTimer - dt);
    if (this.sizeTimer === 0) this.sizeKind = null;
  }

  /** Short French labels for the active effects (HUD). */
  activeLabels(): string[] {
    const out: string[] = [];
    if (this.fireball) out.push('Feu');
    if (this.magnet) out.push('Aimant');
    if (this.sizeTimer > 0 && this.sizeKind) out.push(this.sizeKind === 'grow' ? 'Grand' : 'Petit');
    return out;
  }

  reset(): void {
    this.fireballTimer = 0;
    this.magnetTimer = 0;
    this.sizeTimer = 0;
    this.sizeKind = null;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/systems/PowerUpSystem.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```
git add src/systems/PowerUpSystem.ts src/systems/PowerUpSystem.test.ts
git commit -m "feat: add PowerUpSystem timed effects (fireball, magnet, paddle size)"
```

---

### Task 7: hud.ts — special-brick colours, capsule colour, effect labels

Canvas helpers consumed by `SoloMode.render` in Tasks 8–9. Rendering is validated visually (Task 10), so there is no unit test — but the code must be type-clean.

**Files:**
- Modify: `src/render/hud.ts`

- [ ] **Step 1: Update `src/render/hud.ts`**

Add the `PowerUpType` import at the top:
```ts
import type { PowerUpType } from '../entities/PowerUp';
```

Replace `brickColor` with a 4-type version:
```ts
/** Fill colour for a brick based on its type and remaining hp. */
export function brickColor(brick: Brick): string {
  switch (brick.type) {
    case 'reinforced': return brick.hp > 1 ? '#f0a07e' : '#f7c9b0';
    case 'moving':     return '#b39ddb';
    case 'surprise':   return '#ffd479';
    default:           return '#7ec8f0'; // normal
  }
}
```

Add a capsule colour helper:
```ts
/** Fill colour for a falling power-up capsule. */
export function capsuleColor(type: PowerUpType): string {
  switch (type) {
    case 'multiball': return '#7ec8f0';
    case 'grow':      return '#7ef0d0';
    case 'shrink':    return '#ff7a8a';
    case 'fireball':  return '#ff7a59';
    case 'magnet':    return '#ffd479';
  }
}
```

Give `drawHud` an optional `effects` parameter and render it under the score. Replace the `drawHud` signature and add the effects block just before `ctx.restore()`:
```ts
export function drawHud(
  ctx: CanvasRenderingContext2D, score: number, combo: number, lives: number,
  effects: string[] = [],
): void {
```
```ts
  if (effects.length > 0) {
    ctx.fillStyle = '#7ef0d0';
    ctx.textAlign = 'left';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(effects.join(' · '), 14, 34);
  }
  ctx.restore();
```
(Keep the rest of `drawHud` and all of `drawOverlay` as-is.)

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (The new exports are unused until Tasks 8–9 — that is fine for exported members.)

- [ ] **Step 3: Commit**

```
git add src/render/hud.ts
git commit -m "feat: add special-brick colours, capsule colour, HUD effect labels"
```

---

### Task 8: SoloMode — multi-ball refactor + animate moving bricks (TDD)

Convert the single `ball` into a `balls` array (a life is lost only when the array empties) and call `field.update(dt)` so the moving row animates. **No power-ups yet** — this isolates the structural refactor and re-greens existing behaviour.

**Files:**
- Modify: `src/modes/SoloMode.ts`
- Modify: `src/modes/SoloMode.test.ts`

- [ ] **Step 1: Update `src/modes/SoloMode.test.ts`**

Add `import { Ball } from '../entities/Ball';` to the imports. Then:
1. In **'launches the ball on the launch key'**, change `mode.ball.vel` → `mode.balls[0].vel`.
2. Replace the two life-loss tests (they now drive a ball in `mode.balls`) and add a multi-ball survival test:
```ts
  it('loses a life when all balls fall, ending at zero lives', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 1;
    const ball = mode.balls[0];
    ball.pos = new Vector2(400, LOGICAL_HEIGHT + 30);
    ball.prev = ball.pos.clone();
    ball.vel = new Vector2(0, 200);
    mode.update(1 / 120);
    expect(mode.lives).toBe(0);
    expect(mode.state).toBe('gameover');
  });

  it('re-arms (ready) after losing a life when lives remain', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 2;
    const ball = mode.balls[0];
    ball.pos = new Vector2(400, LOGICAL_HEIGHT + 30);
    ball.prev = ball.pos.clone();
    ball.vel = new Vector2(0, 200);
    mode.update(1 / 120);
    expect(mode.lives).toBe(1);
    expect(mode.state).toBe('ready');
  });

  it('keeps the life while at least one ball survives', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.lives = 1;
    const falling = new Ball(new Vector2(400, LOGICAL_HEIGHT + 30), new Vector2(0, 200), 8);
    const alive = new Ball(new Vector2(400, 300), new Vector2(0, -200), 8);
    mode.balls = [falling, alive];
    mode.update(1 / 120);
    expect(mode.balls.length).toBe(1);
    expect(mode.lives).toBe(1);
    expect(mode.state).toBe('playing');
  });
```
(The 'starts ready…', 'launches…', 'wins when the field is cleared', and 'restarts from game over…' tests keep working — `wins` sets `mode.field = new BrickField([])`, and the parked `mode.balls[0]` survives the step.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/modes/SoloMode.test.ts`
Expected: FAIL — `mode.balls` is undefined (still `mode.ball`).

- [ ] **Step 3: Replace `src/modes/SoloMode.ts` with:**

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
  LOGICAL_WIDTH, LOGICAL_HEIGHT, BALL_RADIUS, BALL_SPEED,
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
  balls: Ball[] = [];
  field: BrickField;
  score: ScoreSystem;
  lives: number;
  state: SoloState = 'ready';

  constructor(private input: InputState) {
    this.paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
    this.score = new ScoreSystem();
    this.field = BrickField.grid();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  /** Park a single ball on the paddle and wait for launch. */
  private armBall(): void {
    const ball = new Ball(new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2), new Vector2(0, 0), BALL_RADIUS);
    this.balls = [ball];
    this.state = 'ready';
  }

  private launch(): void {
    for (const b of this.balls) b.vel = new Vector2(0.4, -0.92).normalize().scale(BALL_SPEED);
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
    this.field.update(dt);

    if (this.state === 'ready') {
      const b = this.balls[0];
      b.pos = new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2);
      b.prev = b.pos.clone();
      if (this.input.consumePress(LAUNCH_KEY)) this.launch();
      return;
    }

    if (this.state === 'won' || this.state === 'gameover') {
      if (this.input.consumePress(LAUNCH_KEY)) this.restart();
      return;
    }

    // playing
    for (const ball of this.balls) {
      const result = stepBall(ball, this.paddle, dt);
      if (result.paddleHit) this.score.registerPaddleHit();
      if (this.field.collideBall(ball)) this.score.registerBrickHit();
    }

    // drop balls that fell past the floor
    this.balls = this.balls.filter((b) => b.pos.y - b.radius <= LOGICAL_HEIGHT);

    if (this.field.remaining() === 0) {
      this.state = 'won';
      return;
    }

    if (this.balls.length === 0) {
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

    ctx.fillStyle = '#a78bfa';
    for (const ball of this.balls) {
      const bp = ball.renderPos(alpha);
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
    }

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
Expected: PASS.

- [ ] **Step 5: Type-check + full suite**

Run: `npx tsc --noEmit` → no errors.
Run: `npm test` → all suites pass.

- [ ] **Step 6: Commit**

```
git add src/modes/SoloMode.ts src/modes/SoloMode.test.ts
git commit -m "refactor: SoloMode uses a ball array and animates moving bricks"
```

---

### Task 9: SoloMode — power-up integration (TDD)

Wire everything together: `Ball` gains magnet-attachment fields; `SoloMode` owns a `PowerUpSystem` and a capsule list; surprise bricks drop capsules; caught capsules apply effects; MultiBall splits; Fireball pierces; Magnet sticks/launches; paddle size scales.

**Files:**
- Modify: `src/entities/Ball.ts`
- Modify: `src/modes/SoloMode.ts`
- Modify: `src/modes/SoloMode.test.ts`

- [ ] **Step 1: Add magnet fields to `src/entities/Ball.ts`**

Inside the `Ball` class, add (e.g. after `prev`):
```ts
  /** Magnet attachment: while stuck, the ball rides the paddle until launched. */
  stuck = false;
  stuckOffsetX = 0;
```

- [ ] **Step 2: Append the failing tests to `src/modes/SoloMode.test.ts`**

Add these imports: `import { PowerUp } from '../entities/PowerUp';`, `import { Brick } from '../entities/Brick';` (and ensure `BrickField`, `Ball`, `Vector2` are imported). Then append:
```ts
describe('SoloMode power-ups', () => {
  it('a destroyed surprise brick drops a capsule', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    const brick = new Brick({ x: 380, y: 150, width: 60, height: 20 }, 'surprise');
    mode.field = new BrickField([brick]);
    const ball = new Ball(new Vector2(410, 145), new Vector2(0, 300), 8);
    ball.prev = new Vector2(410, 120);
    mode.balls = [ball];
    mode.update(1 / 120);
    expect(mode.capsules.length).toBe(1); // spawned before the win check
  });

  it('catching a multiball capsule adds balls', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.field = new BrickField([new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal')]);
    mode.balls = [new Ball(new Vector2(400, 300), new Vector2(0, -200), 8)];
    mode.capsules = [new PowerUp(new Vector2(mode.paddle.centerX, mode.paddle.y), 'multiball')];
    mode.update(1 / 120);
    expect(mode.balls.length).toBeGreaterThan(1);
  });

  it('catching a grow capsule widens the paddle (next frame)', () => {
    const mode = new SoloMode(new FakeInput());
    mode.state = 'playing';
    mode.field = new BrickField([new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal')]);
    mode.balls = [new Ball(new Vector2(400, 300), new Vector2(0, -200), 8)];
    const before = mode.paddle.width;
    mode.capsules = [new PowerUp(new Vector2(mode.paddle.centerX, mode.paddle.y), 'grow')];
    mode.update(1 / 120); // catch -> activate effect
    mode.update(1 / 120); // size applied at the start of the frame
    expect(mode.paddle.width).toBeGreaterThan(before);
  });

  it('magnet sticks the ball to the paddle, released on launch', () => {
    const input = new FakeInput();
    const mode = new SoloMode(input);
    mode.state = 'playing';
    mode.field = new BrickField([new Brick({ x: 0, y: 0, width: 10, height: 10 }, 'normal')]); // keep remaining > 0
    mode.powerups.activate('magnet');
    const ball = new Ball(new Vector2(mode.paddle.centerX, 540), new Vector2(0, 600), 8);
    mode.balls = [ball];
    mode.update(1 / 60); // descends onto the paddle and sticks
    expect(mode.balls[0].stuck).toBe(true);
    expect(mode.balls[0].vel.length()).toBe(0);
    input.queuePress(LAUNCH_KEY);
    mode.update(1 / 60); // launch releases it
    expect(mode.balls[0].stuck).toBe(false);
    expect(mode.balls[0].vel.length()).toBeGreaterThan(0);
  });
});
```
(The magnet test assumes `PADDLE_Y = 552`; the ball starts just above the paddle's swept top and crosses it within the step.)

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/modes/SoloMode.test.ts`
Expected: FAIL — `mode.capsules` / `mode.powerups` undefined.

- [ ] **Step 4: Replace `src/modes/SoloMode.ts` with the full power-up version:**

```ts
import { Ball } from '../entities/Ball';
import { Brick } from '../entities/Brick';
import { Paddle } from '../entities/Paddle';
import { BrickField, type BrickHit } from '../systems/BrickField';
import { ScoreSystem } from '../systems/ScoreSystem';
import { PowerUpSystem } from '../systems/PowerUpSystem';
import { PowerUp, pickPowerUpType, type PowerUpType } from '../entities/PowerUp';
import { stepBall } from '../physics/Physics';
import { Vector2 } from '../core/Vector2';
import type { Renderer } from '../render/Renderer';
import type { Axis } from '../input/KeyState';
import { brickColor, capsuleColor, drawHud, drawOverlay } from '../render/hud';
import {
  LOGICAL_WIDTH, LOGICAL_HEIGHT, BALL_RADIUS, BALL_SPEED,
  PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y, PADDLE_SPEED, PADDLE_MARGIN,
  STARTING_LIVES, LAUNCH_KEY, MULTIBALL_SPREAD, MAX_BALLS,
} from '../core/config';

/** What SoloMode needs from the input layer (InputManager satisfies this structurally). */
export interface InputState {
  player1Axis: Axis;
  consumePress(key: string): boolean;
}

export type SoloState = 'ready' | 'playing' | 'won' | 'gameover';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const wrap = (hit: BrickHit | null): BrickHit[] => (hit ? [hit] : []);
const launchVel = (sign: number): Vector2 => new Vector2(sign * 0.4, -0.92).normalize().scale(BALL_SPEED);

/** Solo game: paddle vs a wall of bricks, with lives, score/combo, power-ups, and a state machine. */
export class SoloMode {
  paddle: Paddle;
  balls: Ball[] = [];
  capsules: PowerUp[] = [];
  field: BrickField;
  score: ScoreSystem;
  powerups = new PowerUpSystem();
  lives: number;
  state: SoloState = 'ready';

  constructor(private input: InputState) {
    this.paddle = new Paddle(LOGICAL_WIDTH / 2, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
    this.score = new ScoreSystem();
    this.field = BrickField.grid();
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  /** Park a single ball on the paddle and wait for launch. */
  private armBall(): void {
    const ball = new Ball(new Vector2(this.paddle.centerX, this.paddle.y - BALL_RADIUS - 2), new Vector2(0, 0), BALL_RADIUS);
    this.balls = [ball];
    this.state = 'ready';
  }

  private launch(): void {
    for (const b of this.balls) {
      b.stuck = false;
      b.vel = launchVel(1);
    }
    this.state = 'playing';
  }

  private restart(): void {
    this.field = BrickField.grid();
    this.score.reset();
    this.powerups.reset();
    this.capsules = [];
    this.paddle.width = PADDLE_WIDTH;
    this.lives = STARTING_LIVES;
    this.armBall();
  }

  /** Attach a ball to the paddle (magnet). */
  private stick(ball: Ball): void {
    ball.stuck = true;
    ball.stuckOffsetX = clamp(ball.pos.x - this.paddle.centerX, -this.paddle.halfWidth, this.paddle.halfWidth);
    ball.vel = new Vector2(0, 0);
  }

  /** Keep a stuck ball glued to the paddle surface. */
  private glue(ball: Ball): void {
    ball.pos = new Vector2(
      clamp(this.paddle.centerX + ball.stuckOffsetX, this.paddle.halfWidth, LOGICAL_WIDTH - this.paddle.halfWidth),
      this.paddle.y - ball.radius - 2,
    );
    ball.prev = ball.pos.clone();
  }

  private releaseStuck(): void {
    for (const b of this.balls) {
      if (!b.stuck) continue;
      b.stuck = false;
      b.vel = launchVel(b.stuckOffsetX >= 0 ? 1 : -1);
    }
  }

  private collect(type: PowerUpType): void {
    if (type === 'multiball') this.splitBalls();
    else this.powerups.activate(type);
  }

  /** MultiBall: clone each ball into two spread copies (capped at MAX_BALLS). */
  private splitBalls(): void {
    const added: Ball[] = [];
    for (const b of this.balls) {
      if (this.balls.length + added.length >= MAX_BALLS) break;
      const base = b.vel.length() > 0 ? b.vel : launchVel(1);
      b.vel = base;
      b.stuck = false;
      for (const sign of [-1, 1]) {
        if (this.balls.length + added.length >= MAX_BALLS) break;
        added.push(new Ball(b.pos.clone(), base.rotate(sign * MULTIBALL_SPREAD), b.radius));
      }
    }
    this.balls.push(...added);
    if (this.state === 'ready') this.state = 'playing';
  }

  private spawnCapsule(brick: Brick): void {
    const cx = brick.box.x + brick.box.width / 2;
    const cy = brick.box.y + brick.box.height / 2;
    this.capsules.push(new PowerUp(new Vector2(cx, cy), pickPowerUpType(Math.random())));
  }

  update(dt: number): void {
    // timed effects + paddle size
    this.powerups.update(dt);
    this.paddle.width = PADDLE_WIDTH * this.powerups.paddleScale;
    const minX = PADDLE_MARGIN + this.paddle.halfWidth;
    const maxX = LOGICAL_WIDTH - PADDLE_MARGIN - this.paddle.halfWidth;
    this.paddle.update(this.input.player1Axis, PADDLE_SPEED, dt, minX, maxX);

    this.field.update(dt);

    if (this.state === 'ready') {
      this.glue(this.balls[0]);
      if (this.input.consumePress(LAUNCH_KEY)) this.launch();
      return;
    }

    if (this.state === 'won' || this.state === 'gameover') {
      if (this.input.consumePress(LAUNCH_KEY)) this.restart();
      return;
    }

    // playing
    if (this.input.consumePress(LAUNCH_KEY)) this.releaseStuck();

    for (const ball of this.balls) {
      if (ball.stuck) { this.glue(ball); continue; }
      const result = stepBall(ball, this.paddle, dt);
      if (result.paddleHit) {
        this.score.registerPaddleHit();
        if (this.powerups.magnet) this.stick(ball);
      }
      const hits = this.powerups.fireball ? this.field.pierceBall(ball) : wrap(this.field.collideBall(ball));
      for (const h of hits) {
        this.score.registerBrickHit();
        if (h.destroyed && h.brick.type === 'surprise') this.spawnCapsule(h.brick);
      }
    }

    // drop balls past the floor (stuck balls never fall)
    this.balls = this.balls.filter((b) => b.stuck || b.pos.y - b.radius <= LOGICAL_HEIGHT);

    // capsules: fall, get caught, or leave the screen
    for (const cap of this.capsules) cap.integrate(dt);
    this.capsules = this.capsules.filter((cap) => {
      if (cap.intersects(this.paddle.box)) { this.collect(cap.type); return false; }
      return !cap.isOffscreen();
    });

    if (this.field.remaining() === 0) { this.state = 'won'; return; }

    if (this.balls.length === 0) {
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

    ctx.fillStyle = this.powerups.fireball ? '#ff7a59' : '#a78bfa';
    for (const ball of this.balls) {
      const bp = ball.renderPos(alpha);
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const cap of this.capsules) {
      const cp = cap.renderPos(alpha);
      ctx.fillStyle = capsuleColor(cap.type);
      ctx.fillRect(cp.x - cap.size / 2, cp.y - cap.size / 2, cap.size, cap.size);
    }

    drawHud(ctx, this.score.score, this.score.combo, this.lives, this.powerups.activeLabels());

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

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/modes/SoloMode.test.ts`
Expected: PASS (M2 state-machine cases, the multi-ball case from Task 8, and the four power-up cases).

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```
git add src/entities/Ball.ts src/modes/SoloMode.ts src/modes/SoloMode.test.ts
git commit -m "feat: integrate power-ups into SoloMode (multiball, size, fireball, magnet, capsules)"
```

---

### Task 10: Full suite, build, and manual validation checkpoint

**Files:**
- Verify (no change expected): `src/main.ts`

- [ ] **Step 1: Confirm `src/main.ts` is unchanged**

The `SoloMode` constructor signature is stable (`new SoloMode(input)`), so no wiring change is needed. Open `src/main.ts` and confirm it still reads as the M2 version. If it does, make no edit.

- [ ] **Step 2: Type-check the whole project**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: ALL suites pass (M1/M2 plus the new Vector2.rotate, Brick special types, BrickField update/pierce/grid, PowerUp, PowerUpSystem, and SoloMode power-up cases).

- [ ] **Step 4: Verify the production build**

Run: `npm run build`
Expected: completes with no errors and emits `dist/` (gitignored — do NOT commit it).

- [ ] **Step 5: Manual validation in the browser**

Run: `npm run dev` and open the printed URL. Verify the M3 acceptance:
- **Moving bricks:** the third brick row oscillates horizontally and the ball bounces off them correctly while they move.
- **Surprise bricks:** the amber bricks, when destroyed, drop a falling coloured capsule.
- **Catching a capsule** applies its effect:
  - **MultiBall** — extra balls appear and play simultaneously; losing some keeps the game alive until the last one falls.
  - **Grow / Shrink** — the paddle visibly widens / narrows for a while, then reverts.
  - **Fireball** — the ball turns orange and ploughs straight through bricks (no bounce) for the duration, then reverts to bouncing.
  - **Magnet** — the ball sticks to the paddle on contact; **Space** launches it again.
- **HUD** shows active effects (e.g. "Feu · Aimant") under the score.
- A missed capsule simply falls off-screen with no penalty.
- Motion stays smooth; resizing keeps the field centred and proportioned; clearing the wall shows "Gagné !", zero balls + zero lives shows "Game Over", and **Space** restarts a fresh game.

If anything is off, debug before finishing (use superpowers:systematic-debugging).

- [ ] **Step 6: No commit needed**

Tasks 1–9 already committed every code change. If Step 1 required a `main.ts` edit, commit it:
```
git add src/main.ts
git commit -m "chore: confirm main wiring for M3"
```

---

## End of M3

The solo game now has the full brick roster (normal, reinforced, moving, surprise) and all four power-ups (MultiBall, Paddle grow/shrink, Fireball, Magnet), with multi-ball play and a HUD effect readout. **Next (M4):** Versus mode — a central destructible wall, local 2-player, and an `AIController` — a separate plan. **Then (M5):** art & polish (particles, screenshake, Web Audio, iOS UI, localStorage high scores, touch).
