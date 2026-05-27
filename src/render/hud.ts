import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../core/config';
import type { Brick } from '../entities/Brick';
import type { PowerUpType } from '../entities/PowerUp';

/** Fill colour for a brick based on its type and remaining hp. */
export function brickColor(brick: Brick): string {
  switch (brick.type) {
    case 'reinforced': return brick.hp > 1 ? '#f0a07e' : '#f7c9b0';
    case 'moving':     return '#b39ddb';
    case 'surprise':   return '#ffd479';
    default:           return '#7ec8f0';
  }
}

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

/** Top bar: score (left), combo (centre, only when chaining), lives (right). */
export function drawHud(
  ctx: CanvasRenderingContext2D, score: number, combo: number, lives: number,
  effects: string[] = [],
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

  if (effects.length > 0) {
    ctx.fillStyle = '#7ef0d0';
    ctx.textAlign = 'left';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(effects.join(' · '), 14, 34);
  }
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
