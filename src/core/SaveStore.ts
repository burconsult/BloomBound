import type { SaveData } from '../world/types';

const SAVE_KEY = 'bloombound-save';

export class SaveStore {
  load(): SaveData | null {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as SaveData;
    } catch {
      return null;
    }
  }

  save(data: SaveData): void {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }

  reset(): void {
    localStorage.removeItem(SAVE_KEY);
  }
}
