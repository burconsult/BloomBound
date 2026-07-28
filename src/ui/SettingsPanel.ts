import type { SettingsStore } from '../core/SettingsStore';
import type { SettingsData } from '../world/types';

export class SettingsPanel {
  readonly element = document.createElement('section');
  private readonly unsubscribe: () => void;
  private readonly subtitles: HTMLInputElement;
  private readonly reducedMotion: HTMLInputElement;
  private readonly highContrast: HTMLInputElement;
  private readonly textScale: HTMLSelectElement;
  private readonly quality: HTMLSelectElement;

  constructor(private readonly store: SettingsStore) {
    this.element.className = 'settings-panel';
    const title = document.createElement('div');
    title.className = 'hud-title';
    title.textContent = 'Accessibility & Display';

    this.subtitles = this.createCheckbox(
      'subtitles',
      'Subtitles',
      'Show spoken dialogue as text.',
      (checked) => this.store.update({ subtitles: checked }),
    );
    this.reducedMotion = this.createCheckbox(
      'reduced-motion',
      'Reduced motion',
      'Minimize camera pulls, bursts, and transitions.',
      (checked) => this.store.update({ reducedMotion: checked }),
    );
    this.highContrast = this.createCheckbox(
      'high-contrast',
      'High contrast',
      'Strengthen panels, text, and focus outlines.',
      (checked) => this.store.update({ highContrast: checked }),
    );
    this.textScale = this.createSelect(
      'text-scale',
      'Text size',
      [
        ['default', 'Default'],
        ['large', 'Large'],
      ],
      (value) => {
        this.store.update({ textScale: value === 'large' ? 'large' : 'default' });
      },
    );
    this.quality = this.createSelect(
      'quality',
      'Graphics quality',
      [
        ['auto', 'Auto'],
        ['low', 'Low'],
        ['high', 'High'],
      ],
      (value) => {
        this.store.update({
          quality: value === 'low' || value === 'high' ? value : 'auto',
        });
      },
    );

    this.element.append(
      title,
      this.subtitles.closest('label')!,
      this.reducedMotion.closest('label')!,
      this.highContrast.closest('label')!,
      this.textScale.closest('label')!,
      this.quality.closest('label')!,
    );

    this.unsubscribe = this.store.subscribe((settings) => {
      this.sync(settings);
    });
  }

  dispose(): void {
    this.unsubscribe();
    this.element.remove();
  }

  private createCheckbox(
    setting: string,
    label: string,
    description: string,
    onChange: (checked: boolean) => void,
  ): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.setting = setting;
    const row = document.createElement('label');
    row.className = 'settings-row settings-check';
    const copy = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = label;
    const detail = document.createElement('small');
    detail.textContent = description;
    copy.append(name, detail);
    row.append(copy, input);
    input.addEventListener('change', () => onChange(input.checked));
    return input;
  }

  private createSelect(
    setting: string,
    label: string,
    options: Array<[string, string]>,
    onChange: (value: string) => void,
  ): HTMLSelectElement {
    const select = document.createElement('select');
    select.dataset.setting = setting;
    options.forEach(([value, text]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.appendChild(option);
    });
    const row = document.createElement('label');
    row.className = 'settings-row';
    const name = document.createElement('strong');
    name.textContent = label;
    row.append(name, select);
    select.addEventListener('change', () => onChange(select.value));
    return select;
  }

  private sync(settings: SettingsData): void {
    this.subtitles.checked = settings.subtitles;
    this.reducedMotion.checked = settings.reducedMotion;
    this.highContrast.checked = settings.highContrast;
    this.textScale.value = settings.textScale;
    this.quality.value = settings.quality;
  }
}
