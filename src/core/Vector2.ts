/** Small 2D vector. Arithmetic methods return new instances. */
export class Vector2 {
  constructor(public x = 0, public y = 0) {}

  add(v: Vector2): Vector2 { return new Vector2(this.x + v.x, this.y + v.y); }
  sub(v: Vector2): Vector2 { return new Vector2(this.x - v.x, this.y - v.y); }
  scale(s: number): Vector2 { return new Vector2(this.x * s, this.y * s); }

  /** Rotate counter-clockwise by `angle` radians; returns a new vector. */
  rotate(angle: number): Vector2 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Vector2(this.x * c - this.y * s, this.x * s + this.y * c);
  }
  dot(v: Vector2): number { return this.x * v.x + this.y * v.y; }
  length(): number { return Math.hypot(this.x, this.y); }
  clone(): Vector2 { return new Vector2(this.x, this.y); }

  /** Unit vector; returns (0,0) for a zero-length vector. */
  normalize(): Vector2 {
    const len = this.length();
    return len === 0 ? new Vector2(0, 0) : new Vector2(this.x / len, this.y / len);
  }
}
