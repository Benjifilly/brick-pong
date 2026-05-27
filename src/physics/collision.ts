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

  // Degenerate grazing case (0 × Infinity); treat as no hit.
  if (Number.isNaN(tEnter) || Number.isNaN(tExit)) return null;
  // No overlap, contact is behind us, started inside, or beyond this step.
  if (tEnter > tExit || tExit < 0 || tEnter < 0 || tEnter > 1) return null;

  // The axis with the later entry time is the face we struck.
  const normal = tx1 > ty1
    ? new Vector2(vel.x > 0 ? -1 : 1, 0)
    : new Vector2(0, vel.y > 0 ? -1 : 1);

  return { t: tEnter, normal };
}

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
