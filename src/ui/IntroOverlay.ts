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

    const story = document.createElement('div');
    story.className = 'intro-story';
    story.innerHTML = `
      <div class="intro-story-kicker">Opening Note</div>
      <p>
        The valley has dimmed, but it has not forgotten how to answer kindness.
        Choose your bloom name, carry your glow into Heart Grove, and let each
        small act of care travel outward.
      </p>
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

    const narrationControls = document.createElement('div');
    narrationControls.className = 'intro-narration';
    this.narrationStatus.className = 'intro-narration-status';
    this.narrationStatus.setAttribute('role', 'status');
    this.narrationStatus.textContent = 'Opening voice note ready.';

    this.playNarrationButton.type = 'button';
    this.playNarrationButton.textContent = 'Play Intro';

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
    this.skipButton.textContent = 'Use Saved Profile';
    this.reviewButton.type = 'button';
    this.reviewButton.textContent =
      currentMode === 'review' ? 'Stay In Review Garden' : 'Open Review Garden';
    this.reviewButton.className = 'intro-review-button';
    this.startButton.type = 'submit';
    this.startButton.textContent = 'Enter Grove';
    buttons.append(this.skipButton, this.reviewButton, this.startButton);

    this.form.append(
      eyebrow,
      title,
      copy,
      chips,
      story,
      nameLabel,
      colorLabel,
      swatchRow,
      previewWrap,
      tips,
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

    this.reviewButton.addEventListener('click', () => {
      this.stopNarration();
      onStart(this.readProfile(), 'review');
      this.hide();
    });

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
