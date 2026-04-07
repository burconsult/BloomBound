import {
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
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
  REVIEW_GARDEN_SCENERY_DISPLAYS,
  type ImportedReviewModelSpec,
} from '../review/catalog';
import { pushBoxCollider, pushCircleCollider } from './regionPrimitives';

interface ImportedValleyRig {
  tick(delta: number, elapsed: number, camera: PerspectiveCamera): void;
  applyRegion(regionId: string, snapshot: RegionSnapshot): void;
}

interface CircleColliderSpec {
  kind: 'circle';
  radius: number;
}

interface BoxColliderSpec {
  kind: 'box';
  halfX: number;
  halfZ: number;
  rotation?: number;
}

interface LivePlacement {
  sourceId: string;
  position: [number, number, number];
  rotation?: number;
  collider?: CircleColliderSpec | BoxColliderSpec;
  modelOverride?: Partial<ImportedReviewModelSpec>;
  regionId?: string;
  effect?: 'smoke' | 'bubbles' | 'sparkles' | 'bonfire';
  effectThreshold?: number;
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

const SCENERY_BY_ID = new Map(
  REVIEW_GARDEN_SCENERY_DISPLAYS.map((display) => [display.id, display] as const),
);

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

export function createImportedValleyRig(
  scene: Scene,
  world: WorldState,
  colliders: TraversalCollider[],
): ImportedValleyRig {
  const importedDisplays: ImportedReviewFigure[] = [];
  const stageBindings: StageBinding[] = [];
  const ambientUpdaters: Array<(elapsed: number) => void> = [];

  mountBoundaryMountains(scene, colliders, importedDisplays);
  mountBoundaryForests(scene, colliders, importedDisplays);
  mountMainRoutes(scene, importedDisplays);
  mountSouthSeaShip(scene, importedDisplays, ambientUpdaters);
  mountHeartGroveImports(scene, colliders, importedDisplays, stageBindings);
  mountSunkenGardenImports(scene, colliders, importedDisplays, stageBindings);
  mountCinderMeadowImports(scene, colliders, importedDisplays, stageBindings);
  mountMosslightHollowImports(scene, colliders, importedDisplays);
  mountCloudmillImports(scene, colliders, importedDisplays, stageBindings);

  for (const regionId of world.getRegionIds()) {
    const snapshot = world.getRegionSnapshot(regionId);
    applyStage(stageBindings, regionId, snapshot);
  }

  return {
    tick(_delta, elapsed) {
      importedDisplays.forEach((display) => {
        display.update(elapsed);
      });
      stageBindings.forEach((binding) => {
        syncStageBinding(binding);
        binding.effect?.update(elapsed);
      });
      ambientUpdaters.forEach((update) => update(elapsed));
    },
    applyRegion(regionId, snapshot) {
      applyStage(stageBindings, regionId, snapshot);
    },
  };
}

function mountBoundaryMountains(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
): void {
  const placements: LivePlacement[] = [
    { sourceId: 'review-scenery-mountain-rts', position: [-52, 0.02, 36], rotation: -0.14, modelOverride: { targetHeight: 7.4 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-54, 0.02, 8], rotation: 0.08, modelOverride: { targetHeight: 6.8 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-50, 0.02, -22], rotation: -0.22, modelOverride: { targetHeight: 7.2 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-32, 0.02, -49], rotation: 0.04, modelOverride: { targetHeight: 6.4 } },
    { sourceId: 'review-scenery-mountain-rts', position: [2, 0.02, -53], rotation: -0.08, modelOverride: { targetHeight: 6.8 } },
    { sourceId: 'review-scenery-mountain-rts', position: [34, 0.02, -49], rotation: 0.12, modelOverride: { targetHeight: 6.6 } },
    { sourceId: 'review-scenery-mountain-rts', position: [53, 0.02, -22], rotation: -0.16, modelOverride: { targetHeight: 7.3 } },
    { sourceId: 'review-scenery-mountain-rts', position: [54, 0.02, 6], rotation: 0.12, modelOverride: { targetHeight: 7.1 } },
    { sourceId: 'review-scenery-mountain-rts', position: [48, 0.02, 36], rotation: -0.1, modelOverride: { targetHeight: 7.6 } },
    { sourceId: 'review-scenery-mountain-rts', position: [16, 0.02, 53], rotation: 0.08, modelOverride: { targetHeight: 6.5 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-18, 0.02, 52], rotation: -0.12, modelOverride: { targetHeight: 6.9 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-46, 0.02, 24], rotation: 0.14, modelOverride: { targetHeight: 6.7 } },
    { sourceId: 'review-scenery-mountains-user', position: [-42, 0.02, -55], rotation: 0.08, modelOverride: { targetHeight: 5.2 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [0, 0.02, -57], rotation: -0.06, modelOverride: { targetHeight: 4.6 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [41, 0.02, -54], rotation: 0.14, modelOverride: { targetHeight: 4.8 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [-53, 0.02, 42], rotation: 0.12, modelOverride: { targetHeight: 4.5 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [52, 0.02, 43], rotation: -0.08, modelOverride: { targetHeight: 4.7 } },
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
    { sourceId: 'review-scenery-tree-google-user', position: [-50, 0.02, 24], rotation: 0.16, collider: { kind: 'circle', radius: 0.9 }, modelOverride: { targetHeight: 3.1 } },
    { sourceId: 'review-scenery-tree-google-user', position: [50, 0.02, 26], rotation: -0.14, collider: { kind: 'circle', radius: 0.9 }, modelOverride: { targetHeight: 3.1 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-6, 0.02, -49], rotation: 0.1, collider: { kind: 'circle', radius: 0.96 }, modelOverride: { targetHeight: 3.2 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [26, 0.02, 49], rotation: -0.16, collider: { kind: 'circle', radius: 0.96 }, modelOverride: { targetHeight: 3.24 } },
  ];

  mountPlacements(scene, colliders, importedDisplays, [], placements);
}

function mountMainRoutes(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
): void {
  const routes = [
    { points: REGION_LAYOUTS.sunken_garden.travelRoute, theme: SUNKEN_PATH_THEME },
    { points: REGION_LAYOUTS.cinder_meadow.travelRoute, theme: CINDER_PATH_THEME },
    { points: REGION_LAYOUTS.mosslight_hollow.travelRoute, theme: MOSS_PATH_THEME },
    { points: REGION_LAYOUTS.cloudmill_ridge.travelRoute, theme: CLOUD_PATH_THEME },
    {
      points: [
        [-17.1, 4.9],
        [-13.8, 4.3],
        [-10.2, 3.8],
        [-6.4, 3.1],
        [-2.8, 2.4],
      ] as Array<[number, number]>,
      theme: HEART_PATH_THEME,
    },
    {
      points: [
        [0, 4.8],
        [0, 6.3],
        [0, 8],
      ] as Array<[number, number]>,
      theme: HEART_PATH_THEME,
    },
    {
      points: [
        [25.6, -17.2],
        [28.4, -16],
        [31.1, -14.2],
        [33.2, -12.4],
      ] as Array<[number, number]>,
      theme: SUNKEN_PATH_THEME,
    },
    {
      points: REGION_LAYOUTS.cinder_meadow.landmarks.foxPath,
      theme: CINDER_PATH_THEME,
    },
    {
      points: [
        [-24.8, 24.2],
        [-22.9, 26.1],
        [-21.2, 28.5],
      ] as Array<[number, number]>,
      theme: MOSS_PATH_THEME,
    },
    {
      points: [
        [28.8, 23.2],
        [27.1, 25.1],
        [26, 27.2],
      ] as Array<[number, number]>,
      theme: CLOUD_PATH_THEME,
    },
    {
      points: [
        [28.8, 23.2],
        [31.2, 23.4],
        [33.6, 24],
      ] as Array<[number, number]>,
      theme: CLOUD_PATH_THEME,
    },
  ];

  for (const route of routes) {
    mountPathTrail(scene, importedDisplays, route.points, route.theme);
  }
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
      sourceId: 'review-scenery-fountain-isa',
      position: [0.2, 0.02, -9.3],
      rotation: 0.04,
      collider: { kind: 'circle', radius: 0.92 },
      regionId: 'heart_grove',
      effect: 'bubbles',
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME, targetHeight: 1.34 },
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
      modelOverride: { theme: HEART_CAMP_THEME, targetHeight: 0.72 },
    },
    {
      sourceId: 'review-scenery-cart-user',
      position: [11.0, 0.02, -4.8],
      rotation: -0.28,
      modelOverride: { theme: HEART_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-hedge-user',
      position: [-3.5, 0.02, 10.7],
      rotation: 0.04,
      modelOverride: { theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-hedge-user',
      position: [3.5, 0.02, 10.7],
      rotation: -0.04,
      modelOverride: { theme: HEART_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-tree-google-user',
      position: [18.6, 0.02, 7.2],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 0.92 },
      modelOverride: { targetHeight: 3.18 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [-18.8, 0.02, 7.6],
      rotation: 0.16,
      collider: { kind: 'circle', radius: 0.98 },
      modelOverride: { targetHeight: 3.16 },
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
      sourceId: 'review-scenery-flowers-creative',
      position: [-2.8, 0.02, 6.1],
      rotation: 0.08,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [4.8, 0.02, 5.9],
      rotation: -0.12,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.88 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [0.1, 0.02, 8.5],
      rotation: 0.04,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.96 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-16.8, 0.02, 4.8],
      rotation: 0.16,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-14.9, 0.02, 5.3],
      rotation: -0.08,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.8 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [8.2, 0.02, -6.1],
      rotation: 0.1,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.9 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-8.1, 0.02, -6.2],
      rotation: -0.12,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.9 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [-10.5, 0.02, -4.6],
      rotation: 0.18,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [10.7, 0.02, -4.7],
      rotation: -0.14,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.88 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [-9.9, 0.02, 4.9],
      rotation: 0.1,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.9 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [10.2, 0.02, 5.2],
      rotation: -0.1,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [0.2, 0.02, -7.2],
      rotation: 0.02,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.9 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [0.1, 0.02, 9.3],
      rotation: -0.04,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.94 },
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
      sourceId: 'review-scenery-well-user',
      position: [24.3, 0.02, -11.7],
      rotation: -0.16,
      collider: { kind: 'circle', radius: 0.92 },
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-small-bridge-user',
      position: [27.4, 0.02, -18.8],
      rotation: 0.38,
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-hedge-user',
      position: [25.6, 0.02, -20.7],
      rotation: 0.04,
      modelOverride: { theme: SUNKEN_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-hedge-user',
      position: [31.6, 0.02, -20.8],
      rotation: -0.08,
      modelOverride: { theme: SUNKEN_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-water-can-user',
      position: [30.7, 0.02, -10.8],
      rotation: 0.12,
      modelOverride: { theme: SUNKEN_STRUCTURE_THEME },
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
      sourceId: 'review-scenery-flowers-creative',
      position: [18.9, 0.02, -12.6],
      rotation: 0.14,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [20.4, 0.02, -16.5],
      rotation: -0.08,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.88 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [24.1, 0.02, -14.2],
      rotation: 0.12,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.92 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [27.8, 0.02, -14.5],
      rotation: -0.14,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.9 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [20.0, 0.02, -14.3],
      rotation: 0.06,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [23.7, 0.02, -13.6],
      rotation: -0.12,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.78 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [25.5, 0.02, -16.4],
      rotation: 0.08,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 0.76 },
    },
    {
      sourceId: 'review-scenery-plant-big',
      position: [29.0, 0.02, -16.0],
      rotation: 0.18,
      modelOverride: { theme: SUNKEN_TREE_THEME, targetHeight: 1.18 },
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
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
}

function mountCinderMeadowImports(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: ImportedReviewFigure[],
  stageBindings: StageBinding[],
): void {
  const placements: LivePlacement[] = [
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-35.4, 0.02, -12.8],
      rotation: 0.18,
      collider: { kind: 'circle', radius: 1.02 },
      modelOverride: { targetHeight: 3.8, theme: CINDER_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-24.1, 0.02, -21.2],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.04 },
      modelOverride: { targetHeight: 4.1, theme: CINDER_TREE_THEME },
    },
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
      sourceId: 'review-scenery-bonfire-user',
      position: [-22.8, 0.02, -18.4],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 0.72 },
      regionId: 'cinder_meadow',
      effect: 'bonfire',
      effectThreshold: 0.34,
      modelOverride: { theme: CINDER_STRUCTURE_THEME(), targetHeight: 0.74 },
    },
    {
      sourceId: 'review-scenery-cart-user',
      position: [-24.4, 0.02, -19.2],
      rotation: 0.24,
      modelOverride: { theme: CINDER_STRUCTURE_THEME() },
    },
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-35.5, 0.02, -20.2],
      rotation: 0.12,
      collider: { kind: 'circle', radius: 0.98 },
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 2.24 },
    },
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-33.8, 0.02, -12.8],
      rotation: -0.18,
      collider: { kind: 'circle', radius: 0.92 },
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 2.02 },
    },
    {
      sourceId: 'review-scenery-dead-trees-user',
      position: [-26.0, 0.02, -22.2],
      rotation: 0.1,
      collider: { kind: 'circle', radius: 0.96 },
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 2.18 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-31.0, 0.02, -13.8],
      rotation: 0.16,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-28.4, 0.02, -14.0],
      rotation: -0.06,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.86 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-25.8, 0.02, -12.0],
      rotation: 0.1,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [-34.3, 0.02, -18.7],
      rotation: 0.14,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [-27.3, 0.02, -20.5],
      rotation: -0.16,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.8 },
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
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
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
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-25.4, 0.02, 26.0],
      rotation: 0.08,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.7 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-23.2, 0.02, 28.2],
      rotation: -0.12,
      modelOverride: { theme: CINDER_TREE_THEME, targetHeight: 0.56 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-21.1, 0.02, 24.6],
      rotation: 0.16,
      modelOverride: { theme: HEART_TREE_THEME, targetHeight: 0.5 },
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
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-22.6, 0.02, 18.0],
      rotation: 0.04,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.72 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-20.2, 0.02, 18.8],
      rotation: -0.08,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.66 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-18.7, 0.02, 23.6],
      rotation: 0.14,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.7 },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-15.5, 0.02, 18.9],
      rotation: 0.1,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.6 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-22.3, 0.02, 18.4],
      rotation: -0.08,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [-18.6, 0.02, 23.8],
      rotation: 0.12,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-plant-big',
      position: [-15.2, 0.02, 20.8],
      rotation: 0.24,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 1.06 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [-22.6, 0.02, 17.0],
      rotation: 0.12,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [-19.3, 0.02, 24.2],
      rotation: -0.1,
      modelOverride: { theme: MOSS_TREE_THEME, targetHeight: 0.8 },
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
      sourceId: 'review-scenery-windmill-rts',
      position: [28.8, 0.02, 23.2],
      rotation: -0.12,
      collider: { kind: 'circle', radius: 1.9 },
      regionId: 'cloudmill_ridge',
      effect: 'sparkles',
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 4.3 },
    },
    {
      sourceId: 'review-scenery-watch-tower-rts',
      position: [33.5, 0.02, 24.2],
      rotation: -0.08,
      collider: { kind: 'circle', radius: 1.02 },
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 3.1 },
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
      sourceId: 'review-scenery-sawmill-user',
      position: [35.0, 0.02, 28.7],
      rotation: 0.1,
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
      sourceId: 'review-scenery-wood-log-user',
      position: [32.7, 0.02, 26.0],
      rotation: 0.18,
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME },
    },
    {
      sourceId: 'review-scenery-wooden-wall-user',
      position: [35.7, 0.02, 24.4],
      rotation: 0.18,
      collider: { kind: 'box', halfX: 0.82, halfZ: 0.28, rotation: 0.18 },
      modelOverride: { theme: CLOUDMILL_STRUCTURE_THEME, targetHeight: 1.56 },
    },
    {
      sourceId: 'review-scenery-birch-tree-user',
      position: [22.4, 0.02, 31.0],
      rotation: 0.16,
      collider: { kind: 'circle', radius: 0.98 },
      modelOverride: { targetHeight: 3.18, theme: CLOUD_TREE_THEME },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [20.9, 0.02, 16.1],
      rotation: 0.08,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.8 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [18.2, 0.02, 20.3],
      rotation: -0.1,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [24.6, 0.02, 18.8],
      rotation: 0.12,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [18.4, 0.02, 18.1],
      rotation: 0.14,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.84 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [21.7, 0.02, 15.1],
      rotation: -0.1,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.82 },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [24.8, 0.02, 20.8],
      rotation: 0.08,
      modelOverride: { theme: CLOUD_TREE_THEME, targetHeight: 0.82 },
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
      position: [34.6, 0.02, 26.6],
      rotation: -0.18,
    },
  ];

  mountPlacements(scene, colliders, importedDisplays, stageBindings, placements);
}

function mountSouthSeaShip(
  scene: Scene,
  importedDisplays: ImportedReviewFigure[],
  ambientUpdaters: Array<(elapsed: number) => void>,
): void {
  const source = SCENERY_BY_ID.get('review-scenery-sail-ship-user');
  if (!source) {
    return;
  }

  const imported = createImportedReviewFigure({
    ...source.reviewModel,
    bobAmplitude: 0,
    bobSpeed: 0,
  });
  imported.group.position.set(-8, -1.04, -74);
  scene.add(imported.group);
  importedDisplays.push(imported);

  ambientUpdaters.push((elapsed) => {
    const heading = elapsed * 0.11;
    const radiusX = 18.6;
    const radiusZ = 5.8;
    imported.group.position.x = Math.cos(heading) * radiusX;
    imported.group.position.z = -73.5 + Math.sin(heading * 0.92) * radiusZ;
    imported.group.position.y = -1.04 + Math.sin(elapsed * 1.7) * 0.06;
    const tangentX = -Math.sin(heading) * radiusX;
    const tangentZ = Math.cos(heading * 0.92) * radiusZ * 0.92;
    imported.group.rotation.y = Math.atan2(tangentX, tangentZ) + Math.PI * 0.5;
    imported.group.rotation.z = Math.sin(elapsed * 1.6) * 0.05;
    imported.group.rotation.x = Math.sin(elapsed * 1.2) * 0.03;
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
    const source = SCENERY_BY_ID.get(placement.sourceId);
    if (!source) {
      continue;
    }

    const reviewModel = {
      ...source.reviewModel,
      ...(placement.modelOverride ?? {}),
    };

    const imported = createImportedReviewFigure({
      ...reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw:
        placement.rotation ??
        placement.modelOverride?.yaw ??
        source.reviewModel.yaw ??
        source.rotation,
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
        placement.collider.radius,
      );
    } else if (placement.collider?.kind === 'box') {
      pushBoxCollider(
        colliders,
        placement.position[0],
        placement.position[2],
        placement.collider.halfX,
        placement.collider.halfZ,
        placement.collider.rotation ?? placement.rotation,
      );
    }

    if (placement.regionId) {
      const effect =
        placement.effect === 'smoke'
          ? createSmokeEffect(source.accent)
          : placement.effect === 'bubbles'
            ? createBubbleEffect(source.accent)
            : placement.effect === 'sparkles'
              ? createSparkleEffect(source.accent)
              : placement.effect === 'bonfire'
                ? createBonfireEffect(source.accent)
              : undefined;
      if (effect) {
        imported.group.add(effect.group);
      }
      stageBindings.push({
        regionId: placement.regionId,
        group: imported.group,
        accentColor: source.accent,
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
  points: Array<[number, number]>,
  theme: ReturnType<typeof createImportedTheme>,
): void {
  if (points.length < 2) {
    return;
  }

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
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
      const sourceId = useLong
        ? 'review-scenery-cobblestone-path-long'
        : 'review-scenery-cobblestone-path';
      const source = SCENERY_BY_ID.get(sourceId);
      if (!source) {
        continue;
      }
      const imported = createImportedReviewFigure({
        ...source.reviewModel,
        theme,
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
    new ConeGeometry(0.14, 0.48, 12),
    new MeshStandardMaterial({
      color: '#ffb55d',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.74,
      roughness: 0.18,
      transparent: true,
      opacity: 0.9,
    }),
  );
  flameOuter.position.y = 0.38;
  flameOuter.userData.liveStageIgnore = true;

  const flameInner = new Mesh(
    new ConeGeometry(0.08, 0.34, 10),
    new MeshStandardMaterial({
      color: '#fff1c7',
      emissive: new Color('#ffd98f'),
      emissiveIntensity: 0.92,
      roughness: 0.12,
      transparent: true,
      opacity: 0.94,
    }),
  );
  flameInner.position.y = 0.34;
  flameInner.userData.liveStageIgnore = true;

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

  group.add(emberBed, flameOuter, flameInner);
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
        1.02 + Math.sin(phase * 1.4) * 0.18,
        0.98 + Math.cos(phase * 1.1) * 0.08,
      );
      flameOuter.position.y = 0.4 + Math.sin(phase * 0.7) * 0.04;
      flameOuter.rotation.z = Math.sin(elapsed * 2.2) * 0.08;
      flameInner.scale.set(
        1 + Math.sin(phase * 1.3) * 0.12,
        1.04 + Math.sin(phase * 1.8) * 0.16,
        1 + Math.cos(phase * 1.2) * 0.1,
      );
      flameInner.position.y = 0.36 + Math.sin(phase * 0.9) * 0.03;
      emberBed.scale.y = 0.38 + Math.sin(elapsed * 3.4) * 0.04;
      embers.forEach((ember, index) => {
        const emberPhase = elapsed * (1.8 + index * 0.14) + (ember.userData.phase as number);
        const radius = 0.18 + (index % 3) * 0.06;
        ember.position.set(
          Math.cos(emberPhase) * radius,
          0.2 + Math.sin(emberPhase * 1.8) * 0.1,
          Math.sin(emberPhase) * radius,
        );
        ember.scale.setScalar(0.88 + Math.sin(emberPhase * 1.5) * 0.18);
      });
    },
  };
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

function CINDER_STRUCTURE_THEME() {
  return createSceneryTheme('#8f6a4b', '#ba9a80', '#f0bb7a', '#f7ead7');
}
