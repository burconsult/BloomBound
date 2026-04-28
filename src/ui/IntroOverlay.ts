import type { PlayerProfile } from '../core/ProfileStore';
import type { GameWorldMode } from '../render/SceneFactory';

interface IntroNarrationControls {
  preloadNarration(): void;
  playNarration(onEnded: () => void): Promise<boolean>;
  stopNarration(): void;
  isMuted(): boolean;
}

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
  private readonly narrationStatus = document.createElement('p');
  private readonly playNarrationButton = document.createElement('button');
  private readonly stopNarrationButton = document.createElement('button');
  private readonly skipButton = document.createElement('button');
  private readonly reviewButton = document.createElement('button');
  private readonly startButton = document.createElement('button');
  private readonly swatches: HTMLButtonElement[] = [];
  private open = false;
  private narrationPlaying = false;

  constructor(
    parent: HTMLElement,
    profile: PlayerProfile,
    private readonly narration: IntroNarrationControls,
    currentMode: GameWorldMode,
    onStart: (profile: PlayerProfile, mode: GameWorldMode) => void,
  ) {
    this.overlay.className = 'intro-overlay is-hidden';
    this.form.className = 'intro-panel';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'intro-kicker';
    eyebrow.textContent = 'Bloom Passport';

    const title = document.createElement('h1');
    title.className = 'intro-title';
    title.textContent = 'Enter Heart Grove';

    const copy = document.createElement('p');
    copy.className = 'intro-copy';
    copy.textContent =
      'Choose a gardener name and glow color, then arrive through the portal into the central forest clearing.';

    const routeNote = document.createElement('div');
    routeNote.className = 'intro-route-note';
    routeNote.textContent =
      'Restore four pocket worlds, collect bloom charms, and return to the grove for the festival.';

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

    const fieldGrid = document.createElement('div');
    fieldGrid.className = 'intro-fields';
    fieldGrid.append(nameLabel, colorLabel);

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

    const narrationControls = document.createElement('div');
    narrationControls.className = 'intro-narration';
    this.narrationStatus.className = 'intro-narration-status';
    this.narrationStatus.setAttribute('role', 'status');
    this.narrationStatus.textContent = 'Optional opening voice note ready.';

    this.playNarrationButton.type = 'button';
    this.playNarrationButton.textContent = 'Play Voice Note';

    this.stopNarrationButton.type = 'button';
    this.stopNarrationButton.textContent = 'Skip Voice';
    this.stopNarrationButton.disabled = true;

    const narrationButtons = document.createElement('div');
    narrationButtons.className = 'intro-narration-actions';
    narrationButtons.append(this.playNarrationButton, this.stopNarrationButton);
    narrationControls.append(this.narrationStatus, narrationButtons);

    const buttons = document.createElement('div');
    buttons.className = 'intro-actions';

    this.skipButton.type = 'button';
    this.skipButton.textContent = 'Use Saved';
    this.startButton.type = 'submit';
    this.startButton.textContent = 'Enter Portal';
    buttons.append(this.skipButton, this.startButton);

    if (import.meta.env.DEV) {
      this.reviewButton.type = 'button';
      this.reviewButton.textContent =
        currentMode === 'review' ? 'Stay In Reference' : 'Reference Garden';
      this.reviewButton.className = 'intro-review-button';
      buttons.insertBefore(this.reviewButton, this.startButton);
    }

    this.form.append(
      eyebrow,
      title,
      copy,
      routeNote,
      fieldGrid,
      swatchRow,
      previewWrap,
      narrationControls,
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

    this.playNarrationButton.addEventListener('click', () => {
      void this.beginNarration(false);
    });

    this.stopNarrationButton.addEventListener('click', () => {
      this.stopNarration('Opening voice note skipped.');
    });

    this.skipButton.addEventListener('click', () => {
      this.stopNarration();
      onStart(this.readProfile(), 'valley');
      this.hide();
    });

    if (import.meta.env.DEV) {
      this.reviewButton.addEventListener('click', () => {
        this.stopNarration();
        onStart(this.readProfile(), 'review');
        this.hide();
      });
    }

    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      this.stopNarration();
      onStart(this.readProfile(), 'valley');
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
    this.narration.preloadNarration();
    void this.beginNarration(true);
  }

  hide(): void {
    this.stopNarration();
    this.open = false;
    this.overlay.classList.add('is-hidden');
  }

  syncMuteState(): void {
    if (!this.open) {
      return;
    }

    if (this.narration.isMuted()) {
      this.stopNarration('Narration is muted. You can still continue.');
      return;
    }

    if (!this.narrationPlaying) {
      this.narrationStatus.textContent = 'Opening voice note ready.';
    }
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

  private async beginNarration(auto: boolean): Promise<void> {
    if (this.narrationPlaying) {
      return;
    }

    if (this.narration.isMuted()) {
      this.narrationStatus.textContent = 'Narration is muted. You can still continue.';
      return;
    }

    this.playNarrationButton.disabled = true;
    this.stopNarrationButton.disabled = false;
    this.narrationStatus.textContent = auto
      ? 'Opening voice note starting...'
      : 'Playing opening voice note...';

    const started = await this.narration.playNarration(() => {
      this.narrationPlaying = false;
      this.playNarrationButton.disabled = false;
      this.stopNarrationButton.disabled = true;
      this.narrationStatus.textContent = 'Opening voice note finished.';
    });

    if (!started) {
      this.narrationPlaying = false;
      this.playNarrationButton.disabled = false;
      this.stopNarrationButton.disabled = true;
      this.narrationStatus.textContent = auto
        ? 'Press Play Intro to hear the opening note.'
        : 'Could not start the voice note. Try Play Intro again.';
      return;
    }

    this.narrationPlaying = true;
    this.narrationStatus.textContent = 'Opening voice note playing. You can skip it at any time.';
  }

  private stopNarration(message?: string): void {
    this.narration.stopNarration();
    this.narrationPlaying = false;
    this.playNarrationButton.disabled = false;
    this.stopNarrationButton.disabled = true;
    if (message) {
      this.narrationStatus.textContent = message;
    }
  }

  dispose(): void {
    this.stopNarration();
    this.overlay.remove();
  }
}
