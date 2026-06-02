import { GameLoop } from './core/GameLoop';
import { Renderer } from './render/Renderer';
import { preloadHudAssets } from './render/hud';
import { InputManager } from './input/InputManager';
import { SoloMode } from './modes/SoloMode';
import { MenuOverlay } from './ui/MenuOverlay';
import { PauseOverlay } from './ui/PauseOverlay';
import { PHYSICS_STEP, MAX_FRAME_DELTA } from './core/config';
import './ui/overlay.css';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const input = new InputManager();
let mode = new SoloMode(input);
preloadHudAssets();

const loop = new GameLoop(
  PHYSICS_STEP,
  MAX_FRAME_DELTA,
  (dt) => mode.update(dt),
  (alpha) => mode.render(renderer, alpha),
);

type AppState = 'menu' | 'playing' | 'paused';
let appState: AppState = 'menu';

const menu = new MenuOverlay();
const pause = new PauseOverlay();

function enterMenu(): void {
  appState = 'menu';
  pause.hide();
  mode = new SoloMode(input);
  (window as any).gameMode = mode;
  mode.botMode = true;
  mode.onMenuHit = (id) => menu.triggerHitEffect(id);
  loop.paused = false;
  menu.show(() => enterPlaying());
}

function enterPlaying(): void {
  appState = 'playing';
  loop.paused = false;
  mode = new SoloMode(input);
  (window as any).gameMode = mode;
  menu.hide();
  pause.hide();
}

function enterPause(): void {
  if (appState !== 'playing') return;
  appState = 'paused';
  loop.paused = true;
  pause.show(
    () => enterPlaying(),
    () => { mode.restart(); enterPlaying(); },
    () => enterMenu(),
  );
}

function togglePause(): void {
  if (appState === 'playing') enterPause();
  else if (appState === 'paused') enterPlaying();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    togglePause();
  }
});

(window as any).gameLoop = loop;
loop.start();
enterMenu();
