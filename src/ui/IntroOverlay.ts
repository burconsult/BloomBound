import type { PlayerProfile } from '../core/ProfileStore';

export class IntroOverlay {
  private static readonly PRESET_COLORS = [
    { label: 'Sun Honey', value: '#f6c56d' },
    { label: 'Tide Mint', value: '#8de3d0' },
    { label: 'Petal Pink', value: '#ff9bb7' },
    { label: 'Sky Thread', value: '#9dc7ff' },
    { label: 'Moss Glow', value: '#b4ef8f' },
    { label: 'Festival Lilac', value: '#f3a6ff' },
  ] as const;

  private readonly overlay = document.createElement('section');
  private readonly form = document.createElement('form');
  private readonly nameInput = document.createElement('input');
  private readonly colorInput = document.createElement('input');
  private readonly preview = document.createElement('div');
  private readonly previewName = document.createElement('div');
  private readonly skipButton = document.createElement('button');
  private readonly startButton = document.createElement('button');
  private readonly swatches: HTMLButtonElement[] = [];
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
    eyebrow.textContent = 'Bloom Passport';

    const title = document.createElement('h1');
    title.className = 'intro-title';
    title.textContent = 'Step Into the Valley';

    const copy = document.createElement('p');
    copy.className = 'intro-copy';
    copy.textContent =
      'Choose a gardener name and glow color. These values are reused when entering or leaving through cross-game bloom portals.';

    const chips = document.createElement('div');
    chips.className = 'intro-chip-row';
    chips.innerHTML = `
      <span class="intro-chip">Portal-ready profile</span>
      <span class="intro-chip">Shared color trail</span>
      <span class="intro-chip">Optional setup</span>
    `;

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

    const swatchRow = document.createElement('div');
    swatchRow.className = 'intro-swatches';
    swatchRow.setAttribute('role', 'group');
    swatchRow.setAttribute('aria-label', 'Preset color choices');
    for (const preset of IntroOverlay.PRESET_COLORS) {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'intro-swatch';
      swatch.style.setProperty('--swatch-color', preset.value);
      swatch.setAttribute('aria-label', `Choose ${preset.label}`);
      swatch.addEventListener('click', () => {
        this.colorInput.value = preset.value;
        this.updatePreview(this.nameInput.value.trim() || 'Gardener', preset.value);
        this.syncSwatchSelection();
      });
      swatchRow.appendChild(swatch);
      this.swatches.push(swatch);
    }

    const previewWrap = document.createElement('div');
    previewWrap.className = 'intro-preview-wrap';
    this.preview.className = 'intro-preview';
    this.preview.setAttribute('aria-hidden', 'true');
    this.previewName.className = 'intro-preview-name';
    const previewCaption = document.createElement('div');
    previewCaption.className = 'intro-preview-caption';
    previewCaption.textContent = 'Portal echo';
    this.preview.append(this.previewName, previewCaption);
    previewWrap.append(this.preview);

    const tips = document.createElement('p');
    tips.className = 'intro-tips';
    tips.textContent =
      'Tip: brighter colors make your scarf, route glows, and portal carry-over easier to spot during review.';

    const buttons = document.createElement('div');
    buttons.className = 'intro-actions';

    this.skipButton.type = 'button';
    this.skipButton.textContent = 'Skip';
    this.startButton.type = 'submit';
    this.startButton.textContent = 'Enter Grove';
    buttons.append(this.skipButton, this.startButton);

    this.form.append(
      eyebrow,
      title,
      copy,
      chips,
      nameLabel,
      colorLabel,
      swatchRow,
      previewWrap,
      tips,
      buttons,
    );
    this.overlay.appendChild(this.form);
    parent.appendChild(this.overlay);

    this.updatePreview(this.nameInput.value.trim() || 'Gardener', this.colorInput.value);
    this.syncSwatchSelection();

    this.colorInput.addEventListener('input', () => {
      this.updatePreview(this.nameInput.value.trim() || 'Gardener', this.colorInput.value);
      this.syncSwatchSelection();
    });

    this.nameInput.addEventListener('input', () => {
      this.updatePreview(this.nameInput.value.trim() || 'Gardener', this.colorInput.value);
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

  private updatePreview(name: string, color: string): void {
    this.preview.style.setProperty('--intro-accent', color);
    this.previewName.textContent = name;
  }

  private syncSwatchSelection(): void {
    for (const swatch of this.swatches) {
      const selected = swatch.style.getPropertyValue('--swatch-color') === this.colorInput.value;
      swatch.classList.toggle('is-selected', selected);
      swatch.setAttribute('aria-pressed', String(selected));
    }
  }
}
