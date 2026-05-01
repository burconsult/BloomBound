import {
  DoubleSide,
  PlaneGeometry,
  Color,
  ConeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { createImportedTheme } from '../../assets/ImportedCharacterThemes';
import {
  createImportedReviewFigure,
  type ImportedReviewFigure,
} from '../../assets/ImportedReviewFigure';
import {
  REGION_LAYOUTS,
} from '../../content/layout/worldLayout';
import type { TraversalCollider } from '../../player/TraversalCollisionSystem';
import type { RegionSnapshot } from '../../world/types';
import type { WorldState } from '../../world/WorldState';
import {
  assertLiveImportedAsset,
  getImportedAssetModelSpec,
  type ImportedAssetRenderSpec,
} from '../../assets/ImportedAssetCatalog';
import { pushBoxCollider, pushCircleCollider } from './regionPrimitives';
import type {
  BiomeKit,
  DecoratorPlacement,
  RegionDecoratorSpec,
  RepairStateVisualSpec,
  RouteDecoratorSpec,
} from './decoratorSpecs';

interface ImportedValleyRig {
  tick(delta: number, elapsed: number, camera: PerspectiveCamera): void;
  applyRegion(regionId: string, snapshot: RegionSnapshot): void;
  setActiveRegion(regionId: string): void;
}

interface StageEffectRig {
  group: Group;
  setActive(active: boolean): void;
  update(elapsed: number): void;
}

interface StageBinding {
  regionId: string;
  group: Group;
  accentColor: string;
  ratio: number;
  effect?: StageEffectRig;
  effectThreshold: number;
  materials?: MeshStandardMaterial[];
}

interface HealingSwapBinding {
  regionId: string;
  blightedGroup: Group;
  restoredGroup: Group;
  ratio: number;
  threshold: number;
}

const HEART_STRUCTURE_THEME = createSceneryTheme('#8f6c4d', '#baa88c', '#f4c794', '#fff3d6');
const SUNKEN_STRUCTURE_THEME = createSceneryTheme('#7b6b56', '#b7aa94', '#8de3d0', '#edfaff');
const CLOUDMILL_STRUCTURE_THEME = createSceneryTheme('#8e7255', '#b7a48d', '#b0d6ff', '#edf5ff');
const HEART_CAMP_THEME = createSceneryTheme('#7b5a42', '#a38161', '#ffbe73', '#ffe7c0');
const MOSS_STRUCTURE_THEME = createSceneryTheme('#6e6b58', '#8d836f', '#b8efbb', '#eef9ec');

const HEART_TREE_THEME = createSceneryTheme('#7faa6b', '#775b46', '#ffe2a7', '#ecf5dd');
const SUNKEN_TREE_THEME = createSceneryTheme('#79a274', '#6b5848', '#9de6d7', '#edf9f3');
const CINDER_TREE_THEME = createSceneryTheme('#d6915f', '#754e40', '#ffcf86', '#fff1d5');
const MOSS_TREE_THEME = createSceneryTheme('#6da16f', '#58453d', '#b9f0b0', '#effbe8');
const CLOUD_TREE_THEME = createSceneryTheme('#7a9fb0', '#5f5348', '#d8ecff', '#eff7ff');

const HEART_ROCK_THEME = createSceneryTheme('#8d9198', '#b8a58f', '#e0c286', '#ede4d2');
const SUNKEN_ROCK_THEME = createSceneryTheme('#85949a', '#a89a84', '#98d4ce', '#e7f4f2');
const CINDER_ROCK_THEME = createSceneryTheme('#7f736c', '#aa8b70', '#d2b07e', '#efe1cf');
const MOSS_ROCK_THEME = createSceneryTheme('#7d887e', '#958a76', '#a9deb0', '#ebf5e8');
const CLOUD_ROCK_THEME = createSceneryTheme('#7b8698', '#a09080', '#bcdcff', '#ebf1f8');

const HEART_PATH_THEME = createSceneryTheme('#a48a6f', '#cfb799', '#f3d4a1', '#f7ead2');
const SUNKEN_PATH_THEME = createSceneryTheme('#9c8d7f', '#c6b9a6', '#9de4db', '#eef9f8');
const CINDER_PATH_THEME = createSceneryTheme('#a28268', '#c7aa86', '#f1c080', '#f8ead6');
const MOSS_PATH_THEME = createSceneryTheme('#8f8977', '#b9b49f', '#b9efb5', '#eef7e7');
const CLOUD_PATH_THEME = createSceneryTheme('#91919a', '#c1c7d2', '#bddcff', '#eef4fb');
const MOSS_MUSHROOM_THEME = createSceneryTheme('#8d7acb', '#dbcce8', '#bdf2e7', '#fff4ff');
const MOSS_MUSHROOM_ALT_THEME = createSceneryTheme('#7a9a72', '#d7bfd6', '#f3d59f', '#fff8ef');

const PATH_THEME_BY_KEY = {
  heart: HEART_PATH_THEME,
  sunken: SUNKEN_PATH_THEME,
  cinder: CINDER_PATH_THEME,
  moss: MOSS_PATH_THEME,
  cloud: CLOUD_PATH_THEME,
} as const;

const BIOME_KITS: Record<string, BiomeKit> = {
  heart_grove: {
    id: 'heart-grove-kit',
    regionId: 'heart_grove',
    families: ['structure', 'tree', 'rock', 'flora', 'landmark'],
    approvedAssetIds: [
      'review-scenery-cobblestone-path',
      'review-scenery-cobblestone-path-long',
      'review-scenery-house',
      'review-scenery-hut-rts',
      'review-scenery-village-market-rts',
      'review-scenery-storage-shed-rts',
      'review-scenery-wheelbarrow',
      'review-scenery-fountain-isa',
      'review-scenery-flowers-creative',
      'review-scenery-grass-rts',
      'review-scenery-grass-quaternius-alt',
      'review-scenery-path-straight-user',
      'review-scenery-rock-user',
      'review-scenery-oak-tree',
      'review-scenery-arch-user',
      'review-scenery-well-user',
      'review-scenery-bonfire-user',
      'review-scenery-cart-user',
      'review-scenery-birch-tree-user',
      'review-scenery-flag-user',
      'review-scenery-tree-cluster-rts',
      'review-scenery-rocks-rts',
      'review-scenery-gold-rocks-rts',
    ],
    targetDensity: 'balanced',
    placementZones: ['hub', 'festival', 'routes', 'garden'],
  },
  sunken_garden: {
    id: 'sunken-garden-kit',
    regionId: 'sunken_garden',
    families: ['structure', 'tree', 'rock', 'flora', 'path'],
    approvedAssetIds: [
      'review-scenery-cobblestone-path',
      'review-scenery-cobblestone-path-long',
      'review-scenery-fountain-isa',
      'review-scenery-arch-user',
      'review-scenery-small-farm-rts',
      'review-scenery-hut-rts',
      'review-scenery-storage-shed-rts',
      'review-scenery-wheelbarrow',
      'review-scenery-well-user',
      'review-scenery-small-bridge-user',
      'review-scenery-path-straight-user',
      'review-scenery-flowers-creative',
      'review-scenery-grass-rts',
      'review-scenery-grass-quaternius-alt',
      'review-scenery-rock-user',
      'review-scenery-birch-tree-user',
      'review-scenery-flag-user',
      'review-scenery-tree-cluster-rts',
      'review-scenery-rocks-rts',
      'review-scenery-rock-rts',
      'review-scenery-gold-rocks-rts',
    ],
    targetDensity: 'balanced',
    placementZones: ['gate', 'pools', 'farm', 'banks'],
  },
  cinder_meadow: {
    id: 'cinder-meadow-kit',
    regionId: 'cinder_meadow',
    families: ['tree', 'rock', 'structure', 'flora', 'animal'],
    approvedAssetIds: [
      'review-scenery-cobblestone-path',
      'review-scenery-cobblestone-path-long',
      'review-scenery-autumn-tree',
      'review-scenery-dead-trees-user',
      'review-scenery-rocks-rts',
      'review-scenery-gold-rocks-rts',
      'review-scenery-rock-rts',
      'review-scenery-path-straight-user',
      'review-scenery-flowers-creative',
      'review-scenery-grass-rts',
      'review-scenery-grass-quaternius-alt',
      'review-scenery-wood-log-user',
      'review-scenery-wooden-wall-user',
      'review-scenery-wheelbarrow',
      'review-scenery-bonfire-user',
      'review-scenery-cart-user',
      'review-scenery-fence-user',
      'review-animal-fox',
    ],
    targetDensity: 'balanced',
    placementZones: ['cage', 'burrow', 'chimes', 'approach'],
  },
  mosslight_hollow: {
    id: 'mosslight-hollow-kit',
    regionId: 'mosslight_hollow',
    families: ['tree', 'rock', 'flora', 'landmark', 'path', 'animal'],
    approvedAssetIds: [
      'review-scenery-cobblestone-path',
      'review-scenery-cobblestone-path-long',
      'review-scenery-tree-cluster-rts',
      'review-scenery-pine-trees',
      'review-scenery-rocks-rts',
      'review-scenery-rock-rts',
      'review-scenery-mushroom-quaternius',
      'review-scenery-flowers-creative',
      'review-scenery-grass-rts',
      'review-scenery-grass-quaternius-alt',
      'review-scenery-path-straight-user',
      'review-scenery-arch-user',
      'review-scenery-birch-tree-user',
      'review-animal-wolf',
    ],
    targetDensity: 'lush',
    placementZones: ['shrine', 'roots', 'shelves'],
  },
  cloudmill_ridge: {
    id: 'cloudmill-ridge-kit',
    regionId: 'cloudmill_ridge',
    families: ['structure', 'tree', 'rock', 'flora', 'animal'],
    approvedAssetIds: [
      'review-scenery-cobblestone-path',
      'review-scenery-cobblestone-path-long',
      'review-scenery-watch-tower-rts',
      'review-scenery-hut-rts',
      'review-scenery-storage-shed-rts',
      'review-scenery-cart-user',
      'review-scenery-fence-user',
      'review-scenery-flag-user',
      'review-scenery-birch-tree-user',
      'review-scenery-pine-trees',
      'review-scenery-tree-cluster-rts',
      'review-scenery-rock-rts',
      'review-scenery-rocks-rts',
      'review-scenery-gold-rocks-rts',
      'review-scenery-path-straight-user',
      'review-scenery-flowers-creative',
      'review-scenery-grass-rts',
      'review-scenery-grass-quaternius-alt',
      'review-scenery-wood-log-user',
      'review-animal-hummingbird',
      'review-animal-hummingbird-rose',
      'review-animal-hummingbird-gold',
      'review-animal-crow',
    ],
    targetDensity: 'balanced',
    placementZones: ['mill', 'lookout', 'rope-route', 'sky-lane'],
  },
};

const REGION_DECORATOR_SPECS: Record<string, RegionDecoratorSpec> = {
  heart_grove: {
    regionId: 'heart_grove',
    layer: 'boot',
    biomeKit: BIOME_KITS.heart_grove,
    placements: [],
  },
  sunken_garden: {
    regionId: 'sunken_garden',
    layer: 'region',
    biomeKit: BIOME_KITS.sunken_garden,
    placements: [],
  },
  cinder_meadow: {
    regionId: 'cinder_meadow',
    layer: 'region',
    biomeKit: BIOME_KITS.cinder_meadow,
    placements: [],
  },
  mosslight_hollow: {
    regionId: 'mosslight_hollow',
    layer: 'region',
    biomeKit: BIOME_KITS.mosslight_hollow,
    placements: [],
  },
  cloudmill_ridge: {
    regionId: 'cloudmill_ridge',
    layer: 'region',
    biomeKit: BIOME_KITS.cloudmill_ridge,
    placements: [],
  },
};

interface LivePlacement {
  sourceId: string;
  position: [number, number, number];
  rotation?: number;
  collider?: DecoratorPlacement['collider'];
  modelOverride?: Partial<ImportedAssetRenderSpec>;
  regionId?: string;
  repairVisual?: RepairStateVisualSpec;
  effect?: 'smoke' | 'bubbles' | 'sparkles' | 'bonfire';
  effectThreshold?: number;
}

function getLiveAssetModelSpec(
  assetId: string,
  overrides: Partial<ImportedAssetRenderSpec> = {},
): ImportedAssetRenderSpec {
  assertLiveImportedAsset(assetId);
  return getImportedAssetModelSpec(assetId, overrides);
}

function getLiveAssetAccentColor(assetId: string): string {
  const entry = assertLiveImportedAsset(assetId);
  return entry.model.theme?.palette.accent ?? '#f0d5a2';
}

export function createImportedValleyRig(
  scene: Scene,
  world: WorldState,
  colliders: TraversalCollider[],
): ImportedValleyRig {
  const importedDisplays: ImportedReviewFigure[] = [];
  const stageBindings: StageBinding[] = [];
  const healingSwaps: HealingSwapBinding[] = [];
  const ambientUpdaters: Array<(delta: number, elapsed: number) => void> = [];
  const mountedRegions = new Set<string>();

  mountBoundaryMountains(scene, colliders, importedDisplays);
  mountBoundaryForests(scene, colliders, importedDisplays);
  mountGrassScatter(scene, importedDisplays);
  mountAmbientCamps(scene, colliders, importedDisplays, stageBindings);
  mountMainRoutes(scene, importedDisplays);
  mountSouthCoastline(scene, colliders, importedDisplays, ambientUpdaters);
  mountSouthSeaShip(scene, importedDisplays, ambientUpdaters);
  mountAmbientFauna(scene, importedDisplays, ambientUpdaters);
  const regionMountHandlers = new Map<string, () => void>([
    [
      'heart_grove',
      () => mountHeartGroveImports(scene, colliders, importedDisplays, stageBindings),
    ],
    [
      'sunken_garden',
      () => mountSunkenGardenImports(scene, colliders, importedDisplays, stageBindings),
    ],
    [
      'cinder_meadow',
      () => mountCinderMeadowImports(scene, colliders, importedDisplays, stageBindings, healingSwaps),
    ],
    [
      'mosslight_hollow',
      () => mountMosslightHollowImports(scene, colliders, importedDisplays),
    ],
    [
      'cloudmill_ridge',
      () => mountCloudmillImports(scene, colliders, importedDisplays, stageBindings),
    ],
  ]);

  const mountRegion = (regionId: string): void => {
    const spec = REGION_DECORATOR_SPECS[regionId];
    if (mountedRegions.has(regionId)) {
      return;
    }
    if (!spec) {
      return;
    }
    const handler = regionMountHandlers.get(regionId);
    if (!handler) {
      return;
    }
    handler();
    mountedRegions.add(regionId);
    applyStage(stageBindings, regionId, world.getRegionSnapshot(regionId));
    applyHealingStage(healingSwaps, regionId, world.getRegionSnapshot(regionId));
  };

  Object.values(REGION_DECORATOR_SPECS)
    .filter((spec) => spec.layer === 'boot')
    .forEach((spec) => {
      mountRegion(spec.regionId);
    });

  return {
    tick(delta, elapsed) {
      importedDisplays.forEach((display) => {
        display.update(elapsed);
      });
      stageBindings.forEach((binding) => {
        syncStageBinding(binding);
        binding.effect?.update(elapsed);
      });
      healingSwaps.forEach((binding) => {
        syncHealingSwapBinding(binding);
      });
      ambientUpdaters.forEach((update) => update(delta, elapsed));
    },
    applyRegion(regionId, snapshot) {
      if (!mountedRegions.has(regionId)) {
        return;
      }
      applyStage(stageBindings, regionId, snapshot);
      applyHealingStage(healingSwaps, regionId, snapshot);
    },
    setActiveRegion(regionId) {
      mountRegion(regionId);
    },
  };
}

function mountBoundaryMountains(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
): void {
  const placements: LivePlacement[] = [
    // -- West wall (top to bottom) --
    { sourceId: 'review-scenery-mountain-rts', position: [-62, 0.02, 40], rotation: -0.14, collider: { kind: 'circle', radius: 8.4 }, modelOverride: { targetHeight: 20.0 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-64, 0.02, 24], rotation: 0.22, collider: { kind: 'circle', radius: 7.8 }, modelOverride: { targetHeight: 18.6 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-66, 0.02, 8], rotation: 0.08, collider: { kind: 'circle', radius: 8.0 }, modelOverride: { targetHeight: 19.4 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-64, 0.02, -8], rotation: -0.32, collider: { kind: 'circle', radius: 7.6 }, modelOverride: { targetHeight: 18.2 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-60, 0.02, -22], rotation: -0.22, collider: { kind: 'circle', radius: 8.2 }, modelOverride: { targetHeight: 19.8 } },
    // -- Northwest corner --
    { sourceId: 'review-scenery-mountain-rts', position: [-52, 0.02, -42], rotation: 0.18, collider: { kind: 'circle', radius: 7.8 }, modelOverride: { targetHeight: 18.8 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-44, 0.02, -52], rotation: 0.04, collider: { kind: 'circle', radius: 7.4 }, modelOverride: { targetHeight: 17.6 } },
    // -- Coastline gap: no mountains between NW and NE corners to keep beach open --
    // -- Northeast corner --
    { sourceId: 'review-scenery-mountain-rts', position: [44, 0.02, -52], rotation: 0.12, collider: { kind: 'circle', radius: 7.4 }, modelOverride: { targetHeight: 17.8 } },
    { sourceId: 'review-scenery-mountain-rts', position: [54, 0.02, -42], rotation: -0.26, collider: { kind: 'circle', radius: 7.6 }, modelOverride: { targetHeight: 18.4 } },
    // -- East wall (top to bottom) --
    { sourceId: 'review-scenery-mountain-rts', position: [63, 0.02, -22], rotation: -0.16, collider: { kind: 'circle', radius: 8.2 }, modelOverride: { targetHeight: 20.2 } },
    { sourceId: 'review-scenery-mountain-rts', position: [66, 0.02, -6], rotation: 0.28, collider: { kind: 'circle', radius: 8.0 }, modelOverride: { targetHeight: 19.6 } },
    { sourceId: 'review-scenery-mountain-rts', position: [64, 0.02, 10], rotation: 0.12, collider: { kind: 'circle', radius: 7.8 }, modelOverride: { targetHeight: 19.0 } },
    { sourceId: 'review-scenery-mountain-rts', position: [62, 0.02, 26], rotation: -0.34, collider: { kind: 'circle', radius: 8.4 }, modelOverride: { targetHeight: 20.4 } },
    { sourceId: 'review-scenery-mountain-rts', position: [58, 0.02, 42], rotation: -0.1, collider: { kind: 'circle', radius: 8.0 }, modelOverride: { targetHeight: 19.2 } },
    // -- Fill mountains (second layer, behind primary ring) --
    // NW/NE corner fills
    { sourceId: 'review-scenery-mountains-user', position: [-56, 0.02, -56], rotation: 0.08, collider: { kind: 'circle', radius: 6.4 }, modelOverride: { targetHeight: 14.0 } },
    { sourceId: 'review-scenery-mountains-user', position: [56, 0.02, -56], rotation: -0.06, collider: { kind: 'circle', radius: 6.4 }, modelOverride: { targetHeight: 14.2 } },
    // West/East wall depth fills
    { sourceId: 'review-scenery-mountains-user', position: [-70, 0.02, -4], rotation: -0.16, collider: { kind: 'circle', radius: 6.8 }, modelOverride: { targetHeight: 14.8 } },
    { sourceId: 'review-scenery-mountains-user', position: [-68, 0.02, 32], rotation: 0.24, collider: { kind: 'circle', radius: 6.6 }, modelOverride: { targetHeight: 14.4 } },
    { sourceId: 'review-scenery-mountains-user', position: [70, 0.02, -4], rotation: 0.12, collider: { kind: 'circle', radius: 6.8 }, modelOverride: { targetHeight: 15.0 } },
    { sourceId: 'review-scenery-mountains-user', position: [68, 0.02, 34], rotation: -0.08, collider: { kind: 'circle', radius: 6.6 }, modelOverride: { targetHeight: 14.6 } },
    // Distant positive-Z backdrop behind the new forest wall.
    { sourceId: 'review-scenery-mountain-group-user', position: [-54, 0.02, 74], rotation: 0.14, modelOverride: { targetHeight: 11.4 } },
    { sourceId: 'review-scenery-mountains-user', position: [0, 0.02, 78], rotation: -0.02, modelOverride: { targetHeight: 12.6 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [54, 0.02, 74], rotation: -0.14, modelOverride: { targetHeight: 11.8 } },
  ];

  mountPlacements(scene, colliders, importedDisplays, [], placements);
}

function mountBoundaryForests(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
): void {
  const placements: LivePlacement[] = [
    { sourceId: 'review-scenery-pine-trees', position: [-43, 0.02, 28], rotation: 0.08, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 4.2, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-48, 0.02, 3], rotation: -0.18, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 3.8, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-autumn-tree', position: [-43, 0.02, -18], rotation: 0.12, modelOverride: { targetHeight: 4.2, theme: CINDER_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [-16, 0.02, -46], rotation: -0.06, collider: { kind: 'circle', radius: 1.08 }, modelOverride: { targetHeight: 4.0, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [18, 0.02, -47], rotation: 0.1, collider: { kind: 'circle', radius: 1.14 }, modelOverride: { targetHeight: 3.9, theme: SUNKEN_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [42, 0.02, -18], rotation: -0.14, collider: { kind: 'circle', radius: 1.12 }, modelOverride: { targetHeight: 4.3, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [47, 0.02, 13], rotation: 0.1, collider: { kind: 'circle', radius: 1.14 }, modelOverride: { targetHeight: 4.0, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-autumn-tree', position: [39, 0.02, 40], rotation: -0.08, modelOverride: { targetHeight: 4.3, theme: CINDER_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [6, 0.02, 46], rotation: 0.18, collider: { kind: 'circle', radius: 1.12 }, modelOverride: { targetHeight: 4.4, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-26, 0.02, 45], rotation: -0.14, collider: { kind: 'circle', radius: 1.14 }, modelOverride: { targetHeight: 4.1, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-41, 0.02, 43], rotation: 0.2, modelOverride: { targetHeight: 3.9, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [45, 0.02, 45], rotation: -0.16, modelOverride: { targetHeight: 4.2, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-6, 0.02, -49], rotation: 0.1, collider: { kind: 'circle', radius: 0.96 }, modelOverride: { targetHeight: 3.2 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [26, 0.02, 49], rotation: -0.16, collider: { kind: 'circle', radius: 0.96 }, modelOverride: { targetHeight: 3.24 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-52, 0.02, -7], rotation: 0.12, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 3.9, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [-52, 0.02, 18], rotation: -0.18, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 4.1, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-38, 0.02, 50], rotation: 0.16, collider: { kind: 'circle', radius: 1.08 }, modelOverride: { targetHeight: 4.0, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [-9, 0.02, 52], rotation: 0.12, collider: { kind: 'circle', radius: 1.08 }, modelOverride: { targetHeight: 4.2, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [19, 0.02, 52], rotation: -0.08, collider: { kind: 'circle', radius: 1.08 }, modelOverride: { targetHeight: 4.0, theme: SUNKEN_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [51, 0.02, 34], rotation: -0.12, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 4.2, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [53, 0.02, -4], rotation: 0.14, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 3.9, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [47, 0.02, -31], rotation: 0.08, collider: { kind: 'circle', radius: 1.08 }, modelOverride: { targetHeight: 4.1, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [10, 0.02, -53], rotation: -0.16, collider: { kind: 'circle', radius: 1.1 }, modelOverride: { targetHeight: 4.0, theme: SUNKEN_TREE_THEME } },
    { sourceId: 'review-scenery-autumn-tree', position: [-30, 0.02, -52], rotation: 0.18, modelOverride: { targetHeight: 4.0, theme: CINDER_TREE_THEME } },
    // Dense positive-Z forest belt replacing the former mountain wall.
    { sourceId: 'review-scenery-pine-trees', position: [-58, 0.02, 55], rotation: -0.08, collider: { kind: 'circle', radius: 1.22 }, modelOverride: { targetHeight: 5.1, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-52, 0.02, 61], rotation: 0.18, collider: { kind: 'circle', radius: 1.28 }, modelOverride: { targetHeight: 4.8, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-46, 0.02, 56], rotation: -0.18, collider: { kind: 'circle', radius: 0.98 }, modelOverride: { targetHeight: 3.9, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-40, 0.02, 64], rotation: 0.08, collider: { kind: 'circle', radius: 1.24 }, modelOverride: { targetHeight: 4.7, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [-34, 0.02, 57], rotation: 0.22, collider: { kind: 'circle', radius: 1.18 }, modelOverride: { targetHeight: 5.0, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-28, 0.02, 63], rotation: -0.24, collider: { kind: 'circle', radius: 1.2 }, modelOverride: { targetHeight: 4.6, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-22, 0.02, 56], rotation: 0.12, collider: { kind: 'circle', radius: 0.94 }, modelOverride: { targetHeight: 3.7, theme: SUNKEN_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [-16, 0.02, 65], rotation: -0.14, collider: { kind: 'circle', radius: 1.16 }, modelOverride: { targetHeight: 4.9, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-10, 0.02, 58], rotation: 0.2, collider: { kind: 'circle', radius: 1.18 }, modelOverride: { targetHeight: 4.5, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-dead-trees-user', position: [-4, 0.02, 66], rotation: -0.06, collider: { kind: 'circle', radius: 1.34 }, modelOverride: { targetHeight: 4.2, theme: CINDER_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [2, 0.02, 57], rotation: 0.08, collider: { kind: 'circle', radius: 1.2 }, modelOverride: { targetHeight: 5.2, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [8, 0.02, 64], rotation: -0.18, collider: { kind: 'circle', radius: 1.22 }, modelOverride: { targetHeight: 4.8, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-birch-tree-user', position: [14, 0.02, 56], rotation: 0.16, collider: { kind: 'circle', radius: 0.98 }, modelOverride: { targetHeight: 3.8, theme: SUNKEN_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [20, 0.02, 65], rotation: -0.24, collider: { kind: 'circle', radius: 1.18 }, modelOverride: { targetHeight: 5.0, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [26, 0.02, 58], rotation: 0.1, collider: { kind: 'circle', radius: 1.24 }, modelOverride: { targetHeight: 4.6, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-dead-trees-user', position: [32, 0.02, 64], rotation: 0.26, collider: { kind: 'circle', radius: 1.3 }, modelOverride: { targetHeight: 4.0, theme: CINDER_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [38, 0.02, 56], rotation: -0.12, collider: { kind: 'circle', radius: 1.2 }, modelOverride: { targetHeight: 5.1, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [44, 0.02, 63], rotation: 0.18, collider: { kind: 'circle', radius: 1.24 }, modelOverride: { targetHeight: 4.7, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-birch-tree-user', position: [50, 0.02, 56], rotation: -0.16, collider: { kind: 'circle', radius: 0.98 }, modelOverride: { targetHeight: 3.9, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [56, 0.02, 62], rotation: 0.08, collider: { kind: 'circle', radius: 1.22 }, modelOverride: { targetHeight: 5.0, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-48, 0.02, 69], rotation: -0.1, modelOverride: { targetHeight: 4.2, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [-30, 0.02, 70], rotation: 0.14, modelOverride: { targetHeight: 4.6, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-12, 0.02, 71], rotation: -0.2, modelOverride: { targetHeight: 4.3, theme: HEART_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [10, 0.02, 70], rotation: 0.22, modelOverride: { targetHeight: 4.7, theme: CLOUD_TREE_THEME } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [30, 0.02, 71], rotation: -0.08, modelOverride: { targetHeight: 4.4, theme: MOSS_TREE_THEME } },
    { sourceId: 'review-scenery-pine-trees', position: [48, 0.02, 69], rotation: 0.16, modelOverride: { targetHeight: 4.6, theme: CLOUD_TREE_THEME } },
  ];

  mountPlacements(scene, colliders, importedDisplays, [], placements);
}

function mountGrassScatter(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
): void {
  const zones: Array<{
    center: [number, number, number];
    radiusX: number;
    radiusZ: number;
    count: number;
    seed: number;
    theme: ImportedAssetRenderSpec['theme'];
  }> = [
    { center: [0, 0.02, 0], radiusX: 14, radiusZ: 12, count: 10, seed: 1.2, theme: HEART_TREE_THEME },
    { center: [28, 0.02, -16], radiusX: 10, radiusZ: 8, count: 7, seed: 2.8, theme: SUNKEN_TREE_THEME },
    { center: [-29, 0.02, -16], radiusX: 10, radiusZ: 8, count: 7, seed: 3.6, theme: CINDER_TREE_THEME },
    { center: [-24, 0.02, 26], radiusX: 10, radiusZ: 8, count: 7, seed: 4.4, theme: MOSS_TREE_THEME },
    { center: [28, 0.02, 25], radiusX: 10, radiusZ: 8, count: 7, seed: 5.1, theme: CLOUD_TREE_THEME },
    { center: [6, 0.02, -57], radiusX: 32, radiusZ: 4.5, count: 12, seed: 6.7, theme: SUNKEN_TREE_THEME },
    { center: [0, 0.02, 58], radiusX: 56, radiusZ: 9, count: 14, seed: 7.9, theme: MOSS_TREE_THEME },
  ];

  const placements: LivePlacement[] = [];
  for (const zone of zones) {
    for (let index = 0; index < zone.count; index += 1) {
      const angle = seededUnit(zone.seed + index * 2.13) * Math.PI * 2;
      const distance = Math.sqrt(seededUnit(zone.seed + index * 3.71));
      const x = zone.center[0] + Math.cos(angle) * zone.radiusX * distance;
      const z = zone.center[2] + Math.sin(angle) * zone.radiusZ * distance;
      const sourceId =
        index % 3 === 0
          ? 'review-scenery-grass-quaternius-alt'
          : 'review-scenery-grass-rts';
      placements.push({
        sourceId,
        position: [x, zone.center[1], z],
        rotation: seededUnit(zone.seed + index * 5.19) * Math.PI * 2,
        modelOverride: {
          theme: zone.theme,
          targetHeight: 0.44 + seededUnit(zone.seed + index * 6.41) * 0.34,
        },
      });
    }
  }

  mountPlacements(scene, [], importedDisplays, [], placements);
}

function mountAmbientCamps(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [-11.8, 0.02, 13.8],
      rotation: -0.18,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'heart_grove',
      effect: 'bonfire',
      effectThreshold: 0,
      modelOverride: { theme: HEART_CAMP_THEME, targetHeight: 0.54 },
    },
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [21.4, 0.02, -22.2],
      rotation: 0.2,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'sunken_garden',
      effect: 'bonfire',
      effectThreshold: 0,
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 0.5 },
    },
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [-39.6, 0.02, -10.6],
      rotation: -0.1,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'cinder_meadow',
      effect: 'bonfire',
      effectThreshold: 0,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.56 },
    },
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [-32.8, 0.02, 31.8],
      rotation: 0.26,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'mosslight_hollow',
      effect: 'bonfire',
      effectThreshold: 0,
      modelOverride: { theme: MOSS_STRUCTURE_THEME, targetHeight: 0.52 },
    },
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [38.8, 0.02, 18.2],
      rotation: -0.22,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'cloudmill_ridge',
      effect: 'bonfire',
      effectThreshold: 0,
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 0.5 },
    },
    ...createLogRing([-11.8, 0.02, 13.8], HEART_CAMP_THEME, 0.82, 0.1),
    ...createLogRing([21.4, 0.02, -22.2], SUNKEN_STRUCTURE_THEME, 0.78, -0.2),
    ...createLogRing([-39.6, 0.02, -10.6], CINDER_TREE_THEME, 0.84, 0.24),
    ...createLogRing([-32.8, 0.02, 31.8], MOSS_STRUCTURE_THEME, 0.8, -0.32),
    ...createLogRing([38.8, 0.02, 18.2], CLOUDMILL_STRUCTURE_THEME, 0.78, 0.18),
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
}

function createLogRing(
  center: [number, number, number],
  theme: ImportedAssetRenderSpec['theme'],
  targetHeight: number,
  phase: number,
): LivePlacement[] {
  return [0, 1, 2, 3].map((index) => {
    const angle = phase + index * (Math.PI * 0.5);
    return {
      sourceId: 'review-scenery-wood-log-user',
      position: [
        center[0] + Math.cos(angle) * 1.32,
        center[1],
        center[2] + Math.sin(angle) * 1.06,
      ],
      rotation: angle + Math.PI * 0.5,
      modelOverride: {
        theme,
        targetHeight,
      },
    };
  });
}

function mountMainRoutes(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
): void {
  const routes: RouteDecoratorSpec[] = [
    { assetId: 'review-scenery-cobblestone-path', points: REGION_LAYOUTS.sunken_garden.travelRoute, themeKey: 'sunken' },
    { assetId: 'review-scenery-cobblestone-path', points: REGION_LAYOUTS.cinder_meadow.travelRoute, themeKey: 'cinder' },
    { assetId: 'review-scenery-cobblestone-path', points: REGION_LAYOUTS.mosslight_hollow.travelRoute, themeKey: 'moss' },
    { assetId: 'review-scenery-cobblestone-path', points: REGION_LAYOUTS.cloudmill_ridge.travelRoute, themeKey: 'cloud' },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [-17.1, 4.9],
        [-13.8, 4.3],
        [-10.2, 3.8],
        [-6.4, 3.1],
        [-2.8, 2.4],
      ] as Array<[number, number]>,
      themeKey: 'heart',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [-1.1, 3.7],
        [-1.7, 4.8],
        [-2.2, 5.7],
      ] as Array<[number, number]>,
      themeKey: 'heart',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [1.2, 3.7],
        [2.6, 4.2],
        [4.2, 4.7],
      ] as Array<[number, number]>,
      themeKey: 'heart',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [0, 4.8],
        [0, 6.3],
        [0, 8],
      ] as Array<[number, number]>,
      themeKey: 'heart',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [25.6, -17.2],
        [28.4, -16],
        [31.1, -14.2],
        [33.2, -12.4],
      ] as Array<[number, number]>,
      themeKey: 'sunken',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [16.8, -13.6],
        [19.8, -14.3],
        [22.6, -14.4],
        [25.6, -15.1],
        [28.8, -16],
      ] as Array<[number, number]>,
      themeKey: 'sunken',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [28.7, -16.1],
        [27.2, -15.2],
        [25.8, -13.8],
        [24.8, -12.6],
        [23.8, -11.9],
      ] as Array<[number, number]>,
      themeKey: 'sunken',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [16.8, -13.5],
        [18.4, -14.9],
        [20.8, -15.8],
        [23.2, -15.2],
        [23.8, -11.9],
      ] as Array<[number, number]>,
      themeKey: 'sunken',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: REGION_LAYOUTS.cinder_meadow.landmarks.foxPath,
      themeKey: 'cinder',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [-24.8, 24.2],
        [-22.9, 26.1],
        [-21.2, 28.5],
      ] as Array<[number, number]>,
      themeKey: 'moss',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [-22.4, 18.4],
        [-20.2, 18.8],
        [-17.8, 18.9],
        [-15.6, 17.8],
        [-16.5, 20.8],
        [-18.2, 24.2],
      ] as Array<[number, number]>,
      themeKey: 'moss',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [-21.2, 18.4],
        [-20.1, 20.2],
        [-19.4, 22],
        [-18.2, 24.2],
      ] as Array<[number, number]>,
      themeKey: 'moss',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [17.6, 19.2],
        [19.1, 17.5],
        [20.8, 16.2],
        [22.5, 17.4],
        [24.6, 18.8],
      ] as Array<[number, number]>,
      themeKey: 'cloud',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [24.6, 18.8],
        [23, 18],
        [21.6, 17.1],
        [20.8, 16.2],
      ] as Array<[number, number]>,
      themeKey: 'cloud',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [20.8, 16.2],
        [20, 17.2],
        [19, 18.5],
        [18, 20.2],
      ] as Array<[number, number]>,
      themeKey: 'cloud',
    },
    {
      assetId: 'review-scenery-cobblestone-path',
      points: [
        [20.8, 16.2],
        [22.4, 16.4],
        [24.1, 16.8],
        [25.6, 17],
      ] as Array<[number, number]>,
      themeKey: 'cloud',
    },
  ];

  mountPathTrail(scene, importedDisplays, routes);
}

function mountHeartGroveImports(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-house',
      position: [-12.8, 0.02, -3.8],
      rotation: 0.1,
      collider: { kind: 'circle', radius: 1.18 },
      regionId: 'heart_grove',
      effect: 'smoke',
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-village-market-rts',
      position: [12.4, 0.02, -1.8],
      rotation: -0.18,
      collider: { kind: 'box', halfX: 1.82, halfZ: 1.14, rotation: -0.18 },
      regionId: 'heart_grove',
      effect: 'smoke',
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-storage-shed-rts',
      position: [-10.2, 0.02, 8.8],
      rotation: 0.22,
      collider: { kind: 'circle', radius: 1.08 },
      regionId: 'heart_grove',
      effect: 'smoke',
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-wheelbarrow',
      position: [10.6, 0.02, -3.4],
      rotation: -0.42,
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-hut-rts',
      position: [16.3, 0.02, 2.1],
      rotation: -0.22,
      collider: { kind: 'circle', radius: 0.98 },
      regionId: 'heart_grove',
      effect: 'smoke',
      modelOverride: { theme: HEART_STRUCTURE_THEME, targetHeight: 2.12 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-8.6, 0.008, -2.3],
      rotation: 0.14,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-5.4, 0.008, -1.0],
      rotation: 0.18,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [0.1, 0.008, -6.4],
      rotation: 0.02,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.15 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [8.5, 0.008, -0.6],
      rotation: -0.08,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [10.7, 0.008, 1.2],
      rotation: 0.32,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [-10.9, -0.02, -2.5],
      rotation: 0.16,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [10.2, -0.02, -0.9],
      rotation: -0.08,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [0, -0.02, 8.1],
      rotation: 0,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-fountain-isa',
      position: [0.2, 0.02, -9.3],
      rotation: 0.04,
      collider: { kind: 'circle', radius: 0.92 },
      regionId: 'heart_grove',
      effect: 'bubbles',
      modelOverride: { theme: HEART_STRUCTURE_THEME, targetHeight: 1.34 },
    },
    {
      sourceId: 'review-scenery-oak-tree',
      position: [0, 0.02, 0.2],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 1.6 },
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 5.18 },
    },
    {
      sourceId: 'review-scenery-arch-user',
      position: [0, 0.02, 6.7],
      rotation: 0,
      modelOverride: { theme: HEART_STRUCTURE_THEME, targetHeight: 3.02 },
    },
    {
      sourceId: 'review-scenery-arch-user',
      position: [0, 0.02, 9.4],
      rotation: 0,
      modelOverride: { theme: HEART_STRUCTURE_THEME, targetHeight: 2.92 },
    },
    {
      sourceId: 'review-scenery-well-user',
      position: [13.3, 0.02, 9.8],
      rotation: -0.2,
      collider: { kind: 'circle', radius: 0.92 },
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [14.6, 0.02, 4.8],
      rotation: 0.08,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'heart_grove',
      effect: 'bonfire',
      effectThreshold: 0,
      modelOverride: { theme: HEART_CAMP_THEME, targetHeight: 0.54 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-4.6, 0.02, -8.9],
      rotation: 0.08,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.72 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [4.9, 0.02, -8.7],
      rotation: -0.1,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.74 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-12.1, 0.02, 4.9],
      rotation: 0.22,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.68 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [12.5, 0.02, 6.8],
      rotation: -0.22,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.7 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [3.8, 0.02, 10.3],
      rotation: 0.1,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-cart-user',
      position: [11.0, 0.02, -4.8],
      rotation: -0.28,
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [-18.8, 0.02, 7.6],
      rotation: 0.16,
      collider: { kind: 'circle', radius: 0.98 },
      modelOverride: { targetHeight: 3.16, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [-18.4, 0.02, 2.9],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 0.96 },
      modelOverride: { targetHeight: 3.06, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-flag-user',
      position: [-7.8, 0.02, 4.8],
      rotation: 0.08,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 1.82 },
    },
    {
      sourceId: 'review-scenery-flag-user',
      position: [7.8, 0.02, 6.9],
      rotation: -0.12,
      modelOverride: { theme: HEART_PATH_THEME, targetHeight: 1.82 },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-14.4, 0.02, -8.5],
      rotation: 0.08,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.6, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [14.3, 0.02, -9.8],
      rotation: -0.14,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.5, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-15.0, 0.02, 9.0],
      rotation: 0.16,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.7, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [15.2, 0.02, 9.5],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.6, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [-11.2, 0.02, -8.2],
      rotation: -0.18,
      modelOverride: { theme: HEART_ROCK_THEME },
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [11.8, 0.02, -8.0],
      rotation: 0.1,
      modelOverride: { theme: HEART_ROCK_THEME, targetHeight: 1.14 },
    },
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [-8.1, 0.02, 12.4],
      rotation: 0.16,
      modelOverride: { theme: HEART_ROCK_THEME },
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [12.2, 0.02, 11.6],
      rotation: -0.16,
      modelOverride: { theme: HEART_ROCK_THEME, targetHeight: 1.1 },
    },
    {
      sourceId: 'review-scenery-rock-user',
      position: [-14.2, 0.02, 6.2],
      rotation: 0.12,
      modelOverride: { theme: HEART_ROCK_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-rock-user',
      position: [13.6, 0.02, 6.4],
      rotation: -0.18,
      modelOverride: { theme: HEART_ROCK_THEME, targetHeight: 0.9 },
    },
    {
      sourceId: 'review-scenery-rock-user',
      position: [-10.8, 0.02, 10.1],
      rotation: 0.22,
      modelOverride: { theme: HEART_ROCK_THEME, targetHeight: 0.88 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-15.2, 0.02, 3.8],
      rotation: -0.16,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [0.7, 0.02, 9.2],
      rotation: 0.08,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.64 },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-17.6, 0.02, -1.3],
      rotation: 0.04,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.4, theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [18.3, 0.02, 1.2],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 1.04 },
      modelOverride: { targetHeight: 3.3, theme: HEART_TREE_THEME },
    },
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
}

function mountSunkenGardenImports(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-fountain-isa',
      position: [28.4, 0.02, -16],
      rotation: 0.08,
      collider: { kind: 'circle', radius: 0.92 },
      regionId: 'sunken_garden',
      effect: 'bubbles',
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 1.4 },
    },
    {
      sourceId: 'review-scenery-small-farm-rts',
      position: [33.2, 0.02, -11.8],
      rotation: -0.22,
      collider: { kind: 'circle', radius: 1.16 },
      regionId: 'sunken_garden',
      effect: 'smoke',
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-hut-rts',
      position: [22.1, 0.02, -19.4],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 0.98 },
      regionId: 'sunken_garden',
      effect: 'smoke',
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-wheelbarrow',
      position: [31.6, 0.02, -12.8],
      rotation: 0.22,
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-storage-shed-rts',
      position: [34.6, 0.02, -16.3],
      rotation: 0.08,
      collider: { kind: 'circle', radius: 1.04 },
      regionId: 'sunken_garden',
      effect: 'smoke',
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 2.18 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [14.4, 0.008, -11.3],
      rotation: -0.58,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [18.3, 0.008, -13.4],
      rotation: -0.38,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [26.1, 0.008, -13.8],
      rotation: 0.12,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [30.2, 0.008, -14.6],
      rotation: -0.08,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [27.8, 0.008, -18.2],
      rotation: 0.86,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [19.0, -0.02, -15.0],
      rotation: -0.18,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [22.9, -0.02, -14.8],
      rotation: 0.06,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [29.2, -0.02, -15.5],
      rotation: -0.12,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-well-user',
      position: [24.3, 0.02, -11.7],
      rotation: -0.16,
      collider: { kind: 'circle', radius: 0.92 },
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-small-bridge-user',
      position: [11.6, 0.02, -10.8],
      rotation: -0.58,
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 1.08 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [35.7, 0.02, -13.2],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.0 },
      modelOverride: { targetHeight: 3.16, theme: SUNKEN_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-flag-user',
      position: [26.9, 0.02, -13.0],
      rotation: 0.06,
      modelOverride: { theme: SUNKEN_PATH_THEME, targetHeight: 1.84 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [35.1, 0.02, -11.4],
      rotation: -0.22,
      collider: { kind: 'box', halfX: 1.18, halfZ: 0.16, rotation: -0.22 },
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [35.6, 0.02, -13.1],
      rotation: -1.28,
      collider: { kind: 'box', halfX: 1.08, halfZ: 0.16, rotation: -1.28 },
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [20.8, 0.02, -13.9],
      rotation: 0.1,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.3, theme: SUNKEN_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [34.0, 0.02, -17.9],
      rotation: -0.16,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.5, theme: SUNKEN_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [25.4, 0.02, -19.3],
      rotation: -0.2,
      modelOverride: { theme: SUNKEN_ROCK_THEME },
    },
    {
      sourceId: 'review-scenery-rock-rts',
      position: [31.2, 0.02, -12.4],
      rotation: 0.14,
      modelOverride: { theme: SUNKEN_ROCK_THEME, targetHeight: 1.32 },
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [33.8, 0.02, -19.1],
      rotation: 0.12,
      modelOverride: { theme: SUNKEN_ROCK_THEME, targetHeight: 1.18 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [27.0, 0.02, -13.4],
      rotation: -0.08,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.72 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [30.7, 0.02, -17.7],
      rotation: 0.2,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.74 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [23.1, 0.02, -16.9],
      rotation: -0.18,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.68 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [34.4, 0.02, -13.1],
      rotation: 0.14,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.7 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [21.7, 0.02, -18.3],
      rotation: -0.08,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.68 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [31.8, 0.02, -10.9],
      rotation: 0.18,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-rock-user',
      position: [19.8, 0.02, -16.8],
      rotation: 0.12,
      modelOverride: { theme: SUNKEN_ROCK_THEME, targetHeight: 0.86 },
    },
    {
      sourceId: 'review-scenery-rock-user',
      position: [34.9, 0.02, -16.0],
      rotation: -0.2,
      modelOverride: { theme: SUNKEN_ROCK_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-rock-user',
      position: [28.5, 0.02, -20.3],
      rotation: 0.18,
      modelOverride: { theme: SUNKEN_ROCK_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [35.7, 0.02, -9.8],
      rotation: 0.12,
      collider: { kind: 'circle', radius: 1.04 },
      modelOverride: { targetHeight: 3.3, theme: SUNKEN_TREE_THEME },
    },
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
}

function mountCinderMeadowImports(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
  healingSwaps: HealingSwapBinding[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [-35.0, 0.02, -19.2],
      rotation: -0.18,
      modelOverride: { theme: CINDER_ROCK_THEME },
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [-30.7, 0.02, -20.1],
      rotation: 0.16,
      modelOverride: { theme: CINDER_ROCK_THEME, targetHeight: 1.14 },
    },
    {
      sourceId: 'review-scenery-rock-rts',
      position: [-24.6, 0.02, -15.3],
      rotation: -0.08,
      modelOverride: { theme: CINDER_ROCK_THEME, targetHeight: 1.3 },
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [-27.2, 0.02, -12.7],
      rotation: -0.1,
      modelOverride: { theme: CINDER_ROCK_THEME, targetHeight: 1.08 },
    },
    {
      sourceId: 'review-scenery-wheelbarrow',
      position: [-32.6, 0.02, -14.2],
      rotation: -0.36,
      modelOverride: { theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-33.8, 0.008, -16.0],
      rotation: -0.18,
      modelOverride: { theme: CINDER_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-30.8, 0.008, -16.9],
      rotation: -0.1,
      modelOverride: { theme: CINDER_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-27.7, 0.008, -18.4],
      rotation: 0.12,
      modelOverride: { theme: CINDER_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [-31.6, -0.02, -16.6],
      rotation: -0.14,
      modelOverride: { theme: CINDER_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [-27.5, -0.02, -18.1],
      rotation: 0.12,
      modelOverride: { theme: CINDER_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-bonfire-user',
      position: [-22.8, 0.02, -18.4],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'cinder_meadow',
      effect: 'bonfire',
      effectThreshold: 0.34,
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.56 },
    },
    {
      sourceId: 'review-scenery-cart-user',
      position: [-24.4, 0.02, -19.2],
      rotation: 0.24,
      modelOverride: { theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [-21.2, 0.02, -20.8],
      rotation: 0.06,
      collider: { kind: 'box', halfX: 1.18, halfZ: 0.16, rotation: 0.06 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.96 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [-18.9, 0.02, -21.0],
      rotation: -0.02,
      collider: { kind: 'box', halfX: 1.18, halfZ: 0.16, rotation: -0.02 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.96 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [-30.4, 0.02, -18.6],
      rotation: 0.16,
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [-22.0, 0.02, -16.2],
      rotation: -0.28,
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.8 },
    },
    {
      sourceId: 'review-scenery-wooden-wall-user',
      position: [-33.3, 0.02, -14.4],
      rotation: 0.08,
      collider: { kind: 'box', halfX: 0.96, halfZ: 0.24, rotation: 0.08 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 1.22 },
    },
    {
      sourceId: 'review-scenery-wooden-wall-user',
      position: [-29.2, 0.02, -13.7],
      rotation: -0.06,
      collider: { kind: 'box', halfX: 0.96, halfZ: 0.24, rotation: -0.06 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 1.16 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [-34.7, 0.02, -15.2],
      rotation: 0.16,
      collider: { kind: 'box', halfX: 1.1, halfZ: 0.16, rotation: 0.16 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.94 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [-35.0, 0.02, -13.4],
      rotation: 1.26,
      collider: { kind: 'box', halfX: 1.0, halfZ: 0.16, rotation: 1.26 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.94 },
    },
    {
      sourceId: 'review-scenery-wooden-wall-user',
      position: [-23.0, 0.02, -20.5],
      rotation: 0.28,
      collider: { kind: 'box', halfX: 0.96, halfZ: 0.24, rotation: 0.28 },
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 1.18 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-24.7, 0.02, -20.8],
      rotation: 0.08,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.62 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-23.7, 0.02, -18.8],
      rotation: -0.12,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.64 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-30.4, 0.02, -11.9],
      rotation: 0.22,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.66 },
    },
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
  mountHealingTreePair(
    scene,
    colliders,
    importedDisplays,
    healingSwaps,
    'cinder_meadow',
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-35.4, 0.02, -12.8],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 1.16 },
      modelOverride: { targetHeight: 4.2, theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-35.1, 0.02, -12.5],
      rotation: 0.18,
      modelOverride: { targetHeight: 3.8, theme: CINDER_TREE_THEME },
    },
    0.34,
  );
  mountHealingTreePair(
    scene,
    colliders,
    importedDisplays,
    healingSwaps,
    'cinder_meadow',
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-24.1, 0.02, -21.2],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.18 },
      modelOverride: { targetHeight: 4.4, theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-23.8, 0.02, -20.9],
      rotation: -0.12,
      modelOverride: { targetHeight: 4.1, theme: CINDER_TREE_THEME },
    },
    0.52,
  );
  mountHealingTreePair(
    scene,
    colliders,
    importedDisplays,
    healingSwaps,
    'cinder_meadow',
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-33.8, 0.02, -10.8],
      rotation: 0.08,
      collider: { kind: 'circle', radius: 1.1 },
      modelOverride: { targetHeight: 4.0, theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-33.5, 0.02, -10.5],
      rotation: 0.08,
      modelOverride: { targetHeight: 3.7, theme: CINDER_TREE_THEME },
    },
    0.44,
  );
  mountHealingTreePair(
    scene,
    colliders,
    importedDisplays,
    healingSwaps,
    'cinder_meadow',
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-20.8, 0.02, -18.6],
      rotation: -0.18,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.9, theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-20.5, 0.02, -18.3],
      rotation: -0.18,
      modelOverride: { targetHeight: 3.6, theme: CINDER_TREE_THEME },
    },
    0.6,
  );
}

function mountMosslightHollowImports(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-27.6, 0.02, 22.8],
      rotation: 0.12,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.5, theme: MOSS_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-pine-trees',
      position: [-20.6, 0.02, 29.8],
      rotation: -0.14,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.8, theme: MOSS_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-19.4, 0.02, 23.5],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 1.04 },
      modelOverride: { targetHeight: 3.3, theme: MOSS_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [-23.1, 0.02, 25.2],
      rotation: -0.18,
      modelOverride: { theme: MOSS_ROCK_THEME },
    },
    {
      sourceId: 'review-scenery-rock-rts',
      position: [-20.8, 0.02, 29.8],
      rotation: 0.12,
      modelOverride: { theme: MOSS_ROCK_THEME, targetHeight: 1.22 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-25.8, 0.008, 27.9],
      rotation: 0.08,
      modelOverride: { theme: MOSS_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-23.3, 0.008, 27.7],
      rotation: 0.06,
      modelOverride: { theme: MOSS_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-21.1, 0.008, 26.4],
      rotation: -0.22,
      modelOverride: { theme: MOSS_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [-18.8, 0.008, 23.8],
      rotation: -0.46,
      modelOverride: { theme: MOSS_PATH_THEME, targetHeight: 0.13 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [-24.6, -0.02, 27.9],
      rotation: 0.08,
      modelOverride: { theme: MOSS_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [-19.9, -0.02, 25.1],
      rotation: -0.46,
      modelOverride: { theme: MOSS_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-arch-user',
      position: [-24.2, 0.02, 29.0],
      rotation: 0.08,
      modelOverride: { theme: MOSS_STRUCTURE_THEME, targetHeight: 2.94 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [-29.1, 0.02, 30.8],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.0 },
      modelOverride: { targetHeight: 3.18, theme: MOSS_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-29.2, 0.02, 24.9],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.4, theme: MOSS_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-pine-trees',
      position: [-16.7, 0.02, 30.3],
      rotation: -0.22,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.7, theme: MOSS_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-27.3, 0.02, 28.7],
      rotation: 0.14,
      modelOverride: { theme: MOSS_MUSHROOM_THEME, targetHeight: 0.58 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-23.4, 0.02, 24.5],
      rotation: -0.18,
      modelOverride: { theme: MOSS_MUSHROOM_ALT_THEME, targetHeight: 0.62 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-19.4, 0.02, 27.8],
      rotation: 0.18,
      modelOverride: { theme: MOSS_MUSHROOM_THEME, targetHeight: 0.56 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-26.1, 0.02, 26.0],
      rotation: -0.12,
      modelOverride: { theme: MOSS_MUSHROOM_ALT_THEME, targetHeight: 0.54 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-21.8, 0.02, 30.1],
      rotation: 0.22,
      modelOverride: { theme: MOSS_MUSHROOM_THEME, targetHeight: 0.52 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-18.2, 0.02, 25.2],
      rotation: -0.18,
      modelOverride: { theme: MOSS_MUSHROOM_ALT_THEME, targetHeight: 0.5 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-28.0, 0.02, 24.1],
      rotation: 0.1,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-21.4, 0.02, 22.2],
      rotation: -0.16,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.68 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-18.8, 0.02, 29.1],
      rotation: 0.18,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.64 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [-24.7, 0.02, 21.6],
      rotation: 0.18,
      modelOverride: { theme: MOSS_STRUCTURE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [-17.4, 0.02, 24.2],
      rotation: -0.28,
      modelOverride: { theme: MOSS_STRUCTURE_THEME, targetHeight: 0.8 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [-27.8, 0.02, 22.8],
      rotation: 0.26,
      modelOverride: { theme: MOSS_STRUCTURE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [-20.9, 0.02, 31.0],
      rotation: -0.14,
      modelOverride: { theme: MOSS_STRUCTURE_THEME, targetHeight: 0.78 },
    },
  ];

  mountPlacements(scene, colliders, importedDisplays, [], placements);
}

function mountCloudmillImports(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-watch-tower-rts',
      position: [28.8, 0.02, 23.2],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 1.18 },
      regionId: 'cloudmill_ridge',
      effect: 'sparkles',
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 3.6 },
    },
    {
      sourceId: 'review-scenery-hut-rts',
      position: [26.4, 0.02, 27.2],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 0.98 },
      regionId: 'cloudmill_ridge',
      effect: 'smoke',
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-storage-shed-rts',
      position: [31.6, 0.02, 21.7],
      rotation: -0.14,
      collider: { kind: 'circle', radius: 1.08 },
      regionId: 'cloudmill_ridge',
      effect: 'smoke',
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-cart-user',
      position: [25.0, 0.02, 25.6],
      rotation: 0.26,
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [27.0, 0.008, 24.8],
      rotation: -0.22,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [29.4, 0.008, 22.4],
      rotation: -0.28,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [26.2, 0.008, 20.6],
      rotation: 0.12,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-path-straight-user',
      position: [24.1, 0.008, 18.4],
      rotation: -0.18,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.14 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [28.2, -0.02, 23.8],
      rotation: -0.26,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [25.2, -0.02, 19.8],
      rotation: -0.18,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-cobblestone-path-long',
      position: [29.8, -0.02, 18.6],
      rotation: -0.06,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 0.12 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [27.9, 0.02, 19.5],
      rotation: -0.03,
      collider: { kind: 'box', halfX: 1.18, halfZ: 0.16, rotation: -0.03 },
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 0.96 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [30.1, 0.02, 19.3],
      rotation: -0.04,
      collider: { kind: 'box', halfX: 1.18, halfZ: 0.16, rotation: -0.04 },
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 0.96 },
    },
    {
      sourceId: 'review-scenery-fence-user',
      position: [32.3, 0.02, 19.1],
      rotation: -0.05,
      collider: { kind: 'box', halfX: 1.18, halfZ: 0.16, rotation: -0.05 },
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 0.96 },
    },
    {
      sourceId: 'review-scenery-flag-user',
      position: [34.0, 0.02, 23.8],
      rotation: -0.08,
      modelOverride: { theme: CLOUD_PATH_THEME, targetHeight: 1.96 },
    },
    {
      sourceId: 'review-scenery-watch-tower-rts',
      position: [34.2, 0.02, 26.8],
      rotation: -0.24,
      collider: { kind: 'circle', radius: 1.04 },
      regionId: 'cloudmill_ridge',
      effect: 'sparkles',
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 3.24 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [22.4, 0.02, 31.0],
      rotation: 0.16,
      collider: { kind: 'circle', radius: 0.98 },
      modelOverride: { targetHeight: 3.18, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-pine-trees',
      position: [23.4, 0.02, 22.0],
      rotation: 0.08,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.9, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-pine-trees',
      position: [33.6, 0.02, 21.8],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 4.0, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [24.5, 0.02, 29.4],
      rotation: 0.2,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.5, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [32.8, 0.02, 29.1],
      rotation: -0.16,
      collider: { kind: 'circle', radius: 1.08 },
      modelOverride: { targetHeight: 3.4, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [20.8, 0.02, 31.6],
      rotation: 0.14,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.3, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [35.2, 0.02, 25.4],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 1.06 },
      modelOverride: { targetHeight: 3.2, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-rock-rts',
      position: [24.9, 0.02, 22.9],
      rotation: 0.14,
      modelOverride: { theme: CLOUD_ROCK_THEME, targetHeight: 1.28 },
    },
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [31.1, 0.02, 23.8],
      rotation: -0.18,
      modelOverride: { theme: CLOUD_ROCK_THEME },
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [29.2, 0.02, 28.6],
      rotation: 0.08,
      modelOverride: { theme: CLOUD_ROCK_THEME, targetHeight: 1.04 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [24.3, 0.02, 27.5],
      rotation: -0.06,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.68 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [33.6, 0.02, 24.8],
      rotation: 0.14,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [29.1, 0.02, 29.4],
      rotation: -0.18,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.64 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [27.4, 0.02, 22.1],
      rotation: 0.16,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.68 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [31.4, 0.02, 29.8],
      rotation: -0.08,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [26.8, 0.02, 28.8],
      rotation: 0.22,
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-wood-log-user',
      position: [32.7, 0.02, 20.5],
      rotation: -0.26,
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 0.8 },
    },
    {
      sourceId: 'review-scenery-cart-user',
      position: [34.0, 0.02, 22.2],
      rotation: -0.34,
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 1.08 },
    },
    {
      sourceId: 'review-animal-hummingbird',
      position: [32.1, 0.02, 25.6],
      rotation: 0.2,
    },
    {
      sourceId: 'review-animal-hummingbird-rose',
      position: [33.0, 0.02, 26.4],
      rotation: 0.3,
    },
    {
      sourceId: 'review-animal-hummingbird-gold',
      position: [31.8, 0.02, 24.7],
      rotation: -0.12,
    },
    {
      sourceId: 'review-animal-crow',
      position: [34.2, 3.28, 26.8],
      rotation: -0.18,
    },
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
}

function mountSouthCoastline(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
): void {
  const coastline = new Group();
  coastline.position.set(6, 0, -64.5);

  const beach = createShorePatch(
    [
      [-32, -7.2],
      [-25, -9.1],
      [-17, -7.7],
      [-8, -10.2],
      [1, -8.8],
      [10, -10.6],
      [20, -8.9],
      [30, -9.8],
      [33, 10.4],
      [21, 12.8],
      [9, 11.6],
      [-3, 13.2],
      [-16, 11.4],
      [-28, 12.5],
      [-34, 9.2],
    ],
    new MeshStandardMaterial({
      color: '#d4c19a',
      roughness: 0.94,
      metalness: 0.02,
      side: DoubleSide,
    }),
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.015, 4.8);
  beach.receiveShadow = true;
  coastline.add(beach);

  const wetSand = createShorePatch(
    [
      [-31, -4.4],
      [-24, -5.5],
      [-15, -4.2],
      [-7, -6.2],
      [2, -4.8],
      [12, -6.4],
      [21, -4.9],
      [30, -5.7],
      [31, 2.2],
      [21, 3.5],
      [11, 2.6],
      [1, 4.1],
      [-10, 2.8],
      [-21, 3.8],
      [-31, 2.4],
    ],
    new MeshStandardMaterial({
      color: '#bca888',
      roughness: 0.98,
      metalness: 0.01,
      side: DoubleSide,
    }),
  );
  wetSand.rotation.x = -Math.PI / 2;
  wetSand.position.set(0, 0.012, -1.8);
  wetSand.receiveShadow = true;
  coastline.add(wetSand);

  const sea = new Mesh(
    new PlaneGeometry(92, 34),
    new MeshStandardMaterial({
      color: '#7cb7d6',
      emissive: new Color('#4f88af'),
      emissiveIntensity: 0.18,
      roughness: 0.32,
      metalness: 0.04,
      transparent: true,
      opacity: 0.92,
      side: DoubleSide,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.18, -13.8);
  coastline.add(sea);

  const foamStrips: Mesh[] = [];
  for (const [x, z, width, depth, rotation] of [
    [-23.8, -5.6, 7.6, 0.78, -0.1],
    [-15.2, -6.8, 8.8, 0.92, 0.08],
    [-5.2, -5.9, 7.4, 0.72, -0.04],
    [4.8, -7.1, 9.6, 0.86, 0.1],
    [15.4, -6.0, 8.4, 0.76, -0.12],
    [24.2, -6.8, 7.2, 0.82, 0.06],
    [-29.2, -4.4, 5.2, 0.62, 0.16],
    [30.4, -4.8, 5.4, 0.66, -0.14],
  ] as const) {
    const foam = createFoamRibbon(
      width,
      depth,
      new MeshStandardMaterial({
        color: '#eef9ff',
        emissive: new Color('#cdeaff'),
        emissiveIntensity: 0.12,
        roughness: 0.5,
        transparent: true,
        opacity: 0.64,
        side: DoubleSide,
      }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.rotation.z = rotation;
    foam.position.set(x, 0.028, z);
    coastline.add(foam);
    foamStrips.push(foam);
  }

  const backwashStrips: Mesh[] = [];
  for (const [x, z, width, depth, rotation] of [
    [-19.5, -8.5, 7.8, 0.56, 0.08],
    [-8.1, -9.4, 9.6, 0.6, -0.06],
    [3.9, -8.7, 8.4, 0.54, 0.1],
    [16.8, -9.5, 8.8, 0.58, -0.08],
    [27.2, -8.5, 5.8, 0.48, 0.12],
  ] as const) {
    const wash = createFoamRibbon(
      width,
      depth,
      new MeshStandardMaterial({
        color: '#dbeef5',
        emissive: new Color('#cde7f3'),
        emissiveIntensity: 0.08,
        roughness: 0.64,
        transparent: true,
        opacity: 0.32,
        side: DoubleSide,
      }),
    );
    wash.rotation.x = -Math.PI / 2;
    wash.rotation.z = rotation;
    wash.position.set(x, 0.02, z);
    coastline.add(wash);
    backwashStrips.push(wash);
  }

  scene.add(coastline);

  mountPlacements(scene, colliders, importedDisplays, [], [
    // West gulf edge rocks (cinder palette)
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [-20.6, 0.02, -58.6],
      rotation: -0.22,
      collider: { kind: 'circle', radius: 1.6 },
      modelOverride: { theme: CINDER_ROCK_THEME, targetHeight: 3.2 },
    },
    {
      sourceId: 'review-scenery-rock-rts',
      position: [-6.2, 0.02, -58.4],
      rotation: 0.34,
      collider: { kind: 'circle', radius: 1.2 },
      modelOverride: { theme: CINDER_ROCK_THEME, targetHeight: 2.6 },
    },
    // Beach flags
    {
      sourceId: 'review-scenery-flag-user',
      position: [-8.4, 0.02, -60.2],
      rotation: 0.14,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 2.2 },
    },
    {
      sourceId: 'review-scenery-flag-user',
      position: [12.6, 0.02, -60.8],
      rotation: -0.22,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 2.4 },
    },
    // East gulf edge rocks (cloud palette)
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [22.4, 0.02, -58.8],
      rotation: -0.28,
      collider: { kind: 'circle', radius: 1.6 },
      modelOverride: { theme: CLOUD_ROCK_THEME, targetHeight: 3.0 },
    },
    // Trees framing the west gulf (cinder palette)
    {
      sourceId: 'review-scenery-pine-trees',
      position: [-23.2, 0.02, -55.4],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 1.2 },
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 4.6 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [-18.6, 0.02, -56.2],
      rotation: 0.14,
      collider: { kind: 'circle', radius: 1.0 },
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 3.6 },
    },
    // Trees framing the east gulf (cloud palette)
    {
      sourceId: 'review-scenery-pine-trees',
      position: [25.4, 0.02, -55.2],
      rotation: -0.22,
      collider: { kind: 'circle', radius: 1.2 },
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 4.6 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [20.2, 0.02, -56.4],
      rotation: -0.16,
      collider: { kind: 'circle', radius: 1.0 },
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 3.4 },
    },
  ]);

  ambientUpdaters.push((_delta, elapsed) => {
    sea.position.y = -0.18 + Math.sin(elapsed * 0.92) * 0.05;
    sea.rotation.z = Math.sin(elapsed * 0.08) * 0.01;
    sea.rotation.x = -Math.PI / 2 + Math.cos(elapsed * 0.1) * 0.004;
    const seaMaterial = sea.material as MeshStandardMaterial;
    seaMaterial.emissiveIntensity = 0.16 + Math.sin(elapsed * 0.42) * 0.04;
    foamStrips.forEach((foam, index) => {
      const material = foam.material as MeshStandardMaterial;
      foam.position.z = -6.35 + Math.sin(elapsed * 1.05 + index * 0.7) * 0.18;
      material.opacity = 0.54 + Math.sin(elapsed * 1.4 + index * 0.5) * 0.08;
    });
    backwashStrips.forEach((wash, index) => {
      const material = wash.material as MeshStandardMaterial;
      wash.position.z += Math.sin(elapsed * (0.62 + index * 0.04) + index) * 0.002;
      material.opacity = 0.26 + Math.sin(elapsed * 1.16 + index * 0.4) * 0.05;
    });
  });
}

function createShorePatch(
  points: Array<[number, number]>,
  material: MeshStandardMaterial,
): Mesh {
  const shape = new Shape();
  const [firstPoint, ...rest] = points;
  shape.moveTo(firstPoint[0], firstPoint[1]);
  for (const [x, y] of rest) {
    shape.lineTo(x, y);
  }
  shape.closePath();
  return new Mesh(new ShapeGeometry(shape), material);
}

function createFoamRibbon(
  width: number,
  depth: number,
  material: MeshStandardMaterial,
): Mesh {
  const halfWidth = width * 0.5;
  const halfDepth = depth * 0.5;
  return createShorePatch(
    [
      [-halfWidth, -halfDepth * 0.64],
      [-halfWidth * 0.36, -halfDepth],
      [halfWidth * 0.18, -halfDepth * 0.78],
      [halfWidth, -halfDepth * 0.92],
      [halfWidth * 0.88, halfDepth * 0.7],
      [halfWidth * 0.22, halfDepth],
      [-halfWidth * 0.34, halfDepth * 0.72],
      [-halfWidth, halfDepth * 0.9],
    ],
    material,
  );
}

function mountSouthSeaShip(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
): void {
  const imported = createImportedReviewFigure({
    ...getLiveAssetModelSpec('review-scenery-sail-ship-user'),
    targetHeight: 7.2,
    bobAmplitude: 0,
    bobSpeed: 0,
  });
  imported.group.position.set(8, -0.6, -86);
  scene.add(imported.group);
  importedDisplays.push(imported);

  ambientUpdaters.push((_delta, elapsed) => {
    imported.group.position.x = 8 + Math.sin(elapsed * 0.18) * 0.7;
    imported.group.position.z = -86 + Math.cos(elapsed * 0.14) * 0.9;
    imported.group.position.y =
      -0.6 +
      Math.sin(elapsed * 1.12) * 0.09 +
      Math.cos(elapsed * 0.46) * 0.03;
    imported.group.rotation.y = 0.18 + Math.sin(elapsed * 0.16) * 0.1;
    imported.group.rotation.z = Math.sin(elapsed * 1.08) * 0.05;
    imported.group.rotation.x = Math.cos(elapsed * 1.34) * 0.03;
  });
}

function mountAmbientFauna(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
): void {
  const groundedSpecs = [
    {
      sourceId: 'review-animal-fox',
      center: [-13.2, 0.02, 15.4] as [number, number, number],
      bounds: [2.4, 1.6] as [number, number],
      walkSpeed: 1.02,
      runSpeed: 2.06,
      phase: 0.4,
    },
    {
      sourceId: 'review-animal-wolf',
      center: [-27.8, 0.02, 21.6] as [number, number, number],
      bounds: [3.2, 2.4] as [number, number],
      walkSpeed: 1.2,
      runSpeed: 2.6,
      phase: 1.2,
    },
    {
      sourceId: 'review-animal-shiba',
      center: [4, 0.02, -62] as [number, number, number],
      bounds: [8.0, 3.0] as [number, number],
      walkSpeed: 1.4,
      runSpeed: 2.8,
      phase: 0.8,
    },
    {
      sourceId: 'review-animal-fox',
      center: [33.6, 0.02, -8.8] as [number, number, number],
      bounds: [3.8, 2.8] as [number, number],
      walkSpeed: 1.08,
      runSpeed: 2.2,
      phase: 2.4,
    },
    {
      sourceId: 'review-animal-shiba',
      center: [12.4, 0.02, 12.8] as [number, number, number],
      bounds: [2.8, 2.2] as [number, number],
      walkSpeed: 1.24,
      runSpeed: 2.35,
      phase: 3.1,
    },
    {
      sourceId: 'review-animal-wolf',
      center: [6.8, 0.02, 56.4] as [number, number, number],
      bounds: [5.8, 2.8] as [number, number],
      walkSpeed: 1.16,
      runSpeed: 2.44,
      phase: 4.2,
    },
    {
      sourceId: 'review-animal-fox',
      center: [-43.2, 0.02, 36.4] as [number, number, number],
      bounds: [4.2, 3.4] as [number, number],
      walkSpeed: 1.02,
      runSpeed: 2.12,
      phase: 5.5,
    },
  ];

  const roamers = groundedSpecs
    .map((spec) => {
      const imported = createImportedReviewFigure({
        ...getLiveAssetModelSpec(spec.sourceId),
        bobAmplitude: 0,
        bobSpeed: 0,
      });
      imported.group.position.set(spec.center[0], spec.center[1], spec.center[2]);
      scene.add(imported.group);
      importedDisplays.push(imported);
      return {
        imported,
        center: new Vector3(...spec.center),
        bounds: spec.bounds,
        walkSpeed: spec.walkSpeed,
        runSpeed: spec.runSpeed,
        phase: spec.phase,
        target: new Vector3(...spec.center),
        speed: 0,
        moving: false,
        sprinting: false,
        nextStateAt: 2.8 + Math.random() * 2.6,
        nextAnimationAt: 0,
      };
    })
    .filter(Boolean) as Array<{
    imported: ImportedReviewFigure;
    center: Vector3;
    bounds: [number, number];
    walkSpeed: number;
    runSpeed: number;
    phase: number;
    target: Vector3;
    speed: number;
    moving: boolean;
    sprinting: boolean;
    nextStateAt: number;
    nextAnimationAt: number;
  }>;

  const flyerSpecs = [
    {
      sourceId: 'review-animal-hummingbird',
      center: [28.8, 0.02, -14.9] as [number, number, number],
      radiusX: 1.2,
      radiusZ: 0.8,
      height: 0.18,
      speed: 1.18,
      phase: 0.6,
    },
    {
      sourceId: 'review-animal-hummingbird-rose',
      center: [30.4, 0.02, -13.7] as [number, number, number],
      radiusX: 1.0,
      radiusZ: 0.7,
      height: 0.14,
      speed: 1.04,
      phase: 1.4,
    },
    {
      sourceId: 'review-animal-hummingbird-gold',
      center: [29.9, 0.02, 24.2] as [number, number, number],
      radiusX: 1.3,
      radiusZ: 0.86,
      height: 0.18,
      speed: 1.1,
      phase: 2.2,
    },
    {
      sourceId: 'review-animal-hummingbird',
      center: [-8.2, 2.2, 61.6] as [number, number, number],
      radiusX: 1.4,
      radiusZ: 0.9,
      height: 0.2,
      speed: 1.16,
      phase: 2.8,
    },
    {
      sourceId: 'review-animal-hummingbird-rose',
      center: [38.2, 2.4, 52.8] as [number, number, number],
      radiusX: 1.2,
      radiusZ: 0.82,
      height: 0.2,
      speed: 1.08,
      phase: 3.6,
    },
    {
      sourceId: 'review-animal-hummingbird',
      center: [-18.6, 0.02, -55.8] as [number, number, number],
      radiusX: 1.7,
      radiusZ: 0.9,
      height: 0.16,
      speed: 1.28,
      phase: 4.4,
    },
  ];

  const flyers = flyerSpecs
    .map((spec) => {
      const imported = createImportedReviewFigure({
        ...getLiveAssetModelSpec(spec.sourceId),
        bobAmplitude: 0,
        bobSpeed: 0,
      });
      imported.group.position.set(spec.center[0], spec.center[1], spec.center[2]);
      scene.add(imported.group);
      importedDisplays.push(imported);
      return {
        imported,
        center: new Vector3(...spec.center),
        radiusX: spec.radiusX,
        radiusZ: spec.radiusZ,
        height: spec.height,
        speed: spec.speed,
        phase: spec.phase,
      };
    })
    .filter(Boolean) as Array<{
    imported: ImportedReviewFigure;
    center: Vector3;
    radiusX: number;
    radiusZ: number;
    height: number;
    speed: number;
    phase: number;
  }>;

  ambientUpdaters.push((delta, elapsed) => {
    roamers.forEach((roamer, index) => {
      if (!roamer.moving && elapsed >= roamer.nextStateAt) {
        const heading = elapsed * 0.34 + roamer.phase + index * 0.7;
        roamer.target.set(
          roamer.center.x + Math.cos(heading) * (0.6 + Math.random() * roamer.bounds[0]),
          roamer.center.y,
          roamer.center.z + Math.sin(heading * 1.08) * (0.4 + Math.random() * roamer.bounds[1]),
        );
        roamer.sprinting = Math.random() < 0.2;
        roamer.speed = roamer.sprinting ? roamer.runSpeed : roamer.walkSpeed;
        roamer.moving = true;
        roamer.imported.triggerInteraction([
          roamer.sprinting ? 'gallop' : 'walk',
          'walk',
        ]);
        roamer.nextAnimationAt = elapsed + (roamer.sprinting ? 0.72 : 1.08);
      }

      if (!roamer.moving) {
        return;
      }

      if (elapsed >= roamer.nextAnimationAt) {
        roamer.imported.triggerInteraction([
          roamer.sprinting ? 'gallop' : 'walk',
          'walk',
        ]);
        roamer.nextAnimationAt = elapsed + (roamer.sprinting ? 0.72 : 1.08);
      }

      const offset = roamer.target.clone().sub(roamer.imported.group.position);
      offset.y = 0;
      const distance = offset.length();
      if (distance < 0.12) {
        roamer.moving = false;
        roamer.imported.triggerInteraction(['eating', 'idle_headlow', 'idle_2', 'idle']);
        roamer.nextStateAt = elapsed + 1.8 + Math.random() * 3 + index * 0.22;
        return;
      }

      offset.normalize();
      roamer.imported.group.position.addScaledVector(
        offset,
        Math.min(distance, roamer.speed * delta),
      );
      const facing = Math.atan2(offset.x, offset.z);
      roamer.imported.group.rotation.y = lerpAngle(
        roamer.imported.group.rotation.y,
        facing,
        0.12,
      );
    });

    flyers.forEach((flyer, index) => {
      const heading = elapsed * flyer.speed + flyer.phase + index * 0.6;
      const nextX = flyer.center.x + Math.cos(heading) * flyer.radiusX;
      const nextZ = flyer.center.z + Math.sin(heading * 1.1) * flyer.radiusZ;
      flyer.imported.group.position.set(
        nextX,
        flyer.center.y + Math.sin(heading * 1.9) * 0.08,
        nextZ,
      );
      const tangentX = -Math.sin(heading) * flyer.radiusX;
      const tangentZ = Math.cos(heading * 1.1) * flyer.radiusZ * 1.1;
      flyer.imported.group.rotation.y = Math.atan2(tangentX, tangentZ) + Math.PI * 0.5;
      flyer.imported.group.position.y += flyer.height;
      flyer.imported.group.rotation.z = Math.sin(heading * 1.6) * 0.08;
      flyer.imported.group.rotation.x = Math.cos(heading * 1.3) * 0.04;
    });
  });
}

function mountPlacements(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
  placements: LivePlacement[],
): void {
  for (const placement of placements) {
    const reviewModel = getLiveAssetModelSpec(
      placement.sourceId,
      placement.modelOverride ?? {},
    );

    const imported = createImportedReviewFigure({
      ...reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw:
        placement.rotation ??
        placement.modelOverride?.yaw ??
        reviewModel.yaw ??
        0,
    });
    imported.group.position.set(
      placement.position[0],
      placement.position[1],
      placement.position[2],
    );
    scene.add(imported.group);
    importedDisplays.push(imported);

    if (placement.collider?.kind === 'circle') {
      pushCircleCollider(
        colliders,
        placement.position[0],
        placement.position[2],
        placement.collider.radius!,
      );
    } else if (placement.collider?.kind === 'box') {
      pushBoxCollider(
        colliders,
        placement.position[0],
        placement.position[2],
        placement.collider.halfX!,
        placement.collider.halfZ!,
        placement.collider.rotation ?? placement.rotation,
      );
    }

    if (placement.regionId) {
      const accentColor = getLiveAssetAccentColor(placement.sourceId);
      const effect =
        placement.effect === 'smoke'
          ? createSmokeEffect(accentColor)
          : placement.effect === 'bubbles'
            ? createBubbleEffect(accentColor)
            : placement.effect === 'sparkles'
              ? createSparkleEffect(accentColor)
              : placement.effect === 'bonfire'
                ? createBonfireEffect(accentColor)
              : undefined;
      if (effect) {
        imported.group.add(effect.group);
      }
      stageBindings.push({
        regionId: placement.regionId,
        group: imported.group,
        accentColor,
        ratio: 0,
        effect,
        effectThreshold:
          placement.effectThreshold ??
          (placement.effect === 'bonfire'
            ? 0
            : placement.effect === 'bubbles'
              ? 0.28
              : placement.effect === 'smoke'
                ? 0.45
                : 0.6),
      });
    }
  }
}

function mountPathTrail(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
  routes: RouteDecoratorSpec[],
): void {
  for (const route of routes) {
    if (route.points.length < 2) {
      continue;
    }

    const theme = PATH_THEME_BY_KEY[route.themeKey as keyof typeof PATH_THEME_BY_KEY];

    for (let index = 0; index < route.points.length - 1; index += 1) {
      const start = route.points[index];
      const end = route.points[index + 1];
      const deltaX = end[0] - start[0];
      const deltaZ = end[1] - start[1];
      const length = Math.hypot(deltaX, deltaZ);
      const steps = Math.max(2, Math.round(length / 1.7));
      const angle = Math.atan2(deltaX, deltaZ);

      for (let step = 0; step <= steps; step += 1) {
        const t = step / steps;
        const x = start[0] + deltaX * t;
        const z = start[1] + deltaZ * t;
        const useLong = step % 3 === 1;
        const assetId = useLong
          ? 'review-scenery-cobblestone-path-long'
          : route.assetId;
        const imported = createImportedReviewFigure({
          ...getLiveAssetModelSpec(assetId, { theme }),
          bobAmplitude: 0,
          bobSpeed: 0,
          yaw: angle + (step % 2 === 0 ? 0.04 : -0.03),
        });
        imported.group.position.set(x, -0.02, z);
        scene.add(imported.group);
        importedDisplays.push(imported);
      }
    }
  }
}

function applyStage(
  bindings: StageBinding[],
  regionId: string,
  snapshot: RegionSnapshot,
): void {
  bindings.forEach((binding) => {
    if (binding.regionId !== regionId) {
      return;
    }
    binding.ratio = snapshot.completionRatio;
    binding.effect?.setActive(snapshot.completionRatio >= binding.effectThreshold);
  });
}

function applyHealingStage(
  bindings: HealingSwapBinding[],
  regionId: string,
  snapshot: RegionSnapshot,
): void {
  bindings.forEach((binding) => {
    if (binding.regionId !== regionId) {
      return;
    }
    binding.ratio = snapshot.completionRatio;
  });
}

function syncStageBinding(binding: StageBinding): void {
  if (!binding.materials || binding.materials.length === 0) {
    const materials = collectStageMaterials(binding.group);
    if (materials.length > 0) {
      binding.materials = materials;
    }
  }

  const materials = binding.materials ?? [];
  if (materials.length === 0) {
    return;
  }

  const accent = new Color(binding.accentColor);
  materials.forEach((material, index) => {
    const baseColor = getBaseColor(material);
    material.color.copy(baseColor).lerp(accent, binding.ratio * (0.03 + (index % 3) * 0.008));
    const baseEmissiveIntensity =
      (material.userData.liveBaseEmissiveIntensity as number | undefined) ?? 0;
    if (baseEmissiveIntensity > 0) {
      material.emissiveIntensity = baseEmissiveIntensity * (0.6 + binding.ratio * 1.25);
    }
    material.roughness = Math.max(0.16, ((material.userData.liveBaseRoughness as number | undefined) ?? material.roughness) - binding.ratio * 0.08);
  });
}

function syncHealingSwapBinding(binding: HealingSwapBinding): void {
  const revealRatio = MathUtils.clamp(
    (binding.ratio - binding.threshold * 0.42) / Math.max(0.001, 1 - binding.threshold * 0.42),
    0,
    1,
  );
  binding.blightedGroup.visible = revealRatio < 0.96;
  binding.restoredGroup.visible = revealRatio > 0.04;
  binding.blightedGroup.scale.setScalar(1 - revealRatio * 0.08);
  binding.restoredGroup.scale.setScalar(0.88 + revealRatio * 0.12);
}

function mountHealingTreePair(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  healingSwaps: HealingSwapBinding[],
  regionId: string,
  blightedPlacement: LivePlacement,
  restoredPlacement: LivePlacement,
  threshold: number,
): void {
  const blighted = createImportedReviewFigure({
    ...getLiveAssetModelSpec(
      blightedPlacement.sourceId,
      blightedPlacement.modelOverride ?? {},
    ),
    bobAmplitude: 0,
    bobSpeed: 0,
    yaw:
      blightedPlacement.rotation ??
      blightedPlacement.modelOverride?.yaw ??
      0,
  });
  blighted.group.position.set(
    blightedPlacement.position[0],
    blightedPlacement.position[1],
    blightedPlacement.position[2],
  );
  scene.add(blighted.group);
  importedDisplays.push(blighted);

  const restored = createImportedReviewFigure({
    ...getLiveAssetModelSpec(
      restoredPlacement.sourceId,
      restoredPlacement.modelOverride ?? {},
    ),
    bobAmplitude: 0,
    bobSpeed: 0,
    yaw:
      restoredPlacement.rotation ??
      restoredPlacement.modelOverride?.yaw ??
      0,
  });
  restored.group.position.set(
    restoredPlacement.position[0],
    restoredPlacement.position[1],
    restoredPlacement.position[2],
  );
  restored.group.visible = false;
  scene.add(restored.group);
  importedDisplays.push(restored);

  if (blightedPlacement.collider?.kind === 'circle') {
    pushCircleCollider(
      colliders,
      blightedPlacement.position[0],
      blightedPlacement.position[2],
      blightedPlacement.collider.radius!,
    );
  }

  healingSwaps.push({
    regionId,
    blightedGroup: blighted.group,
    restoredGroup: restored.group,
    ratio: 0,
    threshold,
  });
}

function collectStageMaterials(group: Group): MeshStandardMaterial[] {
  const materials: MeshStandardMaterial[] = [];
  group.traverse((child) => {
    if (!('material' in child) || child.userData.liveStageIgnore) {
      return;
    }

    const childMaterials = Array.isArray(child.material)
      ? child.material
      : [child.material];
    childMaterials.forEach((material) => {
      if (!(material instanceof MeshStandardMaterial)) {
        return;
      }
      if (materials.includes(material)) {
        return;
      }
      if (!(material.userData.liveBaseColor instanceof Color)) {
        material.userData.liveBaseColor = material.color.clone();
        material.userData.liveBaseEmissiveIntensity = material.emissiveIntensity;
        material.userData.liveBaseRoughness = material.roughness;
      }
      materials.push(material);
    });
  });
  return materials;
}

function getBaseColor(material: MeshStandardMaterial): Color {
  const baseColor = material.userData.liveBaseColor;
  return baseColor instanceof Color ? baseColor : material.color;
}

function createSmokeEffect(accentColor: string): StageEffectRig {
  const group = new Group();
  const puffs: Mesh[] = [];
  let active = false;

  for (let index = 0; index < 4; index += 1) {
    const puff = new Mesh(
      new SphereGeometry(0.14 + index * 0.02, 10, 10),
      new MeshStandardMaterial({
        color: '#eee7dc',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.04,
        roughness: 1,
        transparent: true,
        opacity: 0.5,
      }),
    );
    puff.position.set(0.08 - index * 0.02, 1.7 + index * 0.14, 0);
    puff.userData.liveStageIgnore = true;
    puff.userData.phase = index * 0.8;
    group.add(puff);
    puffs.push(puff);
  }
  group.visible = false;
  return {
    group,
    setActive(nextActive) {
      active = nextActive;
      group.visible = nextActive;
    },
    update(elapsed) {
      if (!active) {
        return;
      }
      puffs.forEach((puff, index) => {
        const material = puff.material as MeshStandardMaterial;
        const phase = elapsed * 0.9 + (puff.userData.phase as number);
        puff.position.y = 1.7 + index * 0.14 + Math.sin(phase) * 0.12;
        puff.position.x = 0.06 + Math.cos(phase * 0.8) * 0.12;
        puff.scale.setScalar(0.94 + Math.sin(phase * 1.2) * 0.08);
        material.opacity = 0.42 + Math.sin(phase * 0.7) * 0.08;
      });
    },
  };
}

function createBubbleEffect(accentColor: string): StageEffectRig {
  const group = new Group();
  const bubbles: Mesh[] = [];
  let active = false;

  for (let index = 0; index < 5; index += 1) {
    const bubble = new Mesh(
      new SphereGeometry(0.07 + index * 0.012, 10, 10),
      new MeshStandardMaterial({
        color: '#d6f7ff',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.08,
        roughness: 0.12,
        transparent: true,
        opacity: 0.66,
      }),
    );
    bubble.position.set(-0.22 + index * 0.1, 0.42 + index * 0.06, 0.08 - index * 0.05);
    bubble.userData.liveStageIgnore = true;
    bubble.userData.phase = index * 0.7;
    group.add(bubble);
    bubbles.push(bubble);
  }
  group.visible = false;
  return {
    group,
    setActive(nextActive) {
      active = nextActive;
      group.visible = nextActive;
    },
    update(elapsed) {
      if (!active) {
        return;
      }
      bubbles.forEach((bubble, index) => {
        const material = bubble.material as MeshStandardMaterial;
        const phase = elapsed * 1.7 + (bubble.userData.phase as number);
        bubble.position.y = 0.36 + index * 0.07 + Math.sin(phase) * 0.08;
        bubble.position.x = -0.18 + index * 0.09 + Math.cos(phase * 0.8) * 0.05;
        bubble.scale.setScalar(0.9 + Math.sin(phase * 1.3) * 0.12);
        material.opacity = 0.56 + Math.sin(phase * 0.9) * 0.08;
      });
    },
  };
}

function createSparkleEffect(accentColor: string): StageEffectRig {
  const group = new Group();
  const sparks: Mesh[] = [];
  let active = false;

  for (let index = 0; index < 6; index += 1) {
    const spark = new Mesh(
      new SphereGeometry(0.06 + (index % 2) * 0.02, 10, 10),
      new MeshStandardMaterial({
        color: '#fff4d8',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.24,
        roughness: 0.16,
        transparent: true,
        opacity: 0.82,
      }),
    );
    spark.userData.liveStageIgnore = true;
    spark.userData.phase = index * 1.02;
    group.add(spark);
    sparks.push(spark);
  }
  group.visible = false;
  return {
    group,
    setActive(nextActive) {
      active = nextActive;
      group.visible = nextActive;
    },
    update(elapsed) {
      if (!active) {
        return;
      }
      sparks.forEach((spark, index) => {
        const phase = elapsed * 0.9 + (spark.userData.phase as number);
        const radius = 1.1 + (index % 3) * 0.22;
        spark.position.set(
          Math.cos(phase) * radius,
          2.1 + Math.sin(phase * 1.8) * 0.26,
          Math.sin(phase) * radius,
        );
      });
    },
  };
}

function createBonfireEffect(accentColor: string): StageEffectRig {
  const group = new Group();
  let active = false;

  const emberBed = new Mesh(
    new SphereGeometry(0.18, 12, 12),
    new MeshStandardMaterial({
      color: '#6f3c25',
      emissive: new Color('#ff8b48'),
      emissiveIntensity: 0.28,
      roughness: 0.7,
    }),
  );
  emberBed.scale.set(1.08, 0.42, 1.02);
  emberBed.position.y = 0.1;
  emberBed.userData.liveStageIgnore = true;

  const flameOuter = new Mesh(
    new ConeGeometry(0.22, 0.72, 12),
    new MeshStandardMaterial({
      color: '#ffb55d',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.74,
      roughness: 0.18,
      transparent: true,
      opacity: 0.9,
    }),
  );
  flameOuter.position.y = 0.5;
  flameOuter.userData.liveStageIgnore = true;

  const flameInner = new Mesh(
    new ConeGeometry(0.13, 0.52, 10),
    new MeshStandardMaterial({
      color: '#fff1c7',
      emissive: new Color('#ffd98f'),
      emissiveIntensity: 0.92,
      roughness: 0.12,
      transparent: true,
      opacity: 0.94,
    }),
  );
  flameInner.position.y = 0.48;
  flameInner.userData.liveStageIgnore = true;

  const fireLight = new PointLight('#ffb55d', 0, 9, 2);
  fireLight.position.set(0, 0.8, 0);
  fireLight.userData.liveStageIgnore = true;

  const embers: Mesh[] = [];
  for (let index = 0; index < 5; index += 1) {
    const ember = new Mesh(
      new SphereGeometry(0.04 + (index % 2) * 0.012, 10, 10),
      new MeshStandardMaterial({
        color: '#ffdcb0',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.5,
        roughness: 0.18,
        transparent: true,
        opacity: 0.82,
      }),
    );
    ember.userData.phase = index * 0.82;
    ember.userData.liveStageIgnore = true;
    group.add(ember);
    embers.push(ember);
  }

  group.add(emberBed, flameOuter, flameInner, fireLight);
  group.visible = false;

  return {
    group,
    setActive(nextActive) {
      active = nextActive;
      group.visible = nextActive;
    },
    update(elapsed) {
      if (!active) {
        return;
      }
      const phase = elapsed * 6.1;
      flameOuter.scale.set(
        0.98 + Math.sin(phase) * 0.08,
        1.1 + Math.sin(phase * 1.4) * 0.22,
        0.98 + Math.cos(phase * 1.1) * 0.08,
      );
      flameOuter.position.y = 0.52 + Math.sin(phase * 0.7) * 0.05;
      flameOuter.rotation.z = Math.sin(elapsed * 2.2) * 0.08;
      flameInner.scale.set(
        1 + Math.sin(phase * 1.3) * 0.12,
        1.16 + Math.sin(phase * 1.8) * 0.2,
        1 + Math.cos(phase * 1.2) * 0.1,
      );
      flameInner.position.y = 0.48 + Math.sin(phase * 0.9) * 0.04;
      emberBed.scale.y = 0.38 + Math.sin(elapsed * 3.4) * 0.04;
      fireLight.intensity = 0.9 + Math.sin(elapsed * 5.4) * 0.12;
      fireLight.distance = 8.8 + Math.sin(elapsed * 1.1) * 0.4;
      embers.forEach((ember, index) => {
        const emberPhase = elapsed * (1.8 + index * 0.14) + (ember.userData.phase as number);
        const radius = 0.18 + (index % 3) * 0.06;
        ember.position.set(
          Math.cos(emberPhase) * radius,
          0.28 + Math.sin(emberPhase * 1.8) * 0.16,
          Math.sin(emberPhase) * radius,
        );
        ember.scale.setScalar(0.88 + Math.sin(emberPhase * 1.5) * 0.18);
      });
    },
  };
}

function seededUnit(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function createSceneryTheme(
  primary: string,
  secondary: string,
  accent: string,
  trim: string,
) {
  return createImportedTheme({
    skin: '#f2ead8',
    primary,
    secondary,
    accent,
    metal: '#c9c2b5',
    trim,
    hair: '#5b534a',
    boots: '#5d4a3a',
    neutral: '#8a8277',
    eyes: '#2f3436',
  });
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * MathUtils.clamp(alpha, 0, 1);
}

function CINDER_STRUCTURE_THEME() {
  return createSceneryTheme('#8f6a4b', '#ba9a80', '#f0bb7a', '#f7ead7');
}
