import type { PortalContext } from '../utils/url';

export interface HudPanelState {
  title: string;
  copy: string;
  progressRatio: number;
  lines: string[];
}

export class Hud {
  private readonly layer = document.createElement('div');
  private readonly playerLine = document.createElement('div');
  private readonly regionName = document.createElement('div');
  private readonly regionCopy = document.createElement('div');
  private readonly progressFill = document.createElement('span');
  private readonly taskList = document.createElement('ul');
  private readonly prompt = document.createElement('div');
  private readonly portalCopy = document.createElement('div');
  private readonly toastLine = document.createElement('div');
  private readonly muteButton = document.createElement('button');
  private readonly resetButton = document.createElement('button');
  private toastTimer = 0;

  constructor(parent: HTMLElement, portal: PortalContext) {
    this.layer.className = 'hud-layer';

    const header = document.createElement('section');
    header.className = 'hud-card hud-header';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'hud-title';
    eyebrow.textContent = 'Bloombound';
    this.playerLine.className = 'hud-player';

    this.regionName.className = 'hud-region';
    this.regionCopy.className = 'hud-copy';

    const progress = document.createElement('div');
    progress.className = 'hud-progress';
    progress.appendChild(this.progressFill);

    this.taskList.className = 'hud-tasks';
    this.toastLine.className = 'toast-line';

    header.append(
      eyebrow,
      this.playerLine,
      this.regionName,
      this.regionCopy,
      progress,
      this.taskList,
      this.toastLine,
    );

    const corner = document.createElement('section');
    corner.className = 'hud-card hud-corner';
    corner.innerHTML = `
      <div class="hud-title">Controls</div>
      <div class="hud-controls">
        Click to steer the camera. Move with WASD, jump with Space, dash with Shift, interact with E, and pulse nearby needs with Q.
      </div>
    `;

    this.portalCopy.className = 'hud-portal';
    this.portalCopy.textContent = portal.fromPortal
      ? `Portal arrival detected for ${portal.username}.`
      : 'Review build: Heart Grove and all four outer regions are playable now.';

    const buttons = document.createElement('div');
    buttons.className = 'hud-buttons';

    this.muteButton.textContent = 'Mute';
    this.resetButton.textContent = 'Reset Save';
    buttons.append(this.muteButton, this.resetButton);
    corner.append(this.portalCopy, buttons);

    this.prompt.className = 'hud-card hud-prompt is-hidden';

    this.layer.append(header, corner, this.prompt);
    parent.appendChild(this.layer);
  }

  onToggleMute(handler: () => void): void {
    this.muteButton.addEventListener('click', handler);
  }

  onReset(handler: () => void): void {
    this.resetButton.addEventListener('click', handler);
  }

  setMuted(muted: boolean): void {
    this.muteButton.textContent = muted ? 'Unmute' : 'Mute';
  }

  setPlayerInfo(name: string, color: string): void {
    this.playerLine.innerHTML = `<span class="hud-player-swatch" style="background:${color}"></span>${name}`;
  }

  updatePanel(state: HudPanelState): void {
    this.regionName.textContent = state.title;
    this.regionCopy.textContent = state.copy;
    this.progressFill.style.width = `${state.progressRatio * 100}%`;
    this.taskList.replaceChildren(
      ...state.lines.map((line) => {
        const item = document.createElement('li');
        item.textContent = line;
        return item;
      }),
    );
  }

  setPrompt(text: string | null): void {
    if (!text) {
      this.prompt.textContent = '';
      this.prompt.classList.add('is-hidden');
      return;
    }

    this.prompt.textContent = text;
    this.prompt.classList.remove('is-hidden');
  }

  setPortalMessage(text: string | null): void {
    if (text) {
      this.portalCopy.textContent = text;
    }
  }

  setToast(text: string): void {
    this.toastLine.textContent = text;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastLine.textContent = '';
    }, 2600);
  }
}
