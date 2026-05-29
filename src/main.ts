import { GameLoop } from './core/GameLoop';
import { Renderer } from './render/Renderer';
import { preloadHudAssets } from './render/hud';
import { InputManager } from './input/InputManager';
import { SoloMode } from './modes/SoloMode';
import { PHYSICS_STEP, MAX_FRAME_DELTA } from './core/config';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const input = new InputManager();
const mode = new SoloMode(input);
preloadHudAssets();

new GameLoop(
  PHYSICS_STEP,
  MAX_FRAME_DELTA,
  (dt) => mode.update(dt),
  (alpha) => mode.render(renderer, alpha),
).start();
