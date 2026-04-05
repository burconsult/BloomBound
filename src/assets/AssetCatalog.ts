export interface ModelSpec {
  path: string;
  category: 'character' | 'animal' | 'landmark' | 'prop' | 'collectible';
  preload: 'shared' | 'region';
  regionId?: string;
  defaultScale: number;
  footprintRadius: number;
  castShadow: boolean;
  receiveShadow: boolean;
  paletteSlots: string[];
}

export const MODEL_CATALOG = {
  bloomLantern: {
    path: '/models/bloom-lantern.glb',
    category: 'prop',
    preload: 'shared',
    defaultScale: 1,
    footprintRadius: 0.5,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['glow'],
  },
  gardenerBase: {
    path: '/models/gardener-base.glb',
    category: 'character',
    preload: 'shared',
    defaultScale: 1,
    footprintRadius: 0.42,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent'],
  },
  ferrinGuide: {
    path: '/models/ferrin-guide.glb',
    category: 'character',
    preload: 'region',
    regionId: 'sunken_garden',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  emberGuide: {
    path: '/models/ember-guide.glb',
    category: 'character',
    preload: 'region',
    regionId: 'cinder_meadow',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  lumenGuide: {
    path: '/models/lumen-guide.glb',
    category: 'character',
    preload: 'region',
    regionId: 'mosslight_hollow',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  taviGuide: {
    path: '/models/tavi-guide.glb',
    category: 'character',
    preload: 'region',
    regionId: 'cloudmill_ridge',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  juniperHero: {
    path: '/models/juniper-hero.glb',
    category: 'character',
    preload: 'region',
    regionId: 'heart_grove',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  rowanHero: {
    path: '/models/rowan-hero.glb',
    category: 'character',
    preload: 'region',
    regionId: 'heart_grove',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  miraHero: {
    path: '/models/mira-hero.glb',
    category: 'character',
    preload: 'region',
    regionId: 'heart_grove',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  sableHero: {
    path: '/models/sable-hero.glb',
    category: 'character',
    preload: 'region',
    regionId: 'heart_grove',
    defaultScale: 1,
    footprintRadius: 0.4,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  playerFairy: {
    path: '/models/player-fairy.glb',
    category: 'character',
    preload: 'shared',
    defaultScale: 1,
    footprintRadius: 0.38,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  meadowFox: {
    path: '/models/meadow-fox.glb',
    category: 'animal',
    preload: 'shared',
    defaultScale: 1.08,
    footprintRadius: 0.36,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent'],
  },
  meadowCage: {
    path: '/models/meadow-cage.glb',
    category: 'landmark',
    preload: 'region',
    regionId: 'cinder_meadow',
    defaultScale: 1,
    footprintRadius: 1.05,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent'],
  },
  pathBeacon: {
    path: '/models/path-beacon.glb',
    category: 'prop',
    preload: 'shared',
    defaultScale: 1,
    footprintRadius: 0.28,
    castShadow: true,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
  bloomCharm: {
    path: '/models/bloom-charm.glb',
    category: 'collectible',
    preload: 'shared',
    defaultScale: 1,
    footprintRadius: 0.22,
    castShadow: false,
    receiveShadow: true,
    paletteSlots: ['accent', 'glow'],
  },
} as const satisfies Record<string, ModelSpec>;

export type ModelId = keyof typeof MODEL_CATALOG;

export function getModelSpec(modelId: ModelId): ModelSpec {
  return MODEL_CATALOG[modelId];
}

export function getSharedModelIds(): ModelId[] {
  return (Object.keys(MODEL_CATALOG) as ModelId[]).filter(
    (modelId) => MODEL_CATALOG[modelId].preload === 'shared',
  );
}

export function getRegionModelIds(regionId: string): ModelId[] {
  return (Object.keys(MODEL_CATALOG) as ModelId[]).filter((modelId) => {
    const spec = MODEL_CATALOG[modelId];
    return 'regionId' in spec && spec.regionId === regionId;
  });
}
