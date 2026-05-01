interface CompletionNoticeConfig {
  onStay: () => void;
  onPortal: () => void;
  onReset: () => void;
}

export class CompletionNotice {
  private readonly overlay = document.createElement('section');
  private readonly stayButton = document.createElement('button');
  private readonly portalButton = document.createElement('button');
  private readonly resetButton = document.createElement('button');
  private open = false;

  constructor(parent: HTMLElement, config: CompletionNoticeConfig) {
    this.overlay.className = 'completion-overlay is-hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    const panel = document.createElement('div');
    panel.className = 'completion-panel';

    const kicker = document.createElement('div');
    kicker.className = 'completion-kicker';
    kicker.textContent = 'Main Restoration Complete';

    const title = document.createElement('h2');
    title.className = 'completion-title';
    title.textContent = 'Congratulations, the valley is mended.';

    const copy = document.createElement('p');
    copy.className = 'completion-copy';
    copy.textContent =
      'All main world actions are done. You can stay to collect remaining charms, keepsakes, guide memories, and creature greetings, reset your save, or leave through the Vibe Jam portal.';

    const actions = document.createElement('div');
    actions.className = 'completion-actions';

    this.stayButton.type = 'button';
    this.stayButton.textContent = 'Stay & Explore';
    this.stayButton.addEventListener('click', () => {
      config.onStay();
    });

    this.portalButton.type = 'button';
    this.portalButton.textContent = 'Go to Vibe Portal';
    this.portalButton.addEventListener('click', () => {
      config.onPortal();
    });

    this.resetButton.type = 'button';
    this.resetButton.textContent = 'Reset Game';
    this.resetButton.addEventListener('click', () => {
      config.onReset();
    });

    actions.append(this.stayButton, this.portalButton, this.resetButton);
    panel.append(kicker, title, copy, actions);
    this.overlay.appendChild(panel);
    parent.appendChild(this.overlay);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(): void {
    this.open = true;
    this.overlay.classList.remove('is-hidden');
    this.stayButton.focus();
  }

  hide(): void {
    this.open = false;
    this.overlay.classList.add('is-hidden');
  }

  dispose(): void {
    this.overlay.remove();
  }
}
