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
