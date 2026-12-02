export class DialoguePanel {
  private readonly panel = document.createElement('section');
  private readonly speaker = document.createElement('div');
  private readonly subtitle = document.createElement('div');
  private readonly line = document.createElement('div');
  private hideTimer = 0;
  private activeSpeakerId: string | null = null;

  constructor(parent: HTMLElement) {
    this.panel.className = 'hud-card dialogue-panel is-hidden';
    this.panel.setAttribute('role', 'status');
    this.panel.setAttribute('aria-live', 'polite');
    this.panel.setAttribute('aria-atomic', 'true');
    this.speaker.className = 'dialogue-speaker';
    this.subtitle.className = 'dialogue-subtitle';
    this.line.className = 'dialogue-line';
    this.panel.append(this.speaker, this.subtitle, this.line);
    parent.appendChild(this.panel);
  }

  show(
    speaker: string,
    line: string,
    options?: { speakerId?: string; accent?: string; subtitle?: string; fieldCaption?: boolean },
  ): void {
    this.activeSpeakerId = options?.speakerId ?? null;
    this.panel.style.setProperty('--dialogue-accent', options?.accent ?? '#f3d08b');
    this.speaker.textContent = speaker;
    this.subtitle.textContent = options?.subtitle ?? '';
    this.line.textContent = line;
    this.panel.classList.toggle('field-caption', !!options?.fieldCaption);
    this.panel.classList.remove('is-hidden');
    window.clearTimeout(this.hideTimer);
    const holdTime = Math.min(Math.max(4200, 2600 + line.length * 42), 7600);
    this.hideTimer = window.setTimeout(() => {
      this.activeSpeakerId = null;
      this.panel.classList.add('is-hidden');
    }, holdTime);
  }

  getActiveSpeakerId(): string | null {
    return this.activeSpeakerId;
  }

  getFocusSpeakerId(): string | null {
    return this.panel.classList.contains('field-caption') ? null : this.activeSpeakerId;
  }

  clear(): void {
    window.clearTimeout(this.hideTimer);
    this.activeSpeakerId = null;
    this.panel.classList.add('is-hidden');
  }

  dispose(): void {
    window.clearTimeout(this.hideTimer);
    this.panel.remove();
  }
}
