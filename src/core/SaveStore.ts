import type { RegionSaveState, RegionStage, SaveData } from '../world/types';

const SAVE_KEY = 'bloombound-save';
const BACKUP_KEY = 'bloombound-save-recovery';
export const SAVE_VERSION = 4;

export class SaveStore {
  load(): SaveData | null {
    const raw = safeGetItem(SAVE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const migrated = migrateSaveData(JSON.parse(raw));
      if (!migrated) {
        this.preserveForRecovery(raw);
        return null;
      }
      if (JSON.parse(raw)?.version !== SAVE_VERSION) {
        this.save(migrated);
      }
      return migrated;
    } catch {
      this.preserveForRecovery(raw);
      return null;
    }
  }

  save(data: SaveData): void {
    const normalized = migrateSaveData({ ...data, version: SAVE_VERSION });
    if (!normalized) {
      throw new Error('Refused to write invalid Bloombound save data.');
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(normalized));
  }

  reset(): void {
    localStorage.removeItem(SAVE_KEY);
  }

  private preserveForRecovery(raw: string): void {
    try {
      localStorage.setItem(
        BACKUP_KEY,
        JSON.stringify({
          capturedAt: new Date().toISOString(),
          raw,
        }),
      );
    } catch {
      // Storage can be unavailable in private or quota-constrained sessions.
    }
  }
}

export function migrateSaveData(value: unknown): SaveData | null {
  if (!isRecord(value)) {
    return null;
  }

  const version = toFiniteNumber(value.version);
  if (version === null || version < 1 || version > SAVE_VERSION) {
    return null;
  }

  const regions: Record<string, RegionSaveState> = {};
  if (isRecord(value.regions)) {
    for (const [regionId, rawRegion] of Object.entries(value.regions)) {
      if (!isRecord(rawRegion)) {
        continue;
      }
      regions[regionId] = {
        vitality: Math.max(0, toFiniteNumber(rawRegion.vitality) ?? 0),
        completedTasks: stringArray(rawRegion.completedTasks),
      };
    }
  }

  const rawCollectibles = isRecord(value.collectibles) ? value.collectibles : {};
  const rawJourney = isRecord(value.journey) ? value.journey : {};
  const rawNpcState = isRecord(value.npcState) ? value.npcState : {};
  const npcState: Record<string, RegionStage> = {};
  for (const [npcId, stage] of Object.entries(rawNpcState)) {
    if (stage === 'blighted' || stage === 'awakening' || stage === 'thriving') {
      npcState[npcId] = stage;
    }
  }

  return {
    version: SAVE_VERSION,
    regions,
    npcState,
    collectibles: {
      collectedCharmIds: stringArray(rawCollectibles.collectedCharmIds),
      unspentBloomCharms: Math.max(
        0,
        toFiniteNumber(rawCollectibles.unspentBloomCharms) ?? 0,
      ),
      lifetimeBloomCharms: Math.max(
        0,
        toFiniteNumber(rawCollectibles.lifetimeBloomCharms) ?? 0,
      ),
      unlockFlags: stringArray(rawCollectibles.unlockFlags),
    },
    journey: {
      talkedNpcIds: stringArray(rawJourney.talkedNpcIds),
      interactedCreatureIds: stringArray(rawJourney.interactedCreatureIds),
    },
  };
}

function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))];
}

function toFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
