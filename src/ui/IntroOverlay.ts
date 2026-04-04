import type { PlayerProfile } from '../core/ProfileStore';

export class IntroOverlay {
  private readonly overlay = document.createElement('section');
  private readonly form = document.createElement('form');
  private readonly nameInput = document.createElement('input');
  private readonly colorInput = document.createElement('input');
  private readonly preview = document.createElement('div');
  private readonly skipButton = document.createElement('button');
  private readonly startButton = document.createElement('button');
  private open = false;

  constructor(
    parent: HTMLElement,
    profile: PlayerProfile,
    onStart: (profile: PlayerProfile) => void,
  ) {
    this.overlay.className = 'intro-overlay is-hidden';
    this.form.className = 'intro-panel';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'intro-kicker';
    eyebrow.textContent = 'Optional Intro';

    const title = document.createElement('h1');
    title.className = 'intro-title';
    title.textContent = 'Enter Bloombound';

    const copy = document.createElement('p');
    copy.className = 'intro-copy';
    copy.textContent =
      'Choose a gardener name and glow color. These values are reused when entering or leaving through cross-game bloom portals.';

    const nameLabel = document.createElement('label');
    nameLabel.className = 'intro-field';
    nameLabel.innerHTML = '<span>Name</span>';
    this.nameInput.type = 'text';
    this.nameInput.maxLength = 24;
    this.nameInput.placeholder = 'Gardener';
    this.nameInput.value = profile.username;
    nameLabel.appendChild(this.nameInput);

    const colorLabel = document.createElement('label');
    colorLabel.className = 'intro-field';
    colorLabel.innerHTML = '<span>Color</span>';
    this.colorInput.type = 'color';
    this.colorInput.value = profile.color;
    colorLabel.appendChild(this.colorInput);

    const previewWrap = document.createElement('div');
    previewWrap.className = 'intro-preview-wrap';
    this.preview.className = 'intro-preview';
    previewWrap.append(this.preview);

    const buttons = document.createElement('div');
    buttons.className = 'intro-actions';

    this.skipButton.type = 'button';
    this.skipButton.textContent = 'Skip';
    this.startButton.type = 'submit';
    this.startButton.textContent = 'Enter Grove';
    buttons.append(this.skipButton, this.startButton);

    this.form.append(eyebrow, title, copy, nameLabel, colorLabel, previewWrap, buttons);
    this.overlay.appendChild(this.form);
    parent.appendChild(this.overlay);

    this.updatePreview(this.colorInput.value);

    this.colorInput.addEventListener('input', () => {
      this.updatePreview(this.colorInput.value);
    });

    this.skipButton.addEventListener('click', () => {
      onStart(this.readProfile());
      this.hide();
    });

    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      onStart(this.readProfile());
      this.hide();
    });
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(): void {
    this.open = true;
    this.overlay.classList.remove('is-hidden');
    this.nameInput.focus();
    this.nameInput.select();
  }

  hide(): void {
    this.open = false;
    this.overlay.classList.add('is-hidden');
  }

  private readProfile(): PlayerProfile {
    return {
      username: this.nameInput.value.trim() || 'Gardener',
      color: this.colorInput.value,
    };
  }

  private updatePreview(color: string): void {
    this.preview.style.setProperty('--intro-accent', color);
  }
}
