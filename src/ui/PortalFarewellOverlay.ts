interface PortalFarewellConfig {
  title: string;
  copy: string;
  destination: string;
  continueLabel: string;
  saveKeepsake?: () => boolean;
}

export class PortalFarewellOverlay {
  private readonly dialog = document.createElement('dialog');
  private readonly title = document.createElement('h2');
  private readonly copy = document.createElement('p');
  private readonly destination = document.createElement('bdi');
  private readonly continueButton = document.createElement('button');
  private readonly stayButton = document.createElement('button');
  private readonly keepsakeButton = document.createElement('button');
  private readonly feedback = document.createElement('p');
  private saveKeepsake?: () => boolean;

  constructor(parent: HTMLElement, onContinue: () => void, onCancel: () => void) {
    this.dialog.className = 'farewell-overlay';
    this.dialog.setAttribute('aria-labelledby', 'farewell-title');
    this.dialog.setAttribute('aria-describedby', 'farewell-copy farewell-destination');
    const panel = document.createElement('div');
    panel.className = 'farewell-panel';
    const kicker = document.createElement('p');
    kicker.className = 'farewell-kicker';
    kicker.textContent = 'The Bloom Arch';
    this.title.className = this.title.id = 'farewell-title';
    this.copy.className = this.copy.id = 'farewell-copy';
    const route = document.createElement('p');
    route.className = route.id = 'farewell-destination';
    route.append('Beyond the arch', this.destination);
    this.feedback.className = 'farewell-status';
    this.feedback.setAttribute('role', 'status');
    const actions = document.createElement('div');
    actions.className = 'farewell-actions';
    this.continueButton.type = this.stayButton.type = this.keepsakeButton.type = 'button';
    this.continueButton.addEventListener('click', onContinue);
    this.stayButton.textContent = 'Stay in the grove';
    this.stayButton.addEventListener('click', onCancel);
    this.keepsakeButton.textContent = 'Save a keepsake';
    this.keepsakeButton.addEventListener('click', () => {
      this.feedback.textContent = this.saveKeepsake?.()
        ? 'Your keepsake is ready in your downloads.'
        : 'The image could not be saved. Try again.';
    });
    this.dialog.addEventListener('cancel', event => {
      event.preventDefault();
      onCancel();
    });
    actions.append(this.stayButton, this.continueButton);
    panel.append(kicker, this.title, this.copy, route, this.keepsakeButton, this.feedback, actions);
    this.keepsakeButton.className = 'farewell-keepsake';
    this.dialog.append(panel);
    parent.append(this.dialog);
  }

  get isOpen(): boolean { return this.dialog.open; }

  show(config: PortalFarewellConfig): void {
    this.title.textContent = config.title;
    this.copy.textContent = config.copy;
    this.destination.textContent = config.destination;
    this.continueButton.textContent = config.continueLabel;
    this.saveKeepsake = config.saveKeepsake;
    this.keepsakeButton.hidden = !config.saveKeepsake;
    this.feedback.textContent = '';
    this.dialog.showModal();
    this.stayButton.focus({ preventScroll: true });
  }

  hide(): void {
    this.dialog.close();
    this.saveKeepsake = undefined;
  }

  dispose(): void { this.dialog.remove(); }
}
