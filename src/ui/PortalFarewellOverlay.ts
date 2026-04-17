interface PortalFarewellConfig {
  title: string;
  copy: string;
  destinationLabel: string;
  continueLabel: string;
  souvenir?: {
    label: string;
    onClick: () => void;
  };
}

export class PortalFarewellOverlay {
  private readonly overlay = document.createElement('section');
  private readonly panel = document.createElement('div');
  private readonly title = document.createElement('h2');
  private readonly copy = document.createElement('p');
  private readonly destination = document.createElement('div');
  private readonly status = document.createElement('p');
  private readonly continueButton = document.createElement('button');
  private readonly cancelButton = document.createElement('button');
  private readonly souvenirButton = document.createElement('button');
  private souvenirHandler: (() => void) | null = null;
  private open = false;

  constructor(
    parent: HTMLElement,
    onContinue: () => void,
    onCancel: () => void,
  ) {
    this.overlay.className = 'farewell-overlay is-hidden';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.panel.className = 'farewell-panel';

    const kicker = document.createElement('div');
    kicker.className = 'farewell-kicker';
    kicker.textContent = 'Portal Handoff';

    this.title.className = 'farewell-title';
    this.copy.className = 'farewell-copy';

    this.destination.className = 'farewell-destination';
    this.destination.setAttribute('role', 'note');

    this.status.className = 'farewell-status';
    this.status.setAttribute('role', 'status');

    const actions = document.createElement('div');
    actions.className = 'farewell-actions';

    this.continueButton.type = 'button';
    this.continueButton.addEventListener('click', onContinue);

    this.cancelButton.type = 'button';
    this.cancelButton.textContent = 'Stay Here';
    this.cancelButton.addEventListener('click', onCancel);

    this.souvenirButton.type = 'button';
    this.souvenirButton.className = 'farewell-souvenir-button';
    this.souvenirButton.hidden = true;
    this.souvenirButton.addEventListener('click', () => {
      this.souvenirHandler?.();
    });

    actions.append(this.cancelButton, this.souvenirButton, this.continueButton);
    this.panel.append(
      kicker,
      this.title,
      this.copy,
      this.destination,
      this.status,
      actions,
    );
    this.overlay.appendChild(this.panel);
    parent.appendChild(this.overlay);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(config: PortalFarewellConfig): void {
    this.open = true;
    this.title.textContent = config.title;
    this.copy.textContent = config.copy;
    this.destination.textContent = config.destinationLabel;
    this.status.textContent = 'Preparing the bloom portal...';
    this.continueButton.textContent = config.continueLabel;
    this.souvenirHandler = config.souvenir?.onClick ?? null;
    this.souvenirButton.hidden = !config.souvenir;
    this.souvenirButton.textContent = config.souvenir?.label ?? '';
    this.overlay.classList.remove('is-hidden');
    this.continueButton.focus();
  }

  hide(): void {
    this.open = false;
    this.overlay.classList.add('is-hidden');
  }

  setStatus(message: string): void {
    this.status.textContent = message;
  }

  syncMuteState(muted: boolean): void {
    if (!this.open || !muted) {
      return;
    }

    this.status.textContent = 'Audio is muted. Opening the portal in a moment.';
  }

  dispose(): void {
    this.overlay.remove();
  }
}
