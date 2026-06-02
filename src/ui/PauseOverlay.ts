export class PauseOverlay {
  private root: HTMLDivElement;
  private onResume: (() => void) | null = null;
  private onRestart: (() => void) | null = null;
  private onQuit: (() => void) | null = null;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'menu-screen pause-screen';
    this.root.innerHTML = `
      <div class="pause-title">PAUSE</div>
      <div class="pause-subtitle">Le jeu est en pause</div>
      <div class="menu-actions">
        <button class="menu-btn primary" data-action="resume">Reprendre</button>
        <button class="menu-btn" data-action="restart">Recommencer</button>
        <div class="menu-separator"></div>
        <button class="menu-btn danger" data-action="quit">Quitter</button>
      </div>
      <div class="menu-hint">ÉCHAP pour reprendre</div>
    `;
    this.root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest('[data-action]');
      if (!target) return;
      const action = (target as HTMLElement).dataset.action;
      if (action === 'resume') this.onResume?.();
      else if (action === 'restart') this.onRestart?.();
      else if (action === 'quit') this.onQuit?.();
    });
    document.body.appendChild(this.root);
  }

  show(onResume: () => void, onRestart: () => void, onQuit: () => void): void {
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onQuit = onQuit;
    requestAnimationFrame(() => this.root.classList.add('visible'));
  }

  hide(): void {
    this.root.classList.remove('visible');
  }

  get visible(): boolean {
    return this.root.classList.contains('visible');
  }

  destroy(): void {
    this.root.remove();
  }
}
