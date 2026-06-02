import { computeViewport } from '../render/Renderer';

export class MenuOverlay {
  private root: HTMLDivElement;
  private onPlay: (() => void) | null = null;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'menu-screen';
    this.root.innerHTML = `
      <div class="menu-container">
        <h1 class="menu-title" id="menu-title">BRICK<br>PONG</h1>
        <div class="menu-actions">
          <button class="menu-btn primary" id="menu-play" data-action="play">Jouer</button>
          <button class="menu-btn" id="menu-settings" data-action="settings">Paramètres</button>
          <button class="menu-btn" id="menu-shop" data-action="shop">Magasin</button>
        </div>
      </div>
    `;

    this.root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest('[data-action]');
      if (!target) return;
      const action = (target as HTMLElement).dataset.action;
      if (action === 'play') {
        this.onPlay?.();
      }
    });

    document.body.appendChild(this.root);
    window.addEventListener('resize', () => this.resize());
  }

  private resize(): void {
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    if (!canvas) return;
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    const viewport = computeViewport(cssW, cssH);
    const container = this.root.querySelector('.menu-container') as HTMLDivElement;
    if (container) {
      container.style.transform = `translate(${viewport.offsetX}px, ${viewport.offsetY}px) scale(${viewport.scale})`;
    }
  }

  show(onPlay: () => void): void {
    this.onPlay = onPlay;
    requestAnimationFrame(() => {
      this.root.classList.add('visible');
      this.resize();
    });
  }

  hide(): void {
    this.root.classList.remove('visible');
  }

  triggerHitEffect(id: 'title' | 'play' | 'settings' | 'shop'): void {
    let el: HTMLElement | null = null;
    if (id === 'title') el = document.getElementById('menu-title');
    else if (id === 'play') el = document.getElementById('menu-play');
    else if (id === 'settings') el = document.getElementById('menu-settings');
    else if (id === 'shop') el = document.getElementById('menu-shop');

    if (el) {
      el.classList.remove('hit-bounce');
      void el.offsetWidth;
      el.classList.add('hit-bounce');
    }
  }

  destroy(): void {
    this.root.remove();
  }
}
