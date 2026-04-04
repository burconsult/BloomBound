export interface PlayerProfile {
  username: string;
  color: string;
}

const PROFILE_KEY = 'bloombound-profile';

const defaultProfile: PlayerProfile = {
  username: 'Gardener',
  color: '#f5d48b',
};

export class ProfileStore {
  load(): PlayerProfile {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return { ...defaultProfile };
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      return {
        username: parsed.username?.trim() || defaultProfile.username,
        color: parsed.color || defaultProfile.color,
      };
    } catch {
      return { ...defaultProfile };
    }
  }

  save(profile: PlayerProfile): void {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }
}
