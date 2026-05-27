# Brick Pong — Design Spec

**Date:** 2026-05-27
**Status:** Approved (design)

A modern, ultra-smooth hybrid of Pong and Breakout, delivered as a web app.

---

## 1. Goals & Non-Goals

### Goals
- A polished, 60 FPS canvas game with frame-rate-independent physics.
- Two modes: **Solo** (vs a dynamic moving brick wall) and **Versus** (true Pong with a destructible central brick wall — local 2-player or vs AI).
- Arcade ball physics: bounce angle depends on the paddle hit point **and** paddle motion (spin/English). No purely linear reflections.
- Brick variety (normal, reinforced, moving, surprise) and power-ups/maluses.
- Minimalist, elegant, "iOS-style" dark UI: pastel-neon on dark, subtle `backdrop-filter` blur, smooth transitions, light particles, subtle screenshake.
- Score, combo multiplier, local high-score table (localStorage).
- Responsive canvas; keyboard (Arrows / Z-S) and fluid touch controls.
- Clean, documented, modular, type-safe code with no technical debt.

### Non-Goals
- No backend, accounts, or online multiplayer.
- No heavy game framework or external physics engine.
- No audio asset files — all sound is synthesized via the Web Audio API.

---

## 2. Tech Stack
- **Build:** Vite.
- **Language:** TypeScript (strict mode).
- **Rendering:** HTML5 Canvas 2D for gameplay; HTML/CSS overlay for UI.
- **Audio:** Web Audio API (procedural synthesis — oscillators + noise).
- **Tests:** Vitest (unit tests for pure logic).
- **Storage:** `localStorage` for high scores and settings.
- **Dependencies (runtime):** none beyond the above. No game/UI framework.

---

## 3. Architecture

Modular structure; each module has a single responsibility and communicates through typed interfaces and a small typed `EventBus` (decouples gameplay from UI and audio).

```
src/
  main.ts                  bootstrap: mount canvas + UI, instantiate Game
  core/
    GameLoop.ts            fixed-timestep accumulator loop + render interpolation
    Game.ts                top-level orchestrator + screen state machine
    StateMachine.ts        screen states (Home, Playing, Paused, GameOver)
    EventBus.ts            tiny typed pub/sub
    Vector2.ts             2D vector math helper
    config.ts              tunable constants (speeds, sizes, durations, palette refs)
    types.ts               shared types/enums
  physics/
    collision.ts           swept circle↔AABB, reflection, paddle-angle mapping (pure)
    Physics.ts             integrates entities, resolves collisions per step
  entities/
    Ball.ts
    Paddle.ts
    Brick.ts               type: normal | reinforced | moving | surprise
    PowerUp.ts             falling capsule + effect type
  systems/
    BrickField.ts          builds & updates brick layouts (solo wall / central wall)
    ScoreSystem.ts         score + combo multiplier (pure-ish)
    PowerUpSystem.ts       active timed effects (multiball, fireball, magnet, paddle size)
    Particles.ts           pooled particle system for brick destruction
    ScreenShake.ts         decaying offset applied to the render transform
    AIController.ts        AI paddle controller for Versus mode
  modes/
    SoloMode.ts            vs moving brick wall
    VersusMode.ts          central destructible wall, 2P or vs AI
  render/
    Renderer.ts            canvas draw, DPR scaling, responsive resize, letterboxing
    palette.ts             neon-pastel theme color tokens (shared with CSS vars)
  input/
    InputManager.ts        keyboard (Arrows / Z-S) + pointer/touch, unified
  audio/
    SoundManager.ts        Web Audio synthesis; subscribes to EventBus
  ui/
    screens.ts             DOM overlays: Home, Pause, GameOver, HUD
    Storage.ts             localStorage high scores + settings
index.html
styles.css                 iOS-style dark theme, backdrop-filter, transitions
```

### Coordinate system & rendering
- The game runs in **fixed logical coordinates** (e.g. 800×600 units) regardless of screen size.
- `Renderer` scales logical → physical pixels using `devicePixelRatio` and **letterboxes** to preserve aspect ratio. On resize, only the transform changes; gameplay coordinates are stable.

---

## 4. Game Loop & Physics (core)

### Loop
- **Fixed timestep** `dt = 1/120 s` with an accumulator; `requestAnimationFrame` drives wall-clock time.
- Frame delta is clamped (e.g. max 0.25 s) to avoid the "spiral of death".
- Physics steps run on the fixed `dt`; the render pass interpolates entity positions by `alpha` for smoothness → stable visual 60 FPS even when physics ticks faster.

### Ball physics
- Ball = position + velocity vector, roughly constant speed (speed may scale slowly with level/time).
- **Paddle bounce:** compute hit offset `t = (ball.x − paddle.centerX) / (paddle.halfWidth)` clamped to [−1, 1]. Map `t` to an exit angle up to `MAX_BOUNCE_ANGLE` (~60°) from the paddle normal. Reset speed to the target speed along the new direction.
- **Spin / English:** add a fraction of the paddle's horizontal velocity to the ball's horizontal velocity, then renormalize within a max-speed cap. This makes the bounce depend on paddle movement, not just position.
- **Brick/wall collision:** **swept** circle-vs-AABB finds the earliest contact in the step; the ball reflects across the contact normal. Sweeping prevents tunneling for fast balls (fireball, multiball).
- **Fireball:** ball passes through bricks (damages without reflecting) for a duration.
- **Magnet:** on paddle contact the ball sticks (stored offset); released on launch input.

### Collision module (pure, unit-tested)
`collision.ts` exposes pure functions: `reflect(velocity, normal)`, `sweptCircleAABB(circle, vel, box) -> {t, normal} | null`, `paddleBounce(ballX, paddle, paddleVel) -> velocity`. These have no rendering or state side effects and are the primary TDD targets.

---

## 5. Entities & Gameplay

### Bricks
| Type | Behavior |
|------|----------|
| Normal | 1 hit point; destroyed in one hit. |
| Reinforced | Multiple hit points; visual change per hp (cracks / darkening). |
| Moving | Oscillates horizontally within its field band. |
| Surprise | On destruction, spawns a falling power-up capsule. |

### Power-ups / maluses (caught with the paddle)
- **Multiball** — splits the active ball into several.
- **Paddle grow** (bonus) / **Paddle shrink** (malus).
- **Fireball** — ball passes through bricks for a duration.
- **Magnet** — ball sticks to the paddle until launched.

`PowerUpSystem` tracks active effects with timers and resolves stacking/expiry. Capsules fall under gravity and are collected on paddle overlap.

### Score & combo
- Brick points = base × current combo multiplier.
- Combo increments on each brick hit **without** the ball touching the paddle; it **resets** when the ball hits the paddle.
- HUD shows score, combo multiplier, balls/lives, and active power-ups.
- High scores: top 10 per mode in `localStorage`.

### Modes
- **Solo:** brick wall descends / shifts dynamically; lose a life when the ball passes the bottom paddle; clear the wall to advance.
- **Versus:** vertical field with a paddle each side and a **destructible central wall**. A ball scored past an opponent awards a point; central bricks can be chipped away, opening lanes. Opponent is a second human (P2) or `AIController`.

---

## 6. Input
- **Keyboard:** Player 1 = Arrow keys; Player 2 = Z / S (vertical) or context-appropriate axis. Launch / magnet-release on Space (P1) / Enter (P2). Pause on Esc/P.
- **Touch / pointer:** drag to move the paddle; tap to launch or release the magnet. Pointer events unify mouse and touch.
- `InputManager` exposes a normalized per-player intent (axis + actions); modes read intent rather than raw events.

---

## 7. UI / UX & Art Direction
- DOM overlay layered above the canvas.
- **Theme:** dark by default; pastel-neon accent palette; harmonious tones. Shared color tokens in `palette.ts` and CSS custom properties.
- **Menus:** `backdrop-filter: blur(...)` panels, smooth `transform`/`opacity` transitions; respects `prefers-reduced-motion`.
- **Screens:** Home (mode select: Solo / Versus → 2P or AI), Pause, Game Over (final score + high-score table + replay).
- **Feedback:** light particle bursts on brick destruction (object pool, no per-frame allocation); subtle screenshake on big impacts (reinforced break, multiball start). Effects are tuned to stay "subtle" and are reduced under `prefers-reduced-motion`.

---

## 8. Audio (SoundManager)
- Procedural Web Audio: short synthesized cues for paddle hit, brick hit, reinforced crack, brick break, power-up collect, life lost, UI click.
- Subscribes to `EventBus`; gameplay code never calls audio directly.
- Master mute/volume persisted in `localStorage`; AudioContext is resumed on first user gesture (autoplay policy).

---

## 9. Testing Strategy
- **TDD on pure logic:** `collision.ts` (reflection, swept collision, paddle-angle/spin mapping), `ScoreSystem` (combo rules), `PowerUpSystem` (timers/stacking), `Storage` (high-score insert/trim), `Vector2`.
- Rendering, input, and audio are validated manually/visually.
- `npm test` (Vitest) must pass per milestone.

---

## 10. Milestones (incremental validation — "physics first")
- **M1 — Foundation & physics checkpoint.** Vite+TS scaffold, responsive canvas + DPR, fixed-timestep loop, Ball + Paddle with full bounce physics (angle + spin), wall bounds, keyboard control. *Validate:* correct bounces, smooth control, stable 60 FPS, collision unit tests green.
- **M2 — Playable solo.** Bricks (normal + reinforced), `BrickField` solo wall, destruction, score + combo, HUD, life loss, Game Over screen.
- **M3 — Bricks & power-ups.** Moving + surprise bricks, falling capsules, MultiBall / Paddle size / Fireball / Magnet.
- **M4 — Versus mode.** Central destructible wall, local 2P, `AIController`.
- **M5 — Art & polish.** Particles, screenshake, Web Audio sound, iOS UI transitions/blur, high-score table UI, touch controls, `prefers-reduced-motion`.

Each milestone ends with passing tests and a working, runnable build.

---

## 11. Risks & Mitigations
- **Tunneling at high speed** → swept collision (designed in from M1).
- **Performance with many balls/particles** → object pooling, no per-frame allocations in the hot loop, capped particle count.
- **Audio autoplay restrictions** → lazy AudioContext resume on first gesture.
- **Touch precision** → relative drag mapping with a generous hit area; on-screen launch tap.
