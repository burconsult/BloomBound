import { describe, expect, it } from 'vitest';
import { migrateSaveData, SAVE_VERSION } from '../../src/core/SaveStore';

describe('save migrations', () => {
  it('migrates an older valid save without losing progress', () => {
    const result = migrateSaveData({
      version: 3,
      regions: {
        sunken_garden: {
          vitality: 60,
          completedTasks: ['repair_irrigation', 'plant_lotus_seeds'],
        },
      },
      npcState: {
        ferrin: 'awakening',
      },
      collectibles: {
        collectedCharmIds: ['charm-one', 'charm-one'],
        unspentBloomCharms: 2,
        lifetimeBloomCharms: 4,
        unlockFlags: ['first-bloom'],
      },
      journey: {
        talkedNpcIds: ['ferrin'],
      },
    });

    expect(result).not.toBeNull();
    expect(result?.version).toBe(SAVE_VERSION);
    expect(result?.regions.sunken_garden?.vitality).toBe(60);
    expect(result?.regions.sunken_garden?.completedTasks).toEqual([
      'repair_irrigation',
      'plant_lotus_seeds',
    ]);
    expect(result?.collectibles?.collectedCharmIds).toEqual(['charm-one']);
    expect(result?.journey?.interactedCreatureIds).toEqual([]);
    expect(result?.journey?.firstBloomComplete).toBe(false);
  });

  it('preserves the completed first-bloom introduction', () => {
    const result = migrateSaveData({
      version: 4,
      regions: {},
      npcState: {},
      journey: {
        talkedNpcIds: [],
        firstBloomComplete: true,
      },
    });

    expect(result?.version).toBe(SAVE_VERSION);
    expect(result?.journey?.firstBloomComplete).toBe(true);
  });

  it('rejects malformed, future, and non-object saves', () => {
    expect(migrateSaveData(null)).toBeNull();
    expect(migrateSaveData({ version: SAVE_VERSION + 1 })).toBeNull();
    expect(migrateSaveData({ version: '3', regions: {} })).toBeNull();
  });

  it('normalizes unsafe numeric and collection values', () => {
    const result = migrateSaveData({
      version: 2,
      regions: {
        heart_grove: {
          vitality: -100,
          completedTasks: ['valid', 4, null],
        },
      },
      npcState: {
        valid: 'thriving',
        invalid: 'finished',
      },
      collectibles: {
        unspentBloomCharms: -8,
      },
    });

    expect(result?.regions.heart_grove?.vitality).toBe(0);
    expect(result?.regions.heart_grove?.completedTasks).toEqual(['valid']);
    expect(result?.npcState).toEqual({ valid: 'thriving' });
    expect(result?.collectibles?.unspentBloomCharms).toBe(0);
  });
});
