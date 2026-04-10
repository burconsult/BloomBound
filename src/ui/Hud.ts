import type { PortalContext } from '../utils/url';

export interface HudPanelState {
  title: string;
  stageLabel: string;
  copy: string;
  progressRatio: number;
  progressLabel: string;
  lines: Array<{
    text: string;
    tone: 'done' | 'active' | 'idle';
  }>;
}

export class Hud {
  private readonly layer = document.createElement('div');
  private readonly playerLine = document.createElement('div');
  private readonly charmLine = document.createElement('div');
  private readonly stageChip = document.createElement('div');
  private readonly regionName = document.createElement('div');
  private readonly regionCopy = document.createElement('div');
  private readonly progressLabel = document.createElement('div');
  private readonly progressFill = document.createElement('span');
  private readonly taskList = document.createElement('ul');
  private readonly prompt = document.createElement('div');
  private readonly portalCopy = document.createElement('div');
  private readonly toastLine = document.createElement('div');
  private readonly musicButton = document.createElement('button');
  private readonly voiceButton = document.createElement('button');
  private readonly fxButton = document.createElement('button');
  private readonly muteButton = document.createElement('button');
  private readonly resetButton = document.createElement('button');
  private toastTimer = 0;

  constructor(parent: HTMLElement, portal: PortalContext) {
    this.layer.className = 'hud-layer';

    const header = document.createElement('section');
    header.className = 'hud-card hud-header';

    const eyebrowRow = document.createElement('div');
    eyebrowRow.className = 'hud-eyebrow-row';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'hud-title';
    eyebrow.textContent = 'Gilded Bloom Atlas';
    this.stageChip.className = 'hud-stage';
    eyebrowRow.append(eyebrow, this.stageChip);

    this.playerLine.className = 'hud-player';
    this.charmLine.className = 'hud-charm-line';
    this.charmLine.textContent = 'Bloom Charms 0 / 13';

    this.regionName.className = 'hud-region';
    this.regionCopy.className = 'hud-copy';
    this.progressLabel.className = 'hud-progress-label';

    const progress = document.createElement('div');
    progress.className = 'hud-progress';
    progress.appendChild(this.progressFill);

    this.taskList.className = 'hud-tasks';
    this.toastLine.className = 'toast-line';

    header.append(
      eyebrowRow,
      this.playerLine,
      this.charmLine,
      this.regionName,
      this.regionCopy,
      this.progressLabel,
      progress,
      this.taskList,
      this.toastLine,
    );

    const corner = document.createElement('section');
    corner.className = 'hud-card hud-corner';
    corner.innerHTML = `
      <div class="hud-title">Aureate Wayfinder Kit</div>
      <div class="hud-corner-copy">
        The valley responds to motion, color, and sound. Follow the lit routes, listen for speaking blooms, use your pulse when the next task is unclear, and compare layered music, voices, and FX without leaving the scene.
      </div>
      <div class="hud-controls-grid">
        <span class="hud-control-chip">WASD Move</span>
        <span class="hud-control-chip">Mouse Look</span>
        <span class="hud-control-chip">Shift Dash</span>
        <span class="hud-control-chip">Space Jump</span>
        <span class="hud-control-chip">E Tend</span>
        <span class="hud-control-chip">Q Pulse</span>
      </div>
    `;

    this.portalCopy.className = 'hud-portal';
    this.portalCopy.textContent = portal.fromPortal
      ? `Portal arrival detected for ${portal.username}.`
      : 'Review build: Heart Grove and all four outer regions are playable now.';
    this.portalCopy.setAttribute('role', 'note');

    const buttons = document.createElement('div');
    buttons.className = 'hud-buttons';
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', 'Audio and save controls');

    this.musicButton.type = 'button';
    this.musicButton.className = 'hud-toggle-button';
    this.musicButton.setAttribute('aria-label', 'Toggle adaptive background music and ambience');
    this.musicButton.textContent = 'Music: On';
    this.voiceButton.textContent = 'Voices: Synth';
    this.voiceButton.type = 'button';
    this.voiceButton.className = 'hud-toggle-button';
    this.voiceButton.setAttribute('aria-label', 'Toggle experimental dialogue voices');
    this.fxButton.textContent = 'FX: Synth';
    this.fxButton.type = 'button';
    this.fxButton.className = 'hud-toggle-button';
    this.fxButton.setAttribute('aria-label', 'Toggle experimental sound effects');
    this.muteButton.textContent = 'Mute';
    this.muteButton.type = 'button';
    this.muteButton.className = 'hud-utility-button';
    this.muteButton.setAttribute('aria-label', 'Mute or unmute all audio');
    this.resetButton.textContent = 'Reset Save';
    this.resetButton.type = 'button';
    this.resetButton.className = 'hud-reset-button';
    this.resetButton.setAttribute('aria-label', 'Reset local save progress');
    buttons.append(
      this.musicButton,
      this.voiceButton,
      this.fxButton,
      this.muteButton,
      this.resetButton,
    );
    corner.append(this.portalCopy, buttons);

    this.prompt.className = 'hud-card hud-prompt is-hidden';
    this.prompt.setAttribute('role', 'status');
    this.prompt.setAttribute('aria-live', 'polite');
    this.prompt.setAttribute('aria-atomic', 'true');

    this.toastLine.setAttribute('role', 'status');
    this.toastLine.setAttribute('aria-live', 'polite');

    this.layer.append(header, corner, this.prompt);
    parent.appendChild(this.layer);
  }

  onToggleMute(handler: () => void): void {
    this.muteButton.addEventListener('click', handler);
  }

  onToggleMusic(handler: () => void): void {
    this.musicButton.addEventListener('click', handler);
  }

  onToggleExperimentalVoice(handler: () => void): void {
    this.voiceButton.addEventListener('click', handler);
  }

  onToggleExperimentalFx(handler: () => void): void {
    this.fxButton.addEventListener('click', handler);
  }

  onReset(handler: () => void): void {
    this.resetButton.addEventListener('click', handler);
  }

  setMuted(muted: boolean): void {
    this.muteButton.textContent = muted ? 'Unmute' : 'Mute';
    this.muteButton.setAttribute('aria-pressed', String(muted));
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicButton.textContent = enabled ? 'Music: On' : 'Music: Off';
    this.musicButton.setAttribute('aria-pressed', String(enabled));
    this.musicButton.title = enabled
      ? 'Adaptive music and ambience are enabled'
      : 'Adaptive music and ambience are disabled';
  }

  setExperimentalVoiceEnabled(enabled: boolean): void {
    this.voiceButton.textContent = enabled ? 'Voices: AI' : 'Voices: Synth';
    this.voiceButton.setAttribute('aria-pressed', String(enabled));
    this.voiceButton.title = enabled
      ? 'AI dialogue voices are enabled'
      : 'Dialogue uses synth fallback cues';
  }

  setExperimentalFxEnabled(enabled: boolean): void {
    this.fxButton.textContent = enabled ? 'FX: AI' : 'FX: Synth';
    this.fxButton.setAttribute('aria-pressed', String(enabled));
    this.fxButton.title = enabled
      ? 'AI-generated sound effects are enabled'
      : 'Sound effects use synth fallback cues';
  }

  setPlayerInfo(name: string, color: string): void {
    const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#cccccc';
    this.layer.style.setProperty('--hud-accent', safeColor);
    this.playerLine.replaceChildren();
    const swatch = document.createElement('span');
    swatch.className = 'hud-player-swatch';
    swatch.style.background = safeColor;
    this.playerLine.appendChild(swatch);
    this.playerLine.appendChild(document.createTextNode(name));
  }

  setCharmCount(collected: number, total: number): void {
    this.charmLine.textContent = `Bloom Charms ${collected} / ${total}`;
  }

  updatePanel(state: HudPanelState): void {
    this.regionName.textContent = state.title;
    this.stageChip.textContent = state.stageLabel;
    this.regionCopy.textContent = state.copy;
    this.progressLabel.textContent = state.progressLabel;
    this.progressFill.style.width = `${state.progressRatio * 100}%`;
    this.taskList.replaceChildren(
      ...state.lines.map((line) => {
        const item = document.createElement('li');
        item.className = `hud-task-item is-${line.tone}`;
        const dot = document.createElement('span');
        dot.className = 'hud-task-dot';
        const text = document.createElement('span');
        text.className = 'hud-task-text';
        text.textContent = line.text;
        item.append(dot, text);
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

  dispose(): void {
    window.clearTimeout(this.toastTimer);
    this.layer.remove();
  }
}
