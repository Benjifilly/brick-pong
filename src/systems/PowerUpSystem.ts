import {
  FIREBALL_DURATION, MAGNET_DURATION, PADDLE_SIZE_DURATION,
  PADDLE_GROW_FACTOR, PADDLE_SHRINK_FACTOR,
} from '../core/config';
import type { PowerUpType } from '../entities/PowerUp';

export interface ActivePowerUpEffect {
  type: Exclude<PowerUpType, 'multiball'>;
  label: string;
  ratio: number;
}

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

  get paddleScale(): number {
    if (this.sizeTimer <= 0 || this.sizeKind === null) return 1;
    return this.sizeKind === 'grow' ? PADDLE_GROW_FACTOR : PADDLE_SHRINK_FACTOR;
  }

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

  activeLabels(): string[] {
    const out: string[] = [];
    if (this.fireball) out.push('Feu');
    if (this.magnet) out.push('Aimant');
    if (this.sizeTimer > 0 && this.sizeKind) out.push(this.sizeKind === 'grow' ? 'Grand' : 'Petit');
    return out;
  }

  activeEffects(): ActivePowerUpEffect[] {
    const out: ActivePowerUpEffect[] = [];
    if (this.fireball) {
      out.push({ type: 'fireball', label: 'Fireball', ratio: this.fireballTimer / FIREBALL_DURATION });
    }
    if (this.magnet) {
      out.push({ type: 'magnet', label: 'Magnet', ratio: this.magnetTimer / MAGNET_DURATION });
    }
    if (this.sizeTimer > 0 && this.sizeKind) {
      out.push({
        type: this.sizeKind,
        label: this.sizeKind === 'grow' ? 'Paddle +' : 'Paddle -',
        ratio: this.sizeTimer / PADDLE_SIZE_DURATION,
      });
    }
    return out;
  }

  reset(): void {
    this.fireballTimer = 0;
    this.magnetTimer = 0;
    this.sizeTimer = 0;
    this.sizeKind = null;
  }
}
