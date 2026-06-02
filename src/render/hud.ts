import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../core/config';
import type { Brick } from '../entities/Brick';
import type { PowerUpType } from '../entities/PowerUp';
import type { Vector2 } from '../core/Vector2';

export interface HudEffect {
  type: Exclude<PowerUpType, 'multiball'>;
  label: string;
  ratio: number;
}

const POWERUP_IMAGES: Record<PowerUpType, string> = {
  multiball: '/assets/powerups/multiball.png',
  grow: '/assets/powerups/grow.png',
  shrink: '/assets/powerups/shrink.png',
  fireball: '/assets/powerups/fireball.png',
  magnet: '/assets/powerups/magnet.png',
};

const HUD_ICONS: Record<PowerUpType, string> = {
  multiball: '/assets/hud/multiball.png',
  grow: '/assets/hud/grow.png',
  shrink: '/assets/hud/shrink.png',
  fireball: '/assets/hud/fireball.png',
  magnet: '/assets/hud/magnet.png',
};

const POWERUP_MARKS: Record<PowerUpType, string> = {
  multiball: 'x3',
  grow: '+',
  shrink: '-',
  fireball: 'F',
  magnet: 'M',
};

let powerUpSprites: Partial<Record<PowerUpType, HTMLImageElement>> | null = null;
let hudIconSprites: Partial<Record<PowerUpType, HTMLImageElement>> | null = null;
let crackSprite: HTMLImageElement | null = null;
let heartSprite: HTMLImageElement | null = null;

function imageForPowerUp(type: PowerUpType): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  powerUpSprites ??= {};
  let image = powerUpSprites[type];
  if (!image) {
    image = new Image();
    image.src = POWERUP_IMAGES[type];
    powerUpSprites[type] = image;
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

function hudIconFor(type: PowerUpType): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  hudIconSprites ??= {};
  let image = hudIconSprites[type];
  if (!image) {
    image = new Image();
    image.src = HUD_ICONS[type];
    hudIconSprites[type] = image;
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

function reinforcedCrackImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!crackSprite) {
    crackSprite = new Image();
    crackSprite.src = '/assets/bricks/reinforced-crack-1.png';
  }
  return crackSprite.complete && crackSprite.naturalWidth > 0 ? crackSprite : null;
}

function heartImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!heartSprite) {
    heartSprite = new Image();
    heartSprite.src = '/assets/heart.png';
  }
  return heartSprite.complete && heartSprite.naturalWidth > 0 ? heartSprite : null;
}

export function preloadHudAssets(): void {
  for (const type of Object.keys(POWERUP_IMAGES) as PowerUpType[]) {
    imageForPowerUp(type);
    hudIconFor(type);
  }
  reinforcedCrackImage();
  heartImage();
}

export function brickColor(brick: Brick): string {
  switch (brick.type) {
    case 'reinforced': return brick.hp > 1 ? '#f0a07e' : '#f7c9b0';
    case 'moving':     return '#b39ddb';
    case 'surprise':   return '#ffd479';
    default:           return '#7ec8f0';
  }
}

export function drawBrick(ctx: CanvasRenderingContext2D, brick: Brick): void {
  ctx.save();
  const { x, y, width, height } = brick.box;
  const radius = 4;

  ctx.fillStyle = brickColor(brick);
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(x + 3, y + 3, width - 6, 3);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);

  if (brick.type === 'reinforced' && brick.hp === 1) {
    const crack = reinforcedCrackImage();
    if (crack) {
      ctx.drawImage(crack, x, y, width, height);
    } else {
      drawFallbackCracks(ctx, x, y, width, height);
    }
  }

  ctx.restore();
}

function drawFallbackCracks(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
): void {
  ctx.strokeStyle = 'rgba(62, 29, 20, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + width * 0.22, y + height * 0.22);
  ctx.lineTo(x + width * 0.38, y + height * 0.52);
  ctx.lineTo(x + width * 0.30, y + height * 0.80);
  ctx.moveTo(x + width * 0.38, y + height * 0.52);
  ctx.lineTo(x + width * 0.58, y + height * 0.36);
  ctx.moveTo(x + width * 0.70, y + height * 0.18);
  ctx.lineTo(x + width * 0.62, y + height * 0.52);
  ctx.lineTo(x + width * 0.82, y + height * 0.74);
  ctx.stroke();
}

export function capsuleColor(type: PowerUpType): string {
  switch (type) {
    case 'multiball': return '#38bdf8';
    case 'grow':      return '#34d399';
    case 'shrink':    return '#fb7185';
    case 'fireball':  return '#fb923c';
    case 'magnet':    return '#facc15';
  }
}

export function drawPowerUpCapsule(
  ctx: CanvasRenderingContext2D, type: PowerUpType, x: number, y: number, size: number,
): void {
  const image = imageForPowerUp(type);
  if (image) {
    ctx.save();
    ctx.shadowColor = capsuleColor(type);
    ctx.shadowBlur = size * 0.28;
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.fillStyle = capsuleColor(type);
  ctx.beginPath();
  ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.35);
  ctx.fill();
  ctx.fillStyle = '#10131a';
  ctx.font = `700 ${Math.max(10, Math.floor(size * 0.42))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(POWERUP_MARKS[type], x, y + 1);
  ctx.restore();
}

export function drawLaunchGuide(
  ctx: CanvasRenderingContext2D, origin: Vector2, velocity: Vector2, phase: number,
): void {
  const dir = velocity.normalize();
  const maxLength = 280;
  const end = origin.add(dir.scale(maxLength));
  const clippedEnd = {
    x: Math.max(16, Math.min(LOGICAL_WIDTH - 16, end.x)),
    y: Math.max(42, Math.min(LOGICAL_HEIGHT - 80, end.y)),
  };

  ctx.save();
  ctx.strokeStyle = 'rgba(232, 236, 244, 0.88)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 11]);
  ctx.lineDashOffset = -phase * 18;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y - 10);
  ctx.lineTo(clippedEnd.x, clippedEnd.y);
  ctx.stroke();

  ctx.fillStyle = 'rgba(126, 240, 208, 0.95)';
  ctx.beginPath();
  ctx.arc(clippedEnd.x, clippedEnd.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHearts(ctx: CanvasRenderingContext2D, lives: number): void {
  const heartSize = 20;
  const gap = 6;
  const startX = LOGICAL_WIDTH - 14 - (heartSize + gap) * lives + gap;
  const y = 10;
  const img = heartImage();

  for (let i = 0; i < lives; i++) {
    const x = startX + i * (heartSize + gap);
    if (img) {
      ctx.drawImage(img, x, y, heartSize, heartSize);
    } else {
      drawFallbackHeart(ctx, x + heartSize / 2, y + heartSize / 2, heartSize * 0.48);
    }
  }
}

function drawFallbackHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  const topY = cy - r * 0.4;
  ctx.moveTo(cx, cy + r);
  ctx.bezierCurveTo(cx - r * 2, cy - r * 0.2, cx - r * 0.7, topY - r, cx, topY);
  ctx.bezierCurveTo(cx + r * 0.7, topY - r, cx + r * 2, cy - r * 0.2, cx, cy + r);
  ctx.fill();
  ctx.restore();
}

export function drawHud(
  ctx: CanvasRenderingContext2D, score: number, combo: number, lives: number,
  effects: HudEffect[] = [],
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

  drawHearts(ctx, lives);
  drawHudEffects(ctx, effects);
  ctx.restore();
}

function drawHudEffects(ctx: CanvasRenderingContext2D, effects: HudEffect[]): void {
  if (effects.length === 0) return;

  let x = 14;
  const y = LOGICAL_HEIGHT - 44;
  for (const effect of effects) {
    const width = Math.max(96, 58 + effect.label.length * 7);
    const ratio = Math.max(0, Math.min(1, effect.ratio));

    ctx.fillStyle = 'rgba(12, 16, 25, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, 30, 7);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232, 236, 244, 0.18)';
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 29);

    const icon = hudIconFor(effect.type);
    if (icon) {
      ctx.drawImage(icon, x + 5, y + 4, 22, 22);
    } else {
      drawPowerUpCapsule(ctx, effect.type, x + 16, y + 15, 22);
    }

    ctx.fillStyle = '#e8ecf4';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(effect.label, x + 32, y + 5);

    ctx.fillStyle = 'rgba(232, 236, 244, 0.16)';
    ctx.fillRect(x + 32, y + 21, width - 42, 3);
    ctx.fillStyle = capsuleColor(effect.type);
    ctx.fillRect(x + 32, y + 21, (width - 42) * ratio, 3);

    x += width + 8;
  }
}

export function drawOverlay(
  ctx: CanvasRenderingContext2D, title: string, subtitle: string, dim = title !== 'Brick Pong',
): void {
  ctx.save();
  if (dim) {
    ctx.fillStyle = 'rgba(6, 7, 10, 0.62)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const isReady = title === 'Brick Pong';
  const titleY = isReady ? LOGICAL_HEIGHT - 172 : LOGICAL_HEIGHT / 2 - 18;
  const subtitleY = isReady ? LOGICAL_HEIGHT - 128 : LOGICAL_HEIGHT / 2 + 28;
  const subtitleText = isReady ? 'La ligne montre la trajectoire - Espace pour lancer' : subtitle;

  ctx.fillStyle = '#e8ecf4';
  ctx.font = '600 44px system-ui, sans-serif';
  ctx.fillText(title, LOGICAL_WIDTH / 2, titleY);

  ctx.fillStyle = '#aab2c5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(subtitleText, LOGICAL_WIDTH / 2, subtitleY);
  ctx.restore();
}
