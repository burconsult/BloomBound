import type { SaveData } from '../world/types';

const SAVE_KEY = 'bloombound-save';
export const SAVE_VERSION = 3;

export class SaveStore {
  load(): SaveData | null {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const data = JSON.parse(raw) as SaveData;
      return data.version === SAVE_VERSION ? data : null;
    } catch {
      return null;
    }
  }

  save(data: SaveData): void {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, version: SAVE_VERSION }));
  }

  reset(): void {
    localStorage.removeItem(SAVE_KEY);
  }
}
