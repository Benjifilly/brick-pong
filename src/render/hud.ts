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
