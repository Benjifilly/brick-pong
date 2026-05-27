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
