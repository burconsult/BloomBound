import type { SettingsData } from '../world/types';

const SETTINGS_KEY = 'bloombound-settings';

const defaults: SettingsData = {
  muted: false,
  subtitles: true,
  reducedMotion: false,
  experimentalVoice: true,
  experimentalFx: true,
  musicEnabled: true,
};

export class SettingsStore {
  load(): SettingsData {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { ...defaults };
    }

    try {
      return {
        ...defaults,
        ...(JSON.parse(raw) as Partial<SettingsData>),
      };
    } catch {
      return { ...defaults };
    }
  }

  save(settings: SettingsData): void {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
}
