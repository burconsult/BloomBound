import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  PointLight,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { Cloud, Clouds } from '@pmndrs/vanilla/core/Cloud.js';
import { Sparkles } from '@pmndrs/vanilla/core/Sparkles.js';
import { Water } from 'three/addons/objects/Water.js';
import {
  createBloomLanternProp,
  createPathBeaconProp,
} from '../assets/PropFactory';
import {
  createFoxVisual,
  createImportedAnimalVisual,
  type AmbientAnimalAssetId,
} from '../assets/AnimalFactory';
import {
  assertLiveImportedAsset,
  getImportedAssetModelSpec,
  type ImportedAssetRenderSpec,
} from '../assets/ImportedAssetCatalog';
import { createImportedTheme } from '../assets/ImportedCharacterThemes';
import { createImportedReviewFigure } from '../assets/ImportedReviewFigure';
import { BloomCharm } from '../entities/BloomCharm';
import { NPC } from '../entities/NPC';
import { AnimalActor } from '../entities/AnimalActor';
import type { Interactable } from '../entities/Interactable';
import { createLighting, type LightingRig } from './Lighting';
import { USE_IMPORTED_PLAYABLE_ART } from './importedArtMode';
import { Palette } from './Materials';
import type { PortalSystem } from '../world/PortalSystem';
import type { WorldState } from '../world/WorldState';
import type { NpcDefinition, RegionStage } from '../world/types';
import { applyShadowPolicy } from '../assets/PrefabFactory';
import type { ElevationSurface } from '../player/ElevationSurface';
import type { TraversalCollider } from '../player/TraversalCollisionSystem';
import {
  ACTION_AREA_SCALE,
  BLOOM_CHARMS,
  REGION_LAYOUTS,
} from '../content/layout/worldLayout';
import { buildCinderMeadowRegion } from './regions/cinderMeadow';
import { buildShiftedLegacyRegion } from './regions/legacyShift';
import { createTerrainRise } from './regions/regionPrimitives';
import { createTerrainBreakupPatch } from './regions/terrainBreakup';
import type { GameSceneId, RegionBundle, SceneRuntime } from './regions/types';

interface BuiltHeartGrove {
  bundle: RegionBundle;
  portalSpawn: Vector3;
  portalSurfaces: Mesh[];
}

interface ImportedPortalArchRig {
  group: Group;
  surface: Mesh;
  sparkles: Sparkles;
  core: Mesh;
  halo: Mesh;
  imported: ReturnType<typeof createImportedReviewFigure>;
}

interface AtmosphereRig {
  lighting: LightingRig;
  terrainMaterial: MeshStandardMaterial;
  cloudMaterials: MeshStandardMaterial[];
  driftingClouds: Cloud[];
}

const REGION_GUIDES: Record<string, string> = {
  sunken_garden: 'ferrin',
  cinder_meadow: 'ember',
  mosslight_hollow: 'lumen',
  cloudmill_ridge: 'tavi',
};

const ACTION_COLLIDER_SCALE = 1.12;
const WALKABLE_PLANE_Y = 1.1;
const HUB_BOUNDS_HALF_EXTENT = 22;
const PORTAL_WORLD_BOUNDS_HALF_EXTENT = 46;
const HUB_SCENERY_HALF_EXTENT = 30;
const PORTAL_WORLD_SCENERY_HALF_EXTENT = 27;

type PortalWorldSceneId = Exclude<GameSceneId, 'hub'>;

const PORTAL_WORLD_SCENES: readonly PortalWorldSceneId[] = [
  'sunken_garden',
  'cinder_meadow',
  'mosslight_hollow',
  'cloudmill_ridge',
];

const PORTAL_WORLD_COLORS: Record<PortalWorldSceneId, string> = {
  sunken_garden: '#8de3d0',
  cinder_meadow: '#f3aa63',
  mosslight_hollow: '#8ff0b2',
  cloudmill_ridge: '#b0d6ff',
};

const HUB_PORTAL_PLACEMENTS: Record<
  PortalWorldSceneId,
  { position: [number, number, number]; rotation: number }
> = {
  sunken_garden: { position: [6.8, 0, -9.4], rotation: 2.62 },
  cinder_meadow: { position: [-6.8, 0, -9.4], rotation: -2.62 },
  mosslight_hollow: { position: [-11.4, 0, 7.8], rotation: -0.94 },
  cloudmill_ridge: { position: [11.8, 0, 0.4], rotation: 1.52 },
};

const SCENE_NPC_PLACEMENTS: Record<string, SceneNpcPlacement> = {
  juniper: { position: [-5.9, 0, 2.7], yaw: -1.14, padColor: '#ffd98e' },
  rowan: { position: [5.6, 0, -2.6], yaw: 2.01, padColor: '#8de3d0' },
  mira: { position: [-0.6, 0, 5.8], yaw: -0.1, padColor: '#8ff0b2' },
  sable: { position: [2.2, 0, -5.8], yaw: 2.78, padColor: '#b0d6ff' },
  ferrin: { position: [22.6, 0, -10.8], yaw: 2.34, padColor: '#8de3d0' },
  ember: { position: [-23.2, 0, -10.4], yaw: -2.34, padColor: '#f3aa63' },
  lumen: { position: [-20.2, 0, 26.6], yaw: -1.73, padColor: '#8ff0b2' },
  tavi: { position: [24.0, 0, 24.0], yaw: 1.33, padColor: '#b0d6ff' },
};

const ORGANIC_GROUND_PROFILES: Record<
  GameSceneId,
  {
    phase: number;
    xScale: number;
    zScale: number;
    edgeColor: string;
  }
> = {
  hub: { phase: 0.2, xScale: 1.02, zScale: 0.94, edgeColor: '#17271d' },
  sunken_garden: { phase: 1.1, xScale: 1.0, zScale: 0.88, edgeColor: '#182e2b' },
  cinder_meadow: { phase: 2.0, xScale: 0.96, zScale: 0.92, edgeColor: '#241b1a' },
  mosslight_hollow: { phase: 2.7, xScale: 0.98, zScale: 0.9, edgeColor: '#142920' },
  cloudmill_ridge: { phase: 3.5, xScale: 1.04, zScale: 0.86, edgeColor: '#203242' },
};

export type GameWorldMode = 'valley' | 'review';

export function createValleySceneRuntime(
  world: WorldState,
  portal: PortalSystem,
  sceneId: GameSceneId = 'hub',
): SceneRuntime {
  return sceneId === 'hub'
    ? createHubSceneRuntime(world, portal)
    : createPortalWorldSceneRuntime(world, portal, sceneId);
}

function mountOrganicGround(
  scene: Scene,
  sceneId: GameSceneId,
  halfExtent: number,
  terrainMaterial: MeshStandardMaterial,
  center = new Vector3(),
): Mesh {
  const profile = ORGANIC_GROUND_PROFILES[sceneId];
  const edgeMaterial = new MeshStandardMaterial({
    color: profile.edgeColor,
    roughness: 1,
    metalness: 0,
  });
  const edge = createOrganicGroundMesh(halfExtent * 1.04, edgeMaterial, profile, -0.09);
  edge.position.x = center.x;
  edge.position.z = center.z;
  edge.receiveShadow = true;
  scene.add(edge);

  const terrain = createOrganicGroundMesh(halfExtent, terrainMaterial, profile, 0);
  terrain.position.x = center.x;
  terrain.position.z = center.z;
  terrain.receiveShadow = true;
  scene.add(terrain);
  return terrain;
}

function createOrganicGroundMesh(
  halfExtent: number,
  material: MeshStandardMaterial,
  profile: (typeof ORGANIC_GROUND_PROFILES)[GameSceneId],
  y: number,
): Mesh {
  const shape = new Shape();
  const pointCount = 36;

  for (let index = 0; index < pointCount; index += 1) {
    const [x, z] = getOrganicGroundPoint(index, pointCount, halfExtent, profile);
    if (index === 0) {
      shape.moveTo(x, z);
    } else {
      shape.lineTo(x, z);
    }
  }
  shape.closePath();

  const geometry = new ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.y = y;
  return mesh;
}

function getOrganicGroundPoint(
  index: number,
  pointCount: number,
  halfExtent: number,
  profile: (typeof ORGANIC_GROUND_PROFILES)[GameSceneId],
): [number, number] {
  const angle = (index / pointCount) * Math.PI * 2;
  const ripple =
    1 +
    Math.sin(angle * 3 + profile.phase) * 0.045 +
    Math.cos(angle * 5 - profile.phase * 0.7) * 0.035 +
    Math.sin(angle * 9 + profile.phase * 1.4) * 0.018;
  return [
    Math.cos(angle) * halfExtent * profile.xScale * ripple,
    Math.sin(angle) * halfExtent * profile.zScale * ripple,
  ];
}

function mountOrganicBoundaryColliders(
  colliders: TraversalCollider[],
  sceneId: GameSceneId,
  center: Vector3,
  halfExtent: number,
): void {
  const profile = ORGANIC_GROUND_PROFILES[sceneId];
  const pointCount = 24;
  for (let index = 0; index < pointCount; index += 1) {
    const [x, z] = getOrganicGroundPoint(index, pointCount, halfExtent, profile);
    pushCircleCollider(
      colliders,
      center.x + x,
      center.z + z,
      2.15 + (index % 3) * 0.22,
    );
  }
}

function mountHubElevationSurfaces(elevationSurfaces: ElevationSurface[]): void {
  pushElevationSurface(elevationSurfaces, 0, 0, 6.8, 6.4, 1.15);
  pushElevationSurface(elevationSurfaces, -17.2, 2.8, 2.8, 2.1, 1.13, 0.18);
  pushElevationSurface(elevationSurfaces, 7.6, 6.2, 2.7, 2.2, 1.13, -0.36);

  for (const placement of Object.values(HUB_PORTAL_PLACEMENTS)) {
    pushElevationSurface(
      elevationSurfaces,
      placement.position[0],
      placement.position[2],
      2.25,
      2.0,
      1.12,
      placement.rotation,
    );
  }

  for (const id of ['juniper', 'rowan', 'mira', 'sable']) {
    const placement = SCENE_NPC_PLACEMENTS[id];
    pushElevationSurface(
      elevationSurfaces,
      placement.position[0],
      placement.position[2],
      1.35,
      1.1,
      1.12,
      placement.yaw,
    );
  }
}

function mountPortalWorldElevationSurfaces(
  elevationSurfaces: ElevationSurface[],
  sceneId: PortalWorldSceneId,
  center: Vector3,
): void {
  pushElevationSurface(elevationSurfaces, center.x, center.z, 6.4, 5.4, 1.13);
  pushElevationSurface(elevationSurfaces, center.x, center.z + 10.8, 2.7, 2.1, 1.14);

  const guide = SCENE_NPC_PLACEMENTS[REGION_GUIDES[sceneId]];
  pushElevationSurface(
    elevationSurfaces,
    guide.position[0],
    guide.position[2],
    1.6,
    1.24,
    1.14,
    guide.yaw,
  );

  for (const pad of getPortalWorldTaskPads(sceneId)) {
    pushElevationSurface(
      elevationSurfaces,
      center.x + pad.offset[0],
      center.z + pad.offset[1],
      pad.halfX,
      pad.halfZ,
      pad.topY,
      pad.rotation,
    );
  }
}

function getPortalWorldTaskPads(
  sceneId: PortalWorldSceneId,
): Array<{
  offset: [number, number];
  halfX: number;
  halfZ: number;
  topY: number;
  rotation?: number;
}> {
  switch (sceneId) {
    case 'sunken_garden':
      return [
        { offset: [-7.95, 0.75], halfX: 2.2, halfZ: 1.55, topY: 1.13, rotation: 0.06 },
        { offset: [1.0, 2.6], halfX: 2.45, halfZ: 1.75, topY: 1.13, rotation: -0.1 },
        { offset: [7.45, -2.75], halfX: 2.5, halfZ: 1.9, topY: 1.13, rotation: 0.24 },
      ];
    case 'cinder_meadow':
      return [
        { offset: [-2.72, -2.24], halfX: 2.25, halfZ: 1.6, topY: 1.13, rotation: 0.3 },
        { offset: [2.72, -4.46], halfX: 2.35, halfZ: 1.55, topY: 1.13, rotation: -0.28 },
        { offset: [-5.7, 1.36], halfX: 2.5, halfZ: 1.8, topY: 1.13, rotation: 0.18 },
      ];
    case 'mosslight_hollow':
      return [
        { offset: [-3.95, 0.5], halfX: 2.25, halfZ: 1.55, topY: 1.13, rotation: -0.12 },
        { offset: [4.45, -1.85], halfX: 2.35, halfZ: 1.65, topY: 1.13, rotation: 0.18 },
        { offset: [-0.25, 7.8], halfX: 2.55, halfZ: 1.9, topY: 1.14 },
      ];
    case 'cloudmill_ridge':
      return [
        { offset: [1.0, -2.85], halfX: 2.85, halfZ: 2.15, topY: 1.15 },
        { offset: [-4.1, 4.2], halfX: 3.35, halfZ: 1.7, topY: 1.14, rotation: 0.08 },
        { offset: [6.0, 2.9], halfX: 2.7, halfZ: 1.9, topY: 1.14, rotation: -0.18 },
      ];
  }
}

function pushElevationSurface(
  elevationSurfaces: ElevationSurface[],
  x: number,
  z: number,
  halfX: number,
  halfZ: number,
  _topY: number,
  rotation?: number,
): void {
  elevationSurfaces.push({
    kind: 'box',
    x,
    z,
    halfX,
    halfZ,
    // Decorative pads and paths are visual decals. Keep player movement on one
    // consistent plane so feet do not sink behind raised markers.
    topY: WALKABLE_PLANE_Y,
    rotation,
  });
}

function mountPortalForecourt(
  scene: Scene,
  position: [number, number, number],
  rotation: number,
  color: string,
  scale = 1,
): void {
  const forecourt = createPortalForecourt(color, scale);
  forecourt.position.set(position[0], 0, position[2]);
  forecourt.rotation.y = rotation;
  applyShadowPolicy(forecourt);
  scene.add(forecourt);
}

function createPortalForecourt(color: string, scale: number): Group {
  const group = new Group();
  const baseMaterial = new MeshStandardMaterial({
    color: '#665d50',
    roughness: 0.92,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#fff2cc',
    emissive: new Color(color),
    emissiveIntensity: 0.18,
    roughness: 0.3,
    transparent: true,
    opacity: 0.82,
  });
  const pathMaterial = new MeshStandardMaterial({
    color: '#7b6b55',
    roughness: 0.88,
  });

  const base = new Mesh(new CylinderGeometry(1.92 * scale, 2.18 * scale, 0.012, 24), baseMaterial);
  base.position.y = 0.003;
  base.receiveShadow = true;
  group.add(base);

  const ring = new Mesh(new TorusGeometry(1.56 * scale, 0.018 * scale, 8, 36), trimMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.01;
  group.add(ring);

  const path = new Mesh(new BoxGeometry(1.2 * scale, 0.012, 2.9 * scale), pathMaterial);
  path.position.set(0, 0.003, -2.05 * scale);
  path.receiveShadow = true;
  group.add(path);

  for (let index = 0; index < 5; index += 1) {
    const stone = new Mesh(
      new CylinderGeometry(0.34 * scale, 0.42 * scale, 0.014, 9),
      pathMaterial.clone(),
    );
    stone.position.set(
      (index % 2 === 0 ? -0.25 : 0.25) * scale,
      0.006,
      (-3.1 - index * 0.58) * scale,
    );
    stone.rotation.y = index * 0.42;
    stone.receiveShadow = true;
    group.add(stone);
  }

  return group;
}

function mountGuidePad(
  scene: Scene,
  placement: SceneNpcPlacement,
  scale = 1,
): void {
  const group = new Group();
  const base = new Mesh(
    new CylinderGeometry(1.12 * scale, 1.34 * scale, 0.018, 18),
    new MeshStandardMaterial({
      color: '#5f654e',
      roughness: 0.94,
    }),
  );
  base.position.y = 0.006;
  base.receiveShadow = true;
  const ring = new Mesh(
    new TorusGeometry(0.94 * scale, 0.014 * scale, 8, 28),
    new MeshStandardMaterial({
      color: '#fff4d0',
      emissive: new Color(placement.padColor),
      emissiveIntensity: 0.16,
      roughness: 0.35,
      transparent: true,
      opacity: 0.74,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  group.add(base, ring);
  group.position.set(placement.position[0], 0, placement.position[2]);
  group.rotation.y = placement.yaw;
  applyShadowPolicy(group);
  scene.add(group);
}

function createHubSceneRuntime(world: WorldState, portal: PortalSystem): SceneRuntime {
  const scene = new Scene();
  const lighting = createLighting(scene);
  const interactables: Interactable[] = [];
  const npcs: NPC[] = [];
  const colliders: TraversalCollider[] = [];
  const elevationSurfaces: ElevationSurface[] = [];
  const importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>> = [];
  const ambientUpdaters: Array<(delta: number, elapsed: number) => void> = [];
  const bundles = new Map<string, RegionBundle>();
  const tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  > = [];
  const terrainMaterial = new MeshStandardMaterial({
    color: '#2f4f35',
    roughness: 0.98,
    metalness: 0.02,
  });
  const backdrop = createValleyBackdrop(scene, tickers);

  mountOrganicGround(scene, 'hub', HUB_SCENERY_HALF_EXTENT, terrainMaterial);
  mountHubElevationSurfaces(elevationSurfaces);

  const heart = buildHeartGrove(
    scene,
    world,
    portal,
    interactables,
    tickers,
    colliders,
    {
      lighting,
      terrainMaterial,
      cloudMaterials: backdrop.cloudMaterials,
      driftingClouds: backdrop.driftingClouds,
    },
  );
  bundles.set('heart_grove', heart.bundle);
  mountHubBoundaryScenery(scene, colliders, importedDisplays);
  mountHubNpcStaging(scene, colliders, importedDisplays);
  mountHubRegionPortals(
    scene,
    world,
    interactables,
    colliders,
    heart.portalSurfaces,
    tickers,
  );
  mountHubFlyingAccents(scene, interactables, importedDisplays, ambientUpdaters, world);
  mountHubRoamingFauna(scene, interactables, ambientUpdaters, world);

  for (const npcDefinition of world
    .getNpcDefinitions()
    .filter((definition) => definition.regionId === 'heart_grove')) {
    const npc = createSceneNpc(npcDefinition);
    npcs.push(npc);
    interactables.push(npc);
    scene.add(npc.object);
  }

  for (const charm of BLOOM_CHARMS.filter(
    (definition) => definition.regionId === 'heart_grove',
  )) {
    const collectible = new BloomCharm(
      charm.id,
      charm.position,
      charm.accent,
      world,
      charm.unlock === 'all_regions_thriving'
        ? (currentWorld) => {
            const summary = currentWorld.getValleySummary();
            return summary.thrivingRegions === summary.totalRegions;
          }
        : undefined,
      charm.displayName,
      charm.discoveryText,
    );
    interactables.push(collectible);
    scene.add(collectible.object);
  }

  const defaultSpawn = new Vector3(0, 1.1, 13.6);
  const spawnFacingYaw = getSpawnFacingYaw(heart.portalSpawn, [0, 0, 0]);
  applySceneStageMood(
    scene,
    world.getRegionStage('heart_grove'),
    world.getRegionSnapshot('heart_grove').completionRatio,
  );

  return {
    id: 'hub',
    scene,
    interactables,
    npcs,
    boundsHalfExtent: HUB_BOUNDS_HALF_EXTENT,
    spawnPoint: defaultSpawn.clone(),
    defaultSpawn,
    portalSpawn: heart.portalSpawn,
    spawnFacingYaw,
    portalSurfaces: heart.portalSurfaces,
    colliders,
    elevationSurfaces,
    applyRegion(regionId, snapshot) {
      bundles.get(regionId)?.apply(snapshot);
      if (regionId === 'heart_grove') {
        applySceneStageMood(scene, snapshot.stage, snapshot.completionRatio);
      }
    },
    getActiveRegionId() {
      return 'heart_grove';
    },
    tick(delta, elapsed, camera) {
      for (const tick of tickers) {
        tick(delta, elapsed, camera);
      }
      for (const updater of ambientUpdaters) {
        updater(delta, elapsed);
      }
      for (const imported of importedDisplays) {
        imported.update(elapsed);
      }
    },
    dispose() {
      scene.clear();
    },
  };
}

function createPortalWorldSceneRuntime(
  world: WorldState,
  _portal: PortalSystem,
  sceneId: PortalWorldSceneId,
): SceneRuntime {
  const scene = new Scene();
  createLighting(scene);
  scene.userData.portalWorldAccent = PORTAL_WORLD_COLORS[sceneId];
  const interactables: Interactable[] = [];
  const npcs: NPC[] = [];
  const colliders: TraversalCollider[] = [];
  const elevationSurfaces: ElevationSurface[] = [];
  const tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  > = [];
  const terrainMaterial = new MeshStandardMaterial({
    color: new Color('#294638').lerp(new Color(PORTAL_WORLD_COLORS[sceneId]), 0.08),
    roughness: 0.96,
    metalness: 0.02,
  });
  createValleyBackdrop(scene, tickers);

  const bundle = buildPortalWorldRegion(
    sceneId,
    scene,
    world,
    interactables,
    tickers,
    colliders,
  );
  mountOrganicGround(
    scene,
    sceneId,
    PORTAL_WORLD_SCENERY_HALF_EXTENT,
    terrainMaterial,
    bundle.center,
  );
  mountOrganicBoundaryColliders(
    colliders,
    sceneId,
    bundle.center,
    PORTAL_WORLD_SCENERY_HALF_EXTENT * 0.88,
  );
  mountPortalWorldScenery(
    sceneId,
    scene,
    interactables,
    colliders,
    tickers,
    bundle.center,
  );
  const portalSurfaces: Mesh[] = [];
  const spawnPoint = mountReturnToHubPortal(
    scene,
    interactables,
    colliders,
    portalSurfaces,
    bundle.center,
    PORTAL_WORLD_COLORS[sceneId],
    sceneId,
  );
  mountPortalWorldElevationSurfaces(elevationSurfaces, sceneId, bundle.center);
  const guidePlacement = SCENE_NPC_PLACEMENTS[REGION_GUIDES[sceneId]];
  const spawnFacingYaw = getSpawnFacingYaw(spawnPoint, guidePlacement.position);

  for (const npcDefinition of world
    .getNpcDefinitions()
    .filter((definition) => definition.regionId === sceneId)) {
    const npc = createSceneNpc(npcDefinition);
    npcs.push(npc);
    interactables.push(npc);
    scene.add(npc.object);
  }

  for (const charm of BLOOM_CHARMS.filter(
    (definition) => definition.regionId === sceneId,
  )) {
    const collectible = new BloomCharm(
      charm.id,
      charm.position,
      charm.accent,
      world,
      undefined,
      charm.displayName,
      charm.discoveryText,
    );
    interactables.push(collectible);
    scene.add(collectible.object);
  }

  applySceneStageMood(
    scene,
    world.getRegionStage(sceneId),
    world.getRegionSnapshot(sceneId).completionRatio,
  );

  return {
    id: sceneId,
    scene,
    interactables,
    npcs,
    boundsHalfExtent: PORTAL_WORLD_BOUNDS_HALF_EXTENT,
    spawnPoint,
    defaultSpawn: spawnPoint.clone(),
    portalSpawn: spawnPoint.clone(),
    spawnFacingYaw,
    portalSurfaces,
    colliders,
    elevationSurfaces,
    applyRegion(regionId, snapshot) {
      if (regionId === sceneId) {
        bundle.apply(snapshot);
        applySceneStageMood(scene, snapshot.stage, snapshot.completionRatio);
      }
    },
    getActiveRegionId() {
      return sceneId;
    },
    tick(delta, elapsed, camera) {
      bundle.tick?.(elapsed);
      for (const tick of tickers) {
        tick(delta, elapsed, camera);
      }
    },
    dispose() {
      scene.clear();
    },
  };
}

function buildPortalWorldRegion(
  sceneId: PortalWorldSceneId,
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
): RegionBundle {
  switch (sceneId) {
    case 'sunken_garden':
      return buildShiftedLegacyRegion(
        scene,
        colliders,
        getRegionOffset(sceneId),
        () => buildSunkenGarden(scene, world, interactables, tickers, colliders),
      );
    case 'cinder_meadow':
      return buildCinderMeadowRegion(scene, world, interactables, tickers, colliders);
    case 'mosslight_hollow':
      return buildShiftedLegacyRegion(
        scene,
        colliders,
        getRegionOffset(sceneId),
        () => buildMosslightHollow(scene, world, interactables, tickers, colliders),
      );
    case 'cloudmill_ridge':
      return buildShiftedLegacyRegion(
        scene,
        colliders,
        getRegionOffset(sceneId),
        () => buildCloudmillRidge(scene, world, interactables, tickers, colliders),
      );
  }
}

function mountHubRegionPortals(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  portalSurfaces: Mesh[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
): void {
  const portalEntries: Array<{
    sceneId: PortalWorldSceneId;
    portal: ImportedPortalArchRig;
    baseRotation: number;
  }> = [];

  for (const sceneId of PORTAL_WORLD_SCENES) {
    const color = PORTAL_WORLD_COLORS[sceneId];
    const placement = HUB_PORTAL_PLACEMENTS[sceneId];
    mountPortalForecourt(scene, placement.position, placement.rotation, color, 0.86);
    const portal = buildImportedPortalArch(color, {
      targetHeight: 3.08,
      sparkleCount: 28,
      sparkleScale: [2.4, 3.25, 2.4],
      surfaceOpacity: 0.34,
    });
    const arch = portal.group;
    arch.position.set(...placement.position);
    arch.rotation.y = placement.rotation;
    arch.scale.setScalar(0.86);
    applyShadowPolicy(arch);
    scene.add(arch);
    portalSurfaces.push(portal.surface);
    pushCircleCollider(colliders, placement.position[0], placement.position[2], 0.9);
    portalEntries.push({ sceneId, portal, baseRotation: placement.rotation });

    interactables.push({
      id: `portal_${sceneId}`,
      object: arch,
      isActive: () => true,
      getPrompt(currentWorld) {
        const snapshot = currentWorld.getRegionSnapshot(sceneId);
        return snapshot.stage === 'thriving'
          ? `E Revisit ${snapshot.displayName}`
          : `E Enter ${snapshot.displayName}`;
      },
      getFocusTarget: () => arch.position.clone().add(new Vector3(0, 1.8, 0)),
      getFocusStrength: () => 0.78,
      interact(context) {
        context.audio.playReleaseTone();
        context.beginSceneTransition(sceneId);
      },
    });
  }

  tickers.push((_delta, elapsed) => {
    portalEntries.forEach((entry, index) => {
      const snapshot = world.getRegionSnapshot(entry.sceneId);
      const activation =
        snapshot.stage === 'thriving'
          ? 1.18
          : snapshot.stage === 'awakening'
            ? 0.82
            : 0.52;
      entry.portal.group.rotation.y =
        entry.baseRotation + Math.sin(elapsed * 0.42 + index * 0.7) * 0.025;
      animateImportedPortalArch(entry.portal, elapsed, activation);
    });
  });
}

function mountReturnToHubPortal(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  portalSurfaces: Mesh[],
  center: Vector3,
  color: string,
  sceneId: PortalWorldSceneId,
): Vector3 {
  const portalPosition = center.clone().add(new Vector3(0, 0, 10.8));
  const spawnPoint = center.clone().add(new Vector3(-2.2, 1.1, 6.7));
  mountPortalForecourt(
    scene,
    [portalPosition.x, portalPosition.y, portalPosition.z],
    0,
    color,
    0.94,
  );
  const portal = buildImportedPortalArch(color, {
    targetHeight: 3.08,
    sparkleCount: 26,
    sparkleScale: [2.5, 3.25, 2.5],
    surfaceOpacity: 0.42,
  });
  const arch = portal.group;
  arch.position.copy(portalPosition);
  arch.rotation.y = 0;
  arch.scale.setScalar(0.94);
  applyShadowPolicy(arch);
  scene.add(arch);
  portalSurfaces.push(portal.surface);
  pushCircleCollider(colliders, portalPosition.x, portalPosition.z, 0.95);

  interactables.push({
    id: `return_to_hub_${sceneId}`,
    object: arch,
    isActive: () => true,
    getPrompt: () => 'E Return to Heart Grove',
    getFocusTarget: () => arch.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.8,
    interact(context) {
      context.audio.playReleaseTone();
      context.beginSceneTransition('hub');
    },
    update(elapsed) {
      arch.rotation.y = Math.sin(elapsed * 0.42) * 0.05;
      animateImportedPortalArch(portal, elapsed, 0.94 + Math.sin(elapsed * 1.7) * 0.08);
    },
  });

  return spawnPoint;
}

interface HubAssetPlacement {
  sourceId: string;
  position: [number, number, number];
  rotation?: number;
  colliderRadius?: number;
  modelOverride?: Partial<ImportedAssetRenderSpec>;
}

interface PortalWorldFlyingAccent {
  id?: string;
  sourceId: string;
  center: [number, number, number];
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  targetHeight: number;
  label?: string;
  toast?: string;
  cue?: WildlifeCueId;
}

interface SceneNpcPlacement {
  position: [number, number, number];
  yaw: number;
  padColor: string;
}

type WildlifeCueId = 'fox' | 'deer' | 'wolf' | 'crow' | 'hummingbird';

interface PortalWorldRoamingAnimalSpec {
  id: string;
  label: string;
  toast: string;
  cue: WildlifeCueId;
  assetId: AmbientAnimalAssetId;
  accent?: string;
  moveSpeed?: number;
  bobAmplitude?: number;
  initialDelay?: number;
  loopDelay?: number;
  targetHeight?: number;
  rootScale?: [number, number, number];
  path: Array<[number, number, number]>;
}

interface PortalWorldStaticAnimalSpec {
  id: string;
  label: string;
  toast: string;
  cue: WildlifeCueId;
  sourceId: string;
  position: [number, number, number];
  rotation?: number;
  targetHeight: number;
  rootScale?: [number, number, number];
}

function applySceneStageMood(
  scene: Scene,
  stage: RegionStage,
  completionRatio: number,
): void {
  const ratio = Math.min(Math.max(completionRatio, 0), 1);
  const stageLift =
    stage === 'blighted' ? 0 : stage === 'awakening' ? 0.05 : 0.1;
  scene.userData.toneMappingExposure = 1.08 + stageLift + ratio * 0.05;
  scene.userData.bloomIntensityScale = 0.9 + stageLift * 1.3 + ratio * 0.18;
  scene.userData.bloomThresholdLift =
    stage === 'blighted' ? 0.05 : stage === 'awakening' ? 0.01 : -0.04;

  const lighting = scene.userData.lightingRig as LightingRig | undefined;
  const accentHex =
    typeof scene.userData.portalWorldAccent === 'string'
      ? scene.userData.portalWorldAccent
      : null;
  if (!lighting || !accentHex) {
    return;
  }

  const accent = new Color(accentHex);
  const stageSky =
    stage === 'blighted'
      ? new Color('#85a0b2')
      : stage === 'awakening'
        ? new Color('#9fbbcf')
        : new Color('#c6deef');
  const stageGround =
    stage === 'blighted'
      ? new Color('#586652')
      : stage === 'awakening'
        ? new Color('#69785d')
        : new Color('#7b8e6b');
  const stageSun =
    stage === 'blighted'
      ? new Color('#fff0cf')
      : stage === 'awakening'
        ? new Color('#fff4d7')
        : new Color('#fff9e4');
  const stageBackdrop =
    stage === 'blighted'
      ? new Color('#28465a')
      : stage === 'awakening'
        ? new Color('#3c6076')
        : new Color('#537d95');
  const stageFog =
    stage === 'blighted'
      ? new Color('#3d5968')
      : stage === 'awakening'
        ? new Color('#567684')
        : new Color('#71919c');

  lighting.sky.color.copy(
    stageSky.lerp(accent.clone().lerp(new Color('#f5fbff'), 0.36), 0.1 + ratio * 0.18),
  );
  lighting.sky.groundColor.copy(
    stageGround.lerp(new Color('#90aa79'), 0.08 + ratio * 0.2),
  );
  lighting.sky.intensity =
    stage === 'blighted'
      ? 1.16 + ratio * 0.12
      : stage === 'awakening'
        ? 1.28 + ratio * 0.16
        : 1.42 + ratio * 0.18;

  lighting.sun.color.copy(
    stageSun.lerp(accent.clone().lerp(new Color('#fff6dd'), 0.14), 0.04 + ratio * 0.06),
  );
  lighting.sun.intensity =
    stage === 'blighted'
      ? 1.12 + ratio * 0.1
      : stage === 'awakening'
        ? 1.24 + ratio * 0.14
        : 1.4 + ratio * 0.18;
  lighting.sun.position.set(16 - ratio * 1.4, 20 + ratio * 5.5, 9 + ratio * 2.8);
  lighting.heartGlow.color.copy(
    new Color(Palette.heartGlow).lerp(accent, 0.24 + ratio * 0.2),
  );
  lighting.heartGlow.intensity =
    stage === 'blighted'
      ? 1.04 + ratio * 0.16
      : stage === 'awakening'
        ? 1.22 + ratio * 0.2
        : 1.44 + ratio * 0.22;

  const background = scene.background as Color | null;
  if (background) {
    background.copy(
      stageBackdrop.lerp(accent.clone().lerp(new Color('#eefaff'), 0.24), 0.06 + ratio * 0.1),
    );
  }

  const fog = scene.fog as { color: Color; near: number; far: number } | null;
  if (fog) {
    fog.color.copy(
      stageFog.lerp(accent.clone().lerp(new Color('#d9eff4'), 0.18), 0.08 + ratio * 0.14),
    );
    fog.near = 24 - ratio * 2;
    fog.far = 118 + ratio * 8;
  }
}

function getSpawnFacingYaw(
  from: Vector3,
  target: [number, number, number] | Vector3,
): number {
  const targetX = target instanceof Vector3 ? target.x : target[0];
  const targetZ = target instanceof Vector3 ? target.z : target[2];
  return Math.atan2(targetX - from.x, targetZ - from.z);
}

function mountPortalWorldScenery(
  sceneId: PortalWorldSceneId,
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  center: Vector3,
): void {
  const importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>> = [];
  const ambientUpdaters: Array<(delta: number, elapsed: number) => void> = [];

  switch (sceneId) {
    case 'sunken_garden':
      mountSunkenGardenScenery(scene, interactables, colliders, importedDisplays, ambientUpdaters, center);
      break;
    case 'cinder_meadow':
      mountCinderMeadowScenery(scene, interactables, colliders, importedDisplays, ambientUpdaters, center);
      break;
    case 'mosslight_hollow':
      mountMosslightHollowScenery(scene, interactables, colliders, importedDisplays, ambientUpdaters, center);
      break;
    case 'cloudmill_ridge':
      mountCloudmillRidgeScenery(scene, interactables, colliders, importedDisplays, ambientUpdaters, center);
      break;
  }
  mountPortalWorldGuideStaging(sceneId, scene, colliders, importedDisplays, center);

  tickers.push((delta, elapsed) => {
    for (const imported of importedDisplays) {
      imported.update(elapsed);
    }
    for (const update of ambientUpdaters) {
      update(delta, elapsed);
    }
  });
}

function mountSunkenGardenScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  mountPortalWorldTerrainForms(scene, center, [
    { position: [-15.4, -0.74, -11.8], scale: [5.8, 1.04, 3.7], color: '#4f6957' },
    { position: [-3.2, -0.78, -16.3], scale: [6.3, 1.14, 3.2], color: '#496653' },
    { position: [11.6, -0.76, -14.4], scale: [6.2, 1.08, 3.4], color: '#526f5c' },
    { position: [16.8, -0.82, -2.8], scale: [3.8, 1.04, 6.2], color: '#5b735f' },
    { position: [10.8, -0.76, 14.8], scale: [6.4, 1.06, 3.5], color: '#607765' },
    { position: [-8.6, -0.78, 15.5], scale: [7.0, 1.1, 3.4], color: '#4c6757' },
    { position: [-17.4, -0.82, 4.0], scale: [3.8, 1.02, 6.5], color: '#47614f' },
  ]);

  mountPortalWorldAssetPlacements(scene, colliders, importedDisplays, center, [
    { sourceId: 'review-scenery-mountain-group-user', position: [-16.0, -0.1, -18.2], rotation: 0.1, colliderRadius: 2.0, modelOverride: { targetHeight: 5.7 } },
    { sourceId: 'review-scenery-mountains-user', position: [0.8, -0.1, -20.0], rotation: -0.08, colliderRadius: 2.3, modelOverride: { targetHeight: 6.4 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [17.6, -0.08, -12.8], rotation: -0.16, colliderRadius: 2.0, modelOverride: { targetHeight: 5.4 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-14.6, 0.02, -7.6], rotation: -0.16, colliderRadius: 0.86, modelOverride: { targetHeight: 3.6 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-16.2, 0.02, 7.2], rotation: 0.24, colliderRadius: 1.08, modelOverride: { targetHeight: 3.9 } },
    { sourceId: 'review-scenery-autumn-tree', position: [15.2, 0.02, 8.2], rotation: -0.24, colliderRadius: 0.86, modelOverride: { targetHeight: 3.7 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [12.4, 0.02, -8.6], rotation: 0.18, colliderRadius: 0.84, modelOverride: { targetHeight: 3.5 } },
    { sourceId: 'review-scenery-small-bridge-user', position: [-5.0, 0.04, -1.4], rotation: 1.36, modelOverride: { targetHeight: 0.92, rootScale: [1.18, 1, 0.88] } },
    { sourceId: 'review-scenery-fountain-isa', position: [5.4, 0.02, -3.8], rotation: -0.2, colliderRadius: 0.82, modelOverride: { targetHeight: 1.22 } },
    { sourceId: 'review-scenery-cobblestone-path-long', position: [-1.2, 0.04, 4.8], rotation: 0.08, modelOverride: { targetHeight: 0.09, rootScale: [1.42, 1, 0.72] } },
    { sourceId: 'review-scenery-rocks-rts', position: [-10.7, 0.02, 10.8], rotation: 0.2, colliderRadius: 0.6, modelOverride: { targetHeight: 0.62 } },
    { sourceId: 'review-scenery-rock-user', position: [10.2, 0.02, 12.1], rotation: -0.24, colliderRadius: 0.52, modelOverride: { targetHeight: 0.58 } },
    { sourceId: 'review-scenery-grass-rts', position: [-7.8, 0.025, -5.1], rotation: 0.22, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [7.0, 0.025, 1.8], rotation: -0.18, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-8.6, 0.025, 3.2], rotation: 0.16, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-flowers-creative', position: [8.4, 0.025, -8.2], rotation: -0.14, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-cart-user', position: [3.4, 0.02, -7.0], rotation: -0.34, colliderRadius: 0.46, modelOverride: { targetHeight: 0.62, rootScale: [0.78, 1, 0.84] } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [4.6, 0.025, -6.2], rotation: 0.24, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-fence-user', position: [6.8, 0.02, -5.5], rotation: 1.02, colliderRadius: 0.32, modelOverride: { targetHeight: 0.68, rootScale: [0.58, 1, 0.88] } },
    { sourceId: 'review-scenery-flowers-creative', position: [-13.0, 0.025, -6.8], rotation: -0.18, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-hut-rts', position: [-12.2, 0.02, 12.4], rotation: 0.54, colliderRadius: 0.68, modelOverride: { targetHeight: 1.16 } },
    { sourceId: 'review-scenery-grass-rts', position: [-12.2, 0.025, 10.8], rotation: 0.16, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [11.1, 0.025, 10.4], rotation: -0.12, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-3.6, 0.025, -7.9], rotation: 0.22, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-flowers-creative', position: [7.8, 0.025, 5.6], rotation: -0.16, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [10.2, 0.03, -9.6], rotation: 0.18, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-grass-rts', position: [-5.8, 0.025, 8.6], rotation: -0.2, modelOverride: { targetHeight: 0.5 } },
  ]);

  mountPortalWorldFlyingAccents(scene, interactables, importedDisplays, ambientUpdaters, center, [
    { id: 'sunken_hummingbird_mint', label: 'Greet the mint hummingbird', toast: 'The hummingbird flickered over the water with a soft flutter.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird', center: [-7.4, 1.4, 0.8], radiusX: 1.2, radiusZ: 0.7, speed: 1.0, phase: 0.4, targetHeight: 0.22 },
    { id: 'sunken_hummingbird_gold', label: 'Greet the gold hummingbird', toast: 'The gold hummingbird hummed above the fountain spray.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird-gold', center: [6.8, 1.5, -4.8], radiusX: 1.0, radiusZ: 0.74, speed: 1.12, phase: 1.6, targetHeight: 0.22 },
    { id: 'sunken_hummingbird_rose', label: 'Greet the rose hummingbird', toast: 'The rose hummingbird hovered close, then zipped away.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird-rose', center: [4.9, 1.2, -6.6], radiusX: 0.72, radiusZ: 0.5, speed: 1.2, phase: 2.1, targetHeight: 0.2 },
  ]);

  mountPortalWorldRoamingFauna(scene, interactables, ambientUpdaters, center, [
    {
      id: 'sunken_garden_deer',
      assetId: 'review-animal-deer',
      cue: 'deer',
      label: 'Greet the reed deer',
      toast: 'The deer snorted softly and stepped back toward the reeds.',
      targetHeight: 0.9,
      moveSpeed: 0.74,
      path: [
        [-11.8, 0.02, 7.2],
        [-9.4, 0.02, 10.8],
        [-5.4, 0.02, 11.6],
        [-3.2, 0.02, 8.6],
        [-5.8, 0.02, 5.4],
        [-11.8, 0.02, 7.2],
      ],
    },
    {
      id: 'sunken_garden_fox',
      assetId: 'review-animal-fox',
      cue: 'fox',
      label: 'Greet the reed fox',
      toast: 'The fox chirped and slipped through the reeds.',
      moveSpeed: 0.82,
      path: [
        [8.8, 0.02, -8.6],
        [12.4, 0.02, -7.2],
        [14.6, 0.02, -3.8],
        [11.2, 0.02, -1.6],
        [8.1, 0.02, -4.8],
        [8.8, 0.02, -8.6],
      ],
    },
  ]);
  mountInteractiveBonfires(scene, interactables, colliders, importedDisplays, center, [
    { id: 'sunken_bank_bonfire', position: [-12.6, 0.02, 2.8], rotation: 0.42 },
  ]);
}

function mountCinderMeadowScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  mountPortalWorldTerrainForms(scene, center, [
    { position: [-16.6, -0.82, -10.8], scale: [5.5, 1.0, 3.6], color: '#493b38' },
    { position: [-4.0, -0.86, -17.0], scale: [6.5, 1.2, 3.4], color: '#514039' },
    { position: [11.8, -0.8, -14.2], scale: [6.0, 1.04, 3.2], color: '#58463b' },
    { position: [17.2, -0.84, 1.2], scale: [3.7, 1.06, 6.1], color: '#604d3f' },
    { position: [8.8, -0.78, 15.6], scale: [6.5, 1.08, 3.4], color: '#674f3f' },
    { position: [-10.2, -0.8, 15.4], scale: [6.8, 1.1, 3.5], color: '#57433a' },
    { position: [-17.8, -0.84, 2.6], scale: [3.8, 1.08, 6.6], color: '#4e3d37' },
  ]);

  mountPortalWorldAssetPlacements(scene, colliders, importedDisplays, center, [
    { sourceId: 'review-scenery-mountains-user', position: [-15.8, -0.08, -18.0], rotation: 0.18, colliderRadius: 2.2, modelOverride: { targetHeight: 6.1 } },
    { sourceId: 'review-scenery-mountain-rts', position: [1.8, 0.0, -19.2], rotation: -0.2, colliderRadius: 1.5, modelOverride: { targetHeight: 4.8 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [17.5, -0.08, -9.2], rotation: -0.14, colliderRadius: 1.9, modelOverride: { targetHeight: 5.2 } },
    { sourceId: 'review-scenery-dead-trees-user', position: [-14.8, 0.02, -4.2], rotation: 0.28, colliderRadius: 1.2, modelOverride: { targetHeight: 3.8 } },
    { sourceId: 'review-scenery-pine-trees', position: [13.6, 0.02, -6.2], rotation: -0.18, colliderRadius: 1.0, modelOverride: { targetHeight: 3.9 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [14.2, 0.02, 10.3], rotation: 0.16, colliderRadius: 1.04, modelOverride: { targetHeight: 3.5 } },
    { sourceId: 'review-scenery-wood-log-user', position: [5.5, 0.02, 8.0], rotation: 1.18, colliderRadius: 0.42, modelOverride: { targetHeight: 0.36 } },
    { sourceId: 'review-scenery-wood-log-user', position: [7.9, 0.02, 6.1], rotation: -0.48, colliderRadius: 0.42, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-cart-user', position: [-10.8, 0.02, 8.8], rotation: 0.78, colliderRadius: 0.54, modelOverride: { targetHeight: 0.7 } },
    { sourceId: 'review-scenery-wooden-wall-user', position: [-4.7, 0.02, -8.6], rotation: -0.34, colliderRadius: 0.66, modelOverride: { targetHeight: 0.86 } },
    { sourceId: 'review-scenery-fence-user', position: [-2.9, 0.02, -9.0], rotation: -0.28, colliderRadius: 0.38, modelOverride: { targetHeight: 0.74 } },
    { sourceId: 'review-scenery-rocks-rts', position: [-12.4, 0.02, 11.8], rotation: 0.12, colliderRadius: 0.6, modelOverride: { targetHeight: 0.66 } },
    { sourceId: 'review-scenery-rock-user', position: [10.6, 0.02, 13.2], rotation: -0.18, colliderRadius: 0.5, modelOverride: { targetHeight: 0.58 } },
    { sourceId: 'review-scenery-grass-rts', position: [-8.8, 0.025, -2.6], rotation: 0.2, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [8.8, 0.025, -1.2], rotation: -0.14, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-5.8, 0.025, 6.4], rotation: 0.16, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-cart-user', position: [-7.8, 0.02, 8.0], rotation: 0.62, colliderRadius: 0.46, modelOverride: { targetHeight: 0.72 } },
    { sourceId: 'review-scenery-wooden-wall-user', position: [4.0, 0.02, -8.8], rotation: 0.26, colliderRadius: 0.52, modelOverride: { targetHeight: 0.78 } },
    { sourceId: 'review-scenery-gold-rocks-rts', position: [-12.7, 0.02, -2.4], rotation: -0.1, colliderRadius: 0.42, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-dead-trees-user', position: [-16.5, 0.02, 4.8], rotation: -0.16, colliderRadius: 0.92, modelOverride: { targetHeight: 3.1 } },
    { sourceId: 'review-scenery-storage-shed-rts', position: [-13.6, 0.02, 6.6], rotation: 0.48, colliderRadius: 0.9, modelOverride: { targetHeight: 1.58, rootScale: [0.92, 1, 0.92] } },
    { sourceId: 'review-scenery-grass-rts', position: [-10.8, 0.025, 10.8], rotation: 0.18, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [9.8, 0.025, 10.2], rotation: -0.16, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-3.2, 0.025, 7.8], rotation: 0.2, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-flowers-creative', position: [7.1, 0.025, 8.6], rotation: -0.18, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-9.8, 0.03, 8.2], rotation: 0.16, modelOverride: { targetHeight: 0.3 } },
    { sourceId: 'review-scenery-grass-rts', position: [4.6, 0.025, -7.2], rotation: -0.14, modelOverride: { targetHeight: 0.44 } },
  ]);

  mountPortalWorldFlyingAccents(scene, interactables, importedDisplays, ambientUpdaters, center, [
    { id: 'cinder_hummingbird_ember', label: 'Greet the ember hummingbird', toast: 'The hummingbird shimmered through the warm meadow air.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird-gold', center: [-11.2, 1.5, -5.8], radiusX: 1.1, radiusZ: 0.72, speed: 1.08, phase: 1.2, targetHeight: 0.22 },
  ]);
  mountPortalWorldStaticAnimals(scene, interactables, importedDisplays, center, [
    { id: 'cinder_perched_crow', label: 'Listen to the perched crow', toast: 'The crow gave a dry caw from the deadwood.', cue: 'crow', sourceId: 'review-animal-crow', position: [-12.0, 2.85, -5.4], rotation: 0.7, targetHeight: 0.44 },
  ]);
  mountInteractiveBonfires(scene, interactables, colliders, importedDisplays, center, [
    { id: 'cinder_camp_bonfire', position: [6.6, 0.02, 7.0], rotation: 0.24 },
    { id: 'cinder_trail_bonfire', position: [-6.4, 0.02, 5.8], rotation: -0.18 },
  ]);
}

function mountMosslightHollowScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  mountPortalWorldTerrainForms(scene, center, [
    { position: [-16.8, -0.78, -10.0], scale: [5.6, 1.1, 3.6], color: '#2f463f' },
    { position: [-2.8, -0.84, -17.0], scale: [6.6, 1.24, 3.4], color: '#304b41' },
    { position: [12.6, -0.8, -13.6], scale: [6.0, 1.12, 3.5], color: '#365246' },
    { position: [17.4, -0.82, 2.4], scale: [3.8, 1.1, 6.2], color: '#314a42' },
    { position: [9.2, -0.78, 15.8], scale: [6.8, 1.1, 3.4], color: '#36594a' },
    { position: [-9.8, -0.8, 15.8], scale: [6.8, 1.14, 3.6], color: '#2f4d43' },
    { position: [-18.0, -0.82, 2.8], scale: [3.9, 1.1, 6.4], color: '#2b443d' },
  ]);

  mountPortalWorldAssetPlacements(scene, colliders, importedDisplays, center, [
    { sourceId: 'review-scenery-mountain-group-user', position: [-17.2, -0.08, -16.6], rotation: 0.12, colliderRadius: 1.9, modelOverride: { targetHeight: 5.2 } },
    { sourceId: 'review-scenery-mountain-rts', position: [17.4, 0.0, -11.2], rotation: -0.18, colliderRadius: 1.5, modelOverride: { targetHeight: 4.6 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-14.8, 0.02, -7.6], rotation: 0.18, colliderRadius: 1.12, modelOverride: { targetHeight: 4.0 } },
    { sourceId: 'review-scenery-pine-trees', position: [-16.2, 0.02, 6.8], rotation: -0.18, colliderRadius: 1.12, modelOverride: { targetHeight: 4.4 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [14.4, 0.02, -5.4], rotation: -0.12, colliderRadius: 1.08, modelOverride: { targetHeight: 3.8 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [14.0, 0.02, 8.8], rotation: 0.2, colliderRadius: 0.92, modelOverride: { targetHeight: 3.6 } },
    { sourceId: 'review-scenery-wood-log-user', position: [-7.8, 0.02, 7.2], rotation: 0.62, colliderRadius: 0.45, modelOverride: { targetHeight: 0.38 } },
    { sourceId: 'review-scenery-rocks-rts', position: [9.8, 0.02, 12.1], rotation: -0.12, colliderRadius: 0.62, modelOverride: { targetHeight: 0.68 } },
    { sourceId: 'review-scenery-rock-user', position: [-11.8, 0.02, 12.4], rotation: 0.22, colliderRadius: 0.5, modelOverride: { targetHeight: 0.56 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-5.6, 0.03, -4.6], rotation: 0.18, modelOverride: { targetHeight: 0.56 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-4.9, 0.03, -3.8], rotation: -0.16, modelOverride: { targetHeight: 0.38 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [6.7, 0.03, 3.4], rotation: 0.28, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-grass-rts', position: [-8.4, 0.025, 1.2], rotation: 0.16, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [8.0, 0.025, -1.6], rotation: -0.16, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-flowers-creative', position: [2.6, 0.025, 7.8], rotation: 0.2, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [-2.6, 0.025, 5.8], rotation: 0.28, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-fence-user', position: [-6.2, 0.02, 5.6], rotation: -0.72, colliderRadius: 0.32, modelOverride: { targetHeight: 0.66, rootScale: [0.56, 1, 0.82] } },
    { sourceId: 'review-scenery-flowers-creative', position: [12.8, 0.025, -4.8], rotation: 0.2, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-wooden-fortress-rts', position: [12.0, 0.02, -11.0], rotation: -0.48, colliderRadius: 1.1, modelOverride: { targetHeight: 2.2, rootScale: [0.82, 1, 0.78] } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-10.6, 0.03, 8.6], rotation: 0.14, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-12.3, 0.03, 10.1], rotation: -0.22, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-grass-rts', position: [-8.8, 0.025, 9.6], rotation: 0.2, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [10.4, 0.025, 10.6], rotation: -0.14, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-3.8, 0.025, -7.8], rotation: 0.18, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-flowers-creative', position: [8.6, 0.025, 8.2], rotation: -0.18, modelOverride: { targetHeight: 0.42 } },
  ]);

  mountPortalWorldFlyingAccents(scene, interactables, importedDisplays, ambientUpdaters, center, [
    { id: 'hollow_hummingbird_rose', label: 'Greet the hollow hummingbird', toast: 'The hummingbird fluttered between the lantern caps.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird-rose', center: [-5.6, 1.42, 2.8], radiusX: 1.0, radiusZ: 0.72, speed: 1.08, phase: 0.8, targetHeight: 0.2 },
    { id: 'hollow_hummingbird_mint', label: 'Greet the green hummingbird', toast: 'The green hummingbird answered with a tiny wing trill.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird', center: [9.4, 1.68, -5.8], radiusX: 1.0, radiusZ: 0.7, speed: 1.02, phase: 2.4, targetHeight: 0.22 },
  ]);
  mountPortalWorldStaticAnimals(scene, interactables, importedDisplays, center, [
    { id: 'hollow_perched_crow', label: 'Listen to the watchful crow', toast: 'The crow clicked once from the old fortress beam.', cue: 'crow', sourceId: 'review-animal-crow', position: [12.0, 2.68, -6.6], rotation: -0.45, targetHeight: 0.42 },
  ]);

  mountPortalWorldRoamingFauna(scene, interactables, ambientUpdaters, center, [
    {
      id: 'mosslight_hollow_wolf',
      assetId: 'review-animal-wolf',
      cue: 'wolf',
      label: 'Listen to the mist wolf',
      toast: 'The wolf answered with a soft, distant howl.',
      targetHeight: 0.94,
      moveSpeed: 0.78,
      path: [
        [9.4, 0.02, 7.8],
        [12.6, 0.02, 10.6],
        [14.2, 0.02, 14.1],
        [10.9, 0.02, 16.4],
        [7.6, 0.02, 13.2],
        [9.4, 0.02, 7.8],
      ],
    },
    {
      id: 'mosslight_hollow_fox',
      assetId: 'review-animal-fox',
      cue: 'fox',
      label: 'Greet the moss fox',
      toast: 'The fox circled once and vanished into the lantern grass.',
      targetHeight: 0.86,
      moveSpeed: 0.8,
      path: [
        [-13.4, 0.02, 9.8],
        [-15.8, 0.02, 12.9],
        [-13.2, 0.02, 16.5],
        [-9.4, 0.02, 15.2],
        [-9.8, 0.02, 11.2],
        [-13.4, 0.02, 9.8],
      ],
    },
    {
      id: 'mosslight_hollow_deer',
      assetId: 'review-animal-deer',
      cue: 'deer',
      label: 'Greet the mooncap deer',
      toast: 'The deer dipped its head beside the mooncap ring.',
      targetHeight: 0.9,
      moveSpeed: 0.72,
      path: [
        [-4.8, 0.02, -5.2],
        [-1.8, 0.02, -3.8],
        [1.4, 0.02, -1.2],
        [-1.1, 0.02, 2.8],
        [-5.2, 0.02, 1.6],
        [-4.8, 0.02, -5.2],
      ],
    },
  ]);
  mountInteractiveBonfires(scene, interactables, colliders, importedDisplays, center, [
    { id: 'hollow_root_bonfire', position: [-8.4, 0.02, 7.0], rotation: 0.58 },
  ]);
}

function mountCloudmillRidgeScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  mountPortalWorldTerrainForms(scene, center, [
    { position: [-16.4, -0.82, -9.8], scale: [5.6, 1.02, 3.4], color: '#536e82' },
    { position: [-2.0, -0.86, -17.0], scale: [6.8, 1.24, 3.5], color: '#5a7488' },
    { position: [13.0, -0.82, -13.8], scale: [6.2, 1.14, 3.4], color: '#657f93' },
    { position: [17.6, -0.84, 2.4], scale: [3.8, 1.08, 6.2], color: '#607b90' },
    { position: [10.0, -0.78, 16.2], scale: [7.0, 1.08, 3.4], color: '#6f899d' },
    { position: [-8.8, -0.8, 16.0], scale: [6.7, 1.1, 3.4], color: '#5e7890' },
    { position: [-17.4, -0.84, 3.4], scale: [3.8, 1.06, 6.0], color: '#526e84' },
  ]);

  mountPortalWorldAssetPlacements(scene, colliders, importedDisplays, center, [
    { sourceId: 'review-scenery-mountains-user', position: [-17.0, -0.08, -17.4], rotation: 0.12, colliderRadius: 2.3, modelOverride: { targetHeight: 6.4 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [1.4, -0.1, -20.0], rotation: -0.06, colliderRadius: 2.0, modelOverride: { targetHeight: 5.8 } },
    { sourceId: 'review-scenery-mountains-user', position: [18.2, -0.08, -12.8], rotation: -0.16, colliderRadius: 2.3, modelOverride: { targetHeight: 6.2 } },
    { sourceId: 'review-scenery-pine-trees', position: [-14.2, 0.02, -5.8], rotation: -0.12, colliderRadius: 1.08, modelOverride: { targetHeight: 4.2 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-15.2, 0.02, 8.6], rotation: 0.2, colliderRadius: 0.92, modelOverride: { targetHeight: 3.6 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [15.6, 0.02, 8.2], rotation: -0.18, colliderRadius: 1.08, modelOverride: { targetHeight: 3.8 } },
    { sourceId: 'review-scenery-flag-user', position: [-7.6, 0.02, 7.4], rotation: 0.28, colliderRadius: 0.32, modelOverride: { targetHeight: 1.48 } },
    { sourceId: 'review-scenery-flag-user', position: [8.4, 0.02, -6.8], rotation: -0.24, colliderRadius: 0.32, modelOverride: { targetHeight: 1.48 } },
    { sourceId: 'review-scenery-fence-user', position: [4.8, 0.02, 8.4], rotation: 0.52, colliderRadius: 0.36, modelOverride: { targetHeight: 0.78 } },
    { sourceId: 'review-scenery-fence-user', position: [6.0, 0.02, 9.1], rotation: 0.52, colliderRadius: 0.36, modelOverride: { targetHeight: 0.78 } },
    { sourceId: 'review-scenery-rocks-rts', position: [-10.8, 0.02, 12.0], rotation: 0.12, colliderRadius: 0.62, modelOverride: { targetHeight: 0.7 } },
    { sourceId: 'review-scenery-rock-user', position: [11.6, 0.02, 12.6], rotation: -0.2, colliderRadius: 0.5, modelOverride: { targetHeight: 0.58 } },
    { sourceId: 'review-scenery-grass-rts', position: [-8.2, 0.025, -0.8], rotation: 0.18, modelOverride: { targetHeight: 0.45 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [7.6, 0.025, 2.2], rotation: -0.18, modelOverride: { targetHeight: 0.45 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-2.4, 0.025, 8.2], rotation: 0.16, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-watch-tower-rts', position: [-8.8, 0.02, -10.0], rotation: 0.28, colliderRadius: 0.86, modelOverride: { targetHeight: 2.9 } },
    { sourceId: 'review-scenery-gold-rocks-rts', position: [4.2, 0.02, -9.2], rotation: -0.14, colliderRadius: 0.42, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-wood-log-user', position: [10.1, 0.02, 7.4], rotation: -0.5, colliderRadius: 0.34, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-flag-user', position: [-4.8, 0.02, 10.8], rotation: 0.2, colliderRadius: 0.28, modelOverride: { targetHeight: 1.25 } },
    { sourceId: 'review-scenery-sail-ship-user', position: [14.6, 0.06, 13.4], rotation: -0.72, colliderRadius: 0.72, modelOverride: { targetHeight: 1.26, rootScale: [0.82, 0.82, 0.82] } },
    { sourceId: 'review-scenery-grass-rts', position: [-10.1, 0.025, 11.6], rotation: 0.18, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [11.4, 0.025, 10.8], rotation: -0.12, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-flowers-creative', position: [6.8, 0.025, 9.8], rotation: 0.18, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-6.6, 0.025, 8.4], rotation: -0.18, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [9.6, 0.03, 8.8], rotation: 0.14, modelOverride: { targetHeight: 0.32 } },
    { sourceId: 'review-scenery-grass-rts', position: [3.6, 0.025, -8.2], rotation: -0.18, modelOverride: { targetHeight: 0.46 } },
  ]);

  mountPortalWorldFlyingAccents(scene, interactables, importedDisplays, ambientUpdaters, center, [
    { id: 'cloud_hummingbird_gold', label: 'Greet the sky hummingbird', toast: 'The sky hummingbird zipped through the lift current.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird-gold', center: [-5.4, 2.0, -2.8], radiusX: 1.3, radiusZ: 0.9, speed: 0.98, phase: 0.6, targetHeight: 0.22 },
    { id: 'cloud_hummingbird_blue', label: 'Greet the ridge hummingbird', toast: 'The ridge hummingbird fluttered above the rope route.', cue: 'hummingbird', sourceId: 'review-animal-hummingbird', center: [8.8, 2.4, 4.4], radiusX: 1.4, radiusZ: 0.82, speed: 1.16, phase: 2.0, targetHeight: 0.22 },
  ]);
  mountPortalWorldStaticAnimals(scene, interactables, importedDisplays, center, [
    { id: 'cloud_perched_crow', label: 'Listen to the lookout crow', toast: 'The crow called once from the lookout post.', cue: 'crow', sourceId: 'review-animal-crow', position: [8.8, 3.25, 4.4], rotation: 0.35, targetHeight: 0.42 },
  ]);

  mountPortalWorldRoamingFauna(scene, interactables, ambientUpdaters, center, [
    {
      id: 'cloudmill_ridge_deer',
      assetId: 'review-animal-deer',
      cue: 'deer',
      label: 'Greet the ridge deer',
      toast: 'The ridge deer snorted into the wind and bounded onward.',
      targetHeight: 0.94,
      moveSpeed: 0.76,
      path: [
        [-12.2, 0.02, 8.2],
        [-14.6, 0.02, 11.8],
        [-12.4, 0.02, 15.3],
        [-8.4, 0.02, 14.6],
        [-8.8, 0.02, 10.1],
        [-12.2, 0.02, 8.2],
      ],
    },
    {
      id: 'cloudmill_ridge_fox',
      assetId: 'review-animal-fox',
      cue: 'fox',
      label: 'Greet the cliff fox',
      toast: 'The fox barked softly and bounded along the ridge path.',
      moveSpeed: 0.84,
      path: [
        [9.4, 0.02, 8.2],
        [13.2, 0.02, 8.8],
        [15.8, 0.02, 12.2],
        [13.6, 0.02, 15.2],
        [10.0, 0.02, 13.8],
        [9.4, 0.02, 8.2],
      ],
    },
  ]);
  mountInteractiveBonfires(scene, interactables, colliders, importedDisplays, center, [
    { id: 'cloudmill_lookout_bonfire', position: [10.1, 0.02, 7.4], rotation: -0.5 },
  ]);
}

function mountPortalWorldTerrainForms(
  scene: Scene,
  center: Vector3,
  forms: Array<{
    position: [number, number, number];
    scale: [number, number, number];
    color: string;
  }>,
): void {
  for (const form of forms) {
    const mound = createTerrainRise(form.scale, form.color, false);
    mound.position.set(
      center.x + form.position[0],
      form.position[1],
      center.z + form.position[2],
    );
    scene.add(mound);
  }
}

function mountPortalWorldAssetPlacements(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  center: Vector3,
  placements: HubAssetPlacement[],
): void {
  for (const placement of placements) {
    const reviewModel = getLiveImportedAssetModelSpec(
      placement.sourceId,
      placement.modelOverride ?? {},
    );
    const imported = createImportedReviewFigure({
      ...reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: placement.rotation ?? placement.modelOverride?.yaw ?? reviewModel.yaw ?? 0,
    });
    imported.group.position.set(
      center.x + placement.position[0],
      placement.position[1],
      center.z + placement.position[2],
    );
    applyShadowPolicy(imported.group);
    scene.add(imported.group);
    importedDisplays.push(imported);

    if ((placement.colliderRadius ?? 0) > 0) {
      pushCircleCollider(
        colliders,
        center.x + placement.position[0],
        center.z + placement.position[2],
        placement.colliderRadius ?? 0,
      );
    }
  }
}

function mountPortalWorldFlyingAccents(
  scene: Scene,
  interactables: Interactable[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
  flyers: PortalWorldFlyingAccent[],
): void {
  const mounted = flyers.map((flyer, index) => {
    const imported = createImportedReviewFigure({
      ...getLiveImportedAssetModelSpec(flyer.sourceId, {
        targetHeight: flyer.targetHeight,
      }),
      bobAmplitude: 0,
      bobSpeed: 0,
    });
    imported.group.position.set(
      center.x + flyer.center[0],
      flyer.center[1],
      center.z + flyer.center[2],
    );
    scene.add(imported.group);
    importedDisplays.push(imported);
    if (flyer.id && flyer.label && flyer.toast && flyer.cue) {
      interactables.push(createWildlifeInteractable({
        id: flyer.id,
        label: flyer.label,
        toast: flyer.toast,
        cue: flyer.cue,
      }, imported.group));
    }
    return {
      ...flyer,
      imported,
      center: new Vector3(center.x + flyer.center[0], flyer.center[1], center.z + flyer.center[2]),
      phase: flyer.phase + index * 0.27,
    };
  });

  ambientUpdaters.push((_delta, elapsed) => {
    mounted.forEach((flyer) => {
      const heading = elapsed * flyer.speed + flyer.phase;
      const nextX = flyer.center.x + Math.cos(heading) * flyer.radiusX;
      const nextZ = flyer.center.z + Math.sin(heading * 1.07) * flyer.radiusZ;
      flyer.imported.group.position.set(
        nextX,
        flyer.center.y + Math.sin(heading * 1.8) * 0.1,
        nextZ,
      );
      const tangentX = -Math.sin(heading) * flyer.radiusX;
      const tangentZ = Math.cos(heading * 1.07) * flyer.radiusZ * 1.07;
      flyer.imported.group.rotation.y = Math.atan2(tangentX, tangentZ) + Math.PI * 0.5;
      flyer.imported.group.rotation.z = Math.sin(heading * 1.4) * 0.08;
    });
  });
}

function mountPortalWorldStaticAnimals(
  scene: Scene,
  interactables: Interactable[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  center: Vector3,
  animals: PortalWorldStaticAnimalSpec[],
): void {
  for (const animal of animals) {
    const imported = createImportedReviewFigure({
      ...getLiveImportedAssetModelSpec(animal.sourceId, {
        targetHeight: animal.targetHeight,
        rootScale: animal.rootScale,
      }),
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: animal.rotation ?? 0,
    });
    imported.group.position.set(
      center.x + animal.position[0],
      animal.position[1],
      center.z + animal.position[2],
    );
    applyShadowPolicy(imported.group);
    scene.add(imported.group);
    importedDisplays.push(imported);
    interactables.push(createWildlifeInteractable(animal, imported.group));
  }
}

function mountInteractiveBonfires(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  center: Vector3,
  bonfires: Array<{
    id: string;
    position: [number, number, number];
    rotation?: number;
  }>,
): void {
  for (const bonfire of bonfires) {
    const imported = createImportedReviewFigure({
      ...getLiveImportedAssetModelSpec('review-scenery-bonfire-user', {
        targetHeight: 0.48,
      }),
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: bonfire.rotation ?? 0,
    });
    imported.group.position.set(
      center.x + bonfire.position[0],
      bonfire.position[1],
      center.z + bonfire.position[2],
    );

    const flame = createBonfireFlameRig();
    flame.group.visible = false;
    imported.group.add(flame.group);
    applyShadowPolicy(imported.group);
    scene.add(imported.group);
    importedDisplays.push(imported);
    pushCircleCollider(
      colliders,
      center.x + bonfire.position[0],
      center.z + bonfire.position[2],
      0.42,
    );

    let lit = false;
    interactables.push({
      id: bonfire.id,
      object: imported.group,
      isActive: () => true,
      getPrompt: () => lit ? 'E Warm your hands at the bonfire' : 'E Light the bonfire',
      interact(context) {
        if (lit) {
          context.audio.playPulseTone();
          context.bloom.spawnBurst(imported.group.position.clone(), '#ffd7a2', 0.55);
          context.hud.setToast('The lit bonfire warmed your hands.');
          return;
        }

        lit = true;
        flame.group.visible = true;
        context.audio.playRepairTone();
        context.bloom.spawnBurst(imported.group.position.clone(), '#ffbe73', 0.9);
        context.hud.setToast('The bonfire caught and warmed the path.');
      },
      getFocusTarget() {
        return imported.group.position.clone().add(new Vector3(0, 0.8, 0));
      },
      getFocusStrength() {
        return 0.32;
      },
      update(elapsed) {
        if (!lit) {
          return;
        }
        flame.group.scale.setScalar(0.9 + Math.sin(elapsed * 7.4) * 0.08);
        flame.light.intensity = 0.75 + Math.sin(elapsed * 9.2) * 0.12;
      },
    });
  }
}

function createBonfireFlameRig(): { group: Group; light: PointLight } {
  const group = new Group();
  group.position.set(0, 0.34, 0);
  const outer = new Mesh(
    new ConeGeometry(0.16, 0.48, 7),
    new MeshBasicMaterial({
      color: '#ff9b45',
      transparent: true,
      opacity: 0.72,
    }),
  );
  outer.position.y = 0.22;
  const inner = new Mesh(
    new ConeGeometry(0.09, 0.34, 7),
    new MeshBasicMaterial({
      color: '#ffe3a0',
      transparent: true,
      opacity: 0.9,
    }),
  );
  inner.position.y = 0.2;
  const light = new PointLight('#ffb56c', 0.75, 3.2, 1.8);
  light.position.y = 0.35;
  group.add(outer, inner, light);
  return { group, light };
}

function mountPortalWorldRoamingFauna(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
  fauna: PortalWorldRoamingAnimalSpec[],
): void {
  const animals = fauna.map((spec, index) => {
    const visual =
      spec.assetId === 'review-animal-fox'
        ? createFoxVisual(spec.accent ?? '#ffc57b')
        : createImportedAnimalVisual(spec.assetId, {
            targetHeight: spec.targetHeight,
            rootScale: spec.rootScale,
          });
    applyShadowPolicy(visual.object);

    const actor = new AnimalActor(
      visual,
      spec.moveSpeed ?? 0.82,
      spec.bobAmplitude ?? 0.022,
    );
    const path = spec.path.map(
      ([x, y, z]) => new Vector3(center.x + x, y, center.z + z),
    );
    actor.setPosition(path[0]);
    actor.object.rotation.y = getSpawnFacingYaw(path[0], path[1] ?? path[0]);
    scene.add(actor.object);
    actor.startPath(path, spec.initialDelay ?? index * 0.7);
    interactables.push(createWildlifeInteractable(spec, actor.object));
    return {
      actor,
      path,
      loopDelay: spec.loopDelay ?? 3.2 + index * 0.6,
    };
  });

  ambientUpdaters.push((delta, elapsed) => {
    animals.forEach((animal) => {
      animal.actor.update(delta, elapsed);
      if (!animal.actor.isActive) {
        animal.actor.startPath(animal.path, animal.loopDelay);
      }
    });
  });
}

function createWildlifeInteractable(
  spec: Pick<PortalWorldRoamingAnimalSpec, 'id' | 'label' | 'toast' | 'cue'>,
  object: Group,
): Interactable {
  return {
    id: spec.id,
    object,
    isActive: () => object.visible,
    getPrompt: () => object.visible ? `E ${spec.label}` : null,
    interact(context) {
      context.recordCreatureInteraction(spec.id);
      context.audio.playReviewAnimalCue(spec.cue);
      context.bloom.spawnBurst(object.position.clone(), '#f8f3de', 0.7);
      context.hud.setToast(spec.toast);
    },
    getFocusTarget() {
      return object.position.clone().add(new Vector3(0, 0.72, 0));
    },
    getFocusStrength() {
      return 0.24;
    },
  };
}

function mountHubBoundaryScenery(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
): void {
  for (const ridge of [
    { position: [-18.8, -0.78, -17.6], scale: [8.2, 1.18, 4.6] as [number, number, number], color: '#3b5a42' },
    { position: [-5.4, -0.84, -21.2], scale: [8.8, 1.28, 4.2] as [number, number, number], color: '#36543e' },
    { position: [10.8, -0.82, -20.5], scale: [9.4, 1.22, 4.5] as [number, number, number], color: '#3d5c43' },
    { position: [21.3, -0.86, -8.4], scale: [4.4, 1.16, 8.8] as [number, number, number], color: '#3b5845' },
    { position: [22.2, -0.9, 9.6], scale: [4.7, 1.2, 9.4] as [number, number, number], color: '#425f49' },
    { position: [9.2, -0.82, 20.2], scale: [8.8, 1.14, 4.9] as [number, number, number], color: '#3f6248' },
    { position: [-9.8, -0.82, 20.4], scale: [9.2, 1.16, 4.7] as [number, number, number], color: '#3c5c45' },
    { position: [-21.4, -0.88, 8.2], scale: [4.6, 1.18, 8.9] as [number, number, number], color: '#38553f' },
    { position: [-22.1, -0.86, -8.8], scale: [4.3, 1.14, 8.2] as [number, number, number], color: '#3d5a42' },
  ]) {
    const mound = createTerrainRise(ridge.scale, ridge.color, false);
    mound.position.set(ridge.position[0], ridge.position[1], ridge.position[2]);
    scene.add(mound);
  }

  mountHubAssetPlacements(scene, colliders, importedDisplays, [
    { sourceId: 'review-scenery-mountains-user', position: [-24.4, -0.08, -22.6], rotation: 0.14, colliderRadius: 3.6, modelOverride: { targetHeight: 8.4 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [-8.8, -0.1, -25.0], rotation: -0.08, colliderRadius: 3.2, modelOverride: { targetHeight: 7.6 } },
    { sourceId: 'review-scenery-mountains-user', position: [8.4, -0.12, -25.4], rotation: -0.18, colliderRadius: 3.5, modelOverride: { targetHeight: 8.2 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [24.0, -0.1, -18.2], rotation: 0.22, colliderRadius: 3.1, modelOverride: { targetHeight: 7.2 } },
    { sourceId: 'review-scenery-mountain-rts', position: [25.4, 0.0, 1.8], rotation: -0.18, colliderRadius: 2.5, modelOverride: { targetHeight: 6.4 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [23.8, -0.08, 20.4], rotation: -0.12, colliderRadius: 3.1, modelOverride: { targetHeight: 7.4 } },
    { sourceId: 'review-scenery-mountains-user', position: [2.4, -0.1, 25.8], rotation: 0.04, colliderRadius: 3.6, modelOverride: { targetHeight: 8.0 } },
    { sourceId: 'review-scenery-mountain-group-user', position: [-19.6, -0.08, 23.4], rotation: 0.16, colliderRadius: 3.1, modelOverride: { targetHeight: 7.2 } },
    { sourceId: 'review-scenery-mountain-rts', position: [-25.5, 0.0, -1.6], rotation: 0.1, colliderRadius: 2.5, modelOverride: { targetHeight: 6.2 } },
  ]);

  mountHubAssetPlacements(scene, colliders, importedDisplays, [
    { sourceId: 'review-scenery-pine-trees', position: [-21.2, 0.02, -14.8], rotation: 0.08, colliderRadius: 1.18, modelOverride: { targetHeight: 4.4 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-11.8, 0.02, -17.7], rotation: -0.16, colliderRadius: 1.18, modelOverride: { targetHeight: 4.1 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-3.2, 0.02, -19.0], rotation: 0.22, colliderRadius: 1.04, modelOverride: { targetHeight: 4.0 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [6.8, 0.02, -18.7], rotation: -0.2, colliderRadius: 1.04, modelOverride: { targetHeight: 4.2 } },
    { sourceId: 'review-scenery-pine-trees', position: [16.2, 0.02, -15.6], rotation: 0.16, colliderRadius: 1.24, modelOverride: { targetHeight: 4.9 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [19.6, 0.02, -6.2], rotation: -0.12, colliderRadius: 1.22, modelOverride: { targetHeight: 4.4 } },
    { sourceId: 'review-scenery-autumn-tree', position: [19.4, 0.02, 6.4], rotation: 0.18, colliderRadius: 1.08, modelOverride: { targetHeight: 4.2 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [16.1, 0.02, 15.7], rotation: -0.18, colliderRadius: 1.04, modelOverride: { targetHeight: 4.0 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [6.6, 0.02, 19.0], rotation: 0.12, colliderRadius: 1.18, modelOverride: { targetHeight: 4.3 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-3.8, 0.02, 19.1], rotation: 0.08, colliderRadius: 1.18, modelOverride: { targetHeight: 4.4 } },
    { sourceId: 'review-scenery-pine-trees', position: [-14.1, 0.02, 17.2], rotation: -0.08, colliderRadius: 1.22, modelOverride: { targetHeight: 4.6 } },
    { sourceId: 'review-scenery-tree-cluster-rts', position: [-22.4, 0.02, 8.6], rotation: 0.18, colliderRadius: 1.16, modelOverride: { targetHeight: 3.9 } },
    { sourceId: 'review-scenery-birch-tree-user', position: [-22.0, 0.02, -4.8], rotation: -0.2, colliderRadius: 0.98, modelOverride: { targetHeight: 3.6 } },
    { sourceId: 'review-scenery-autumn-tree', position: [-19.8, 0.02, -11.8], rotation: 0.14, colliderRadius: 1.0, modelOverride: { targetHeight: 3.7 } },
  ]);

  mountHubAssetPlacements(scene, colliders, importedDisplays, [
    { sourceId: 'review-scenery-cobblestone-path-long', position: [0, 0.012, -5.5], rotation: 0.02, modelOverride: { targetHeight: 0.1, rootScale: [1.7, 1, 0.86] } },
    { sourceId: 'review-scenery-cobblestone-path-long', position: [4.2, 0.012, -7.6], rotation: -0.72, modelOverride: { targetHeight: 0.1, rootScale: [1.42, 1, 0.78] } },
    { sourceId: 'review-scenery-cobblestone-path-long', position: [-4.2, 0.012, -7.6], rotation: 0.72, modelOverride: { targetHeight: 0.1, rootScale: [1.42, 1, 0.78] } },
    { sourceId: 'review-scenery-path-straight-user', position: [-6.6, 0.012, 4.8], rotation: -0.78, modelOverride: { targetHeight: 0.1, rootScale: [1.3, 1, 0.7] } },
    { sourceId: 'review-scenery-path-straight-user', position: [6.7, 0.012, 3.0], rotation: 0.82, modelOverride: { targetHeight: 0.1, rootScale: [1.26, 1, 0.7] } },
    { sourceId: 'review-scenery-cobblestone-path', position: [0, 0.012, 7.1], rotation: 0.0, modelOverride: { targetHeight: 0.09, rootScale: [1.18, 1, 0.8] } },
  ]);

  mountHubAssetPlacements(scene, colliders, importedDisplays, [
    { sourceId: 'review-scenery-hut-rts', position: [-9.2, 0.02, 4.2], rotation: 1.1, colliderRadius: 0.7, modelOverride: { targetHeight: 1.08, rootScale: [0.76, 1, 0.76] } },
    { sourceId: 'review-scenery-well-user', position: [-14.1, 0.02, 11.4], rotation: -0.36, colliderRadius: 0.9, modelOverride: { targetHeight: 1.42 } },
    { sourceId: 'review-scenery-cart-user', position: [13.3, 0.02, 11.1], rotation: -0.58, colliderRadius: 0.54, modelOverride: { targetHeight: 0.66, rootScale: [0.72, 1, 0.78] } },
    { sourceId: 'review-scenery-house', position: [11.4, 0.02, -12.8], rotation: -0.52, colliderRadius: 0.92, modelOverride: { targetHeight: 1.56, rootScale: [0.82, 1, 0.82] } },
    { sourceId: 'review-scenery-bonfire-user', position: [15.3, 0.02, -6.8], rotation: 0.24, colliderRadius: 0.7, modelOverride: { targetHeight: 0.54 } },
    { sourceId: 'review-scenery-wood-log-user', position: [13.6, 0.02, -7.7], rotation: 1.18, colliderRadius: 0.52, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-wood-log-user', position: [16.4, 0.02, -5.7], rotation: -0.42, colliderRadius: 0.52, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-rocks-rts', position: [-12.7, 0.02, -13.6], rotation: 0.22, colliderRadius: 0.72, modelOverride: { targetHeight: 0.84 } },
    { sourceId: 'review-scenery-rock-user', position: [13.0, 0.02, -13.4], rotation: -0.18, colliderRadius: 0.58, modelOverride: { targetHeight: 0.72 } },
    { sourceId: 'review-scenery-rocks-rts', position: [13.2, 0.02, 15.8], rotation: -0.12, colliderRadius: 0.72, modelOverride: { targetHeight: 0.8 } },
    { sourceId: 'review-scenery-rock-user', position: [-15.6, 0.02, 14.6], rotation: 0.26, colliderRadius: 0.54, modelOverride: { targetHeight: 0.64 } },
  ]);

  mountHubAssetPlacements(scene, colliders, importedDisplays, [
    { sourceId: 'review-scenery-grass-rts', position: [-8.8, 0.025, -1.2], rotation: 0.24, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [-7.4, 0.025, 2.0], rotation: -0.18, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-6.4, 0.025, 0.2], rotation: 0.12, modelOverride: { targetHeight: 0.54 } },
    { sourceId: 'review-scenery-flowers-creative', position: [2.7, 0.025, 3.6], rotation: -0.28, modelOverride: { targetHeight: 0.54 } },
    { sourceId: 'review-scenery-grass-rts', position: [5.4, 0.025, -3.7], rotation: 0.18, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [8.3, 0.025, -1.1], rotation: -0.12, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-flowers-creative', position: [8.6, 0.025, 1.8], rotation: 0.3, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-grass-rts', position: [5.0, 0.025, 7.7], rotation: -0.2, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [-4.6, 0.025, 7.0], rotation: 0.14, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-9.4, 0.025, 8.2], rotation: -0.18, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-grass-rts', position: [6.8, 0.025, -11.6], rotation: 0.2, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [-6.9, 0.025, -11.8], rotation: -0.22, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-12.1, 0.03, 12.7], rotation: 0.3, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-13.0, 0.03, 13.4], rotation: -0.18, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-grass-rts', position: [-3.6, 0.025, 1.6], rotation: 0.12, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [3.5, 0.025, 1.8], rotation: -0.18, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-2.8, 0.025, -2.8], rotation: 0.24, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-flowers-creative', position: [2.9, 0.025, -2.9], rotation: -0.22, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-grass-rts', position: [-1.7, 0.025, 6.4], rotation: 0.18, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [1.8, 0.025, 6.5], rotation: -0.14, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-flowers-creative', position: [6.2, 0.025, 6.8], rotation: 0.16, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-6.4, 0.025, 6.5], rotation: -0.16, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-grass-rts', position: [9.2, 0.025, -8.4], rotation: 0.18, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [-9.4, 0.025, -8.2], rotation: -0.18, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [11.4, 0.03, 10.2], rotation: 0.22, modelOverride: { targetHeight: 0.36 } },
    { sourceId: 'review-scenery-mushroom-quaternius', position: [-10.6, 0.03, -10.4], rotation: -0.2, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-grass-rts', position: [-10.8, 0.025, 5.4], rotation: 0.22, modelOverride: { targetHeight: 0.54 } },
    { sourceId: 'review-scenery-flowers-creative', position: [-8.4, 0.025, 5.8], rotation: -0.18, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [-11.6, 0.025, 3.3], rotation: 0.14, modelOverride: { targetHeight: 0.48 } },
    { sourceId: 'review-scenery-grass-rts', position: [12.1, 0.025, 12.2], rotation: -0.12, modelOverride: { targetHeight: 0.5 } },
    { sourceId: 'review-scenery-flowers-creative', position: [14.8, 0.025, 9.6], rotation: 0.18, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [12.9, 0.025, 9.9], rotation: -0.2, modelOverride: { targetHeight: 0.48 } },
  ]);

}

function mountHubNpcStaging(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
): void {
  for (const id of ['juniper', 'rowan', 'mira', 'sable']) {
    mountGuidePad(scene, SCENE_NPC_PLACEMENTS[id], 0.92);
  }

  mountHubAssetPlacements(scene, colliders, importedDisplays, [
    { sourceId: 'review-scenery-cart-user', position: [-6.9, 0.02, 3.3], rotation: -0.4, colliderRadius: 0.42, modelOverride: { targetHeight: 0.58, rootScale: [0.72, 1, 0.76] } },
    { sourceId: 'review-scenery-flowers-creative', position: [-5.4, 0.025, 3.9], rotation: 0.18, modelOverride: { targetHeight: 0.45 } },
    { sourceId: 'review-scenery-rocks-rts', position: [4.6, 0.02, -3.9], rotation: -0.14, colliderRadius: 0.42, modelOverride: { targetHeight: 0.52 } },
    { sourceId: 'review-scenery-grass-rts', position: [6.8, 0.025, -1.8], rotation: 0.2, modelOverride: { targetHeight: 0.46 } },
    { sourceId: 'review-scenery-fence-user', position: [-1.9, 0.02, 6.9], rotation: -0.08, colliderRadius: 0.3, modelOverride: { targetHeight: 0.68, rootScale: [0.58, 1, 0.82] } },
    { sourceId: 'review-scenery-flowers-creative', position: [0.9, 0.025, 6.8], rotation: -0.2, modelOverride: { targetHeight: 0.44 } },
    { sourceId: 'review-scenery-wood-log-user', position: [3.4, 0.02, -6.6], rotation: -0.58, colliderRadius: 0.34, modelOverride: { targetHeight: 0.34 } },
    { sourceId: 'review-scenery-flag-user', position: [0.4, 0.02, -7.1], rotation: 0.16, colliderRadius: 0.26, modelOverride: { targetHeight: 1.18 } },
  ]);
}

function mountPortalWorldGuideStaging(
  sceneId: PortalWorldSceneId,
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  center: Vector3,
): void {
  const guide = SCENE_NPC_PLACEMENTS[REGION_GUIDES[sceneId]];
  mountGuidePad(scene, guide, 0.95);

  const guideOffset: [number, number, number] = [
    guide.position[0] - center.x,
    0,
    guide.position[2] - center.z,
  ];
  const common: HubAssetPlacement[] = [
    { sourceId: 'review-scenery-cobblestone-path', position: [guideOffset[0] * 0.52, 0.035, guideOffset[2] * 0.52], rotation: guide.yaw + Math.PI * 0.5, modelOverride: { targetHeight: 0.08, rootScale: [1.1, 1, 0.7] } },
    { sourceId: 'review-scenery-grass-rts', position: [guideOffset[0] - 0.9, 0.025, guideOffset[2] + 0.62], rotation: 0.18, modelOverride: { targetHeight: 0.42 } },
    { sourceId: 'review-scenery-grass-quaternius-alt', position: [guideOffset[0] + 0.82, 0.025, guideOffset[2] - 0.52], rotation: -0.2, modelOverride: { targetHeight: 0.42 } },
  ];

  mountPortalWorldAssetPlacements(
    scene,
    colliders,
    importedDisplays,
    center,
    [...common, ...getPortalWorldGuideAssets(sceneId, guideOffset)],
  );
}

function getPortalWorldGuideAssets(
  sceneId: PortalWorldSceneId,
  guideOffset: [number, number, number],
): HubAssetPlacement[] {
  switch (sceneId) {
    case 'sunken_garden':
      return [
        { sourceId: 'review-scenery-cart-user', position: [guideOffset[0] - 1.25, 0.02, guideOffset[2] - 0.8], rotation: -0.42, colliderRadius: 0.4, modelOverride: { targetHeight: 0.56, rootScale: [0.72, 1, 0.78] } },
        { sourceId: 'review-scenery-flowers-creative', position: [guideOffset[0] + 1.25, 0.025, guideOffset[2] + 0.86], rotation: 0.2, modelOverride: { targetHeight: 0.44 } },
        { sourceId: 'review-scenery-fence-user', position: [guideOffset[0] - 0.25, 0.02, guideOffset[2] + 1.35], rotation: guideOffset[0] > 0 ? -0.2 : 0.2, colliderRadius: 0.3, modelOverride: { targetHeight: 0.64, rootScale: [0.58, 1, 0.82] } },
      ];
    case 'cinder_meadow':
      return [
        { sourceId: 'review-scenery-wood-log-user', position: [guideOffset[0] - 1.25, 0.02, guideOffset[2] + 0.8], rotation: 1.12, colliderRadius: 0.34, modelOverride: { targetHeight: 0.34 } },
        { sourceId: 'review-scenery-bonfire-user', position: [guideOffset[0] + 1.35, 0.02, guideOffset[2] + 0.95], rotation: -0.18, colliderRadius: 0.44, modelOverride: { targetHeight: 0.42 } },
        { sourceId: 'review-scenery-flag-user', position: [guideOffset[0] + 0.95, 0.02, guideOffset[2] - 1.0], rotation: -0.24, colliderRadius: 0.24, modelOverride: { targetHeight: 1.18 } },
      ];
    case 'mosslight_hollow':
      return [
        { sourceId: 'review-scenery-mushroom-quaternius', position: [guideOffset[0] - 1.18, 0.03, guideOffset[2] + 0.9], rotation: 0.22, modelOverride: { targetHeight: 0.54 } },
        { sourceId: 'review-scenery-mushroom-quaternius', position: [guideOffset[0] + 1.08, 0.03, guideOffset[2] + 0.68], rotation: -0.2, modelOverride: { targetHeight: 0.42 } },
        { sourceId: 'review-scenery-grass-quaternius-alt', position: [guideOffset[0] + 0.3, 0.025, guideOffset[2] - 1.18], rotation: 0.14, modelOverride: { targetHeight: 0.46 } },
      ];
    case 'cloudmill_ridge':
      return [
        { sourceId: 'review-scenery-flag-user', position: [guideOffset[0] - 1.18, 0.02, guideOffset[2] + 0.9], rotation: 0.24, colliderRadius: 0.24, modelOverride: { targetHeight: 1.16 } },
        { sourceId: 'review-scenery-fence-user', position: [guideOffset[0] + 1.28, 0.02, guideOffset[2] + 0.92], rotation: 0.44, colliderRadius: 0.3, modelOverride: { targetHeight: 0.7 } },
        { sourceId: 'review-scenery-rock-user', position: [guideOffset[0] + 0.96, 0.02, guideOffset[2] - 1.02], rotation: -0.18, colliderRadius: 0.34, modelOverride: { targetHeight: 0.48 } },
      ];
  }
}

function mountHubAssetPlacements(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  placements: HubAssetPlacement[],
): void {
  for (const placement of placements) {
    const reviewModel = getLiveImportedAssetModelSpec(
      placement.sourceId,
      placement.modelOverride ?? {},
    );
    const imported = createImportedReviewFigure({
      ...reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: placement.rotation ?? placement.modelOverride?.yaw ?? reviewModel.yaw ?? 0,
    });
    imported.group.position.set(...placement.position);
    applyShadowPolicy(imported.group);
    scene.add(imported.group);
    importedDisplays.push(imported);

    if ((placement.colliderRadius ?? 0) > 0) {
      pushCircleCollider(
        colliders,
        placement.position[0],
        placement.position[2],
        placement.colliderRadius ?? 0,
      );
    }
  }
}

function mountHubFlyingAccents(
  scene: Scene,
  interactables: Interactable[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  world: WorldState,
): void {
  const flyers = [
    {
      id: 'hub_sunken_hummingbird',
      unlockRegion: 'sunken_garden',
      label: 'Greet the grove hummingbird',
      toast: 'The hummingbird fluttered back from the restored water path.',
      sourceId: 'review-animal-hummingbird-gold',
      center: [-6.8, 1.25, 1.2] as [number, number, number],
      radiusX: 1.2,
      radiusZ: 0.8,
      speed: 1.15,
      phase: 0.4,
    },
    {
      id: 'hub_cinder_hummingbird',
      unlockRegion: 'cinder_meadow',
      label: 'Greet the warm hummingbird',
      toast: 'The hummingbird carried a warm meadow trill into the grove.',
      sourceId: 'review-animal-hummingbird-rose',
      center: [4.2, 1.36, 4.8] as [number, number, number],
      radiusX: 1.0,
      radiusZ: 0.74,
      speed: 1.06,
      phase: 1.6,
    },
    {
      id: 'hub_cloudmill_hummingbird',
      unlockRegion: 'cloudmill_ridge',
      label: 'Greet the sky hummingbird',
      toast: 'The hummingbird rode a tiny lift current around the grove.',
      sourceId: 'review-animal-hummingbird',
      center: [-8.8, 1.42, -6.4] as [number, number, number],
      radiusX: 1.15,
      radiusZ: 0.78,
      speed: 1.18,
      phase: 2.2,
    },
  ].map((spec) => {
    const reviewModel = getLiveImportedAssetModelSpec(spec.sourceId, {
      targetHeight: 0.22,
    });
    const imported = createImportedReviewFigure({
      ...reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
    });
    imported.group.position.set(...spec.center);
    imported.group.visible = false;
    scene.add(imported.group);
    importedDisplays.push(imported);
    interactables.push(createWildlifeInteractable({
      id: spec.id,
      label: spec.label,
      toast: spec.toast,
      cue: 'hummingbird',
    }, imported.group));
    return {
      ...spec,
      imported,
      center: new Vector3(...spec.center),
    };
  });

  ambientUpdaters.push((_delta, elapsed) => {
    flyers.forEach((flyer, index) => {
      const visible = world.getRegionStage(flyer.unlockRegion) === 'thriving';
      flyer.imported.group.visible = visible;
      if (!visible) {
        return;
      }
      const heading = elapsed * flyer.speed + flyer.phase + index * 0.42;
      const nextX = flyer.center.x + Math.cos(heading) * flyer.radiusX;
      const nextZ = flyer.center.z + Math.sin(heading * 1.08) * flyer.radiusZ;
      flyer.imported.group.position.set(
        nextX,
        flyer.center.y + Math.sin(heading * 1.9) * 0.08,
        nextZ,
      );
      const tangentX = -Math.sin(heading) * flyer.radiusX;
      const tangentZ = Math.cos(heading * 1.08) * flyer.radiusZ * 1.08;
      flyer.imported.group.rotation.y = Math.atan2(tangentX, tangentZ) + Math.PI * 0.5;
      flyer.imported.group.rotation.z = Math.sin(heading * 1.5) * 0.08;
    });
  });
}

function mountHubRoamingFauna(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  world: WorldState,
): void {
  const fauna = [
    {
      id: 'hub_sunken_deer',
      unlockRegion: 'sunken_garden',
      assetId: 'review-animal-deer' as AmbientAnimalAssetId,
      cue: 'deer' as WildlifeCueId,
      label: 'Greet the grove deer',
      toast: 'The deer snorted softly beside the restored water path.',
      accent: '#ffd58e',
      speed: 0.76,
      bobAmplitude: 0.024,
      loopDelay: 3.6,
      path: [
        [-14.6, 0.02, 9.2],
        [-16.2, 0.02, 12.0],
        [-13.2, 0.02, 14.2],
        [-9.8, 0.02, 11.8],
        [-11.4, 0.02, 8.7],
        [-14.6, 0.02, 9.2],
      ] as Array<[number, number, number]>,
    },
    {
      id: 'hub_cinder_fox',
      unlockRegion: 'cinder_meadow',
      assetId: 'review-animal-fox' as AmbientAnimalAssetId,
      cue: 'fox' as WildlifeCueId,
      label: 'Greet the returning fox',
      toast: 'The fox chirped from the warm grove grass.',
      accent: '#9fe6ff',
      speed: 0.82,
      bobAmplitude: 0.026,
      loopDelay: 4.2,
      path: [
        [13.8, 0.02, -8.6],
        [16.8, 0.02, -6.1],
        [17.6, 0.02, -2.0],
        [14.1, 0.02, 0.8],
        [11.4, 0.02, -2.6],
        [13.8, 0.02, -8.6],
      ] as Array<[number, number, number]>,
    },
    {
      id: 'hub_mosslight_wolf',
      unlockRegion: 'mosslight_hollow',
      assetId: 'review-animal-wolf' as AmbientAnimalAssetId,
      cue: 'wolf' as WildlifeCueId,
      label: 'Listen to the grove wolf',
      toast: 'The wolf gave a quiet, echoing howl.',
      accent: '#c8f2a4',
      speed: 0.72,
      bobAmplitude: 0.022,
      loopDelay: 4.8,
      path: [
        [-4.8, 0.02, -14.6],
        [-0.8, 0.02, -16.4],
        [4.6, 0.02, -15.0],
        [6.2, 0.02, -11.8],
        [1.2, 0.02, -10.2],
        [-4.8, 0.02, -14.6],
      ] as Array<[number, number, number]>,
    },
    {
      id: 'hub_cloudmill_deer',
      unlockRegion: 'cloudmill_ridge',
      assetId: 'review-animal-deer' as AmbientAnimalAssetId,
      cue: 'deer' as WildlifeCueId,
      label: 'Greet the sky-route deer',
      toast: 'The deer lifted its head toward the reopened sky route.',
      accent: '#b0d6ff',
      speed: 0.78,
      bobAmplitude: 0.02,
      loopDelay: 4.4,
      path: [
        [7.8, 0.02, 8.6],
        [11.4, 0.02, 11.8],
        [15.4, 0.02, 10.2],
        [17.2, 0.02, 6.4],
        [12.6, 0.02, 5.4],
        [7.8, 0.02, 8.6],
      ] as Array<[number, number, number]>,
    },
  ].map((spec, index) => {
    const visual = spec.assetId === 'review-animal-fox'
      ? createFoxVisual(spec.accent)
      : createImportedAnimalVisual(spec.assetId, {
          targetHeight: spec.assetId === 'review-animal-wolf' ? 0.96 : 0.9,
        });
    visual.object.scale.setScalar(0.98 - index * 0.035);
    applyShadowPolicy(visual.object);
    const actor = new AnimalActor(visual, spec.speed, spec.bobAmplitude);
    const path = spec.path.map(([x, y, z]) => new Vector3(x, y, z));
    actor.setPosition(path[0]);
    actor.object.rotation.y = index === 1 ? -1.2 : 0.8;
    actor.object.visible = false;
    scene.add(actor.object);
    interactables.push(createWildlifeInteractable(spec, actor.object));
    return { ...spec, actor, path, loopDelay: spec.loopDelay, started: false };
  });

  ambientUpdaters.push((delta, elapsed) => {
    fauna.forEach((entry, index) => {
      const visible = world.getRegionStage(entry.unlockRegion) === 'thriving';
      entry.actor.object.visible = visible;
      if (!visible) {
        entry.started = false;
        entry.actor.stop();
        return;
      }
      if (!entry.started) {
        entry.actor.startPath(entry.path, 1.1 + index * 0.55);
        entry.started = true;
      }
      entry.actor.update(delta, elapsed);
      if (!entry.actor.isActive) {
        entry.actor.startPath(entry.path, entry.loopDelay);
      }
    });
  });
}

function getLiveImportedAssetModelSpec(
  assetId: string,
  overrides: Partial<ImportedAssetRenderSpec> = {},
): ImportedAssetRenderSpec {
  assertLiveImportedAsset(assetId);
  return getImportedAssetModelSpec(assetId, overrides);
}

function getRegionOffset(regionId: keyof typeof REGION_LAYOUTS): Vector3 {
  const layout = REGION_LAYOUTS[regionId];
  return new Vector3(
    layout.center[0] - layout.legacyCenter[0],
    0,
    layout.center[2] - layout.legacyCenter[2],
  );
}

function createSceneNpc(definition: NpcDefinition): NPC {
  const placement = SCENE_NPC_PLACEMENTS[definition.id];
  const positionedDefinition = placement
    ? ({
        ...definition,
        position: placement.position,
      } satisfies NpcDefinition)
    : offsetNpcDefinition(definition);
  const npc = new NPC(positionedDefinition);
  if (placement) {
    npc.object.userData.baseRotationY = placement.yaw;
  }
  return npc;
}

function offsetNpcDefinition<T extends { regionId: string; position: [number, number, number] }>(
  definition: T,
): T {
  const layout = REGION_LAYOUTS[definition.regionId as keyof typeof REGION_LAYOUTS];
  if (!layout) {
    return definition;
  }

  const offsetX = layout.center[0] - layout.legacyCenter[0];
  const offsetZ = layout.center[2] - layout.legacyCenter[2];
  return {
    ...definition,
    position: [
      definition.position[0] + offsetX,
      definition.position[1],
      definition.position[2] + offsetZ,
    ] as [number, number, number],
  };
}

function expandAroundCenter(
  center: Vector3,
  point: [number, number, number],
  scale = ACTION_AREA_SCALE,
): [number, number, number] {
  return [
    center.x + (point[0] - center.x) * scale,
    point[1],
    center.z + (point[2] - center.z) * scale,
  ];
}

function expandXZ(
  center: Vector3,
  point: [number, number],
  scale = ACTION_AREA_SCALE,
): [number, number] {
  return [
    center.x + (point[0] - center.x) * scale,
    center.z + (point[1] - center.z) * scale,
  ];
}

function expandTerrainScale(scale: [number, number, number]): [number, number, number] {
  return [scale[0] * ACTION_AREA_SCALE, scale[1], scale[2] * ACTION_AREA_SCALE];
}

let reviewWaterNormalsTexture: CanvasTexture | null = null;

function getReviewWaterNormalsTexture(): CanvasTexture {
  if (reviewWaterNormalsTexture) {
    return reviewWaterNormalsTexture;
  }

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create shared water normal texture.');
  }

  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const waveX =
        Math.sin(x * 0.24) * 0.7 +
        Math.cos((x + y) * 0.11) * 0.45 +
        Math.sin((x - y) * 0.08) * 0.35;
      const waveY =
        Math.cos(y * 0.21) * 0.72 +
        Math.sin((x + y) * 0.09) * 0.42 +
        Math.cos((x - y) * 0.12) * 0.28;
      image.data[index] = Math.round(128 + waveX * 38);
      image.data[index + 1] = Math.round(128 + waveY * 38);
      image.data[index + 2] = 255;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  reviewWaterNormalsTexture = new CanvasTexture(canvas);
  reviewWaterNormalsTexture.wrapS = RepeatWrapping;
  reviewWaterNormalsTexture.wrapT = RepeatWrapping;
  reviewWaterNormalsTexture.repeat.set(4, 4);
  reviewWaterNormalsTexture.needsUpdate = true;
  return reviewWaterNormalsTexture;
}

function buildHeartGrove(
  scene: Scene,
  world: WorldState,
  portal: PortalSystem,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
  atmosphere: AtmosphereRig,
): BuiltHeartGrove {
  const center = new Vector3(0, 0, 0);
  const { lighting, terrainMaterial, cloudMaterials, driftingClouds } = atmosphere;
  const { heartGlow } = lighting;

  const moundMaterial = new MeshStandardMaterial({
    color: '#375d3d',
    roughness: 0.94,
  });
  const mound = new Mesh(new CircleGeometry(12.2 * ACTION_AREA_SCALE, 48), moundMaterial);
  mound.rotation.x = -Math.PI / 2;
  mound.position.set(0, 0.006, 0);
  mound.receiveShadow = true;
  scene.add(mound);

  for (const rise of REGION_LAYOUTS.heart_grove.reliefMounds) {
      const moundRise = createTerrainRise(rise.scale, rise.color, USE_IMPORTED_PLAYABLE_ART);
    moundRise.position.set(rise.position[0], rise.position[1], rise.position[2]);
    scene.add(moundRise);
  }

  const trunk = new Mesh(
    new CylinderGeometry(0.9, 1.25, 5.8, 16),
    new MeshStandardMaterial({
      color: '#6a4a35',
      roughness: 0.88,
    }),
  );
  trunk.position.y = 2.5;

  const canopyMaterial = new MeshStandardMaterial({
    color: Palette.heartLeaf,
    emissive: new Color('#7f3d52'),
    emissiveIntensity: 0.55,
    roughness: 0.7,
  });
  const canopy = new Mesh(new SphereGeometry(3.4, 28, 28), canopyMaterial);
  canopy.position.y = 6.2;

  if (!USE_IMPORTED_PLAYABLE_ART) {
    const heartTree = new Group();
    heartTree.add(trunk, canopy);
    applyShadowPolicy(heartTree);
    scene.add(heartTree);
    pushCircleCollider(colliders, center.x, center.z, 2.1);
  } else {
    const heartTree = createImportedReviewFigure({
      ...getLiveImportedAssetModelSpec('review-scenery-oak-tree', {
        targetHeight: 8.35,
        rootScale: [1.12, 1, 1.12],
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#7eb06a',
          secondary: '#7a5941',
          accent: '#ffd37d',
          metal: '#c9c2b5',
          trim: '#dff7bd',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        allowGlow: true,
      }),
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: -0.08,
    });
    heartTree.group.position.set(0, 0, -0.2);
    applyShadowPolicy(heartTree.group);
    scene.add(heartTree.group);
    pushCircleCollider(colliders, center.x, center.z, 2.35);
    tickers.push((_delta, elapsed) => heartTree.update(elapsed));
  }

  const lanterns: Mesh[] = [];
  const lanternGroup = new Group();
  for (let index = 0; index < 12; index += 1) {
    const lantern = new Mesh(
      new SphereGeometry(0.22, 12, 12),
      new MeshStandardMaterial({
        color: '#ffe8a8',
        emissive: new Color('#ffc567'),
        emissiveIntensity: 0.38,
      }),
    );
    const angle = (index / 12) * Math.PI * 2;
    const radius = 3.9 + (index % 2) * 0.45;
    lantern.position.set(Math.cos(angle) * radius, 1.25, Math.sin(angle) * radius);
    lanterns.push(lantern);
    lanternGroup.add(lantern);
  }
  applyShadowPolicy(lanternGroup);
  scene.add(lanternGroup);

  const ribbons: Mesh[] = [];
  const ribbonColors = ['#ffb1bd', '#fff2a8', '#8dd5c2', '#9fd8ff'];
  const ribbonGroup = new Group();
  for (let index = 0; index < 8; index += 1) {
    const ribbon = new Mesh(
      new BoxGeometry(0.12, 1.7 + (index % 3) * 0.28, 0.12),
      new MeshStandardMaterial({
        color: ribbonColors[index % ribbonColors.length],
        emissive: new Color(ribbonColors[index % ribbonColors.length]),
        emissiveIntensity: 0.16,
        roughness: 0.38,
      }),
    );
    const angle = (index / 8) * Math.PI * 2;
    ribbon.position.set(Math.cos(angle) * 5.8, 1.25, Math.sin(angle) * 5.8);
    ribbonGroup.add(ribbon);
    ribbons.push(ribbon);
  }
  applyShadowPolicy(ribbonGroup);
  scene.add(ribbonGroup);

  const pathMaterial = new MeshStandardMaterial({
    color: '#6c5b46',
    roughness: 0.88,
  });
  const routeMaterials: MeshStandardMaterial[] = [];
  const routeTrimMaterials: MeshStandardMaterial[] = [];
  const routeBeaconMaterials: MeshStandardMaterial[] = [];
  const routeBeacons: Mesh[] = [];
  const routePostMaterials: MeshStandardMaterial[] = [];
  const routePennants: Mesh[] = [];
  const routePostLanterns: Mesh[] = [];
  const pathMarkers: Mesh[] = [];
  const festivalCanopies: Group[] = [];
  const festivalFabricMaterials: MeshStandardMaterial[] = [];
  const festivalLanterns: Mesh[] = [];
  const festivalFlowerBeds: Group[] = [];
  const festivalGatewayGroups: Group[] = [];
  const festivalGatewayMaterials: MeshStandardMaterial[] = [];
  const festivalGatewayLanterns: Mesh[] = [];
  const heartPathMaterials: MeshStandardMaterial[] = [];
  const heartTrimMaterials: MeshStandardMaterial[] = [];
  const groundPatchBaseMaterials: MeshStandardMaterial[] = [];
  const groundPatchAccentMaterials: MeshStandardMaterial[] = [];
  const routeBlueprints = [
    {
      points: REGION_LAYOUTS.sunken_garden.travelRoute,
      baseColor: '#76624b',
      accentColor: '#8de3d0',
    },
    {
      points: REGION_LAYOUTS.cinder_meadow.travelRoute,
      baseColor: '#74594b',
      accentColor: '#f3aa63',
    },
    {
      points: REGION_LAYOUTS.mosslight_hollow.travelRoute,
      baseColor: '#6b5d48',
      accentColor: '#8ff0b2',
    },
    {
      points: REGION_LAYOUTS.cloudmill_ridge.travelRoute,
      baseColor: '#6a5b47',
      accentColor: '#b0d6ff',
    },
  ] as const;
  const paths = routeBlueprints.map((route) => {
    const [start, next] = route.points;
    const angle = Math.atan2(next[0] - start[0], next[1] - start[1]);
    const mid: [number, number, number] = [
      (start[0] + next[0]) / 2,
      0.01,
      (start[1] + next[1]) / 2,
    ];
    return {
      position: mid,
      rotation: angle,
      color: route.accentColor,
      endpoint: route.points[route.points.length - 1],
    };
  });
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const path of paths) {
      const ribbon = new Mesh(new BoxGeometry(16, 0.1, 4.2), pathMaterial.clone());
      ribbon.position.set(path.position[0], path.position[1], path.position[2]);
      ribbon.rotation.y = path.rotation;
      scene.add(ribbon);

      const marker = new Mesh(
        new TorusGeometry(1.45, 0.15, 10, 28),
        new MeshStandardMaterial({
          color: path.color,
          emissive: new Color(path.color),
          emissiveIntensity: 0.45,
          roughness: 0.34,
        }),
      );
      marker.rotation.x = Math.PI / 2;
      marker.position.set(path.endpoint[0], 1.15, path.endpoint[1]);
      scene.add(marker);
      pathMarkers.push(marker);
    }

    for (const route of routeBlueprints) {
      const travelRoute = createTravelRoute(
        scene,
        route.points,
        route.baseColor,
        route.accentColor,
      );
      routeMaterials.push(...travelRoute.pathMaterials);
      routeTrimMaterials.push(...travelRoute.trimMaterials);
      routeBeaconMaterials.push(...travelRoute.beaconMaterials);
      routeBeacons.push(...travelRoute.beacons);
      routePostMaterials.push(...travelRoute.postMaterials);
      routePennants.push(...travelRoute.pennants);
      routePostLanterns.push(...travelRoute.lanterns);
    }

    const groveTrees = [
      { position: [-14, 0, -9], scale: 1.65, leaf: '#68835f', glow: '#ffcc96' },
      { position: [14.5, 0, -10.5], scale: 1.52, leaf: '#61755a', glow: '#ffd8a8' },
      { position: [-16, 0, 8.5], scale: 1.48, leaf: '#5a7350', glow: '#ffc8ae' },
      { position: [15, 0, 10], scale: 1.58, leaf: '#728f63', glow: '#ffe4b4' },
      { position: [-3.5, 0, -16], scale: 1.34, leaf: '#576d4b', glow: '#ffbaa7' },
      { position: [4.5, 0, 15.2], scale: 1.28, leaf: '#6d8b5a', glow: '#ffd59e' },
    ];
    for (const tree of groveTrees) {
      const prop = createStylizedTree('#6a4a35', tree.leaf, tree.glow, tree.scale);
      prop.position.set(tree.position[0], tree.position[1], tree.position[2]);
      scene.add(prop);
      pushCircleCollider(colliders, tree.position[0], tree.position[2], 0.72 * tree.scale);
    }

    const groveShrubs = [
      [-9.5, 0, -2.8],
      [-7.2, 0, 5.6],
      [8.6, 0, -4.9],
      [9.8, 0, 5.1],
      [1.8, 0, -9.6],
      [-2.3, 0, 9.3],
    ];
    for (const [x, y, z] of groveShrubs) {
      const shrub = createShrubCluster('#6f9158', '#ffcc9e', 0.95);
      shrub.position.set(x, y, z);
      scene.add(shrub);
    }

    for (const patch of [
      { position: [-10.8, 0, -4.2], scale: 1.12, rotation: 0.3, baseColor: '#56744f', accentColor: '#ffbfcf', kind: 'petal' as const },
      { position: [10.9, 0, -4.5], scale: 1.08, rotation: -0.24, baseColor: '#597b53', accentColor: '#8de3d0', kind: 'garden' as const },
      { position: [-9.8, 0, 4.8], scale: 1.02, rotation: 0.82, baseColor: '#5e7f56', accentColor: '#8ff0b2', kind: 'moss' as const },
      { position: [10.4, 0, 5.1], scale: 1.06, rotation: -0.72, baseColor: '#5d7d53', accentColor: '#b0d6ff', kind: 'petal' as const },
    ]) {
      const terrainPatch = createTerrainBreakupPatch({
        ...patch,
        blossomColor: '#fff4df',
      });
      scene.add(terrainPatch.group);
      groundPatchBaseMaterials.push(...terrainPatch.baseMaterials);
      groundPatchAccentMaterials.push(...terrainPatch.accentMaterials);
    }

    const standingStones = [
      [-11.2, 0, -8.3],
      [11.6, 0, -7.9],
      [-7.9, 0, 12.6],
      [12.4, 0, 11.6],
    ];
    for (const [x, y, z] of standingStones) {
      const stones = createRockCluster('#72685d', '#56744f', 1.15);
      stones.position.set(x, y, z);
      scene.add(stones);
      pushCircleCollider(colliders, x, z, 0.92);
    }

    for (const terrace of [
      { position: [-8.1, 0, -6.6], scale: [2.4, 0.58, 2.1] as [number, number, number], color: '#466449' },
      { position: [8.2, 0, -6.4], scale: [2.5, 0.62, 2.1] as [number, number, number], color: '#49624c' },
      { position: [-8, 0, 6.8], scale: [2.4, 0.56, 2.2] as [number, number, number], color: '#45664a' },
      { position: [8.3, 0, 6.5], scale: [2.6, 0.6, 2.2] as [number, number, number], color: '#4d694f' },
    ]) {
        const rise = createTerrainRise(terrace.scale, terrace.color, USE_IMPORTED_PLAYABLE_ART);
      rise.position.set(terrace.position[0], 0, terrace.position[2]);
      scene.add(rise);
    }

    for (const nook of [
      { position: [-8.2, 0, -6.4], rotation: 0.68, accent: '#ffc1d2', glow: '#f3aa63' },
      { position: [8.2, 0, -6.3], rotation: -0.68, accent: '#9ee8da', glow: '#8de3d0' },
      { position: [-8.1, 0, 6.6], rotation: 2.48, accent: '#b8ffd8', glow: '#8ff0b2' },
      { position: [8.2, 0, 6.4], rotation: -2.46, accent: '#d8ecff', glow: '#b0d6ff' },
    ]) {
      const canopy = createFestivalCanopy(nook.accent);
      canopy.group.position.set(nook.position[0], nook.position[1], nook.position[2]);
      canopy.group.rotation.y = nook.rotation;
      scene.add(canopy.group);
      festivalCanopies.push(canopy.group);
      festivalFabricMaterials.push(...canopy.fabricMaterials);
      festivalLanterns.push(...canopy.lanterns);
      pushCircleCollider(colliders, nook.position[0], nook.position[2], 0.96);

      const flowerBed = createFlowerPatch('#fff2d6', nook.glow, 0.76, 7);
      flowerBed.position.set(
        nook.position[0] + Math.sin(nook.rotation) * 1.12,
        0,
        nook.position[2] + Math.cos(nook.rotation) * 1.12,
      );
      scene.add(flowerBed);
      festivalFlowerBeds.push(flowerBed);
    }

    for (const route of [
      {
        points: [
          [-1.1, 3.7],
          [-1.7, 4.8],
          [-2.2, 5.7],
        ] as Array<[number, number]>,
        baseColor: '#715f49',
        accentColor: '#9fe6ff',
        width: 1.9,
      },
      {
        points: [
          [1.2, 3.7],
          [2.6, 4.2],
          [4.2, 4.7],
        ] as Array<[number, number]>,
        baseColor: '#755f49',
        accentColor: '#ffd98e',
        width: 1.9,
      },
      {
        points: [
          [0, 4.8],
          [0, 6.3],
          [0, 8],
        ] as Array<[number, number]>,
        baseColor: '#6d6048',
        accentColor: '#a8f1d1',
        width: 2.1,
      },
    ]) {
      const processional = createWindingPath(
        scene,
        route.points,
        route.baseColor,
        route.accentColor,
        route.width,
      );
      heartPathMaterials.push(...processional.pathMaterials);
      heartTrimMaterials.push(...processional.trimMaterials);
    }

    for (const gateway of [
      { position: [-3.2, 0, 5.3], rotation: -0.42, accent: '#9fe6ff' },
      { position: [3.7, 0, 5], rotation: 0.56, accent: '#ffd98e' },
      { position: [0, 0, 7.3], rotation: 0, accent: '#a8f1d1' },
      { position: [0, 0, -7.3], rotation: Math.PI, accent: '#ffbfd1' },
    ]) {
      const structure = createFestivalGateway(gateway.accent);
      structure.group.position.set(
        gateway.position[0],
        gateway.position[1],
        gateway.position[2],
      );
      structure.group.rotation.y = gateway.rotation;
      scene.add(structure.group);
      festivalGatewayGroups.push(structure.group);
      festivalGatewayMaterials.push(...structure.glowMaterials);
      festivalGatewayLanterns.push(...structure.lanterns);
    }

    for (const cluster of [
      { position: [-2.8, 0, 6.2], accent: '#9fe6ff', scale: 0.88 },
      { position: [4.7, 0, 5.9], accent: '#ffd98e', scale: 0.84 },
      { position: [0, 0, 8.6], accent: '#a8f1d1', scale: 0.92 },
    ]) {
      const flowers = createFlowerPatch('#fff4de', cluster.accent, cluster.scale, 8);
      flowers.position.set(cluster.position[0], cluster.position[1], cluster.position[2]);
      scene.add(flowers);
      festivalFlowerBeds.push(flowers);
    }
  }

  const futureGate = buildBloomArch('#a8f1d1');
  futureGate.position.fromArray(REGION_LAYOUTS.heart_grove.futureGate);
  futureGate.scale.set(0.86, 0.94, 0.86);
  futureGate.userData.glowBoost = 0.68;
  futureGate.visible = true;
  scene.add(futureGate);
  pushCircleCollider(
    colliders,
    REGION_LAYOUTS.heart_grove.futureGate[0],
    REGION_LAYOUTS.heart_grove.futureGate[2],
    1.48,
  );

  const finaleOrbs: Mesh[] = [];
  const finaleGroup = new Group();
  for (let index = 0; index < 18; index += 1) {
    const orb = new Mesh(
      new SphereGeometry(0.16, 10, 10),
      new MeshBasicMaterial({
        color: ['#ffe38d', '#ffb1bd', '#a1f1c4'][index % 3],
        transparent: true,
        opacity: 0.85,
      }),
    );
    finaleOrbs.push(orb);
    finaleGroup.add(orb);
  }
  finaleGroup.visible = false;
  scene.add(finaleGroup);

  const portalSpawn = new Vector3(-17.2, 1.1, 2.8);
  const portalSurfaces: Mesh[] = [];
  const arrivalPortal = buildImportedPortalArch('#9fe6ff', {
    targetHeight: 3.0,
    sparkleCount: 24,
    sparkleScale: [2.4, 3.2, 2.4],
    surfaceOpacity: 0.48,
  });
  const arrivalPortalPosition = new Vector3(portalSpawn.x, -0.08, portalSpawn.z - 1.6);
  arrivalPortal.group.position.copy(arrivalPortalPosition);
  arrivalPortal.group.rotation.y = 0.18;
  mountPortalForecourt(
    scene,
    [
      arrivalPortal.group.position.x,
      arrivalPortal.group.position.y,
      arrivalPortal.group.position.z,
    ],
    arrivalPortal.group.rotation.y,
    '#9fe6ff',
    0.9,
  );
  portalSurfaces.push(arrivalPortal.surface);
  applyShadowPolicy(arrivalPortal.group);
  scene.add(arrivalPortal.group);

  if (!USE_IMPORTED_PLAYABLE_ART) {
    const arrivalApproach = createWindingPath(
      scene,
      [
        [-17.1, 4.9],
        [-13.8, 4.3],
        [-10.2, 3.8],
        [-6.4, 3.1],
        [-2.8, 2.4],
      ],
      '#57724d',
      '#9fe6ff',
      2.3,
    );
    heartPathMaterials.push(...arrivalApproach.pathMaterials);
    heartTrimMaterials.push(...arrivalApproach.trimMaterials);

    for (const cluster of [
      { position: [-17.6, 0, 1.1], accent: '#9fe6ff', scale: 0.82, blooms: 6 },
      { position: [-16.6, 0, 5.8], accent: '#bff2dc', scale: 0.9, blooms: 7 },
      { position: [-14.8, 0, 4.9], accent: '#f8dca2', scale: 0.76, blooms: 5 },
    ]) {
      const flowers = createFlowerPatch(
        '#fff4de',
        cluster.accent,
        cluster.scale,
        cluster.blooms,
      );
      flowers.position.set(cluster.position[0], cluster.position[1], cluster.position[2]);
      scene.add(flowers);
      festivalFlowerBeds.push(flowers);
    }
  }

  const exitPortal = buildImportedPortalArch('#ffd98e', {
    targetHeight: 3.16,
    sparkleCount: 28,
    sparkleScale: [2.6, 3.4, 2.6],
    surfaceOpacity: 0.42,
  });
  exitPortal.group.position.set(7.6, -0.06, 6.2);
  exitPortal.group.rotation.y = -0.36;
  mountPortalForecourt(
    scene,
    [exitPortal.group.position.x, exitPortal.group.position.y, exitPortal.group.position.z],
    exitPortal.group.rotation.y,
    '#ffd98e',
    0.92,
  );
  portalSurfaces.push(exitPortal.surface);
  applyShadowPolicy(exitPortal.group);
  scene.add(exitPortal.group);

  const regionLanternDisplays: Array<{
    regionId: string;
    holder: Group;
    previewMaterial: MeshStandardMaterial;
    accentMaterials: MeshStandardMaterial[];
    glowMaterials: MeshStandardMaterial[];
    orbiters: Mesh[];
    spinner: Group | null;
  }> = [];
  for (const lantern of [
    {
      regionId: 'mosslight_hollow',
      position: [-4.7, 0, 4.9],
      rotation: -0.82,
      scale: 0.9,
      color: '#8ff0b2',
    },
    {
      regionId: 'cloudmill_ridge',
      position: [5.1, 0, 4.5],
      rotation: 0.72,
      scale: 0.9,
      color: '#b0d6ff',
    },
    {
      regionId: 'cinder_meadow',
      position: [-5.1, 0, -3.8],
      rotation: -2.42,
      scale: 0.9,
      color: '#f3aa63',
    },
    {
      regionId: 'sunken_garden',
      position: [4.8, 0, -4.2],
      rotation: 2.48,
      scale: 0.9,
      color: '#8de3d0',
    },
  ]) {
    const placement = new Group();
    placement.position.set(lantern.position[0], lantern.position[1], lantern.position[2]);
    placement.rotation.y = lantern.rotation;
    placement.scale.setScalar(lantern.scale);

    const pedestal = createLanternPedestal(lantern.color);
    placement.add(pedestal);
    const signature = createRegionLanternSignature(lantern.regionId, lantern.color);
    signature.group.position.y = 0.08;
    placement.add(signature.group);

    const holder = new Group();
    holder.position.y = 0.3;
    const lanternProp = createBloomLanternProp(lantern.color);
    holder.add(lanternProp.group);
    placement.add(holder);
    applyShadowPolicy(placement);
    scene.add(placement);
    pushCircleCollider(
      colliders,
      lantern.position[0],
      lantern.position[2],
      0.52 * lantern.scale,
    );

    regionLanternDisplays.push({
      regionId: lantern.regionId,
      holder,
      previewMaterial: lanternProp.coreMaterial,
      accentMaterials: signature.materials,
      glowMaterials: lanternProp.glowMaterials,
      orbiters: signature.orbiters,
      spinner: signature.spinner,
    });
  }

  interactables.push({
    id: 'return_portal',
    object: arrivalPortal.group,
    isActive: () => portal.hasReturnPortal(),
    getPrompt: () => 'E Return through the bloom portal',
    getFocusTarget: () => arrivalPortal.group.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.82,
    interact(context) {
      context.audio.playReleaseTone();
      context.beginPortalTransition('return', context.playerSpeed);
    },
  });

  interactables.push({
    id: 'exit_portal',
    object: exitPortal.group,
    isActive: () => true,
    getPrompt() {
      const summary = world.getValleySummary();
      return summary.thrivingRegions === summary.totalRegions
        ? 'E Enter the Vibeverse bloom arch'
        : `E Leave early through the Vibeverse arch (${summary.thrivingRegions}/${summary.totalRegions} restored)`;
    },
    getFocusTarget: () => exitPortal.group.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.92,
    interact(context) {
      const summary = context.world.getValleySummary();
      if (summary.thrivingRegions !== summary.totalRegions) {
        context.hud.setToast(
          `Leaving early. Progress stays saved here: ${summary.thrivingRegions}/${summary.totalRegions} regions thriving.`,
        );
        context.audio.playReleaseTone();
        context.beginPortalTransition('exit', context.playerSpeed, { early: true });
        return;
      }

      context.audio.playReleaseTone();
      context.beginPortalTransition('exit', context.playerSpeed);
    },
  });

  interactables.push({
    id: 'future_gate_hook',
    object: futureGate,
    isActive: (currentWorld) => {
      const summary = currentWorld.getValleySummary();
      return summary.thrivingRegions === summary.totalRegions;
    },
    getPrompt: () => 'E Inspect the celebration route',
    getFocusTarget: () => futureGate.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.88,
    interact(context) {
      const charms = context.world.getBloomCharmSummary();
      context.hud.setToast(
        `The sealed route hums softly. Bloom Charms ${charms.collected}/${charms.total} are ready for a future path.`,
      );
      context.audio.playPulseTone();
    },
  });

  tickers.push((_delta, elapsed) => {
    lanterns.forEach((lantern, index) => {
      lantern.position.y = 1.22 + Math.sin(elapsed * 1.45 + index) * 0.12;
    });

    const summary = world.getValleySummary();
    arrivalPortal.group.rotation.y = 0.18 + Math.sin(elapsed * 0.38) * 0.03;
    exitPortal.group.rotation.y = -0.36 + Math.sin(elapsed * 0.34 + 0.8) * 0.03;
    futureGate.rotation.y += 0.005;
    animateImportedPortalArch(
      arrivalPortal,
      elapsed,
      portal.hasReturnPortal() || portal.context.fromPortal ? 1.08 : 0.76,
    );
    animateImportedPortalArch(
      exitPortal,
      elapsed,
      summary.thrivingRegions === summary.totalRegions ? 1.24 : 0.44,
    );
    animateGroupGlow(futureGate, elapsed * 2.4 + 1.2, 0.12);

    regionLanternDisplays.forEach((display, index) => {
      const body = display.holder;
      body.position.y = 0.3 + Math.sin(elapsed * 1.35 + index * 0.9) * 0.05;
      body.rotation.y += 0.004;
      if (display.spinner) {
        display.spinner.rotation.y += 0.014 + index * 0.002;
      }
      display.orbiters.forEach((orb, orbIndex) => {
        const orbit = elapsed * (0.9 + index * 0.07) + orbIndex * 2.1;
        const radius = 0.3 + (orbIndex % 2) * 0.06;
        orb.position.x = Math.cos(orbit) * radius;
        orb.position.z = Math.sin(orbit) * radius;
        orb.position.y =
          (orb.userData.baseY as number) + Math.sin(elapsed * 1.8 + orbIndex) * 0.06;
      });
    });

    pathMarkers.forEach((marker, index) => {
      marker.rotation.z = Math.sin(elapsed + index) * 0.12;
    });
    routeBeacons.forEach((beacon, index) => {
      beacon.position.y =
        (beacon.userData.baseY as number) + Math.sin(elapsed * 1.2 + index * 0.7) * 0.08;
    });
    routePennants.forEach((pennant, index) => {
      pennant.rotation.z = Math.sin(elapsed * 1.4 + index * 0.8) * 0.08;
    });
    routePostLanterns.forEach((lantern, index) => {
      lantern.position.y = 1.64 + Math.sin(elapsed * 1.7 + index * 0.6) * 0.05;
    });
    festivalCanopies.forEach((canopy, index) => {
      canopy.rotation.z = Math.sin(elapsed * 0.45 + index * 0.9) * 0.025;
    });
    festivalLanterns.forEach((lantern, index) => {
      lantern.position.y = 1.18 + Math.sin(elapsed * 1.8 + index) * 0.06;
    });
    festivalGatewayGroups.forEach((gateway, index) => {
      gateway.rotation.z = Math.sin(elapsed * 0.28 + index * 0.7) * 0.02;
    });
    festivalGatewayLanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.6 + index * 0.8) * 0.05;
    });

    if (finaleGroup.visible) {
      finaleOrbs.forEach((orb, index) => {
        const angle = elapsed * 0.95 + index * 0.34;
        const radius = 4.4 + (index % 3) * 0.38;
        orb.position.set(
          Math.cos(angle) * radius,
          2.2 + Math.sin(elapsed * 1.8 + index) * 0.65 + (index % 4) * 0.12,
          Math.sin(angle) * radius,
        );
      });
    }
  });

  return {
    portalSpawn,
    bundle: {
      center,
      apply(snapshot) {
        const ratio = snapshot.completionRatio;
        scene.background = new Color(Palette.skyBottom).lerp(
          new Color('#93d6ff'),
          ratio,
        );
        if (scene.fog && 'near' in scene.fog && 'far' in scene.fog) {
          scene.fog.color.copy(
            new Color(Palette.fog).lerp(new Color('#c8e2d1'), ratio * 0.84),
          );
          scene.fog.near = 14 + ratio * 10;
          scene.fog.far = 68 + ratio * 40;
        }

        lighting.sky.color.copy(
          new Color('#6d83a8').lerp(new Color('#b8e5ff'), ratio),
        );
        lighting.sky.groundColor.copy(
          new Color('#253022').lerp(new Color('#677949'), ratio * 0.82),
        );
        lighting.sky.intensity = 0.95 + ratio * 0.8;

        lighting.sun.color.copy(
          new Color('#d8e0ef').lerp(new Color('#fff0be'), ratio),
        );
        lighting.sun.intensity = 0.95 + ratio * 1.45;
        lighting.sun.position.set(10 - ratio * 2.2, 14 + ratio * 10, 6 + ratio * 4.5);

        terrainMaterial.color.copy(
          new Color('#2f4f35').lerp(new Color('#72945a'), ratio * 0.84),
        );
        moundMaterial.color.copy(
          new Color(Palette.groveGround).lerp(new Color(Palette.groveGroundAwake), ratio),
        );
        canopyMaterial.color.copy(
          new Color(Palette.heartLeaf).lerp(new Color('#ffe6b7'), ratio * 0.58),
        );
        canopyMaterial.emissiveIntensity =
          snapshot.stage === 'blighted'
            ? 0.55
            : snapshot.stage === 'awakening'
              ? 1.05
              : 1.6;

        heartGlow.intensity =
          snapshot.stage === 'blighted'
            ? 1
            : snapshot.stage === 'awakening'
              ? 1.65
              : 2.35;
        heartGlow.color.copy(
          new Color(Palette.heartGlow).lerp(new Color('#fff2b8'), ratio * 0.72),
        );

        lanterns.forEach((lantern, index) => {
          const material = lantern.material as MeshStandardMaterial;
          material.emissiveIntensity = 0.35 + ratio * 1.4 + (index % 2) * 0.06;
        });
        ribbons.forEach((ribbon) => {
          const material = ribbon.material as MeshStandardMaterial;
          material.emissiveIntensity = 0.16 + ratio * 0.9;
        });
        pathMaterial.color.copy(
          new Color('#6c5b46').lerp(new Color('#907957'), ratio * 0.72),
        );
        routeMaterials.forEach((material) => {
          material.color.copy(
            new Color('#6b5c48').lerp(new Color('#9c825f'), ratio * 0.74),
          );
        });
        routeTrimMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.08 + ratio * 0.46 + (index % 3) * 0.03;
          material.opacity = 0.56 + ratio * 0.24;
        });
        routeBeaconMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.28 + ratio * 0.78 + (index % 4) * 0.04;
        });
        routePostMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.14 + ratio * 0.58 + (index % 3) * 0.03;
          material.color.copy(
            new Color('#d8b774').lerp(new Color('#fff1cf'), ratio * 0.18),
          );
        });
        festivalFabricMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.12 + ratio * 0.52 + (index % 3) * 0.03;
        });
        festivalLanterns.forEach((lantern, index) => {
          const material = lantern.material as MeshStandardMaterial;
          material.emissiveIntensity = 0.28 + ratio * 0.88 + (index % 2) * 0.05;
        });
        festivalGatewayMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.1 + ratio * 0.66 + (index % 4) * 0.03;
        });
        festivalGatewayLanterns.forEach((lantern, index) => {
          const material = lantern.material as MeshStandardMaterial;
          material.emissiveIntensity = 0.3 + ratio * 0.92 + (index % 3) * 0.04;
        });
        heartPathMaterials.forEach((material) => {
          material.color.copy(
            new Color('#715f49').lerp(new Color('#9c825f'), ratio * 0.7),
          );
        });
        heartTrimMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.08 + ratio * 0.54 + (index % 2) * 0.03;
          material.opacity = 0.62 + ratio * 0.18;
        });
        groundPatchBaseMaterials.forEach((material) => {
          material.color.lerp(new Color('#75915c'), ratio * 0.18);
        });
        groundPatchAccentMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.08 + ratio * 0.42 + (index % 3) * 0.03;
        });
        setVisibleFraction(
          festivalFlowerBeds,
          Math.round(festivalFlowerBeds.length * Math.max(0.5, ratio)),
        );
        cloudMaterials.forEach((material, index) => {
          material.color.copy(
            new Color('#4d5b68').lerp(new Color('#f3f0e5'), ratio * 0.82),
          );
          material.emissive.copy(
            new Color('#7f97b4').lerp(new Color('#fff0ca'), ratio * 0.72),
          );
          material.emissiveIntensity = 0.05 + ratio * 0.2;
          material.opacity = Math.max(0.16, 0.82 - ratio * 0.6 - (index % 3) * 0.03);
        });
        driftingClouds.forEach((cloud, index) => {
          cloud.opacity = 0.36 + (1 - ratio) * 0.32;
          cloud.speed = 0.18 + (1 - ratio) * 0.08 + index * 0.01;
          cloud.growth = 1.7 + (1 - ratio) * 1.2;
          cloud.color.copy(
            new Color('#d4deec').lerp(new Color('#fff6db'), ratio * 0.72),
          );
          cloud.updateCloud();
        });
        regionLanternDisplays.forEach((display, displayIndex) => {
          const regionStage = world.getRegionStage(display.regionId);
          const regionRatio = world.getRegionSnapshot(display.regionId).completionRatio;
          const activation =
            regionStage === 'thriving'
              ? 1
              : regionStage === 'awakening'
                ? 0.34
                : 0.04;

          display.previewMaterial.color.copy(
            new Color('#d6cfbf').lerp(new Color('#fff5dc'), regionRatio * 0.82),
          );
          display.previewMaterial.emissiveIntensity = 0.08 + activation * 0.98;

          display.accentMaterials.forEach((material, materialIndex) => {
            material.emissiveIntensity =
              0.06 + activation * 0.9 + (materialIndex % 3) * 0.03;
            material.opacity = 0.42 + activation * 0.48;
          });

          let glowIndex = 0;
          display.glowMaterials.forEach((material) => {
            material.emissiveIntensity =
              0.08 + activation * 1.08 + (glowIndex % 3) * 0.05;
            glowIndex += 1;
          });

          display.orbiters.forEach((orb) => {
            orb.visible = regionStage !== 'blighted';
            const orbMaterial = orb.material as MeshStandardMaterial;
            orbMaterial.emissiveIntensity =
              regionStage === 'thriving' ? 1.2 : 0.28 + regionRatio * 0.42;
            orb.scale.setScalar(regionStage === 'thriving' ? 1 : 0.7 + regionRatio * 0.18);
          });

          display.holder.scale.setScalar(0.88 + activation * 0.16 + displayIndex * 0.005);
        });
        setGroupGlow(
          exitPortal.group,
          snapshot.stage === 'thriving' ? 1.25 : 0.45 + ratio * 0.5,
        );
        arrivalPortal.group.visible = true;
        arrivalPortal.surface.visible = true;
        arrivalPortal.sparkles.visible = true;
        exitPortal.surface.visible = true;
        exitPortal.sparkles.visible = true;
        finaleGroup.visible = snapshot.stage === 'thriving';
      },
    },
    portalSurfaces,
  };
}

function buildSunkenGarden(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
): RegionBundle {
  const center = new Vector3(...REGION_LAYOUTS.sunken_garden.legacyCenter);
  const importedUpdaters: Array<(elapsed: number) => void> = [];
  const regionGuide = REGION_GUIDES.sunken_garden;
  const landmarks = {
    gate: expandAroundCenter(center, [16.6, 0, -13.4]),
    lotusDais: expandAroundCenter(center, [23.8, 0, -11.9]),
    conservatory: expandAroundCenter(center, [29, 0, -16.2]),
    pollinatorCage: expandAroundCenter(center, [29, 0, -16.2]),
  };

  const baseMaterial = new MeshStandardMaterial({
    color: Palette.gardenGround,
    roughness: 0.92,
  });
  const base = new Mesh(
    new CylinderGeometry(8.5 * ACTION_AREA_SCALE, 10.5 * ACTION_AREA_SCALE, 1.4, 30),
    baseMaterial,
  );
  base.position.set(center.x, -0.5, center.z);
  base.receiveShadow = true;
  scene.add(base);

  const waterMaterial = new MeshStandardMaterial({
    color: Palette.waterDormant,
    emissive: new Color('#24333f'),
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.04,
    transparent: true,
    opacity: 0.6,
  });
  const waterRibbon = new Mesh(
    new BoxGeometry(14 * ACTION_AREA_SCALE, 0.18, 1.8 * ACTION_AREA_SCALE),
    waterMaterial,
  );
  const waterRibbonPosition = expandAroundCenter(center, [22, 0.1, -14]);
  waterRibbon.position.set(waterRibbonPosition[0], waterRibbonPosition[1], waterRibbonPosition[2]);
  waterRibbon.receiveShadow = true;
  scene.add(waterRibbon);

  let islandShallows: Mesh | null = null;
  let moatWater: Water | null = null;
  let moatFoam: Mesh | null = null;
  if (USE_IMPORTED_PLAYABLE_ART) {
    islandShallows = new Mesh(
      new CircleGeometry(12.6 * ACTION_AREA_SCALE, 64),
      new MeshStandardMaterial({
        color: '#8ebec4',
        emissive: new Color('#b6ebf2'),
        emissiveIntensity: 0.04,
        roughness: 0.42,
        metalness: 0.02,
        transparent: true,
        opacity: 0.88,
        side: DoubleSide,
      }),
    );
    islandShallows.rotation.x = -Math.PI / 2;
    islandShallows.position.set(center.x, -0.03, center.z);
    islandShallows.receiveShadow = true;
    scene.add(islandShallows);

    moatWater = new Water(new CircleGeometry(11.8 * ACTION_AREA_SCALE, 72), {
      textureWidth: 256,
      textureHeight: 256,
      waterNormals: getReviewWaterNormalsTexture(),
      sunDirection: new Vector3(0.8, 1.1, 0.4).normalize(),
      sunColor: '#fff7dc',
      waterColor: '#4f8fa7',
      distortionScale: 1.28,
      alpha: 0.92,
      fog: true,
      side: DoubleSide,
    });
    moatWater.rotation.x = -Math.PI / 2;
    moatWater.scale.set(1.18, 0.92, 1);
    moatWater.position.set(center.x, 0.004, center.z);
    scene.add(moatWater);

    moatFoam = new Mesh(
      new TorusGeometry(10.6 * ACTION_AREA_SCALE, 0.26, 10, 64),
      new MeshStandardMaterial({
        color: '#eefcff',
        emissive: new Color('#dff8ff'),
        emissiveIntensity: 0.06,
        roughness: 0.22,
        transparent: true,
        opacity: 0.68,
      }),
    );
    moatFoam.rotation.x = Math.PI / 2;
    moatFoam.position.set(center.x, 0.03, center.z);
    scene.add(moatFoam);

    tickers.push((_delta, elapsed) => {
      if (moatWater) {
        const animatedWaterMaterial = moatWater.material as {
          uniforms?: {
            time?: { value: number };
          };
        };
        moatWater.position.y = 0.004 + Math.sin(elapsed * 0.52) * 0.01;
        if (animatedWaterMaterial.uniforms?.time) {
          animatedWaterMaterial.uniforms.time.value = elapsed * 0.42;
        }
      }
      if (moatFoam) {
        moatFoam.rotation.z = Math.sin(elapsed * 0.18) * 0.03;
        moatFoam.position.y = 0.03 + Math.sin(elapsed * 0.9) * 0.006;
      }
    });
  }

  const gardenPathMaterials: MeshStandardMaterial[] = [];
  const gardenTrimMaterials: MeshStandardMaterial[] = [];
  const pondWaterMaterials: MeshStandardMaterial[] = [];
  const pondTrimMaterials: MeshStandardMaterial[] = [];
  const trellisGlowMaterials: MeshStandardMaterial[] = [];
  const conservatoryTrimMaterials: MeshStandardMaterial[] = [];
  const conservatoryGlassMaterials: MeshStandardMaterial[] = [];
  const conservatoryLanterns: Mesh[] = [];
  const lotusGlowMaterials: MeshStandardMaterial[] = [];
  const lotusWaterMaterials: MeshStandardMaterial[] = [];
  const poolFlowerBeds: Group[] = [];
  const groundPatchBaseMaterials: MeshStandardMaterial[] = [];
  const groundPatchAccentMaterials: MeshStandardMaterial[] = [];
  const conservatory = createSunkenConservatory('#9ee8da');
  conservatory.group.position.set(
    landmarks.conservatory[0],
    landmarks.conservatory[1],
    landmarks.conservatory[2],
  );
  conservatory.group.rotation.y = -0.34;
  scene.add(conservatory.group);
  conservatoryTrimMaterials.push(...conservatory.trimMaterials);
  conservatoryGlassMaterials.push(...conservatory.glassMaterials);
  conservatoryLanterns.push(...conservatory.lanterns);
  pushBoxCollider(
    colliders,
    landmarks.conservatory[0],
    landmarks.conservatory[2],
    1.9 * ACTION_COLLIDER_SCALE,
    1.34 * ACTION_COLLIDER_SCALE,
  );

  for (const bank of [
    { position: [18.8, 0, -16.8] as [number, number, number], scale: [2.2, 0.5, 1.7] as [number, number, number], color: '#4f6a55' },
    { position: [27.2, 0, -11.4] as [number, number, number], scale: [2.1, 0.46, 1.8] as [number, number, number], color: '#54715a' },
    { position: [23.4, 0, -18.5] as [number, number, number], scale: [2.5, 0.56, 1.9] as [number, number, number], color: '#48634f' },
  ]) {
    const position = expandAroundCenter(center, bank.position);
    const rise = createTerrainRise(expandTerrainScale(bank.scale), bank.color, USE_IMPORTED_PLAYABLE_ART);
    rise.position.set(position[0], 0, position[2]);
    scene.add(rise);
  }

  if (!USE_IMPORTED_PLAYABLE_ART) {
    const mainPath = createWindingPath(
      scene,
      [
        [16.8, -13.6],
        [19.8, -14.3],
        [22.6, -14.4],
        [25.6, -15.1],
        [28.8, -16],
      ],
      '#77624f',
      '#9ee8da',
      2.9,
    );
    gardenPathMaterials.push(...mainPath.pathMaterials);
    gardenTrimMaterials.push(...mainPath.trimMaterials);
    const greenhousePath = createWindingPath(
      scene,
      [
        [28.7, -16.1],
        [27.2, -15.2],
        [25.8, -13.8],
        [24.8, -12.6],
        [23.8, -11.9],
      ],
      '#7b6751',
      '#ffbfd1',
      2.2,
    );
    gardenPathMaterials.push(...greenhousePath.pathMaterials);
    gardenTrimMaterials.push(...greenhousePath.trimMaterials);
    const basinPath = createWindingPath(
      scene,
      [
        [16.8, -13.5],
        [18.4, -14.9],
        [20.8, -15.8],
        [23.2, -15.2],
        [23.8, -11.9],
      ],
      '#73604e',
      '#8de3d0',
      2.1,
    );
    gardenPathMaterials.push(...basinPath.pathMaterials);
    gardenTrimMaterials.push(...basinPath.trimMaterials);
  }

  const flowerMeshes: Group[] = [];
  const flowerPositions = [
    [18.5, 0.35, -12.7],
    [19.2, 0.35, -15.8],
    [20.6, 0.35, -11.2],
    [21.1, 0.35, -16.7],
    [22.4, 0.35, -10.8],
    [22.9, 0.35, -15.2],
    [23.7, 0.35, -12.1],
    [24.4, 0.35, -17.1],
    [25.1, 0.35, -11.5],
    [25.8, 0.35, -14.6],
    [26.3, 0.35, -12.8],
    [26.9, 0.35, -16.2],
    [27.4, 0.35, -13.5],
    [27.8, 0.35, -10.9],
  ];
  const reedPatches: Group[] = [];
  const lilyPads: Group[] = [];

  for (const [x, z] of [
    [19.3, -16.5],
    [26.5, -11.8],
  ]) {
    const [poolX, poolZ] = expandXZ(center, [x, z]);
    const pool = createGardenPool('#9ee8da');
    pool.group.position.set(poolX, 0, poolZ);
    pool.group.scale.setScalar(0.9);
    scene.add(pool.group);
    pondWaterMaterials.push(...pool.waterMaterials);
    pondTrimMaterials.push(...pool.trimMaterials);

    const bed = createFlowerPatch('#ffd4df', '#9ee8da', 0.74, 6);
    bed.position.set(poolX + 1.1, 0, poolZ + 0.2);
    scene.add(bed);
    poolFlowerBeds.push(bed);
  }

  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const trellis of [
      { position: [20.1, 0, -16.8], rotation: 0.32, accent: '#9ee8da' },
      { position: [25.7, 0, -12.6], rotation: -0.42, accent: '#c4ffe7' },
      { position: [27.5, 0, -15.1], rotation: -0.1, accent: '#b8fff0' },
    ]) {
      const structure = new Group();
      structure.position.set(trellis.position[0], trellis.position[1], trellis.position[2]);
      structure.rotation.y = trellis.rotation;

      const woodMaterial = new MeshStandardMaterial({
        color: '#8a705c',
        roughness: 0.86,
      });
      const vineMaterial = new MeshStandardMaterial({
        color: '#d7f7da',
        emissive: new Color(trellis.accent),
        emissiveIntensity: 0.12,
        roughness: 0.28,
      });
      trellisGlowMaterials.push(vineMaterial);

      for (const x of [-0.62, 0.62]) {
        const post = new Mesh(
          new CylinderGeometry(0.06, 0.07, 1.84, 8),
          woodMaterial,
        );
        post.position.set(x, 0.92, 0);
        structure.add(post);
      }
      const beam = new Mesh(
        new BoxGeometry(1.38, 0.08, 0.1),
        woodMaterial,
      );
      beam.position.set(0, 1.8, 0);
      structure.add(beam);

      const vine = new Mesh(
        new TorusGeometry(0.48, 0.05, 8, 18, Math.PI),
        vineMaterial,
      );
      vine.position.set(0, 1.66, 0.04);
      vine.rotation.z = Math.PI;
      structure.add(vine);

      const blooms = createFlowerPatch('#fff6dc', trellis.accent, 0.56, 5);
      blooms.position.set(0, 0.02, 0.54);
      structure.add(blooms);
      applyShadowPolicy(structure);
      scene.add(structure);
      pushCircleCollider(colliders, trellis.position[0], trellis.position[2], 0.88);
    }

    const ruinFragments = [
      { position: [18.1, 0, -18.3], rotation: -0.6, scale: 0.92 },
      { position: [27.8, 0, -17.5], rotation: 0.52, scale: 0.84 },
      { position: [26.3, 0, -10.7], rotation: -0.28, scale: 0.74 },
    ];
    for (const fragment of ruinFragments) {
      const ruin = createRuinFragment('#8d7d72', '#729268', fragment.scale);
      ruin.position.set(fragment.position[0], fragment.position[1], fragment.position[2]);
      ruin.rotation.y = fragment.rotation;
      scene.add(ruin);
      pushCircleCollider(
        colliders,
        fragment.position[0],
        fragment.position[2],
        0.7 * fragment.scale,
      );
    }

    for (const position of [...flowerPositions, ...flowerPositions.map(([x, y, z]) => [x - 0.6, y, z + 2.9])]) {
      const flower = createFlower('#ffbfd1', '#b9537f', 0.88 + Math.random() * 0.2);
      flower.position.set(position[0], position[1], position[2]);
      scene.add(flower);
      flowerMeshes.push(flower);
    }

    for (const [x, z] of [
      [19.2, -13.1],
      [20.8, -14.9],
      [22.7, -12.4],
      [24.6, -15.4],
      [26.4, -12.9],
    ]) {
      const reeds = createReedPatch('#8ebf7a', '#dbd6a8', 0.96);
      reeds.position.set(x, 0, z);
      scene.add(reeds);
      reedPatches.push(reeds);
    }

    for (const [x, z] of [
      [20.5, -14.1],
      [22.1, -14.4],
      [23.8, -13.8],
      [25.2, -14.2],
    ]) {
      const lily = createLilyPad('#78b8a8', '#ffe7b4', 0.88);
      lily.position.set(x, 0.08, z);
      scene.add(lily);
      lilyPads.push(lily);
    }

    for (const [x, z] of [
      [18.7, -15.9],
      [20, -16.9],
      [25.7, -11.1],
      [27.2, -12.2],
    ]) {
      const reeds = createReedPatch('#8ebf7a', '#dbd6a8', 0.84);
      reeds.position.set(x, 0, z);
      scene.add(reeds);
      reedPatches.push(reeds);
    }

    for (const [x, z] of [
      [20.4, -16.2],
      [25.8, -11.8],
    ]) {
      const lily = createLilyPad('#78b8a8', '#ffe7b4', 0.76);
      lily.position.set(x, 0.08, z);
      scene.add(lily);
      lilyPads.push(lily);
    }

    for (const [x, z] of [
      [18.4, -10.8],
      [28.1, -11.2],
      [17.6, -16.6],
      [27.5, -16.8],
    ]) {
      const rocks = createRockCluster('#72665a', '#66846a', 0.9);
      rocks.position.set(x, 0, z);
      scene.add(rocks);
    }

    for (const patch of [
      { position: [19.1, 0, -12.2], scale: 1, rotation: 0.34, baseColor: '#62705d', accentColor: '#9ee8da', kind: 'garden' as const },
      { position: [21.8, 0, -16.8], scale: 0.94, rotation: -0.5, baseColor: '#5f6d5c', accentColor: '#ffbfd1', kind: 'garden' as const },
      { position: [26.8, 0, -14.3], scale: 1.06, rotation: 0.92, baseColor: '#657462', accentColor: '#8de3d0', kind: 'moss' as const },
      { position: [28.4, 0, -10.8], scale: 0.88, rotation: -0.18, baseColor: '#5c6859', accentColor: '#dff8f1', kind: 'garden' as const },
    ]) {
      const terrainPatch = createTerrainBreakupPatch({
        ...patch,
        blossomColor: '#fff5e6',
        stoneColor: '#7d7365',
      });
      scene.add(terrainPatch.group);
      groundPatchBaseMaterials.push(...terrainPatch.baseMaterials);
      groundPatchAccentMaterials.push(...terrainPatch.accentMaterials);
    }
  }

  const gateAnchor = createTaskAnchor(landmarks.gate, '#8de3d0');
  const gate = createHeroIrrigationGate('#8de3d0');
  gate.structure.position.y = 0.02;
  gateAnchor.add(gate.structure);
  let importedIrisGate: ReturnType<typeof createImportedReviewFigure> | null = null;
  if (USE_IMPORTED_PLAYABLE_ART) {
    gate.structure.visible = false;
    importedIrisGate = createImportedReviewFigure({
      ...getImportedAssetModelSpec('review-scenery-arch-user', {
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#7b6b56',
          secondary: '#b7aa94',
          accent: '#8de3d0',
          metal: '#c9c2b5',
          trim: '#edfaff',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        targetHeight: 3.08,
      }),
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: 0.04,
    });
    gateAnchor.add(importedIrisGate.group);
    importedUpdaters.push((elapsed) => importedIrisGate?.update(elapsed));
  }
  scene.add(gateAnchor);
  pushCircleCollider(colliders, landmarks.gate[0], landmarks.gate[2], 1.24 * ACTION_COLLIDER_SCALE);

  const soilAnchor = createTaskAnchor(landmarks.lotusDais, '#ffbfd1');
  const lotusDais = createLotusDais('#ffbfd1');
  soilAnchor.add(lotusDais.group);
  const importedLotusClusters: Array<ReturnType<typeof createImportedReviewFigure>> = [];
  if (USE_IMPORTED_PLAYABLE_ART) {
    lotusDais.group.visible = false;
    const flowerThemes = [
      createImportedTheme({
        skin: '#f2ead8',
        primary: '#7fa269',
        secondary: '#baa98f',
        accent: '#f4b6d7',
        metal: '#c9c2b5',
        trim: '#fff2f8',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#8a8277',
        eyes: '#2f3436',
      }),
      createImportedTheme({
        skin: '#f2ead8',
        primary: '#7aa075',
        secondary: '#b6a48c',
        accent: '#9de4db',
        metal: '#c9c2b5',
        trim: '#edf9f8',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#8a8277',
        eyes: '#2f3436',
      }),
      createImportedTheme({
        skin: '#f2ead8',
        primary: '#84a36a',
        secondary: '#c2ab8b',
        accent: '#ffe1a4',
        metal: '#c9c2b5',
        trim: '#fff5de',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#8a8277',
        eyes: '#2f3436',
      }),
    ];
    for (const [index, [x, z]] of [
      [22.9, -11.5],
      [24.8, -12.6],
      [24.6, -10.7],
      [22.5, -10.8],
    ].entries()) {
      const [flowerX, flowerZ] = expandXZ(center, [x, z]);
      const flowers = createImportedReviewFigure({
        ...getImportedAssetModelSpec('review-scenery-flowers-creative', {
          theme: flowerThemes[index % flowerThemes.length],
          targetHeight: 0.74 + (index % 2) * 0.06,
        }),
        bobAmplitude: 0,
        bobSpeed: 0,
        yaw: index * 0.5,
      });
      flowers.group.position.set(flowerX, 0.02, flowerZ);
      flowers.group.visible = false;
      scene.add(flowers.group);
      importedLotusClusters.push(flowers);
      importedUpdaters.push((elapsed) => flowers.update(elapsed));
    }
  }
  scene.add(soilAnchor);
  lotusGlowMaterials.push(...lotusDais.petalMaterials);
  lotusWaterMaterials.push(...lotusDais.waterMaterials);
  pushCircleCollider(colliders, landmarks.lotusDais[0], landmarks.lotusDais[2], 1.06 * ACTION_COLLIDER_SCALE);

  const cageAnchor = createTaskAnchor(landmarks.pollinatorCage, '#ffe18f');
  const cageBody = new Mesh(
    new BoxGeometry(1.8, 1.5, 1.8),
    new MeshStandardMaterial({
      color: '#7a736d',
      roughness: 0.82,
    }),
  );
  cageBody.position.y = 1.1;
  cageAnchor.add(cageBody);
  const cageBars: Mesh[] = [];
  for (const x of [-0.5, 0, 0.5]) {
    const bar = new Mesh(
      new BoxGeometry(0.08, 1.5, 0.08),
      new MeshStandardMaterial({
        color: '#d9c8b2',
        roughness: 0.38,
      }),
    );
    bar.position.set(x, 1.1, 0.7);
    cageBars.push(bar);
    cageAnchor.add(bar);
  }
  scene.add(cageAnchor);
  pushCircleCollider(
    colliders,
    landmarks.pollinatorCage[0],
    landmarks.pollinatorCage[2],
    1.08 * ACTION_COLLIDER_SCALE,
  );

  const bees = new Group();
  for (let index = 0; index < 12; index += 1) {
    const bee = createCritter('#ffe18f', '#ffcf5d', 0.22);
    bees.add(bee);
  }
  bees.position.set(landmarks.pollinatorCage[0], 1.5, landmarks.pollinatorCage[2]);
  bees.visible = false;
  scene.add(bees);

  interactables.push(
    createTaskInteractable('repair_irrigation', gateAnchor, '#8de3d0', regionGuide, {
      toast: 'Water surged back into the Sunken Garden.',
      focusTarget: [landmarks.gate[0], 1.6, landmarks.gate[2]],
      focusStrength: 0.7,
    }),
    createTaskInteractable('plant_lotus_seeds', soilAnchor, '#ffbfd1', regionGuide, {
      toast: 'The flooded beds burst into bloom.',
      focusTarget: [landmarks.lotusDais[0], 1.2, landmarks.lotusDais[2]],
      focusStrength: 0.62,
    }),
    createTaskInteractable('free_pollinators', cageAnchor, '#ffe18f', regionGuide, {
      toast: 'The bees returned and the greenhouse woke up.',
      focusTarget: [landmarks.pollinatorCage[0], 1.7, landmarks.pollinatorCage[2]],
      focusStrength: 0.72,
    }),
  );

  tickers.push((_delta, elapsed) => {
    importedUpdaters.forEach((update) => update(elapsed));
    gate.crystals.forEach((crystal, index) => {
      crystal.position.y =
        crystal.userData.baseY + Math.sin(elapsed * 1.7 + index * 0.7) * 0.08;
      crystal.rotation.y += 0.018;
    });
    gate.ring.rotation.z = Math.sin(elapsed * 0.85) * 0.12;
    conservatory.group.rotation.z = Math.sin(elapsed * 0.38) * 0.018;
    conservatoryLanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.5 + index * 0.8) * 0.06;
    });
    lotusDais.petals.forEach((petal, index) => {
      petal.rotation.z = Math.sin(elapsed * 1.1 + index * 0.7) * 0.08;
    });

    if (!bees.visible) {
      return;
    }

    bees.children.forEach((child, index) => {
      const critter = child as Group;
      const angle = elapsed * 1.8 + index * 0.52;
      const radius = 0.7 + (index % 3) * 0.22;
      critter.position.set(
        Math.cos(angle) * radius,
        Math.sin(elapsed * 3 + index) * 0.24 + 0.3 + (index % 4) * 0.08,
        Math.sin(angle) * radius,
      );
    });
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      baseMaterial.color.copy(
        new Color(Palette.gardenGround).lerp(new Color(Palette.gardenThrive), ratio),
      );
      conservatoryTrimMaterials.forEach((material, index) => {
        material.color.copy(
          new Color(index % 2 === 0 ? '#8b7a69' : '#6f6259').lerp(
            new Color(index % 2 === 0 ? '#aac39a' : '#8fb79a'),
            ratio * 0.68,
          ),
        );
        material.emissiveIntensity = 0.06 + ratio * 0.34 + (index % 3) * 0.02;
      });
      conservatoryGlassMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.12 + ratio * 0.64 + (index % 2) * 0.04;
        material.opacity = 0.22 + ratio * 0.32;
      });

      const waterColor =
        snapshot.stage === 'blighted'
          ? Palette.waterDormant
          : snapshot.stage === 'awakening'
            ? Palette.waterAwake
            : Palette.waterThrive;
      waterMaterial.color.set(waterColor);
      waterMaterial.emissive.set(new Color(waterColor));
      waterMaterial.emissiveIntensity = 0.18 + ratio * 0.9;
      waterMaterial.opacity = 0.55 + ratio * 0.45;
      pondWaterMaterials.forEach((material, index) => {
        material.color.set(waterColor);
        material.emissive.set(new Color(waterColor));
        material.emissiveIntensity = 0.22 + ratio * 0.74 + index * 0.04;
        material.opacity = 0.5 + ratio * 0.36;
      });
      pondTrimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.16 + ratio * 0.52 + (index % 2) * 0.03;
      });
      lotusWaterMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.18 + ratio * 0.72 + (index % 2) * 0.03;
        material.opacity = 0.3 + ratio * 0.34;
      });
      lotusGlowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.62 + (index % 3) * 0.04;
      });
      importedLotusClusters.forEach((flowers, index) => {
        flowers.group.visible =
          world.isTaskComplete('plant_lotus_seeds') ||
          ratio > 0.32 + index * 0.1;
      });
      if (islandShallows) {
        const shallowsMaterial = islandShallows.material as MeshStandardMaterial;
        shallowsMaterial.color.set(
          snapshot.stage === 'blighted'
            ? '#7ea9b0'
            : snapshot.stage === 'awakening'
              ? '#8dc9c9'
              : '#96d8d2',
        );
        shallowsMaterial.emissiveIntensity = 0.04 + ratio * 0.1;
      }
      if (moatFoam) {
        const foamMaterial = moatFoam.material as MeshStandardMaterial;
        foamMaterial.opacity = 0.58 + ratio * 0.12;
        foamMaterial.emissiveIntensity = 0.04 + ratio * 0.08;
      }
      gardenPathMaterials.forEach((material) => {
        material.color.copy(
          new Color('#77624f').lerp(new Color('#987d64'), ratio * 0.68),
        );
      });
      gardenTrimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.48 + (index % 2) * 0.04;
        material.opacity = 0.66 + ratio * 0.18;
      });
      trellisGlowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.12 + ratio * 0.64 + (index % 2) * 0.04;
      });
      groundPatchBaseMaterials.forEach((material) => {
        material.color.lerp(new Color('#8ca27b'), ratio * 0.22);
      });
      groundPatchAccentMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.46 + (index % 2) * 0.03;
      });

      const visibleFlowers = Math.round(flowerMeshes.length * ratio);
      setVisibleFraction(flowerMeshes, visibleFlowers);
      setVisibleFraction(reedPatches, Math.round(reedPatches.length * Math.max(ratio, 0.2)));
      setVisibleFraction(lilyPads, Math.round(lilyPads.length * Math.max(ratio, 0.15)));
      setVisibleFraction(poolFlowerBeds, Math.round(poolFlowerBeds.length * Math.max(ratio, 0.2)));

      gate.stoneMaterials.forEach((material, index) => {
        material.color.copy(
          new Color(index === 0 ? '#8e8377' : '#6f6359').lerp(
            new Color(index === 0 ? '#b8b298' : '#8ca47e'),
            ratio * 0.58,
          ),
        );
      });
      gate.leafMaterials.forEach((material) => {
        material.emissiveIntensity = 0.06 + ratio * 0.34;
      });
      gate.waterMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.78 + index * 0.04;
        material.opacity = 0.34 + ratio * 0.46;
      });
      gate.crystalMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.22 + ratio * 0.82 + index * 0.05;
      });

      gate.seal.scale.y = world.isTaskComplete('repair_irrigation') ? 0.24 : 1;
      gate.seal.position.y = world.isTaskComplete('repair_irrigation') ? 0.78 : 1.14;
      gate.sealMaterial.emissiveIntensity = world.isTaskComplete('repair_irrigation')
        ? 1.28
        : 0.18 + ratio * 0.24;

      cageBars.forEach((bar) => {
        bar.visible = !world.isTaskComplete('free_pollinators');
      });
      bees.visible = world.isTaskComplete('free_pollinators');
    },
  };
}

export function buildCinderMeadowLegacy(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
): RegionBundle {
  const center = new Vector3(-22, 0, -12);
  const regionGuide = REGION_GUIDES.cinder_meadow;

  const baseMaterial = new MeshStandardMaterial({
    color: '#59473f',
    roughness: 0.94,
  });
  const base = new Mesh(new CylinderGeometry(8.5, 10.2, 1.3, 28), baseMaterial);
  base.position.set(center.x, -0.5, center.z);
  scene.add(base);

  const ashChunks: Mesh[] = [];
  for (let index = 0; index < 18; index += 1) {
    const rock = new Mesh(
      new SphereGeometry(0.25 + (index % 3) * 0.08, 8, 8),
      new MeshStandardMaterial({
        color: '#453d3d',
        roughness: 1,
      }),
    );
    const angle = (index / 18) * Math.PI * 2;
    const radius = 2.4 + (index % 4) * 1.15;
    rock.position.set(
      center.x + Math.cos(angle) * radius,
      0.14,
      center.z + Math.sin(angle) * radius,
    );
    ashChunks.push(rock);
    scene.add(rock);
  }

  const charredStumps: Group[] = [];
  for (const [x, z, scale] of [
    [-18.6, -15.9, 0.92],
    [-27.9, -15.1, 0.78],
    [-28.4, -8.8, 0.84],
    [-18.4, -8.2, 0.74],
  ]) {
    const stump = createCharredStump(scale);
    stump.position.set(x, 0, z);
    scene.add(stump);
    charredStumps.push(stump);
    pushCircleCollider(colliders, x, z, 0.42 * scale + 0.18);
  }

  const meadowFlowers: Group[] = [];
  for (let index = 0; index < 26; index += 1) {
    const tuft = createFlower('#f6c570', '#b77728', 0.76 + (index % 4) * 0.08);
    const angle = (index / 26) * Math.PI * 2;
    const radius = 2.4 + (index % 6) * 0.86;
    tuft.position.set(
      center.x + Math.cos(angle) * radius,
      0.28,
      center.z + Math.sin(angle) * radius,
    );
    meadowFlowers.push(tuft);
    scene.add(tuft);
  }

  const warmShrubs: Group[] = [];
  for (const [x, z] of [
    [-21.1, -17.4],
    [-25.1, -16.8],
    [-27.2, -12.1],
    [-24.2, -7.2],
    [-19.7, -9.1],
  ]) {
    const shrub = createShrubCluster('#8f7540', '#ffcf7f', 0.88);
    shrub.position.set(x, 0, z);
    scene.add(shrub);
    warmShrubs.push(shrub);
  }

  for (const [x, z] of [
    [-17.9, -11.1],
    [-28.6, -13.9],
    [-23.6, -18.3],
  ]) {
    const rocks = createRockCluster('#554948', '#80624a', 0.82);
    rocks.position.set(x, 0, z);
    scene.add(rocks);
  }

  const chimeAnchor = createTaskAnchor([-19.8, 0, -12.8], '#f6c570');
  const chimeShrine = createHeroChimeShrine('#f6c570');
  chimeShrine.structure.position.y = 0.02;
  chimeAnchor.add(chimeShrine.structure);
  scene.add(chimeAnchor);
  pushBoxCollider(colliders, -19.8, -12.8, 1.5, 0.72);

  const ashAnchor = createTaskAnchor([-24.7, 0, -13.4], '#ffb56c');
  scene.add(ashAnchor);

  const foxAnchor = createTaskAnchor([-25.7, 0, -9.5], '#ffc57b');
  const burrow = new Mesh(
    new TorusGeometry(1.1, 0.22, 10, 18, Math.PI),
    new MeshStandardMaterial({
      color: '#8f6f49',
      roughness: 0.88,
    }),
  );
  burrow.rotation.z = Math.PI;
  burrow.position.y = 0.7;
  foxAnchor.add(burrow);
  scene.add(foxAnchor);
  pushCircleCollider(colliders, -25.7, -9.5, 1.02);

  const foxes = new Group();
  for (let index = 0; index < 3; index += 1) {
    const fox = createCritter('#f6a35a', '#fff0c9', 0.46);
    foxes.add(fox);
  }
  foxes.position.set(-25.5, 0.4, -9.8);
  foxes.visible = false;
  scene.add(foxes);

  interactables.push(
    createTaskInteractable('clear_ash_beds', ashAnchor, '#ffb56c', regionGuide, {
      toast: 'The ash beds loosened and warm color returned to the field.',
    }),
    createTaskInteractable('ring_wind_chimes', chimeAnchor, '#f6c570', regionGuide, {
      toast: 'The meadow chimes caught the wind again.',
    }),
    createTaskInteractable('guide_foxes_home', foxAnchor, '#ffc57b', regionGuide, {
      toast: 'The foxes followed the lit path back into the meadow.',
    }),
  );

  tickers.push((_delta, elapsed) => {
    chimeShrine.bells.forEach((bell, index) => {
      bell.rotation.z =
        world.isTaskComplete('ring_wind_chimes')
          ? Math.sin(elapsed * 2.6 + index) * 0.18
          : 0;
    });
    chimeShrine.streamers.forEach((streamer, index) => {
      streamer.rotation.z = Math.sin(elapsed * 1.7 + index * 0.8) * 0.12;
    });
    chimeShrine.embers.forEach((ember, index) => {
      ember.position.y =
        ember.userData.baseY + Math.sin(elapsed * 2.2 + index * 0.7) * 0.08;
    });

    if (foxes.visible) {
      foxes.children.forEach((child, index) => {
        const fox = child as Group;
        const angle = elapsed * 0.9 + index * 2.1;
        fox.position.set(
          Math.cos(angle) * 0.85,
          Math.sin(elapsed * 3 + index) * 0.06,
          Math.sin(angle) * 0.55,
        );
      });
    }
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      baseMaterial.color.copy(
        new Color('#59473f').lerp(new Color('#8c7b49'), ratio),
      );

      ashChunks.forEach((rock, index) => {
        const scale = Math.max(0.001, 1 - ratio * 1.2 - (index % 3) * 0.04);
        rock.scale.setScalar(scale);
      });

      setVisibleFraction(
        meadowFlowers,
        Math.round(meadowFlowers.length * (ratio * 0.95)),
      );
      setVisibleFraction(warmShrubs, Math.round(warmShrubs.length * Math.max(ratio, 0.1)));

      chimeShrine.bellMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.18 + ratio * 0.92 + (index % 3) * 0.04;
      });
      chimeShrine.trimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.58 + (index % 2) * 0.03;
      });
      chimeShrine.emberMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.12 + ratio * 0.78 + (index % 4) * 0.04;
      });

      charredStumps.forEach((stump, index) => {
        stump.scale.y = 1 - ratio * 0.18 + index * 0.01;
      });

      foxes.visible = world.isTaskComplete('guide_foxes_home');
    },
  };
}

function buildMosslightHollow(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
): RegionBundle {
  const center = new Vector3(...REGION_LAYOUTS.mosslight_hollow.legacyCenter);
  const regionGuide = REGION_GUIDES.mosslight_hollow;
  const landmarks = {
    lanternShrine: expandAroundCenter(center, [-21.2, 0, 18.4]),
    spiritCage: expandAroundCenter(center, [-14.4, 0, 16.5]),
    whisperTree: expandAroundCenter(center, [-18.2, 0, 24.3]),
  };

  const baseMaterial = new MeshStandardMaterial({
    color: '#28443e',
    roughness: 0.96,
  });
  const base = new Mesh(
    new CylinderGeometry(8.3 * ACTION_AREA_SCALE, 10.1 * ACTION_AREA_SCALE, 1.35, 28),
    baseMaterial,
  );
  base.position.set(center.x, -0.5, center.z);
  base.receiveShadow = true;
  scene.add(base);

  const hollowPathMaterials: MeshStandardMaterial[] = [];
  const hollowTrimMaterials: MeshStandardMaterial[] = [];
  const rootGlowMaterials: MeshStandardMaterial[] = [];
  const shrineGlowMaterials: MeshStandardMaterial[] = [];
  const spiritCageGlowMaterials: MeshStandardMaterial[] = [];
  const whisperDaisGlowMaterials: MeshStandardMaterial[] = [];
  const myceliumBeds: Group[] = [];
  const groundPatchBaseMaterials: MeshStandardMaterial[] = [];
  const groundPatchAccentMaterials: MeshStandardMaterial[] = [];
  const lanternFungiSprouts: Group[] = [];
  const awakenedFungiDisplays: Array<ReturnType<typeof createImportedReviewFigure>> = [];

  for (const rise of [
    { position: [-22.1, 0, 20.6] as [number, number, number], scale: [2.1, 0.52, 1.8] as [number, number, number], color: '#355046' },
    { position: [-15.4, 0, 14.8] as [number, number, number], scale: [2.3, 0.48, 1.7] as [number, number, number], color: '#324a41' },
    { position: [-17.4, 0, 23.8] as [number, number, number], scale: [2.5, 0.56, 1.9] as [number, number, number], color: '#39574b' },
  ]) {
    const position = expandAroundCenter(center, rise.position);
    const mound = createTerrainRise(expandTerrainScale(rise.scale), rise.color, USE_IMPORTED_PLAYABLE_ART);
    mound.position.set(position[0], 0, position[2]);
    scene.add(mound);
  }

  if (!USE_IMPORTED_PLAYABLE_ART) {
    const hollowPath = createWindingPath(
      scene,
      [
        [-22.4, 18.4],
        [-20.2, 18.8],
        [-17.8, 18.9],
        [-15.6, 17.8],
        [-16.5, 20.8],
        [-18.2, 24.2],
      ],
      '#46564c',
      '#8ff0b2',
      2.5,
    );
    hollowPathMaterials.push(...hollowPath.pathMaterials);
    hollowTrimMaterials.push(...hollowPath.trimMaterials);
    const shrinePath = createWindingPath(
      scene,
      [
        [-21.2, 18.4],
        [-20.1, 20.2],
        [-19.4, 22],
        [-18.2, 24.2],
      ],
      '#44564b',
      '#b7fff0',
      2.1,
    );
    hollowPathMaterials.push(...shrinePath.pathMaterials);
    hollowTrimMaterials.push(...shrinePath.trimMaterials);
  }

  const lanternMushrooms: Group[] = [];
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (let index = 0; index < 14; index += 1) {
      const mushroom = new Group();
      const stem = new Mesh(
        new CylinderGeometry(0.08, 0.11, 0.7 + (index % 3) * 0.12, 8),
        new MeshStandardMaterial({
          color: '#d8efdf',
          roughness: 0.82,
        }),
      );
      stem.position.y = 0.35;
      const cap = new Mesh(
        new SphereGeometry(0.22 + (index % 3) * 0.04, 10, 10),
        new MeshStandardMaterial({
          color: '#8ff0b2',
          emissive: new Color('#4bd08a'),
          emissiveIntensity: 0.08,
          roughness: 0.34,
        }),
      );
      cap.scale.y = 0.6;
      cap.position.y = 0.72 + (index % 3) * 0.12;
      mushroom.add(stem, cap);
      const angle = (index / 14) * Math.PI * 2;
      const radius = 2.1 + (index % 4) * 1.05;
      mushroom.position.set(
        center.x + Math.cos(angle) * radius,
        0.12,
        center.z + Math.sin(angle) * radius,
      );
      mushroom.visible = false;
      lanternFungiSprouts.push(mushroom);
      scene.add(mushroom);
    }

    for (const [x, z, scale] of [
      [-22.7, 14.8, 1.15],
      [-13.6, 15.6, 0.92],
      [-22.8, 21.8, 1.08],
      [-13.3, 21.4, 0.98],
    ]) {
      const cluster = createLanternMushroom('#9cf6c3', '#57d89d', scale);
      cluster.position.set(x, 0, z);
      cluster.visible = false;
      scene.add(cluster);
      lanternMushrooms.push(cluster);
      pushCircleCollider(colliders, x, z, 0.48 * scale + 0.2);
    }

    const hollowTrees = [
      { position: [-24.5, 0, 18.6], scale: 1.18 },
      { position: [-11.2, 0, 18.2], scale: 1.08 },
      { position: [-18.3, 0, 12.3], scale: 1.1 },
      { position: [-21.7, 0, 24.1], scale: 1.02 },
      { position: [-14.1, 0, 22.9], scale: 0.96 },
    ];
    for (const tree of hollowTrees) {
      const prop = createStylizedTree('#433328', '#48684d', '#7be8b1', tree.scale);
      prop.position.set(tree.position[0], tree.position[1], tree.position[2]);
      scene.add(prop);
      pushCircleCollider(colliders, tree.position[0], tree.position[2], 0.72 * tree.scale);
    }

    for (const [x, z] of [
      [-23.7, 16.4],
      [-12.8, 19.9],
      [-16.2, 24.5],
    ]) {
      const rocks = createRockCluster('#55645e', '#4f815f', 0.94);
      rocks.position.set(x, 0, z);
      scene.add(rocks);
    }

    for (const patch of [
      { position: [-22.6, 0, 17.1], scale: 1.02, rotation: 0.44, baseColor: '#425b4f', accentColor: '#8ff0b2', kind: 'moss' as const },
      { position: [-17.8, 0, 16.1], scale: 0.96, rotation: -0.22, baseColor: '#3f564b', accentColor: '#b7fff0', kind: 'moss' as const },
      { position: [-15.1, 0, 20.6], scale: 0.9, rotation: 0.86, baseColor: '#445d50', accentColor: '#aef8cf', kind: 'petal' as const },
      { position: [-19.4, 0, 24.1], scale: 1.06, rotation: -0.74, baseColor: '#3a5147', accentColor: '#8ff0b2', kind: 'moss' as const },
    ]) {
      const terrainPatch = createTerrainBreakupPatch({
        ...patch,
        blossomColor: '#edfdf2',
        stoneColor: '#50635d',
      });
      scene.add(terrainPatch.group);
      groundPatchBaseMaterials.push(...terrainPatch.baseMaterials);
      groundPatchAccentMaterials.push(...terrainPatch.accentMaterials);
    }

    for (const arch of [
      { position: [-21.6, 0, 20.6], rotation: 0.58, scale: 0.92 },
      { position: [-16.2, 0, 15.3], rotation: -0.42, scale: 0.84 },
      { position: [-17.1, 0, 22.8], rotation: 0.94, scale: 1 },
    ]) {
      const rootArch = createRootArch('#9ef2c4', arch.scale);
      rootArch.group.position.set(arch.position[0], 0, arch.position[2]);
      rootArch.group.rotation.y = arch.rotation;
      scene.add(rootArch.group);
      rootGlowMaterials.push(...rootArch.glowMaterials);
      pushCircleCollider(colliders, arch.position[0], arch.position[2], 0.72 * arch.scale);
    }

    for (const [x, z, scale] of [
      [-20.9, 16.2, 0.88],
      [-15.2, 21.8, 0.8],
      [-19.3, 23.8, 0.76],
    ]) {
      const cluster = createLanternMushroom('#9cf6c3', '#57d89d', scale);
      cluster.position.set(x, 0, z);
      cluster.visible = false;
      scene.add(cluster);
      lanternMushrooms.push(cluster);
    }

    for (const patch of [
      { position: [-22.4, 0, 18.2], glow: '#8ff0b2' },
      { position: [-15.6, 0, 18.9], glow: '#aef8cf' },
      { position: [-18.5, 0, 23.6], glow: '#b7fff0' },
    ]) {
      const bed = createFlowerPatch('#f1fff5', patch.glow, 0.72, 7);
      bed.position.set(patch.position[0], patch.position[1], patch.position[2]);
      scene.add(bed);
      myceliumBeds.push(bed);
    }
  }

  const lanternAnchor = createTaskAnchor(landmarks.lanternShrine, '#8ff0b2');
  const lanternShrine = createLanternFungusShrine('#8ff0b2');
  lanternAnchor.add(lanternShrine.group);
  scene.add(lanternAnchor);
  shrineGlowMaterials.push(...lanternShrine.glowMaterials);
  if (USE_IMPORTED_PLAYABLE_ART) {
    for (const [index, [x, z, rotation, height]] of [
      [-22.6, 18.0, 0.18, 0.58],
      [-21.7, 19.4, -0.12, 0.64],
      [-20.1, 18.8, 0.32, 0.54],
      [-22.4, 20.1, -0.24, 0.48],
      [-19.7, 17.6, 0.16, 0.44],
    ].entries()) {
      const fungi = createImportedReviewFigure({
        ...getLiveImportedAssetModelSpec('review-scenery-mushroom-quaternius', {
          targetHeight: height,
        }),
        bobAmplitude: 0,
        bobSpeed: 0,
        yaw: rotation + index * 0.08,
      });
      fungi.group.position.set(x, 0.03, z);
      fungi.group.visible = false;
      scene.add(fungi.group);
      awakenedFungiDisplays.push(fungi);
    }
  }
  pushCircleCollider(
    colliders,
    landmarks.lanternShrine[0],
    landmarks.lanternShrine[2],
    1.06 * ACTION_COLLIDER_SCALE,
  );

  const cageAnchor = createTaskAnchor(landmarks.spiritCage, '#9fe8d7');
  const spiritCage = createSpiritLanternCage('#9fe8d7');
  cageAnchor.add(spiritCage.group);
  scene.add(cageAnchor);
  spiritCageGlowMaterials.push(...spiritCage.glowMaterials);
  pushCircleCollider(
    colliders,
    landmarks.spiritCage[0],
    landmarks.spiritCage[2],
    1.12 * ACTION_COLLIDER_SCALE,
  );

  const whisperAnchor = createTaskAnchor(landmarks.whisperTree, '#aef8cf');
  const whisperDais = createWhisperSanctum('#aef8cf');
  const whisperTree = createHeroWhisperTree('#aef8cf');
  whisperAnchor.add(whisperDais.group, whisperTree.structure);
  scene.add(whisperAnchor);
  whisperDaisGlowMaterials.push(...whisperDais.glowMaterials);
  pushCircleCollider(
    colliders,
    landmarks.whisperTree[0],
    landmarks.whisperTree[2],
    1.48 * ACTION_COLLIDER_SCALE,
  );

  const spores = new Group();
  for (let index = 0; index < 12; index += 1) {
    const spore = new Mesh(
      new SphereGeometry(0.1, 10, 10),
      new MeshBasicMaterial({
        color: ['#8ff0b2', '#c5fff2'][index % 2],
        transparent: true,
        opacity: 0.75,
      }),
    );
    spores.add(spore);
  }
  spores.visible = false;
  scene.add(spores);

  interactables.push(
    createTaskInteractable('awaken_fungi_lanterns', lanternAnchor, '#8ff0b2', regionGuide, {
      toast: 'The lantern fungi began glowing through the hollow.',
      focusTarget: [landmarks.lanternShrine[0], 1.55, landmarks.lanternShrine[2]],
      focusStrength: 0.64,
    }),
    createTaskInteractable('free_forest_spirit', cageAnchor, '#9fe8d7', regionGuide, {
      toast: 'The forest spirit unfurled and scattered soft spores through the grove.',
      focusTarget: [landmarks.spiritCage[0], 1.7, landmarks.spiritCage[2]],
      focusStrength: 0.7,
    }),
    createTaskInteractable('listen_to_whisper_tree', whisperAnchor, '#aef8cf', regionGuide, {
      toast: 'The Whisper Tree answered and the hollow brightened all at once.',
      focusTarget: [landmarks.whisperTree[0], 2.45, landmarks.whisperTree[2]],
      focusStrength: 0.8,
    }),
  );

  tickers.push((_delta, elapsed) => {
    spores.visible = world.isTaskComplete('free_forest_spirit');
    if (spores.visible) {
      spores.children.forEach((child, index) => {
        const spore = child as Mesh;
        const angle = elapsed * 0.8 + index * 0.55;
        const radius = 2.2 + (index % 4) * 0.28;
        spore.position.set(
          center.x + Math.cos(angle) * radius,
          1.2 + Math.sin(elapsed * 1.8 + index) * 1.1,
          center.z + Math.sin(angle) * radius,
        );
      });
    }

    spiritCage.core.position.y =
      (spiritCage.core.userData.baseY as number) +
      Math.sin(elapsed * 2.1) * (world.isTaskComplete('free_forest_spirit') ? 0.18 : 0.06);
    lanternShrine.lanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.7 + index * 0.8) * 0.08;
    });
    whisperTree.runeRing.rotation.y += 0.008;
    whisperTree.pods.forEach((pod, index) => {
      pod.position.y =
        pod.userData.baseY + Math.sin(elapsed * 1.6 + index * 0.8) * 0.1;
    });
    whisperTree.glimmers.forEach((glimmer, index) => {
      glimmer.position.y =
        glimmer.userData.baseY + Math.sin(elapsed * 1.9 + index * 0.55) * 0.07;
    });
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      const lanternsAwakened = world.isTaskComplete('awaken_fungi_lanterns');
      baseMaterial.color.copy(
        new Color('#28443e').lerp(new Color('#3f7a58'), ratio),
      );
      hollowPathMaterials.forEach((material) => {
        material.color.copy(
          new Color('#46564c').lerp(new Color('#607661'), ratio * 0.7),
        );
      });
      hollowTrimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.56 + (index % 2) * 0.03;
        material.opacity = 0.68 + ratio * 0.16;
      });
      rootGlowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.72 + (index % 3) * 0.04;
      });
      shrineGlowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.12 + ratio * 0.76 + (index % 3) * 0.04;
      });
      spiritCageGlowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.14 + ratio * 0.82 + (index % 2) * 0.05;
      });
      whisperDaisGlowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.66 + (index % 3) * 0.03;
      });
      groundPatchBaseMaterials.forEach((material) => {
        material.color.lerp(new Color('#4c7a59'), ratio * 0.22);
      });
      groundPatchAccentMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.56 + (index % 3) * 0.03;
      });
      setVisibleFraction(
        lanternFungiSprouts,
        lanternsAwakened ? lanternFungiSprouts.length : 0,
      );
      setVisibleFraction(
        lanternMushrooms,
        lanternsAwakened ? lanternMushrooms.length : 0,
      );
      awakenedFungiDisplays.forEach((fungi) => {
        fungi.group.visible = lanternsAwakened;
      });
      setVisibleFraction(
        myceliumBeds,
        Math.round(myceliumBeds.length * Math.max(ratio, 0.34)),
      );
      spiritCage.bars.forEach((bar) => {
        bar.visible = !world.isTaskComplete('free_forest_spirit');
      });
      (spiritCage.core.material as MeshStandardMaterial).emissiveIntensity =
        world.isTaskComplete('free_forest_spirit') ? 1.35 : 0.2 + ratio * 0.35;
      whisperTree.barkMaterial.color.copy(
        new Color('#4b3a2f').lerp(new Color('#6b4f3f'), ratio * 0.32),
      );
      whisperTree.canopyMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.18 + ratio * 0.92 + index * 0.05;
      });
      whisperTree.podMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.16 + ratio * 0.74 + index * 0.04;
      });
      whisperTree.runeMaterial.emissiveIntensity = 0.2 + ratio * 1.08;
      whisperTree.coreMaterial.emissiveIntensity =
        world.isTaskComplete('listen_to_whisper_tree') ? 1.45 : 0.24 + ratio * 0.55;
      spores.visible = world.isTaskComplete('free_forest_spirit');
    },
  };
}

function buildCloudmillRidge(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
): RegionBundle {
  const center = new Vector3(...REGION_LAYOUTS.cloudmill_ridge.legacyCenter);
  const importedBirdDisplays: Array<{
    imported: ReturnType<typeof createImportedReviewFigure>;
    radius: number;
    phase: number;
    height: number;
    speed: number;
  }> = [];
  const regionGuide = REGION_GUIDES.cloudmill_ridge;
  const landmarks = {
    windmill: expandAroundCenter(center, [20.8, 0, 15.6]),
    ropeRoute: expandAroundCenter(center, [15.8, 0, 22.2]),
    birds: expandAroundCenter(center, [25.8, 0, 20.8]),
    lookout: expandAroundCenter(center, [25.8, 0, 14.7]),
  };

  const baseMaterial = new MeshStandardMaterial({
    color: '#4b6272',
    roughness: 0.9,
  });
  const base = new Mesh(
    new CylinderGeometry(8.5 * ACTION_AREA_SCALE, 10.4 * ACTION_AREA_SCALE, 1.25, 28),
    baseMaterial,
  );
  base.position.set(center.x, -0.45, center.z);
  base.receiveShadow = true;
  scene.add(base);

  const ridgePathMaterials: MeshStandardMaterial[] = [];
  const ridgeTrimMaterials: MeshStandardMaterial[] = [];
  const innerRoutePathMaterials: MeshStandardMaterial[] = [];
  const innerRouteTrimMaterials: MeshStandardMaterial[] = [];
  const pennantMaterials: MeshStandardMaterial[] = [];
  const ridgePennants: Mesh[] = [];
  const ridgeLanterns: Mesh[] = [];
  const windmillPrecinctMaterials: MeshStandardMaterial[] = [];
  const lookoutAccentMaterials: MeshStandardMaterial[] = [];
  const lookoutLanterns: Mesh[] = [];
  const lookoutPennants: Mesh[] = [];
  const ropeAccentMaterials: MeshStandardMaterial[] = [];
  const ropeLanterns: Mesh[] = [];
  const ropeWaterMaterials: MeshStandardMaterial[] = [];
  const birdDaisMaterials: MeshStandardMaterial[] = [];
  const birdDaisLanterns: Mesh[] = [];
  const groundPatchBaseMaterials: MeshStandardMaterial[] = [];
  const groundPatchAccentMaterials: MeshStandardMaterial[] = [];

  for (const rise of [
    { position: [17.2, 0, 16.2] as [number, number, number], scale: [2.4, 0.52, 1.8] as [number, number, number], color: '#597284' },
    { position: [23.8, 0, 15.5] as [number, number, number], scale: [2.3, 0.48, 1.7] as [number, number, number], color: '#556d7d' },
    { position: [24.8, 0, 21.7] as [number, number, number], scale: [2.1, 0.5, 1.9] as [number, number, number], color: '#628096' },
  ]) {
    const position = expandAroundCenter(center, rise.position);
    const ridgeShoulder = createTerrainRise(expandTerrainScale(rise.scale), rise.color, USE_IMPORTED_PLAYABLE_ART);
    ridgeShoulder.position.set(position[0], 0, position[2]);
    scene.add(ridgeShoulder);
  }

  if (!USE_IMPORTED_PLAYABLE_ART) {
    const ridgePath = createWindingPath(
      scene,
      [
        [17.6, 19.2],
        [19.1, 17.5],
        [20.8, 16.2],
        [22.5, 17.4],
        [24.6, 18.8],
      ],
      '#7a8f9d',
      '#d7f1ff',
      2.3,
    );
    ridgePathMaterials.push(...ridgePath.pathMaterials);
    ridgeTrimMaterials.push(...ridgePath.trimMaterials);

    for (const route of [
      {
        points: [
          [24.6, 18.8],
          [23, 18],
          [21.6, 17.1],
          [20.8, 16.2],
        ] as Array<[number, number]>,
        baseColor: '#758694',
        accentColor: '#b0d6ff',
        width: 2.05,
      },
      {
        points: [
          [20.8, 16.2],
          [20, 17.2],
          [19, 18.5],
          [18, 20.2],
        ] as Array<[number, number]>,
        baseColor: '#70808d',
        accentColor: '#cce4ff',
        width: 1.95,
      },
      {
        points: [
          [20.8, 16.2],
          [22.4, 16.4],
          [24.1, 16.8],
          [25.6, 17],
        ] as Array<[number, number]>,
        baseColor: '#738491',
        accentColor: '#d7f1ff',
        width: 1.85,
      },
    ]) {
      const localRoute = createWindingPath(
        scene,
        route.points,
        route.baseColor,
        route.accentColor,
        route.width,
      );
      innerRoutePathMaterials.push(...localRoute.pathMaterials);
      innerRouteTrimMaterials.push(...localRoute.trimMaterials);
    }
  }

  const cloudPuffs: Mesh[] = [];
  for (let index = 0; index < 10; index += 1) {
    const puff = new Mesh(
      new SphereGeometry(0.6 + (index % 3) * 0.16, 12, 12),
      new MeshStandardMaterial({
        color: '#dfe9ff',
        emissive: new Color('#a9d2ff'),
        emissiveIntensity: 0.08,
        transparent: true,
        opacity: 0.78,
      }),
    );
    const angle = (index / 10) * Math.PI * 2;
    const radius = 2.8 + (index % 4) * 0.95;
    puff.position.set(
      center.x + Math.cos(angle) * radius,
      1.6 + (index % 3) * 0.18,
      center.z + Math.sin(angle) * radius,
    );
    cloudPuffs.push(puff);
    scene.add(puff);
  }

  const ridgeCloudBanks: MeshStandardMaterial[] = [];
  for (const cloud of [
    { position: [15.2, 4.6, 22.3], scale: 1.25 },
    { position: [25.6, 4.2, 14.7], scale: 1.05 },
    { position: [22.8, 5.2, 23.8], scale: 1.38 },
  ]) {
    const cluster = createCloudCluster('#dfe9ff', '#b3d5ff', cloud.scale);
    cluster.group.position.set(cloud.position[0], cloud.position[1], cloud.position[2]);
    scene.add(cluster.group);
    ridgeCloudBanks.push(cluster.material);
  }

  if (!USE_IMPORTED_PLAYABLE_ART) {
    const ridgeTrees = [
      { position: [15.8, 0, 13.5], scale: 1.06 },
      { position: [24.8, 0, 13.3], scale: 1.12 },
      { position: [16.4, 0, 22.8], scale: 0.94 },
      { position: [24.9, 0, 22.6], scale: 0.98 },
      { position: [20.1, 0, 24.3], scale: 0.9 },
    ];
    for (const tree of ridgeTrees) {
      const prop = createStylizedTree('#5d4c3c', '#7ea3b7', '#dce9ff', tree.scale);
      prop.position.set(tree.position[0], tree.position[1], tree.position[2]);
      scene.add(prop);
      pushCircleCollider(colliders, tree.position[0], tree.position[2], 0.72 * tree.scale);
    }

    for (const [x, z] of [
      [17.4, 15.1],
      [23.7, 15.7],
      [25.9, 21.2],
    ]) {
      const stones = createRockCluster('#7b8792', '#9cb0b5', 0.88);
      stones.position.set(x, 0, z);
      scene.add(stones);
    }

    for (const patch of [
      { position: [18.3, 0, 18.2], scale: 0.96, rotation: 0.36, baseColor: '#748896', accentColor: '#d7f1ff', kind: 'ridge' as const },
      { position: [21.6, 0, 15.2], scale: 1.02, rotation: -0.28, baseColor: '#6f8390', accentColor: '#b0d6ff', kind: 'ridge' as const },
      { position: [24.7, 0, 20.8], scale: 1.08, rotation: 0.94, baseColor: '#7a8d9a', accentColor: '#fff0c6', kind: 'ridge' as const },
      { position: [26.2, 0, 16.4], scale: 0.88, rotation: -0.6, baseColor: '#718490', accentColor: '#d8ecff', kind: 'ridge' as const },
    ]) {
      const terrainPatch = createTerrainBreakupPatch({
        ...patch,
        blossomColor: '#eef8ff',
        stoneColor: '#6d7982',
      });
      scene.add(terrainPatch.group);
      groundPatchBaseMaterials.push(...terrainPatch.baseMaterials);
      groundPatchAccentMaterials.push(...terrainPatch.accentMaterials);
    }

    for (const post of [
      { position: [18.2, 0, 16.8], rotation: 0.36, accent: '#d8ecff' },
      { position: [22.8, 0, 16.7], rotation: -0.26, accent: '#fff0c6' },
      { position: [19.5, 0, 21.2], rotation: 0.62, accent: '#b0d6ff' },
      { position: [25.1, 0, 19.6], rotation: -0.52, accent: '#d7f1ff' },
    ]) {
      const pennantPost = createPennantPost(post.accent);
      pennantPost.group.position.set(post.position[0], post.position[1], post.position[2]);
      pennantPost.group.rotation.y = post.rotation;
      scene.add(pennantPost.group);
      pennantMaterials.push(...pennantPost.accentMaterials);
      ridgePennants.push(pennantPost.pennant);
      ridgeLanterns.push(pennantPost.lantern);
      pushCircleCollider(colliders, post.position[0], post.position[2], 0.58);
    }
  }

  const windmillAnchor = createTaskAnchor(landmarks.windmill, '#b0d6ff');
  const windmillPlazaMaterial = new MeshStandardMaterial({
    color: '#8194a3',
    roughness: 0.88,
  });
  const windmillRingMaterial = new MeshStandardMaterial({
    color: '#eef7ff',
    emissive: new Color('#b0d6ff'),
    emissiveIntensity: 0.12,
    roughness: 0.28,
    transparent: true,
    opacity: 0.76,
  });
  windmillPrecinctMaterials.push(windmillPlazaMaterial, windmillRingMaterial);
  const windmillPlaza = new Mesh(
    new CylinderGeometry(2.34, 2.76, 0.18, 14),
    windmillPlazaMaterial,
  );
  windmillPlaza.position.y = 0.08;
  windmillAnchor.add(windmillPlaza);
  const windmillRing = new Mesh(
    new TorusGeometry(2.18, 0.06, 8, 28),
    windmillRingMaterial,
  );
  windmillRing.rotation.x = Math.PI / 2;
  windmillRing.position.y = 0.18;
  windmillAnchor.add(windmillRing);
  const windmill = createHeroWindmill('#b0d6ff');
  windmill.structure.position.y = 0.02;
  windmillAnchor.add(windmill.structure);
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const post of [
      { position: [-1.9, 0, 1.3], rotation: 0.36, accent: '#d7f1ff' },
      { position: [1.92, 0, 1.22], rotation: -0.36, accent: '#fff0c6' },
    ]) {
      const pennantPost = createPennantPost(post.accent);
      pennantPost.group.position.set(post.position[0], post.position[1], post.position[2]);
      pennantPost.group.rotation.y = post.rotation;
      windmillAnchor.add(pennantPost.group);
      pennantMaterials.push(...pennantPost.accentMaterials);
      ridgePennants.push(pennantPost.pennant);
      ridgeLanterns.push(pennantPost.lantern);
    }
    const windmillFlowers = createFlowerPatch('#fff6da', '#b0d6ff', 0.78, 8);
    windmillFlowers.position.set(0, 0.02, -1.86);
    windmillAnchor.add(windmillFlowers);
  }
  scene.add(windmillAnchor);
  pushCircleCollider(
    colliders,
    landmarks.windmill[0],
    landmarks.windmill[2],
    1.92 * ACTION_COLLIDER_SCALE,
  );

  const ropeWaterMaterial = new MeshStandardMaterial({
    color: '#6f9fc1',
    emissive: new Color('#cdeefe'),
    emissiveIntensity: 0.08,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.86,
  });
  ropeWaterMaterials.push(ropeWaterMaterial);
  const ropeWater = new Mesh(new CircleGeometry(2.2, 36), ropeWaterMaterial);
  ropeWater.rotation.x = -Math.PI / 2;
  ropeWater.scale.set(1.84, 0.76, 1);
  ropeWater.position.set(landmarks.ropeRoute[0] + 2.24, 0.01, landmarks.ropeRoute[2]);
  scene.add(ropeWater);

  const ropeFoamMaterial = new MeshStandardMaterial({
    color: '#f2fcff',
    emissive: new Color('#dcf7ff'),
    emissiveIntensity: 0.06,
    roughness: 0.22,
    transparent: true,
    opacity: 0.58,
  });
  ropeWaterMaterials.push(ropeFoamMaterial);
  const ropeFoam = new Mesh(new TorusGeometry(1.92, 0.12, 10, 42), ropeFoamMaterial);
  ropeFoam.rotation.x = Math.PI / 2;
  ropeFoam.position.set(landmarks.ropeRoute[0] + 2.24, 0.026, landmarks.ropeRoute[2]);
  scene.add(ropeFoam);

  const ropeAnchor = createTaskAnchor(landmarks.ropeRoute, '#cce4ff');
  const ropePosts: Mesh[] = [];
  for (const x of [0, 4.6]) {
    const post = new Mesh(
      new CylinderGeometry(0.1, 0.12, 1.9, 8),
      new MeshStandardMaterial({
        color: '#8f7d64',
        roughness: 0.84,
      }),
    );
    post.position.set(x, 0.95, 0);
    ropePosts.push(post);
    ropeAnchor.add(post);
  }
  for (const x of [0, 4.6]) {
    const cap = new Mesh(
      new SphereGeometry(0.12, 10, 10),
      new MeshStandardMaterial({
        color: '#fff2d8',
        emissive: new Color('#cce4ff'),
        emissiveIntensity: 0.24,
        roughness: 0.2,
      }),
    );
    cap.position.set(x, 1.92, 0);
    cap.userData.baseY = cap.position.y;
    ropeLanterns.push(cap);
    ropeAccentMaterials.push(cap.material as MeshStandardMaterial);
    ropeAnchor.add(cap);
  }
  for (const [y, z] of [
    [1.82, -0.22],
    [1.74, 0.22],
  ]) {
    const cable = new Mesh(
      new CylinderGeometry(0.018, 0.018, 4.68, 6),
      new MeshStandardMaterial({
        color: '#dce9f6',
        roughness: 0.48,
        metalness: 0.18,
      }),
    );
    cable.position.set(2.3, y, z);
    cable.rotation.z = Math.PI / 2;
    ropeAnchor.add(cable);
  }
  const bridgePlanks: Mesh[] = [];
  for (let index = 0; index < 5; index += 1) {
    const plank = new Mesh(
      new BoxGeometry(0.7, 0.08, 1.1),
      new MeshStandardMaterial({
        color: '#dac8a8',
        roughness: 0.9,
      }),
    );
    plank.position.set(0.5 + index * 0.92, 0.55, 0);
    bridgePlanks.push(plank);
    ropeAnchor.add(plank);
  }
  bridgePlanks.forEach((plank) => {
    plank.visible = world.isTaskComplete('mend_rope_route');
  });
  for (const [x, z, rotation, accent] of [
    [0.48, -0.92, -0.26, '#d7f1ff'],
    [4.08, 0.94, 0.24, '#fff0c6'],
  ] as const) {
    const pennant = new Mesh(
      new PlaneGeometry(0.34, 0.62),
      new MeshStandardMaterial({
        color: accent,
        emissive: new Color(accent),
        emissiveIntensity: 0.16,
        roughness: 0.26,
        side: DoubleSide,
      }),
    );
    pennant.position.set(x, 1.24, z);
    pennant.rotation.y = Math.PI / 2;
    pennant.rotation.z = rotation;
    ropeAccentMaterials.push(pennant.material as MeshStandardMaterial);
    ridgePennants.push(pennant);
    ropeAnchor.add(pennant);
  }
  if (!USE_IMPORTED_PLAYABLE_ART) {
    const ropeFlowers = createFlowerPatch('#fff7df', '#cce4ff', 0.62, 6);
    ropeFlowers.position.set(2.2, 0.02, 1.04);
    ropeAnchor.add(ropeFlowers);
  }
  scene.add(ropeAnchor);
  pushBoxCollider(
    colliders,
    landmarks.ropeRoute[0] + 2.3,
    landmarks.ropeRoute[2],
    2.92 * ACTION_COLLIDER_SCALE,
    0.86 * ACTION_COLLIDER_SCALE,
  );

  const ropeBridge = createImportedReviewFigure({
    ...getLiveImportedAssetModelSpec('review-scenery-small-bridge-user', {
      targetHeight: 1.16,
      rootScale: [1.34, 1, 0.96],
    }),
    bobAmplitude: 0,
    bobSpeed: 0,
    yaw: 0,
  });
  applyShadowPolicy(ropeBridge.group);
  scene.add(ropeBridge.group);
  const brokenBridgePosition = new Vector3(
    landmarks.ropeRoute[0] + 2.24,
    -0.16,
    landmarks.ropeRoute[2] + 0.12,
  );
  const restoredBridgePosition = new Vector3(
    landmarks.ropeRoute[0] + 2.24,
    0.02,
    landmarks.ropeRoute[2],
  );
  const ropeBridgeState = {
    restore: world.isTaskComplete('mend_rope_route') ? 1 : 0,
  };
  ropeBridge.group.position.copy(
    ropeBridgeState.restore > 0.5 ? restoredBridgePosition : brokenBridgePosition,
  );
  ropeBridge.group.rotation.set(
    ropeBridgeState.restore > 0.5 ? 0 : -0.08,
    0,
    ropeBridgeState.restore > 0.5 ? 0 : 0.24,
  );

  const birdsAnchor = createTaskAnchor(landmarks.birds, '#d7f1ff');
  const birdDais = createBirdLaunchDais('#d7f1ff');
  birdDais.group.position.y = 0.02;
  birdsAnchor.add(birdDais.group);
  birdDaisMaterials.push(...birdDais.glowMaterials);
  birdDaisLanterns.push(...birdDais.lanterns);
  scene.add(birdsAnchor);

  const lookout = createSkyLookout('#d7f1ff');
  lookout.group.position.set(landmarks.lookout[0], landmarks.lookout[1], landmarks.lookout[2]);
  lookoutAccentMaterials.push(...lookout.accentMaterials);
  lookoutLanterns.push(...lookout.lanterns);
  lookoutPennants.push(...lookout.pennants);
  scene.add(lookout.group);
  pushBoxCollider(
    colliders,
    landmarks.lookout[0],
    landmarks.lookout[2],
    1.36 * ACTION_COLLIDER_SCALE,
    1.04 * ACTION_COLLIDER_SCALE,
  );

  const birds = USE_IMPORTED_PLAYABLE_ART ? null : new Group();
  if (birds) {
    for (let index = 0; index < 8; index += 1) {
      const bird = createCritter('#d7f1ff', '#b0d6ff', 0.28);
      birds.add(bird);
    }
    birds.visible = false;
    scene.add(birds);
  } else {
    for (const config of [
      { assetId: 'review-animal-hummingbird', radius: 2.9, phase: 0, height: 3.9, speed: 0.92 },
      { assetId: 'review-animal-hummingbird-rose', radius: 3.2, phase: 1.2, height: 4.15, speed: 1.06 },
      { assetId: 'review-animal-hummingbird-gold', radius: 3.45, phase: 2.4, height: 4.0, speed: 0.98 },
      { assetId: 'review-animal-hummingbird', radius: 3.9, phase: 3.1, height: 4.45, speed: 1.12 },
    ] as const) {
      const imported = createImportedReviewFigure({
        ...getImportedAssetModelSpec(config.assetId),
        bobAmplitude: 0,
        bobSpeed: 0,
      });
      imported.group.visible = false;
      scene.add(imported.group);
      importedBirdDisplays.push({
        imported,
        radius: config.radius,
        phase: config.phase,
        height: config.height,
        speed: config.speed,
      });
    }
  }

  interactables.push(
    createTaskInteractable('restart_windmill', windmillAnchor, '#b0d6ff', regionGuide, {
      toast: 'The ridge windmill caught the breeze and started turning.',
      focusTarget: [landmarks.windmill[0], 5.2, landmarks.windmill[2] + 0.7],
      focusStrength: 0.92,
    }),
    createTaskInteractable('mend_rope_route', ropeAnchor, '#cce4ff', regionGuide, {
      toast: 'The rope route stretched tight across the ridge again.',
      focusTarget: [landmarks.ropeRoute[0] + 2.2, 1.2, landmarks.ropeRoute[2]],
      focusStrength: 0.84,
    }),
    createTaskInteractable('guide_birds_skyward', birdsAnchor, '#d7f1ff', regionGuide, {
      toast: 'The flock lifted together and the ridge filled with motion.',
      focusTarget: [landmarks.birds[0], 1.8, landmarks.birds[2]],
      focusStrength: 0.86,
    }),
  );

  tickers.push((_delta, elapsed) => {
    if (world.isTaskComplete('restart_windmill')) {
      windmill.rotor.rotation.z += 0.075;
    } else {
      windmill.rotor.rotation.z = Math.sin(elapsed * 1.2) * 0.05;
    }

    windmill.tailFin.rotation.y = Math.sin(elapsed * 0.55) * 0.08;
    windmill.lanterns.forEach((lantern, index) => {
      lantern.position.y =
        lantern.userData.baseY + Math.sin(elapsed * 2.2 + index) * 0.06;
    });
    windmill.glimmers.forEach((glimmer, index) => {
      glimmer.position.y =
        glimmer.userData.baseY + Math.sin(elapsed * 1.8 + index * 0.6) * 0.08;
    });
    ridgePennants.forEach((pennant, index) => {
      pennant.rotation.z = Math.sin(elapsed * 1.3 + index * 0.9) * 0.16;
    });
    ridgeLanterns.forEach((lantern, index) => {
      lantern.position.y = 1.64 + Math.sin(elapsed * 1.9 + index * 0.7) * 0.05;
    });
    ropeBridgeState.restore +=
      ((world.isTaskComplete('mend_rope_route') ? 1 : 0) - ropeBridgeState.restore) * 0.08;
    ropeBridge.group.position.lerpVectors(
      brokenBridgePosition,
      restoredBridgePosition,
      ropeBridgeState.restore,
    );
    ropeBridge.group.rotation.x = -0.08 * (1 - ropeBridgeState.restore);
    ropeBridge.group.rotation.z = 0.24 * (1 - ropeBridgeState.restore);
    ropeLanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.8 + index) * 0.05;
    });
    lookoutPennants.forEach((pennant, index) => {
      pennant.rotation.z = Math.sin(elapsed * 1.4 + index * 0.8) * 0.12;
    });
    lookoutLanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.7 + index * 0.7) * 0.04;
    });
    birdDaisLanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.6 + index * 0.6) * 0.05;
    });

    if (birds?.visible) {
      birds.children.forEach((child, index) => {
        const bird = child as Group;
        const angle = elapsed * 0.9 + index * 0.75;
        const radius = 3.2 + (index % 3) * 0.35;
        bird.position.set(
          landmarks.birds[0] + Math.cos(angle) * radius,
          3.8 + Math.sin(elapsed * 2 + index) * 0.45,
          landmarks.birds[2] + Math.sin(angle) * radius,
        );
      });
    }
    importedBirdDisplays.forEach((entry, index) => {
      entry.imported.update(elapsed);
      if (!entry.imported.group.visible) {
        return;
      }
      const angle = elapsed * entry.speed + entry.phase + index * 0.22;
      entry.imported.group.position.set(
        landmarks.birds[0] + Math.cos(angle) * entry.radius,
        entry.height + Math.sin(elapsed * (1.6 + index * 0.14) + entry.phase) * 0.22,
        landmarks.birds[2] + Math.sin(angle * 1.04) * (entry.radius * 0.72),
      );
    });
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      baseMaterial.color.copy(
        new Color('#4b6272').lerp(new Color('#84b0d8'), ratio),
      );
      ridgePathMaterials.forEach((material) => {
        material.color.copy(
          new Color('#7a8f9d').lerp(new Color('#a9c4d9'), ratio * 0.72),
        );
      });
      innerRoutePathMaterials.forEach((material) => {
        material.color.copy(
          new Color('#748692').lerp(new Color('#adc8de'), ratio * 0.7),
        );
      });
      ridgeTrimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.48 + (index % 2) * 0.03;
        material.opacity = 0.66 + ratio * 0.18;
      });
      innerRouteTrimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.54 + (index % 2) * 0.03;
        material.opacity = 0.64 + ratio * 0.18;
      });
      pennantMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.16 + ratio * 0.56 + (index % 2) * 0.04;
      });
      windmillPrecinctMaterials.forEach((material, index) => {
        material.color.copy(
          new Color(index === 0 ? '#8194a3' : '#eef7ff').lerp(
            new Color(index === 0 ? '#aac4d8' : '#fff8db'),
            ratio * 0.42,
          ),
        );
        material.emissiveIntensity = 0.08 + ratio * 0.44 + (index % 2) * 0.03;
      });
      ropeAccentMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.12 + ratio * 0.58 + (index % 2) * 0.04;
      });
      ropeWaterMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.06 + ratio * 0.34 + index * 0.03;
        material.opacity = index === 0 ? 0.82 + ratio * 0.08 : 0.52 + ratio * 0.1;
      });
      lookoutAccentMaterials.forEach((material, index) => {
        material.color.lerp(new Color('#ffffff'), ratio * 0.08);
        material.emissiveIntensity = 0.14 + ratio * 0.62 + (index % 3) * 0.03;
      });
      birdDaisMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.12 + ratio * 0.68 + (index % 3) * 0.03;
      });
      groundPatchBaseMaterials.forEach((material) => {
        material.color.lerp(new Color('#94b6cf'), ratio * 0.2);
      });
      groundPatchAccentMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.1 + ratio * 0.46 + (index % 3) * 0.03;
      });
      cloudPuffs.forEach((puff) => {
        const material = puff.material as MeshStandardMaterial;
        material.emissiveIntensity = 0.08 + ratio * 0.45;
      });
      ridgeCloudBanks.forEach((material) => {
        material.opacity = 0.82 - ratio * 0.35;
        material.emissiveIntensity = 0.06 + ratio * 0.32;
      });
      bridgePlanks.forEach((plank) => {
        plank.visible = world.isTaskComplete('mend_rope_route');
      });
      windmill.roofMaterial.emissiveIntensity = 0.06 + ratio * 0.18;
      windmill.windowMaterial.emissiveIntensity = 0.2 + ratio * 0.85;
      windmill.stoneMaterial.color.copy(
        new Color('#d1cbc4').lerp(new Color('#ece5db'), ratio * 0.45),
      );
      windmill.trimMaterial.color.copy(
        new Color('#695544').lerp(new Color('#8a6d54'), ratio * 0.42),
      );
      windmill.sailMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.5 + (index % 2) * 0.03;
        material.opacity = 0.74 + ratio * 0.18;
      });
      windmill.glowMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.18 + ratio * 0.9 + (index % 3) * 0.04;
      });
      if (birds) {
        birds.visible = world.isTaskComplete('guide_birds_skyward');
      }
      importedBirdDisplays.forEach((entry) => {
        entry.imported.group.visible = world.isTaskComplete('guide_birds_skyward');
      });
    },
  };
}

function createValleyBackdrop(
  scene: Scene,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
): { cloudMaterials: MeshStandardMaterial[]; driftingClouds: Cloud[] } {
  const skyClouds = new Group();
  const cloudMaterials: MeshStandardMaterial[] = [];
  const basePositions: Vector3[] = [];
  const driftingClouds: Cloud[] = [];
  const cloudField = new Clouds({
    texture: createCloudSpriteTexture(),
    limit: 96,
    range: 96,
  });

  for (const cloud of [
    { position: [-28, 9.2, -24], scale: 2.8 },
    { position: [-8, 10.5, -31], scale: 2.3 },
    { position: [17, 8.8, -27], scale: 2.5 },
    { position: [32, 9.8, -4], scale: 2.2 },
    { position: [27, 9.1, 24], scale: 2.6 },
    { position: [-21, 8.5, 28], scale: 2.4 },
  ]) {
    const cluster = createCloudCluster('#4d5b68', '#7f97b4', cloud.scale);
    cluster.group.position.set(cloud.position[0], cloud.position[1], cloud.position[2]);
    skyClouds.add(cluster.group);
    cloudMaterials.push(cluster.material);
    basePositions.push(cluster.group.position.clone());
  }

  for (const cloud of [
    { position: [-30, 12.5, -22], scale: 1.1, opacity: 0.62, speed: 0.21 },
    { position: [-9, 14.2, -29], scale: 0.96, opacity: 0.58, speed: 0.18 },
    { position: [14, 12.9, -26], scale: 1.02, opacity: 0.64, speed: 0.2 },
    { position: [31, 13.4, -2], scale: 0.92, opacity: 0.56, speed: 0.17 },
  ]) {
    const layer = new Cloud({
      bounds: new Vector3(4.8 * cloud.scale, 1.4 * cloud.scale, 1.4 * cloud.scale),
      segments: 18,
      volume: 5.6 * cloud.scale,
      smallestVolume: 0.24,
      opacity: cloud.opacity,
      speed: cloud.speed,
      growth: 2,
      fade: 18,
      color: new Color('#d7e0ee'),
    });
    layer.position.set(cloud.position[0], cloud.position[1], cloud.position[2]);
    cloudField.add(layer);
    driftingClouds.push(layer);
  }

  scene.add(skyClouds, cloudField);

  tickers.push((delta, elapsed, camera) => {
    skyClouds.children.forEach((child, index) => {
      const base = basePositions[index];
      child.position.set(
        base.x + Math.sin(elapsed * 0.08 + index) * 0.85,
        base.y + Math.sin(elapsed * 0.17 + index) * 0.24,
        base.z + Math.cos(elapsed * 0.06 + index) * 0.6,
      );
      child.rotation.y = Math.sin(elapsed * 0.05 + index) * 0.08;
    });
    cloudField.update(camera, elapsed, delta);
  });

  return { cloudMaterials, driftingClouds };
}

function createHeroWindmill(accentColor: string): {
  structure: Group;
  rotor: Group;
  tailFin: Group;
  lanterns: Mesh[];
  glimmers: Mesh[];
  sailMaterials: MeshStandardMaterial[];
  glowMaterials: MeshStandardMaterial[];
  roofMaterial: MeshStandardMaterial;
  stoneMaterial: MeshStandardMaterial;
  trimMaterial: MeshStandardMaterial;
  windowMaterial: MeshStandardMaterial;
} {
  const structure = new Group();
  const rotor = new Group();
  const glimmers: Mesh[] = [];
  const lanterns: Mesh[] = [];
  const sailMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#d1cbc4',
    roughness: 0.78,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#695544',
    roughness: 0.82,
  });
  const woodMaterial = new MeshStandardMaterial({
    color: '#8e735d',
    roughness: 0.86,
  });
  const roofMaterial = new MeshStandardMaterial({
    color: '#5f798f',
    emissive: new Color('#7aa8d0'),
    emissiveIntensity: 0.06,
    roughness: 0.5,
    metalness: 0.06,
  });
  const metalMaterial = new MeshStandardMaterial({
    color: '#d4b784',
    emissive: new Color('#9fc9f2'),
    emissiveIntensity: 0.12,
    roughness: 0.32,
    metalness: 0.38,
  });
  const windowMaterial = new MeshStandardMaterial({
    color: '#e8f5ff',
    emissive: new Color('#d8f1ff'),
    emissiveIntensity: 0.2,
    roughness: 0.16,
  });
  const accentMaterial = new MeshStandardMaterial({
    color: accentColor,
    emissive: new Color(accentColor),
    emissiveIntensity: 0.28,
    roughness: 0.26,
  });

  const plinth = new Mesh(
    new CylinderGeometry(1.7, 2.18, 0.55, 8),
    stoneMaterial,
  );
  plinth.position.y = 0.28;
  structure.add(plinth);

  const lowerTower = new Mesh(
    new CylinderGeometry(0.98, 1.2, 2.4, 8),
    stoneMaterial,
  );
  lowerTower.position.y = 1.72;
  structure.add(lowerTower);

  const upperTower = new Mesh(
    new CylinderGeometry(0.72, 0.94, 2.05, 8),
    stoneMaterial,
  );
  upperTower.position.y = 3.92;
  structure.add(upperTower);

  const cornice = new Mesh(
    new TorusGeometry(0.92, 0.08, 8, 24),
    trimMaterial,
  );
  cornice.rotation.x = Math.PI / 2;
  cornice.position.y = 4.98;
  structure.add(cornice);

  const balconyDeck = new Mesh(
    new CylinderGeometry(1.34, 1.44, 0.1, 8),
    woodMaterial,
  );
  balconyDeck.position.y = 4.92;
  structure.add(balconyDeck);

  const balconyRail = new Mesh(
    new TorusGeometry(1.48, 0.05, 8, 32),
    trimMaterial,
  );
  balconyRail.rotation.x = Math.PI / 2;
  balconyRail.position.y = 5.34;
  structure.add(balconyRail);

  for (let index = 0; index < 8; index += 1) {
    const post = new Mesh(
      new CylinderGeometry(0.04, 0.05, 0.52, 6),
      trimMaterial,
    );
    const angle = (index / 8) * Math.PI * 2;
    post.position.set(Math.cos(angle) * 1.46, 5.16, Math.sin(angle) * 1.46);
    structure.add(post);
  }

  for (const [x, z, rotation] of [
    [-0.52, 0.96, -0.45],
    [0.58, 0.92, 0.42],
    [-0.84, -0.2, 0.32],
    [0.88, -0.34, -0.35],
  ]) {
    const brace = new Mesh(
      new CylinderGeometry(0.05, 0.06, 1.28, 6),
      trimMaterial,
    );
    brace.position.set(x, 4.38, z);
    brace.rotation.z = rotation;
    structure.add(brace);
  }

  const door = new Mesh(
    new BoxGeometry(0.56, 1.05, 0.08),
    trimMaterial,
  );
  door.position.set(0, 0.82, 1.12);
  structure.add(door);

  const doorArch = new Mesh(
    new TorusGeometry(0.3, 0.05, 8, 18, Math.PI),
    trimMaterial,
  );
  doorArch.position.set(0, 1.33, 1.13);
  doorArch.rotation.z = Math.PI;
  structure.add(doorArch);

  for (const [x, y, z] of [
    [0.44, 2.36, 0.78],
    [-0.56, 3.08, -0.24],
    [0.18, 3.72, -0.72],
  ]) {
    const window = new Mesh(
      new BoxGeometry(0.24, 0.42, 0.05),
      windowMaterial,
    );
    window.position.set(x, y, z);
    window.lookAt(0, y, 0);
    structure.add(window);
  }

  const roof = new Mesh(
    new ConeGeometry(1.18, 1.95, 8),
    roofMaterial,
  );
  roof.position.y = 6.16;
  structure.add(roof);

  const roofCap = new Mesh(
    new CylinderGeometry(0.12, 0.16, 0.36, 8),
    metalMaterial,
  );
  roofCap.position.y = 7.16;
  structure.add(roofCap);

  const vane = new Mesh(
    new BoxGeometry(0.08, 0.7, 0.08),
    metalMaterial,
  );
  vane.position.y = 7.52;
  structure.add(vane);

  const nacelle = new Mesh(
    new BoxGeometry(0.78, 0.68, 1.35),
    trimMaterial,
  );
  nacelle.position.set(0, 5.6, 0.86);
  structure.add(nacelle);

  const nacelleCap = new Mesh(
    new CylinderGeometry(0.42, 0.56, 0.2, 8),
    roofMaterial,
  );
  nacelleCap.rotation.x = Math.PI / 2;
  nacelleCap.position.set(0, 5.93, 0.88);
  structure.add(nacelleCap);

  const hubGlow = new Mesh(
    new SphereGeometry(0.18, 14, 14),
    accentMaterial,
  );
  hubGlow.position.set(0, 5.6, 1.7);
  structure.add(hubGlow);
  glowMaterials.push(accentMaterial);

  rotor.position.set(0, 5.6, 1.7);

  const hub = new Mesh(
    new CylinderGeometry(0.2, 0.28, 0.34, 10),
    metalMaterial,
  );
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const spindle = new Mesh(
    new CylinderGeometry(0.05, 0.06, 0.72, 8),
    metalMaterial,
  );
  spindle.rotation.x = Math.PI / 2;
  spindle.position.z = -0.18;
  rotor.add(spindle);

  for (let index = 0; index < 4; index += 1) {
    const arm = new Group();
    arm.rotation.z = (index / 4) * Math.PI * 2;

    const spar = new Mesh(
      new BoxGeometry(0.12, 2.4, 0.12),
      woodMaterial,
    );
    spar.position.y = 1.12;
    arm.add(spar);

    for (const y of [0.52, 1.08, 1.64, 2.12]) {
      const rung = new Mesh(
        new BoxGeometry(0.72, 0.06, 0.06),
        trimMaterial,
      );
      rung.position.set(0, y, 0.02);
      arm.add(rung);
    }

    const sailMaterial = new MeshStandardMaterial({
      color: '#f2f4ef',
      emissive: new Color('#c7e2f9'),
      emissiveIntensity: 0.08,
      roughness: 0.48,
      transparent: true,
      opacity: 0.74,
      side: DoubleSide,
    });
    sailMaterials.push(sailMaterial);

    const sail = new Mesh(
      new PlaneGeometry(0.58, 1.58),
      sailMaterial,
    );
    sail.position.set(0.16, 1.16, 0.1);
    arm.add(sail);

    const tasselMaterial = new MeshStandardMaterial({
      color: accentColor,
      emissive: new Color(accentColor),
      emissiveIntensity: 0.22,
      roughness: 0.34,
    });
    const tassel = new Mesh(
      new BoxGeometry(0.08, 0.34, 0.04),
      tasselMaterial,
    );
    tassel.position.set(0, 2.36, 0.1);
    arm.add(tassel);
    glowMaterials.push(tasselMaterial);

    rotor.add(arm);
  }

  structure.add(rotor);

  const tailBeam = new Mesh(
    new BoxGeometry(0.08, 0.08, 1.7),
    trimMaterial,
  );
  tailBeam.position.set(0, 5.62, -0.38);
  structure.add(tailBeam);

  const tailFin = new Group();
  const tailFrame = new Mesh(
    new BoxGeometry(0.7, 0.08, 0.08),
    trimMaterial,
  );
  const tailFrameVertical = new Mesh(
    new BoxGeometry(0.08, 0.92, 0.08),
    trimMaterial,
  );
  const tailSail = new Mesh(
    new PlaneGeometry(0.58, 0.72),
    new MeshStandardMaterial({
      color: '#dce8f4',
      emissive: new Color('#9bc8ef'),
      emissiveIntensity: 0.14,
      roughness: 0.42,
      transparent: true,
      opacity: 0.76,
      side: DoubleSide,
    }),
  );
  tailFrame.position.set(0, 0.12, 0);
  tailFrameVertical.position.set(0, 0, 0);
  tailSail.position.set(0, 0.08, 0.02);
  tailFin.add(tailFrame, tailFrameVertical, tailSail);
  tailFin.position.set(0, 5.72, -1.42);
  structure.add(tailFin);
  glowMaterials.push(tailSail.material as MeshStandardMaterial);

  for (const [x, z] of [
    [-0.96, 1.02],
    [0.96, 1.02],
  ]) {
    const lanternCord = new Mesh(
      new CylinderGeometry(0.015, 0.015, 0.42, 6),
      trimMaterial,
    );
    lanternCord.position.set(x, 5.16, z);
    structure.add(lanternCord);

    const lantern = new Mesh(
      new SphereGeometry(0.12, 10, 10),
      new MeshStandardMaterial({
        color: '#ffe9b0',
        emissive: new Color('#ffd279'),
        emissiveIntensity: 0.42,
        roughness: 0.24,
      }),
    );
    lantern.position.set(x, 4.87, z);
    lantern.userData.baseY = lantern.position.y;
    lanterns.push(lantern);
    structure.add(lantern);
    glowMaterials.push(lantern.material as MeshStandardMaterial);
  }

  for (const [x, y, z, size] of [
    [-0.46, 6.18, 0.78, 0.08],
    [0.3, 6.36, 1.02, 0.06],
    [0.12, 5.24, 1.44, 0.05],
    [-0.18, 5.92, 1.32, 0.07],
  ]) {
    const glimmer = new Mesh(
      new SphereGeometry(size, 10, 10),
      new MeshStandardMaterial({
        color: accentColor,
        emissive: new Color(accentColor),
        emissiveIntensity: 0.34,
        roughness: 0.22,
      }),
    );
    glimmer.position.set(x, y, z);
    glimmer.userData.baseY = y;
    glimmers.push(glimmer);
    structure.add(glimmer);
    glowMaterials.push(glimmer.material as MeshStandardMaterial);
  }

  for (const [x, z, rotation] of [
    [-1.12, 1.22, 0.42],
    [1.16, 1.18, -0.38],
    [-0.86, -0.98, -0.28],
    [0.92, -1.02, 0.35],
  ]) {
    const grass = createReedPatch('#9dc48d', '#f3ebbf', 0.7);
    grass.position.set(x, 0, z);
    grass.rotation.y = rotation;
    structure.add(grass);
  }

  return {
    structure,
    rotor,
    tailFin,
    lanterns,
    glimmers,
    sailMaterials,
    glowMaterials,
    roofMaterial,
    stoneMaterial,
    trimMaterial,
    windowMaterial,
  };
}

function createSunkenConservatory(accentColor: string): {
  group: Group;
  trimMaterials: MeshStandardMaterial[];
  glassMaterials: MeshStandardMaterial[];
  lanterns: Mesh[];
} {
  const group = new Group();
  const trimMaterials: MeshStandardMaterial[] = [];
  const glassMaterials: MeshStandardMaterial[] = [];
  const lanterns: Mesh[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#8b7a69',
    roughness: 0.88,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#d2c4a3',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.06,
    roughness: 0.3,
  });
  const glassMaterial = new MeshStandardMaterial({
    color: '#d9fff6',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.16,
    roughness: 0.14,
    transparent: true,
    opacity: 0.24,
  });
  trimMaterials.push(trimMaterial);
  glassMaterials.push(glassMaterial);

  const base = new Mesh(new BoxGeometry(4.2, 0.28, 3.1), stoneMaterial);
  base.position.y = 0.14;
  group.add(base);

  for (const [x, z] of [
    [-1.46, -1.02],
    [1.46, -1.02],
    [-1.46, 1.02],
    [1.46, 1.02],
  ]) {
    const post = new Mesh(
      new CylinderGeometry(0.12, 0.14, 2.5, 8),
      stoneMaterial,
    );
    post.position.set(x, 1.25, z);
    group.add(post);
  }

  for (const offset of [-0.88, 0, 0.88]) {
    const rib = new Mesh(
      new TorusGeometry(1.08, 0.06, 8, 28, Math.PI),
      trimMaterial.clone(),
    );
    trimMaterials.push(rib.material as MeshStandardMaterial);
    rib.position.set(offset, 2.3, 0);
    rib.rotation.z = Math.PI;
    rib.rotation.y = Math.PI / 2;
    group.add(rib);
  }

  const roofSpine = new Mesh(
    new BoxGeometry(3.4, 0.08, 0.1),
    trimMaterial.clone(),
  );
  trimMaterials.push(roofSpine.material as MeshStandardMaterial);
  roofSpine.position.set(0, 3.22, 0);
  group.add(roofSpine);

  for (const [x, z, rotation] of [
    [-1.04, -1.24, 0.18],
    [1.04, -1.24, -0.18],
    [-1.04, 1.24, -0.18],
    [1.04, 1.24, 0.18],
  ]) {
    const panel = new Mesh(
      new PlaneGeometry(1.8, 1.32),
      glassMaterial.clone(),
    );
    glassMaterials.push(panel.material as MeshStandardMaterial);
    panel.position.set(x, 1.42, z);
    panel.rotation.y = rotation;
    group.add(panel);
  }

  for (const x of [-0.72, 0.72]) {
    const lantern = new Mesh(
      new SphereGeometry(0.12, 10, 10),
      new MeshStandardMaterial({
        color: '#fff4c7',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.24,
        roughness: 0.2,
      }),
    );
    lantern.position.set(x, 1.96, 0);
    lantern.userData.baseY = lantern.position.y;
    lanterns.push(lantern);
    trimMaterials.push(lantern.material as MeshStandardMaterial);
    group.add(lantern);
  }

  for (const [x, z] of [
    [-1.68, 1.3],
    [1.62, 1.24],
  ]) {
    const planter = createFlowerPatch('#fff2df', accentColor, 0.64, 6);
    planter.position.set(x, 0, z);
    group.add(planter);
  }

  applyShadowPolicy(group);
  return {
    group,
    trimMaterials,
    glassMaterials,
    lanterns,
  };
}

function createLotusDais(accentColor: string): {
  group: Group;
  petalMaterials: MeshStandardMaterial[];
  waterMaterials: MeshStandardMaterial[];
  petals: Mesh[];
} {
  const group = new Group();
  const petalMaterials: MeshStandardMaterial[] = [];
  const waterMaterials: MeshStandardMaterial[] = [];
  const petals: Mesh[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#7b6550',
    roughness: 0.94,
  });
  const petalMaterial = new MeshStandardMaterial({
    color: '#ffe5ef',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.1,
    roughness: 0.34,
  });
  const waterMaterial = new MeshStandardMaterial({
    color: '#8ddfdb',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.18,
    roughness: 0.2,
    transparent: true,
    opacity: 0.34,
  });
  petalMaterials.push(petalMaterial);
  waterMaterials.push(waterMaterial);

  const dais = new Mesh(new CylinderGeometry(1.26, 1.42, 0.26, 18), stoneMaterial);
  dais.position.y = 0.14;
  group.add(dais);

  const basin = new Mesh(new SphereGeometry(0.92, 14, 14), waterMaterial);
  basin.scale.set(1, 0.2, 1);
  basin.position.y = 0.24;
  group.add(basin);

  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const petal = new Mesh(
      new SphereGeometry(0.28, 12, 12),
      petalMaterial.clone(),
    );
    petalMaterials.push(petal.material as MeshStandardMaterial);
    petal.scale.set(1.8, 0.32, 0.84);
    petal.position.set(Math.cos(angle) * 0.42, 0.34, Math.sin(angle) * 0.42);
    petal.rotation.y = angle;
    petals.push(petal);
    group.add(petal);
  }

  const core = new Mesh(
    new SphereGeometry(0.16, 10, 10),
    new MeshStandardMaterial({
      color: '#fff8db',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.26,
      roughness: 0.18,
    }),
  );
  core.position.y = 0.48;
  petalMaterials.push(core.material as MeshStandardMaterial);
  group.add(core);

  applyShadowPolicy(group);
  return {
    group,
    petalMaterials,
    waterMaterials,
    petals,
  };
}

function createLanternFungusShrine(accentColor: string): {
  group: Group;
  glowMaterials: MeshStandardMaterial[];
  lanterns: Mesh[];
} {
  const group = new Group();
  const glowMaterials: MeshStandardMaterial[] = [];
  const lanterns: Mesh[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#50635d',
    roughness: 0.92,
  });
  const glowMaterial = new MeshStandardMaterial({
    color: '#bfffe3',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.18,
    roughness: 0.24,
  });
  glowMaterials.push(glowMaterial);

  const dais = new Mesh(new CylinderGeometry(1.18, 1.34, 0.24, 16), stoneMaterial);
  dais.position.y = 0.12;
  group.add(dais);

  for (const [x, z, scale] of [
    [-0.52, -0.28, 0.78],
    [0.56, -0.18, 0.72],
    [-0.18, 0.56, 0.84],
  ]) {
    const cluster = createLanternMushroom('#c8ffe5', accentColor, scale);
    cluster.position.set(x, 0.12, z);
    group.add(cluster);
  }

  for (const [x, z] of [
    [-0.58, 0.12],
    [0.62, 0.2],
    [0, -0.62],
  ]) {
    const lantern = new Mesh(new SphereGeometry(0.12, 10, 10), glowMaterial.clone());
    glowMaterials.push(lantern.material as MeshStandardMaterial);
    lantern.position.set(x, 1.24, z);
    lantern.userData.baseY = lantern.position.y;
    lanterns.push(lantern);
    group.add(lantern);
  }

  applyShadowPolicy(group);
  return {
    group,
    glowMaterials,
    lanterns,
  };
}

function createSpiritLanternCage(accentColor: string): {
  group: Group;
  bars: Mesh[];
  core: Mesh;
  glowMaterials: MeshStandardMaterial[];
} {
  const group = new Group();
  const glowMaterials: MeshStandardMaterial[] = [];
  const bars: Mesh[] = [];

  const frameMaterial = new MeshStandardMaterial({
    color: '#65726a',
    roughness: 0.84,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#d7f6e3',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.14,
    roughness: 0.28,
  });
  glowMaterials.push(trimMaterial);

  const base = new Mesh(new CylinderGeometry(0.94, 1.06, 0.2, 10), frameMaterial);
  base.position.y = 0.1;
  group.add(base);

  for (const angle of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
    const rib = new Mesh(
      new CylinderGeometry(0.05, 0.07, 1.76, 6),
      trimMaterial.clone(),
    );
    glowMaterials.push(rib.material as MeshStandardMaterial);
    rib.position.set(Math.cos(angle) * 0.62, 0.96, Math.sin(angle) * 0.62);
    rib.rotation.z = angle === 0 || angle === Math.PI ? Math.PI / 2 : 0;
    bars.push(rib);
    group.add(rib);
  }

  const upperRing = new Mesh(
    new TorusGeometry(0.78, 0.05, 8, 20),
    trimMaterial.clone(),
  );
  glowMaterials.push(upperRing.material as MeshStandardMaterial);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 1.86;
  group.add(upperRing);

  const core = new Mesh(
    new SphereGeometry(0.24, 14, 14),
    new MeshStandardMaterial({
      color: '#b7fff0',
      emissive: new Color('#6ff1d3'),
      emissiveIntensity: 0.2,
      roughness: 0.18,
    }),
  );
  core.position.set(0, 1.06, 0);
  core.userData.baseY = core.position.y;
  glowMaterials.push(core.material as MeshStandardMaterial);
  group.add(core);

  applyShadowPolicy(group);
  return {
    group,
    bars,
    core,
    glowMaterials,
  };
}

function createWhisperSanctum(accentColor: string): {
  group: Group;
  glowMaterials: MeshStandardMaterial[];
} {
  const group = new Group();
  const glowMaterials: MeshStandardMaterial[] = [];

  const ringMaterial = new MeshStandardMaterial({
    color: '#587161',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.1,
    roughness: 0.3,
  });
  glowMaterials.push(ringMaterial);

  const ring = new Mesh(
    new TorusGeometry(1.56, 0.14, 10, 36),
    ringMaterial,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  group.add(ring);

  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const lantern = new Mesh(
      new SphereGeometry(0.1, 10, 10),
      ringMaterial.clone(),
    );
    glowMaterials.push(lantern.material as MeshStandardMaterial);
    lantern.position.set(Math.cos(angle) * 1.46, 0.24, Math.sin(angle) * 1.46);
    group.add(lantern);
  }

  applyShadowPolicy(group);
  return {
    group,
    glowMaterials,
  };
}

function createHeroIrrigationGate(accentColor: string): {
  structure: Group;
  seal: Mesh;
  ring: Mesh;
  crystals: Mesh[];
  stoneMaterials: MeshStandardMaterial[];
  leafMaterials: MeshStandardMaterial[];
  waterMaterials: MeshStandardMaterial[];
  crystalMaterials: MeshStandardMaterial[];
  sealMaterial: MeshStandardMaterial;
} {
  const structure = new Group();
  const crystals: Mesh[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#8e8377',
    roughness: 0.88,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#6f6359',
    roughness: 0.74,
  });
  const leafMaterial = new MeshStandardMaterial({
    color: '#76936e',
    emissive: new Color('#83c5a5'),
    emissiveIntensity: 0.06,
    roughness: 0.66,
  });
  const waterMaterial = new MeshStandardMaterial({
    color: '#78c3c0',
    emissive: new Color('#8be4e0'),
    emissiveIntensity: 0.08,
    roughness: 0.18,
    transparent: true,
    opacity: 0.34,
  });
  const sealMaterial = new MeshStandardMaterial({
    color: '#5e9ba0',
    emissive: new Color('#60c2c9'),
    emissiveIntensity: 0.18,
    roughness: 0.28,
  });
  const crystalMaterial = new MeshStandardMaterial({
    color: accentColor,
    emissive: new Color(accentColor),
    emissiveIntensity: 0.22,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });

  const plinth = new Mesh(
    new BoxGeometry(3.2, 0.42, 1.15),
    stoneMaterial,
  );
  plinth.position.y = 0.22;
  structure.add(plinth);

  for (const x of [-1.05, 1.05]) {
    const pillar = new Mesh(
      new BoxGeometry(0.64, 2.42, 0.72),
      stoneMaterial,
    );
    pillar.position.set(x, 1.42, 0);
    structure.add(pillar);

    const cap = new Mesh(
      new BoxGeometry(0.86, 0.2, 0.86),
      trimMaterial,
    );
    cap.position.set(x, 2.56, 0);
    structure.add(cap);

    const basin = new Mesh(
      new CylinderGeometry(0.24, 0.3, 0.22, 8),
      trimMaterial,
    );
    basin.position.set(x, 0.46, 0.42);
    structure.add(basin);

    const flow = new Mesh(
      new BoxGeometry(0.08, 1.58, 0.08),
      waterMaterial,
    );
    flow.position.set(x, 1.08, 0.44);
    structure.add(flow);
  }

  const arch = new Mesh(
    new TorusGeometry(1.22, 0.16, 10, 28, Math.PI),
    trimMaterial,
  );
  arch.position.set(0, 2.48, 0);
  arch.rotation.z = Math.PI;
  structure.add(arch);

  const capstone = new Mesh(
    new BoxGeometry(0.74, 0.28, 0.56),
    trimMaterial,
  );
  capstone.position.set(0, 3.38, 0);
  structure.add(capstone);

  const halo = new Mesh(
    new TorusGeometry(1.54, 0.06, 8, 28),
    waterMaterial,
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 2.2, -0.18);
  structure.add(halo);

  const seal = new Mesh(
    new BoxGeometry(1.18, 1.22, 0.16),
    sealMaterial,
  );
  seal.position.set(0, 1.14, 0.34);
  structure.add(seal);

  const ring = new Mesh(
    new TorusGeometry(0.84, 0.08, 8, 24),
    new MeshStandardMaterial({
      color: accentColor,
      emissive: new Color(accentColor),
      emissiveIntensity: 0.28,
      roughness: 0.26,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 1.18, 0.28);
  structure.add(ring);

  for (const x of [-0.52, 0, 0.52]) {
    const cord = new Mesh(
      new CylinderGeometry(0.015, 0.015, 0.38, 6),
      trimMaterial,
    );
    cord.position.set(x, 2.56, 0.24);
    structure.add(cord);

    const crystal = new Mesh(
      new OctahedronGeometry(0.13, 0),
      crystalMaterial.clone(),
    );
    crystal.position.set(x, 2.28, 0.24);
    crystal.userData.baseY = crystal.position.y;
    crystals.push(crystal);
    structure.add(crystal);
  }

  for (const [x, y, z, scale, rotation] of [
    [-1.32, 1.12, 0.18, 0.82, -0.36],
    [1.36, 1.26, -0.12, 0.88, 0.42],
    [-0.78, 2.42, 0.12, 0.68, 0.28],
    [0.84, 2.18, -0.18, 0.74, -0.32],
  ]) {
    const leaf = new Mesh(
      new SphereGeometry(0.22 * scale, 10, 10),
      leafMaterial,
    );
    leaf.scale.set(1.35, 0.46, 0.84);
    leaf.position.set(x, y, z);
    leaf.rotation.z = rotation;
    structure.add(leaf);
  }

  for (const [x, z] of [
    [-0.54, 0.58],
    [0.54, 0.58],
  ]) {
    const lotusCore = new Mesh(
      new SphereGeometry(0.12, 10, 10),
      crystalMaterial.clone(),
    );
    lotusCore.position.set(x, 0.62, z);
    structure.add(lotusCore);
    crystals.push(lotusCore);
  }

  return {
    structure,
    seal,
    ring,
    crystals,
    stoneMaterials: [stoneMaterial, trimMaterial],
    leafMaterials: [leafMaterial],
    waterMaterials: [waterMaterial],
    crystalMaterials: crystals.map((crystal) => crystal.material as MeshStandardMaterial),
    sealMaterial,
  };
}

function createHeroWhisperTree(accentColor: string): {
  structure: Group;
  runeRing: Mesh;
  pods: Mesh[];
  glimmers: Mesh[];
  barkMaterial: MeshStandardMaterial;
  canopyMaterials: MeshStandardMaterial[];
  podMaterials: MeshStandardMaterial[];
  runeMaterial: MeshStandardMaterial;
  coreMaterial: MeshStandardMaterial;
} {
  const structure = new Group();
  const pods: Mesh[] = [];
  const glimmers: Mesh[] = [];

  const barkMaterial = new MeshStandardMaterial({
    color: '#4b3a2f',
    roughness: 0.9,
  });
  const canopyA = new MeshStandardMaterial({
    color: '#4e7e58',
    emissive: new Color('#275d3f'),
    emissiveIntensity: 0.18,
    roughness: 0.74,
  });
  const canopyB = new MeshStandardMaterial({
    color: '#5b9363',
    emissive: new Color('#3f8a67'),
    emissiveIntensity: 0.22,
    roughness: 0.7,
  });
  const runeMaterial = new MeshStandardMaterial({
    color: accentColor,
    emissive: new Color(accentColor),
    emissiveIntensity: 0.2,
    roughness: 0.26,
  });
  const coreMaterial = new MeshStandardMaterial({
    color: '#d2fff0',
    emissive: new Color('#8ff6d1'),
    emissiveIntensity: 0.24,
    roughness: 0.18,
  });
  const podMaterial = new MeshStandardMaterial({
    color: '#bfffe3',
    emissive: new Color('#78e8bb'),
    emissiveIntensity: 0.16,
    roughness: 0.22,
    transparent: true,
    opacity: 0.92,
  });
  const canopyMaterials: MeshStandardMaterial[] = [canopyA, canopyB];

  const trunk = new Mesh(
    new CylinderGeometry(0.82, 1.08, 4.5, 12),
    barkMaterial,
  );
  trunk.position.y = 2.16;
  structure.add(trunk);

  const upperTrunk = new Mesh(
    new CylinderGeometry(0.54, 0.72, 1.8, 10),
    barkMaterial,
  );
  upperTrunk.position.y = 4.72;
  structure.add(upperTrunk);

  for (const [x, z, rotation] of [
    [-0.76, 0.52, -0.62],
    [0.84, 0.42, 0.54],
    [-0.48, -0.7, -0.28],
    [0.54, -0.78, 0.34],
  ]) {
    const root = new Mesh(
      new CylinderGeometry(0.12, 0.24, 1.8, 8),
      barkMaterial,
    );
    root.position.set(x, 0.72, z);
    root.rotation.z = rotation;
    structure.add(root);
  }

  for (const [x, y, z, rotationZ, rotationX] of [
    [-1.1, 4.36, 0.22, -0.86, -0.28],
    [1.18, 4.18, -0.12, 0.82, 0.24],
    [-0.24, 4.92, -0.92, -0.18, -0.68],
    [0.34, 4.98, 0.88, 0.22, 0.62],
  ]) {
    const branch = new Mesh(
      new CylinderGeometry(0.08, 0.18, 2.08, 8),
      barkMaterial,
    );
    branch.position.set(x, y, z);
    branch.rotation.z = rotationZ;
    branch.rotation.x = rotationX;
    structure.add(branch);
  }

  for (const [x, y, z, size, material] of [
    [0, 5.68, 0, 1.82, canopyA],
    [-1.18, 5.22, 0.38, 1.18, canopyB],
    [1.2, 5.1, -0.24, 1.12, canopyB],
    [0.12, 6.36, -0.22, 1.08, canopyA],
    [-0.42, 6.04, 0.92, 0.84, canopyB],
    [0.56, 5.92, -0.96, 0.8, canopyA],
  ] as const) {
    const canopy = new Mesh(
      new SphereGeometry(size, 18, 18),
      material,
    );
    canopy.position.set(x, y, z);
    canopy.scale.y = 0.88;
    structure.add(canopy);
  }

  const core = new Mesh(
    new SphereGeometry(0.22, 14, 14),
    coreMaterial,
  );
  core.position.set(0, 2.86, 0.72);
  structure.add(core);

  const runeRing = new Mesh(
    new TorusGeometry(1.32, 0.06, 8, 42),
    runeMaterial,
  );
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.set(0, 3.24, 0);
  structure.add(runeRing);

  const upperRune = new Mesh(
    new TorusGeometry(1.84, 0.04, 8, 48),
    runeMaterial,
  );
  upperRune.rotation.x = Math.PI / 2;
  upperRune.position.set(0, 4.46, 0);
  structure.add(upperRune);

  for (const [x, y, z] of [
    [-1.24, 4.84, 0.36],
    [1.28, 4.74, -0.14],
    [-0.22, 5.18, -1.1],
    [0.44, 5.06, 1.04],
    [-0.94, 4.22, -0.86],
    [0.98, 4.26, 0.82],
  ]) {
    const cord = new Mesh(
      new CylinderGeometry(0.014, 0.014, 0.48, 6),
      barkMaterial,
    );
    cord.position.set(x, y, z);
    structure.add(cord);

    const pod = new Mesh(
      new SphereGeometry(0.15, 12, 12),
      podMaterial.clone(),
    );
    pod.scale.y = 1.35;
    pod.position.set(x, y - 0.34, z);
    pod.userData.baseY = pod.position.y;
    pods.push(pod);
    structure.add(pod);
  }

  for (const [x, y, z, rotation] of [
    [-0.72, 2.86, 0.46, -0.26],
    [0.84, 3.08, -0.38, 0.34],
    [-0.24, 3.38, -0.76, -0.1],
  ]) {
    const shelf = new Mesh(
      new SphereGeometry(0.28, 12, 12),
      canopyB.clone(),
    );
    canopyMaterials.push(shelf.material as MeshStandardMaterial);
    shelf.scale.set(1.7, 0.28, 0.92);
    shelf.position.set(x, y, z);
    shelf.rotation.z = rotation;
    structure.add(shelf);
  }

  for (const [x, y, z, size] of [
    [-0.42, 5.92, 0.86, 0.08],
    [0.56, 6.18, -0.34, 0.06],
    [0.18, 4.76, -0.92, 0.05],
    [-0.16, 3.68, 0.94, 0.07],
    [0.78, 4.08, 0.44, 0.06],
    [-0.88, 4.22, -0.34, 0.05],
  ]) {
    const glimmer = new Mesh(
      new SphereGeometry(size, 10, 10),
      new MeshStandardMaterial({
        color: accentColor,
        emissive: new Color(accentColor),
        emissiveIntensity: 0.28,
        roughness: 0.22,
      }),
    );
    glimmer.position.set(x, y, z);
    glimmer.userData.baseY = y;
    glimmers.push(glimmer);
    structure.add(glimmer);
  }

  return {
    structure,
    runeRing,
    pods,
    glimmers,
    barkMaterial,
    canopyMaterials,
    podMaterials: pods.map((pod) => pod.material as MeshStandardMaterial),
    runeMaterial,
    coreMaterial,
  };
}

function createStylizedTree(
  trunkColor: string,
  leafColor: string,
  glowColor: string,
  scale = 1,
): Group {
  const tree = new Group();
  const barkMaterial = new MeshStandardMaterial({
    color: trunkColor,
    roughness: 0.88,
  });
  const trunk = new Mesh(
    new CylinderGeometry(0.16 * scale, 0.28 * scale, 1.9 * scale, 10),
    barkMaterial,
  );
  trunk.position.y = 0.92 * scale;

  const canopyMaterial = new MeshStandardMaterial({
    color: leafColor,
    emissive: new Color(glowColor),
    emissiveIntensity: 0.1,
    roughness: 0.62,
  });

  for (const [x, z, rotation] of [
    [-0.18, 0.16, -0.72],
    [0.22, 0.12, 0.68],
    [-0.12, -0.2, -2.4],
  ]) {
    const root = new Mesh(
      new CylinderGeometry(0.04 * scale, 0.07 * scale, 0.58 * scale, 8),
      barkMaterial,
    );
    root.position.set(x * scale, 0.2 * scale, z * scale);
    root.rotation.z = rotation;
    tree.add(root);
  }

  for (const [x, y, z, rotationZ, rotationX] of [
    [-0.32, 1.46, 0.14, -0.58, -0.18],
    [0.36, 1.38, -0.1, 0.54, 0.16],
  ]) {
    const branch = new Mesh(
      new CylinderGeometry(0.04 * scale, 0.08 * scale, 0.9 * scale, 8),
      barkMaterial,
    );
    branch.position.set(x * scale, y * scale, z * scale);
    branch.rotation.z = rotationZ;
    branch.rotation.x = rotationX;
    tree.add(branch);
  }

  for (const [x, y, z, size] of [
    [0, 1.95, 0, 0.74],
    [-0.45, 1.62, 0.16, 0.56],
    [0.48, 1.58, -0.12, 0.52],
    [0.08, 2.34, -0.06, 0.44],
    [-0.18, 2.12, 0.36, 0.32],
  ]) {
    const canopy = new Mesh(
      new SphereGeometry(size * scale, 12, 12),
      canopyMaterial,
    );
    canopy.position.set(x * scale, y * scale, z * scale);
    tree.add(canopy);
  }

  for (const [x, y, z] of [
    [-0.26, 1.42, 0.48],
    [0.32, 1.32, -0.38],
    [0.18, 1.92, 0.22],
  ]) {
    const bloom = new Mesh(
      new SphereGeometry(0.1 * scale, 8, 8),
      new MeshStandardMaterial({
        color: glowColor,
        emissive: new Color(glowColor),
        emissiveIntensity: 0.32,
        roughness: 0.28,
        transparent: true,
        opacity: 0.92,
      }),
    );
    bloom.position.set(x * scale, y * scale, z * scale);
    bloom.scale.y = 0.78;
    tree.add(bloom);
  }

  for (const [x, y, z] of [
    [-0.12, 2.42, 0.12],
    [0.16, 2.24, -0.18],
  ]) {
    const seed = new Mesh(
      new SphereGeometry(0.05 * scale, 8, 8),
      new MeshStandardMaterial({
        color: '#fff7d7',
        emissive: new Color(glowColor),
        emissiveIntensity: 0.42,
        roughness: 0.18,
      }),
    );
    seed.scale.y = 1.32;
    seed.position.set(x * scale, y * scale, z * scale);
    tree.add(seed);
  }

  tree.add(trunk);
  return tree;
}

function createShrubCluster(color: string, bloomColor: string, scale = 1): Group {
  const shrub = new Group();
  const leafMaterial = new MeshStandardMaterial({
    color,
    emissive: new Color(bloomColor),
    emissiveIntensity: 0.08,
    roughness: 0.64,
  });

  for (const [x, y, z, size] of [
    [0, 0.35, 0, 0.42],
    [-0.3, 0.28, 0.22, 0.3],
    [0.28, 0.24, -0.18, 0.26],
    [0.22, 0.38, 0.2, 0.22],
    [-0.24, 0.34, -0.18, 0.24],
  ]) {
    const leaf = new Mesh(
      new SphereGeometry(size * scale, 10, 10),
      leafMaterial,
    );
    leaf.position.set(x * scale, y * scale, z * scale);
    shrub.add(leaf);
  }

  for (const [x, y, z] of [
    [-0.12, 0.62, 0.12],
    [0.16, 0.56, -0.08],
    [0.02, 0.68, -0.02],
  ]) {
    const bloom = new Mesh(
      new SphereGeometry(0.07 * scale, 8, 8),
      new MeshStandardMaterial({
        color: bloomColor,
        emissive: new Color(bloomColor),
        emissiveIntensity: 0.26,
        roughness: 0.24,
      }),
    );
    bloom.position.set(x * scale, y * scale, z * scale);
    bloom.scale.y = 0.82;
    shrub.add(bloom);
  }

  const base = new Mesh(
    new SphereGeometry(0.3 * scale, 10, 10),
    new MeshStandardMaterial({
      color: '#51633a',
      roughness: 0.84,
    }),
  );
  base.scale.set(1.5, 0.55, 1.35);
  base.position.y = 0.12 * scale;
  shrub.add(base);

  return shrub;
}

function createRockCluster(color: string, mossColor: string, scale = 1): Group {
  const rocks = new Group();
  const stoneMaterial = new MeshStandardMaterial({
    color,
    roughness: 0.96,
  });

  for (const [x, y, z, sizeX, sizeY, sizeZ] of [
    [0, 0.22, 0, 0.7, 0.5, 0.62],
    [-0.38, 0.14, 0.16, 0.42, 0.34, 0.36],
    [0.34, 0.12, -0.12, 0.35, 0.28, 0.32],
    [0.12, 0.08, 0.36, 0.28, 0.2, 0.24],
  ]) {
    const stone = new Mesh(new SphereGeometry(0.4 * scale, 10, 10), stoneMaterial);
    stone.position.set(x * scale, y * scale, z * scale);
    stone.scale.set(sizeX, sizeY, sizeZ);
    rocks.add(stone);
  }

  const moss = new Mesh(
    new SphereGeometry(0.22 * scale, 10, 10),
    new MeshStandardMaterial({
      color: mossColor,
      emissive: new Color(mossColor),
      emissiveIntensity: 0.06,
      roughness: 0.82,
    }),
  );
  moss.position.set(-0.08 * scale, 0.38 * scale, 0.1 * scale);
  moss.scale.set(1.2, 0.52, 0.9);
  rocks.add(moss);

  const shard = new Mesh(
    new OctahedronGeometry(0.1 * scale, 0),
    new MeshStandardMaterial({
      color: '#fff1d0',
      emissive: new Color(mossColor),
      emissiveIntensity: 0.14,
      roughness: 0.18,
    }),
  );
  shard.position.set(0.22 * scale, 0.38 * scale, -0.04 * scale);
  shard.scale.y = 1.5;
  rocks.add(shard);

  return rocks;
}

function createRuinFragment(
  stoneColor: string,
  vineColor: string,
  scale = 1,
): Group {
  const ruin = new Group();
  const stoneMaterial = new MeshStandardMaterial({
    color: stoneColor,
    roughness: 0.9,
  });
  const vineMaterial = new MeshStandardMaterial({
    color: vineColor,
    emissive: new Color(vineColor),
    emissiveIntensity: 0.08,
    roughness: 0.76,
  });

  const plinth = new Mesh(
    new BoxGeometry(1.42 * scale, 0.16 * scale, 0.54 * scale),
    stoneMaterial,
  );
  plinth.position.set(0, 0.08 * scale, 0);
  ruin.add(plinth);

  for (const x of [-0.52, 0.52]) {
    const pillar = new Mesh(
      new BoxGeometry(0.28 * scale, 1.8 * scale, 0.28 * scale),
      stoneMaterial,
    );
    pillar.position.set(x * scale, 0.9 * scale, 0);
    ruin.add(pillar);
  }

  const cap = new Mesh(
    new BoxGeometry(1.28 * scale, 0.24 * scale, 0.32 * scale),
    stoneMaterial,
  );
  cap.position.set(0, 1.76 * scale, 0);
  cap.rotation.z = 0.06;
  ruin.add(cap);

  const vine = new Mesh(
    new BoxGeometry(0.12 * scale, 1.2 * scale, 0.12 * scale),
    vineMaterial,
  );
  vine.position.set(0.46 * scale, 1.02 * scale, 0.14 * scale);
  vine.rotation.z = 0.24;
  ruin.add(vine);

  const sprout = new Mesh(
    new SphereGeometry(0.1 * scale, 10, 10),
    new MeshStandardMaterial({
      color: '#fff0d1',
      emissive: new Color(vineColor),
      emissiveIntensity: 0.22,
      roughness: 0.22,
    }),
  );
  sprout.position.set(0.42 * scale, 1.6 * scale, 0.18 * scale);
  sprout.scale.set(1.28, 0.58, 0.82);
  ruin.add(sprout);

  return ruin;
}

function createReedPatch(color: string, tipColor: string, scale = 1): Group {
  const patch = new Group();
  const stemMaterial = new MeshStandardMaterial({
    color,
    roughness: 0.82,
  });

  for (const [x, height, tilt] of [
    [-0.26, 1.1, -0.08],
    [-0.12, 0.9, -0.04],
    [0.02, 1.18, 0],
    [0.18, 0.96, 0.05],
    [0.32, 1.06, 0.08],
    [0.1, 0.82, 0.02],
  ]) {
    const stem = new Mesh(
      new CylinderGeometry(0.03 * scale, 0.04 * scale, height * scale, 6),
      stemMaterial,
    );
    stem.position.set(x * scale, (height * scale) / 2, 0);
    stem.rotation.z = tilt;
    patch.add(stem);
  }

  const plume = new Mesh(
    new CylinderGeometry(0.04 * scale, 0.06 * scale, 0.3 * scale, 8),
    new MeshStandardMaterial({
      color: tipColor,
      roughness: 0.68,
    }),
  );
  plume.position.set(0.08 * scale, 1 * scale, 0.04 * scale);
  patch.add(plume);

  const plumeTwo = plume.clone();
  plumeTwo.position.set(-0.18 * scale, 0.92 * scale, -0.02 * scale);
  plumeTwo.scale.set(0.82, 0.88, 0.82);
  patch.add(plumeTwo);

  return patch;
}

function createLilyPad(color: string, bloomColor: string, scale = 1): Group {
  const lily = new Group();
  const pad = new Mesh(
    new CircleGeometry(0.38 * scale, 20),
    new MeshStandardMaterial({
      color,
      roughness: 0.78,
      side: DoubleSide,
    }),
  );
  pad.rotation.x = -Math.PI / 2;

  const bloom = createFlower(bloomColor, '#d5aa7a', 0.42 * scale);
  bloom.position.y = 0.02;
  lily.add(pad, bloom);
  return lily;
}

function createCharredStump(scale = 1): Group {
  const stump = new Group();
  const woodMaterial = new MeshStandardMaterial({
    color: '#3a302d',
    roughness: 0.96,
  });
  const base = new Mesh(
    new CylinderGeometry(0.22 * scale, 0.32 * scale, 0.76 * scale, 8),
    woodMaterial,
  );
  base.position.y = 0.38 * scale;
  stump.add(base);

  for (const [x, y, rotation] of [
    [-0.08, 0.66, -0.5],
    [0.12, 0.58, 0.38],
  ]) {
    const branch = new Mesh(
      new CylinderGeometry(0.04 * scale, 0.05 * scale, 0.42 * scale, 6),
      woodMaterial,
    );
    branch.position.set(x * scale, y * scale, 0);
    branch.rotation.z = rotation;
    stump.add(branch);
  }

  return stump;
}

function createLanternMushroom(
  capColor: string,
  glowColor: string,
  scale = 1,
): Group {
  const cluster = new Group();
  const glowMaterial = new MeshStandardMaterial({
    color: '#fff7d6',
    emissive: new Color(glowColor),
    emissiveIntensity: 0.22,
    roughness: 0.18,
    transparent: true,
    opacity: 0.9,
  });

  for (const [x, z, height, size] of [
    [-0.32, 0.08, 0.92, 0.28],
    [0.1, -0.12, 0.72, 0.22],
    [0.34, 0.16, 1.06, 0.32],
  ]) {
    const stem = new Mesh(
      new CylinderGeometry(0.05 * scale, 0.07 * scale, height * scale, 8),
      new MeshStandardMaterial({
        color: '#d8efdf',
        roughness: 0.82,
      }),
    );
    stem.position.set(x * scale, (height * scale) / 2, z * scale);

    const cap = new Mesh(
      new SphereGeometry(size * scale, 12, 12),
      new MeshStandardMaterial({
        color: capColor,
        emissive: new Color(glowColor),
        emissiveIntensity: 0.22,
        roughness: 0.28,
      }),
    );
    cap.scale.y = 0.55;
    cap.position.set(x * scale, height * scale, z * scale);

    const ember = new Mesh(
      new SphereGeometry(0.06 * scale, 8, 8),
      glowMaterial,
    );
    ember.position.set(x * scale, height * scale - 0.1 * scale, z * scale);

    const spot = new Mesh(
      new SphereGeometry(0.06 * scale, 8, 8),
      glowMaterial.clone(),
    );
    spot.scale.set(1.22, 0.4, 1.1);
    spot.position.set(x * scale + 0.05 * scale, height * scale + 0.08 * scale, z * scale);

    cluster.add(stem, cap);
    cluster.add(ember, spot);
  }

  return cluster;
}

function pushCircleCollider(
  colliders: TraversalCollider[],
  x: number,
  z: number,
  radius: number,
): void {
  colliders.push({
    kind: 'circle',
    x,
    z,
    radius,
  });
}

function pushBoxCollider(
  colliders: TraversalCollider[],
  x: number,
  z: number,
  halfX: number,
  halfZ: number,
  rotation = 0,
): void {
  colliders.push({
    kind: 'box',
    x,
    z,
    halfX,
    halfZ,
    rotation,
  });
}

function createCloudCluster(
  color: string,
  glowColor: string,
  scale = 1,
): { group: Group; material: MeshStandardMaterial } {
  const group = new Group();
  const material = new MeshStandardMaterial({
    color,
    emissive: new Color(glowColor),
    emissiveIntensity: 0.05,
    transparent: true,
    opacity: 0.82,
    roughness: 0.92,
  });

  for (const [x, y, z, size] of [
    [-0.8, 0, 0.1, 0.82],
    [-0.2, 0.22, -0.18, 0.98],
    [0.46, 0.08, 0.14, 0.9],
    [0.98, -0.04, -0.12, 0.68],
  ]) {
    const puff = new Mesh(
      new SphereGeometry(size * scale, 12, 12),
      material,
    );
    puff.position.set(x * scale, y * scale, z * scale);
    puff.scale.y = 0.78;
    group.add(puff);
  }

  return { group, material };
}

function createCloudSpriteTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to create cloud sprite texture.');
  }

  const gradient = context.createRadialGradient(64, 64, 10, 64, 64, 58);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  gradient.addColorStop(0.45, 'rgba(245, 248, 255, 0.82)');
  gradient.addColorStop(0.82, 'rgba(196, 213, 235, 0.22)');
  gradient.addColorStop(1, 'rgba(196, 213, 235, 0)');

  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createPortalSurface(color: string): Mesh {
  const surface = new Mesh(
    new CircleGeometry(0.92, 40),
    new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.58,
      side: DoubleSide,
    }),
  );
  surface.position.set(0, 1.72, 0);
  surface.scale.set(1.02, 1.34, 1);
  surface.renderOrder = 2;
  return surface;
}

function createTravelRoute(
  scene: Scene,
  points: number[][],
  baseColor: string,
  accentColor: string,
): {
  pathMaterials: MeshStandardMaterial[];
  trimMaterials: MeshStandardMaterial[];
  beaconMaterials: MeshStandardMaterial[];
  beacons: Mesh[];
  postMaterials: MeshStandardMaterial[];
  pennants: Mesh[];
  lanterns: Mesh[];
} {
  const pathMaterials: MeshStandardMaterial[] = [];
  const trimMaterials: MeshStandardMaterial[] = [];
  const beaconMaterials: MeshStandardMaterial[] = [];
  const beacons: Mesh[] = [];
  const postMaterials: MeshStandardMaterial[] = [];
  const pennants: Mesh[] = [];
  const lanterns: Mesh[] = [];

  for (let index = 0; index < points.length - 1; index += 1) {
    const [startX, startZ] = points[index];
    const [endX, endZ] = points[index + 1];
    const deltaX = endX - startX;
    const deltaZ = endZ - startZ;
    const length = Math.hypot(deltaX, deltaZ);
    const angle = Math.atan2(deltaX, deltaZ);
    const midX = (startX + endX) / 2;
    const midZ = (startZ + endZ) / 2;

    const pathPieceMaterial = new MeshStandardMaterial({
      color: baseColor,
      roughness: 0.92,
    });
    const pathWidth = 3.8 - index * 0.1;
    const pathPiece = new Mesh(
      new BoxGeometry(length + 0.82, 0.018, pathWidth),
      pathPieceMaterial,
    );
    pathPiece.position.set(midX, 0.006, midZ);
    pathPiece.rotation.y = angle;
    pathPiece.receiveShadow = true;
    scene.add(pathPiece);
    pathMaterials.push(pathPieceMaterial);

    const packedMaterial = new MeshStandardMaterial({
      color: '#b89972',
      roughness: 0.9,
    });
    const packedTrack = new Mesh(
      new BoxGeometry(Math.max(length - 0.18, 1.2), 0.012, pathWidth * 0.62),
      packedMaterial,
    );
    packedTrack.position.set(midX, 0.014, midZ);
    packedTrack.rotation.y = angle;
    packedTrack.receiveShadow = true;
    scene.add(packedTrack);
    pathMaterials.push(packedMaterial);

    for (const side of [-1, 1]) {
      const trimMaterial = new MeshStandardMaterial({
        color: '#efe2b8',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.08,
        roughness: 0.28,
        transparent: true,
        opacity: 0.58,
      });
      const trim = new Mesh(
        new BoxGeometry(Math.max(length - 0.22, 1.1), 0.012, 0.28),
        trimMaterial,
      );
      trim.position.set(
        midX + Math.cos(angle) * side * (pathWidth * 0.42),
        0.018,
        midZ - Math.sin(angle) * side * (pathWidth * 0.42),
      );
      trim.rotation.y = angle;
      scene.add(trim);
      trimMaterials.push(trimMaterial);
    }

    for (const t of [0.22, 0.5, 0.78]) {
      const stoneMaterial = new MeshStandardMaterial({
        color: '#c6b197',
        roughness: 0.94,
      });
      const stone = new Mesh(
        new SphereGeometry(0.18 + (index % 2) * 0.03, 10, 10),
        stoneMaterial,
      );
      stone.scale.set(1.5, 0.08, 1.1);
      stone.position.set(
        startX + deltaX * t,
        0.014,
        startZ + deltaZ * t,
      );
      stone.receiveShadow = true;
      scene.add(stone);
      pathMaterials.push(stoneMaterial);
    }

    for (let pebbleIndex = 1; pebbleIndex <= 2; pebbleIndex += 1) {
      const t = pebbleIndex / 3;
      const pointX = startX + deltaX * t;
      const pointZ = startZ + deltaZ * t;
      const side = pebbleIndex % 2 === 0 ? 1 : -1;
      const offsetX = Math.cos(angle) * side * 1.74;
      const offsetZ = -Math.sin(angle) * side * 1.74;
      const shrub = createShrubCluster('#66784f', accentColor, 0.44 + pebbleIndex * 0.06);
      shrub.position.set(pointX + offsetX, 0, pointZ + offsetZ);
      scene.add(shrub);

      const flower = createFlower('#fff1cf', accentColor, 0.46 + pebbleIndex * 0.06);
      flower.position.set(pointX - offsetX * 0.68, 0, pointZ - offsetZ * 0.68);
      scene.add(flower);
    }
  }

  for (let index = 1; index < points.length; index += 1) {
    const [x, z] = points[index];
    const [prevX, prevZ] = points[index - 1];
    const heading = Math.atan2(x - prevX, z - prevZ);
    const postMaterial = new MeshStandardMaterial({
      color: '#7f6a55',
      roughness: 0.82,
    });
    const trimMaterial = new MeshStandardMaterial({
      color: '#fff2d3',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.32,
      roughness: 0.22,
    });
    const post = new Mesh(
      new CylinderGeometry(0.08, 0.1, 0.86, 8),
      postMaterial,
    );
    post.position.set(x, 0.46, z);
    scene.add(post);

    const orb = new Mesh(
      new SphereGeometry(0.12, 12, 12),
      trimMaterial,
    );
    orb.position.set(x, 0.96, z);
    orb.userData.baseY = orb.position.y;
    scene.add(orb);

    const beaconProp = createPathBeaconProp(accentColor);
    beaconProp.group.position.set(x, 0, z);
    scene.add(beaconProp.group);
    beaconProp.glowMaterials.forEach((material) => {
      material.emissiveIntensity = 0.44;
    });

    const pennantPost = createPennantPost(accentColor);
    const side = index % 2 === 0 ? 1 : -1;
    pennantPost.group.position.set(
      x + Math.cos(heading) * side * 2.24,
      0,
      z - Math.sin(heading) * side * 2.24,
    );
    pennantPost.group.rotation.y = heading + (side > 0 ? -0.26 : Math.PI + 0.26);
    scene.add(pennantPost.group);
    postMaterials.push(...pennantPost.accentMaterials);
    pennants.push(pennantPost.pennant);
    lanterns.push(pennantPost.lantern);
    beacons.push(orb);
    beaconMaterials.push(trimMaterial);
  }

  return {
    pathMaterials,
    trimMaterials,
    beaconMaterials,
    beacons,
    postMaterials,
    pennants,
    lanterns,
  };
}

function createLanternPedestal(accentColor: string): Group {
  const pedestal = new Group();
  const stoneMaterial = new MeshStandardMaterial({
    color: '#6d655d',
    roughness: 0.92,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#d4c39d',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.18,
    roughness: 0.34,
    metalness: 0.08,
  });

  const base = new Mesh(
    new CylinderGeometry(0.46, 0.58, 0.24, 10),
    stoneMaterial,
  );
  base.position.y = 0.12;

  const collar = new Mesh(
    new TorusGeometry(0.38, 0.05, 8, 20),
    trimMaterial,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.28;

  const seed = new Mesh(
    new SphereGeometry(0.08, 10, 10),
    trimMaterial.clone(),
  );
  seed.position.set(0, 0.3, 0);

  pedestal.add(base, collar, seed);
  return pedestal;
}

function createRegionLanternSignature(
  regionId: string,
  accentColor: string,
): {
  group: Group;
  materials: MeshStandardMaterial[];
  orbiters: Mesh[];
  spinner: Group | null;
} {
  const group = new Group();
  const materials: MeshStandardMaterial[] = [];
  const orbiters: Mesh[] = [];
  let spinner: Group | null = null;

  const register = (material: MeshStandardMaterial): MeshStandardMaterial => {
    materials.push(material);
    return material;
  };

  const makeAccent = (
    color = accentColor,
    opacity = 0.68,
    roughness = 0.28,
  ): MeshStandardMaterial =>
    register(
      new MeshStandardMaterial({
        color,
        emissive: new Color(color),
        emissiveIntensity: 0.14,
        transparent: true,
        opacity,
        roughness,
        metalness: 0.08,
      }),
    );

  const stoneMaterial = new MeshStandardMaterial({
    color: '#625b54',
    roughness: 0.94,
  });

  if (regionId === 'sunken_garden') {
    const basin = new Mesh(
      new CylinderGeometry(0.3, 0.38, 0.14, 16),
      stoneMaterial,
    );
    basin.position.y = 0.16;
    group.add(basin);

    const water = new Mesh(
      new CylinderGeometry(0.26, 0.3, 0.08, 16),
      makeAccent('#9ee8da', 0.56, 0.12),
    );
    water.position.y = 0.24;
    group.add(water);

    for (let index = 0; index < 4; index += 1) {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      const petal = new Mesh(
        new SphereGeometry(0.1, 12, 12),
        makeAccent('#dff8f1', 0.78, 0.24),
      );
      petal.scale.set(1.4, 0.38, 0.8);
      petal.position.set(Math.cos(angle) * 0.2, 0.3, Math.sin(angle) * 0.2);
      petal.rotation.y = angle;
      group.add(petal);
    }
  } else if (regionId === 'cinder_meadow') {
    const frame = new Mesh(
      new TorusGeometry(0.28, 0.04, 8, 18, Math.PI),
      stoneMaterial,
    );
    frame.rotation.z = Math.PI;
    frame.position.y = 0.33;
    group.add(frame);

    for (const x of [-0.18, 0, 0.18]) {
      const cord = new Mesh(
        new CylinderGeometry(0.012, 0.012, 0.18, 6),
        stoneMaterial,
      );
      cord.position.set(x, 0.26, 0);
      group.add(cord);

      const bell = new Mesh(
        new ConeGeometry(0.06, 0.16, 12),
        makeAccent('#ffd996', 0.92, 0.28),
      );
      bell.position.set(x, 0.15, 0);
      bell.rotation.x = Math.PI;
      group.add(bell);
    }
  } else if (regionId === 'mosslight_hollow') {
    for (const [x, z, scale] of [
      [-0.16, -0.08, 0.9],
      [0.14, -0.02, 1],
      [0.02, 0.18, 0.82],
    ]) {
      const stem = new Mesh(
        new CylinderGeometry(0.028, 0.036, 0.18 * scale, 8),
        new MeshStandardMaterial({
          color: '#daf6df',
          roughness: 0.8,
        }),
      );
      stem.position.set(x, 0.16, z);
      group.add(stem);

      const cap = new Mesh(
        new SphereGeometry(0.09 * scale, 12, 12),
        makeAccent('#8ff0b2', 0.86, 0.24),
      );
      cap.scale.y = 0.54;
      cap.position.set(x, 0.27 * scale, z);
      group.add(cap);
    }
  } else if (regionId === 'cloudmill_ridge') {
    const cloudRing = new Mesh(
      new TorusGeometry(0.24, 0.05, 8, 18),
      makeAccent('#d8ecff', 0.78, 0.26),
    );
    cloudRing.rotation.x = Math.PI / 2;
    cloudRing.position.y = 0.26;
    group.add(cloudRing);

    spinner = new Group();
    spinner.position.y = 0.3;
    const hub = new Mesh(
      new CylinderGeometry(0.045, 0.045, 0.08, 10),
      makeAccent('#fff1c4', 0.92, 0.2),
    );
    hub.rotation.x = Math.PI / 2;
    spinner.add(hub);

    for (let index = 0; index < 4; index += 1) {
      const blade = new Mesh(
        new BoxGeometry(0.06, 0.24, 0.012),
        makeAccent('#edf8ff', 0.84, 0.22),
      );
      blade.position.y = 0.12;
      blade.rotation.z = (index / 4) * Math.PI * 2;
      spinner.add(blade);
    }
    group.add(spinner);
  }

  for (let index = 0; index < 3; index += 1) {
    const orb = new Mesh(
      new SphereGeometry(0.045, 10, 10),
      makeAccent('#fff6db', 0.88, 0.2),
    );
    orb.position.set(0, 0.44 + index * 0.06, 0);
    orb.userData.baseY = orb.position.y;
    orbiters.push(orb);
    group.add(orb);
  }

  return {
    group,
    materials,
    orbiters,
    spinner,
  };
}

function createHeroChimeShrine(accentColor: string): {
  structure: Group;
  bells: Mesh[];
  bellMaterials: MeshStandardMaterial[];
  trimMaterials: MeshStandardMaterial[];
  emberMaterials: MeshStandardMaterial[];
  streamers: Mesh[];
  embers: Mesh[];
} {
  const structure = new Group();
  const bells: Mesh[] = [];
  const bellMaterials: MeshStandardMaterial[] = [];
  const trimMaterials: MeshStandardMaterial[] = [];
  const emberMaterials: MeshStandardMaterial[] = [];
  const streamers: Mesh[] = [];
  const embers: Mesh[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#6f6155',
    roughness: 0.92,
  });
  const woodMaterial = new MeshStandardMaterial({
    color: '#8b6d4f',
    roughness: 0.82,
  });
  const makeTrim = (color = accentColor): MeshStandardMaterial => {
    const material = new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.12,
      transparent: true,
      opacity: 0.82,
      roughness: 0.26,
      metalness: 0.18,
    });
    trimMaterials.push(material);
    return material;
  };
  const makeBell = (): MeshStandardMaterial => {
    const material = new MeshStandardMaterial({
      color: '#ffe3a2',
      emissive: new Color('#d2893a'),
      emissiveIntensity: 0.18,
      roughness: 0.32,
      metalness: 0.22,
    });
    bellMaterials.push(material);
    return material;
  };
  const makeEmber = (): MeshStandardMaterial => {
    const material = new MeshStandardMaterial({
      color: '#ffd58c',
      emissive: new Color('#ff9f4b'),
      emissiveIntensity: 0.16,
      roughness: 0.2,
    });
    emberMaterials.push(material);
    return material;
  };

  const plinth = new Mesh(
    new CylinderGeometry(0.68, 0.88, 0.2, 16),
    stoneMaterial,
  );
  plinth.position.y = 0.1;
  structure.add(plinth);

  for (const x of [-0.6, 0.6]) {
    const post = new Mesh(
      new CylinderGeometry(0.08, 0.1, 2.3, 10),
      woodMaterial,
    );
    post.position.set(x, 1.18, 0);
    structure.add(post);
  }

  const arch = new Mesh(
    new TorusGeometry(0.64, 0.06, 8, 22, Math.PI),
    woodMaterial,
  );
  arch.position.set(0, 2.22, 0);
  arch.rotation.z = Math.PI;
  structure.add(arch);

  const crown = new Mesh(
    new TorusGeometry(0.34, 0.04, 8, 18),
    makeTrim('#ffd8a0'),
  );
  crown.rotation.x = Math.PI / 2;
  crown.position.set(0, 2.46, 0);
  structure.add(crown);

  for (const x of [-0.5, -0.18, 0.18, 0.5]) {
    const cord = new Mesh(
      new CylinderGeometry(0.014, 0.014, 0.36, 6),
      makeTrim('#ffe6bd'),
    );
    cord.position.set(x, 1.82, 0);
    structure.add(cord);

    const bell = new Mesh(
      new ConeGeometry(0.11, 0.28, 14),
      makeBell(),
    );
    bell.position.set(x, 1.56, 0);
    bell.rotation.x = Math.PI;
    bells.push(bell);
    structure.add(bell);
  }

  for (const [x, z, rotation] of [
    [-0.48, 0.18, -0.24],
    [0.48, 0.18, 0.24],
  ]) {
    const streamer = new Mesh(
      new BoxGeometry(0.08, 0.72, 0.02),
      makeTrim('#ffbf84'),
    );
    streamer.position.set(x, 2.05, z);
    streamer.rotation.z = rotation;
    streamers.push(streamer);
    structure.add(streamer);
  }

  const emberBowl = new Mesh(
    new CylinderGeometry(0.2, 0.26, 0.14, 14),
    stoneMaterial,
  );
  emberBowl.position.set(0, 0.42, 0);
  structure.add(emberBowl);

  for (let index = 0; index < 4; index += 1) {
    const ember = new Mesh(
      new SphereGeometry(0.05, 10, 10),
      makeEmber(),
    );
    ember.position.set(
      Math.cos(index * 1.57) * 0.12,
      0.5 + index * 0.03,
      Math.sin(index * 1.57) * 0.1,
    );
    ember.userData.baseY = ember.position.y;
    embers.push(ember);
    structure.add(ember);
  }

  return {
    structure,
    bells,
    bellMaterials,
    trimMaterials,
    emberMaterials,
    streamers,
    embers,
  };
}

function createFlowerPatch(
  stemColor: string,
  glowColor: string,
  scale = 1,
  count = 6,
): Group {
  const patch = new Group();
  for (let index = 0; index < count; index += 1) {
    const bloom = createFlower(
      index % 2 === 0 ? stemColor : '#fff4d9',
      glowColor,
      scale * (0.72 + (index % 3) * 0.12),
    );
    const angle = (index / count) * Math.PI * 2 + (index % 2) * 0.3;
    const radius = 0.22 + (index % 3) * 0.16;
    bloom.position.set(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
    );
    bloom.rotation.y = angle * 0.35;
    patch.add(bloom);
  }
  applyShadowPolicy(patch);
  return patch;
}

function createFestivalCanopy(accentColor: string): {
  group: Group;
  fabricMaterials: MeshStandardMaterial[];
  lanterns: Mesh[];
} {
  const group = new Group();
  const fabricMaterials: MeshStandardMaterial[] = [];
  const lanterns: Mesh[] = [];

  const woodMaterial = new MeshStandardMaterial({
    color: '#8a6751',
    roughness: 0.84,
  });
  const makeFabric = (color: string): MeshStandardMaterial => {
    const material = new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.12,
      roughness: 0.34,
      transparent: true,
      opacity: 0.92,
      side: DoubleSide,
    });
    fabricMaterials.push(material);
    return material;
  };

  const deck = new Mesh(
    new CylinderGeometry(0.84, 1.02, 0.16, 10),
    new MeshStandardMaterial({
      color: '#7b6655',
      roughness: 0.92,
    }),
  );
  deck.position.y = 0.08;
  group.add(deck);

  for (const [x, z] of [
    [-0.64, -0.58],
    [0.64, -0.58],
    [-0.64, 0.58],
    [0.64, 0.58],
  ]) {
    const post = new Mesh(
      new CylinderGeometry(0.05, 0.06, 1.46, 8),
      woodMaterial,
    );
    post.position.set(x, 0.82, z);
    group.add(post);
  }

  const roof = new Mesh(
    new ConeGeometry(1.16, 0.72, 5),
    makeFabric(accentColor),
  );
  roof.position.y = 1.68;
  roof.rotation.y = Math.PI / 5;
  group.add(roof);

  const crown = new Mesh(
    new SphereGeometry(0.11, 10, 10),
    new MeshStandardMaterial({
      color: '#fff2d6',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.26,
      roughness: 0.22,
    }),
  );
  crown.position.y = 2.04;
  group.add(crown);

  for (const [x, z, rotation, color] of [
    [-0.74, 0.12, -0.22, '#fff3ce'],
    [0.74, -0.08, 0.18, '#ffcfda'],
  ] as const) {
    const ribbon = new Mesh(
      new PlaneGeometry(0.28, 0.74),
      makeFabric(color),
    );
    ribbon.position.set(x, 1.26, z);
    ribbon.rotation.z = rotation;
    group.add(ribbon);
  }

  for (const [x, z] of [
    [-0.36, 0.34],
    [0.38, 0.3],
  ]) {
    const benchLeg = new Mesh(
      new BoxGeometry(0.08, 0.28, 0.08),
      woodMaterial,
    );
    benchLeg.position.set(x - 0.18, 0.24, z);
    group.add(benchLeg);
    const benchLegB = benchLeg.clone();
    benchLegB.position.x = x + 0.18;
    group.add(benchLegB);

    const seat = new Mesh(
      new BoxGeometry(0.48, 0.08, 0.22),
      woodMaterial,
    );
    seat.position.set(x, 0.42, z);
    group.add(seat);
  }

  for (const [x, z] of [
    [-0.52, -0.52],
    [0.52, -0.52],
  ]) {
    const lantern = new Mesh(
      new SphereGeometry(0.09, 10, 10),
      new MeshStandardMaterial({
        color: '#ffe9af',
        emissive: new Color('#ffd279'),
        emissiveIntensity: 0.28,
        roughness: 0.22,
      }),
    );
    lantern.position.set(x, 1.18, z);
    lanterns.push(lantern);
    group.add(lantern);
  }

  const petals = createFlowerPatch('#ffcedf', accentColor, 0.68, 5);
  petals.position.set(0, 0.08, -0.04);
  group.add(petals);

  applyShadowPolicy(group);
  return {
    group,
    fabricMaterials,
    lanterns,
  };
}

function createFestivalGateway(accentColor: string): {
  group: Group;
  glowMaterials: MeshStandardMaterial[];
  lanterns: Mesh[];
} {
  const group = new Group();
  const glowMaterials: MeshStandardMaterial[] = [];
  const lanterns: Mesh[] = [];

  const vineMaterial = new MeshStandardMaterial({
    color: '#72884f',
    roughness: 0.8,
  });
  const accentMaterial = new MeshStandardMaterial({
    color: '#fff0d4',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    transparent: true,
    opacity: 0.9,
  });
  glowMaterials.push(accentMaterial);

  const rootLeft = new Mesh(
    new CylinderGeometry(0.08, 0.12, 2.1, 8),
    vineMaterial,
  );
  rootLeft.position.set(-0.86, 1.02, 0);
  rootLeft.rotation.z = 0.12;
  group.add(rootLeft);

  const rootRight = rootLeft.clone();
  rootRight.position.x = 0.86;
  rootRight.rotation.z = -0.12;
  group.add(rootRight);

  const arch = new Mesh(
    new TorusGeometry(0.98, 0.1, 10, 28, Math.PI),
    accentMaterial,
  );
  arch.rotation.z = Math.PI;
  arch.position.y = 1.92;
  group.add(arch);

  for (const [x, z, rotation] of [
    [-0.62, 0.06, -0.18],
    [0.62, -0.06, 0.18],
  ] as const) {
    const ribbon = new Mesh(
      new PlaneGeometry(0.24, 0.82),
      new MeshStandardMaterial({
        color: '#fff7e5',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.12,
        roughness: 0.22,
        transparent: true,
        opacity: 0.92,
        side: DoubleSide,
      }),
    );
    glowMaterials.push(ribbon.material as MeshStandardMaterial);
    ribbon.position.set(x, 1.26, z);
    ribbon.rotation.z = rotation;
    group.add(ribbon);
  }

  const crown = new Mesh(
    new SphereGeometry(0.12, 10, 10),
    new MeshStandardMaterial({
      color: '#fff6de',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.26,
      roughness: 0.18,
    }),
  );
  glowMaterials.push(crown.material as MeshStandardMaterial);
  crown.position.y = 2.44;
  group.add(crown);

  for (const x of [-0.7, 0.7]) {
    const lantern = new Mesh(
      new SphereGeometry(0.1, 10, 10),
      new MeshStandardMaterial({
        color: '#ffefbb',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.24,
        roughness: 0.18,
      }),
    );
    lantern.position.set(x, 1.34, 0);
    lantern.userData.baseY = lantern.position.y;
    lanterns.push(lantern);
    group.add(lantern);
  }

  const flowers = createFlowerPatch('#fff4dc', accentColor, 0.68, 6);
  flowers.position.set(0, 0.02, -0.08);
  group.add(flowers);

  applyShadowPolicy(group);
  return {
    group,
    glowMaterials,
    lanterns,
  };
}

function createSkyLookout(accentColor: string): {
  group: Group;
  accentMaterials: MeshStandardMaterial[];
  lanterns: Mesh[];
  pennants: Mesh[];
} {
  const group = new Group();
  const accentMaterials: MeshStandardMaterial[] = [];
  const lanterns: Mesh[] = [];
  const pennants: Mesh[] = [];

  const woodMaterial = new MeshStandardMaterial({
    color: '#90735b',
    roughness: 0.86,
  });
  const stoneMaterial = new MeshStandardMaterial({
    color: '#7f8993',
    roughness: 0.9,
  });
  const accentMaterial = new MeshStandardMaterial({
    color: '#fff4dc',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.16,
    roughness: 0.26,
  });
  accentMaterials.push(accentMaterial);

  const deck = new Mesh(
    new BoxGeometry(2.8, 0.18, 1.96),
    woodMaterial,
  );
  deck.position.y = 0.24;
  group.add(deck);

  const plinth = new Mesh(
    new BoxGeometry(2.28, 0.28, 1.38),
    stoneMaterial,
  );
  plinth.position.y = 0.08;
  group.add(plinth);

  for (const [x, z] of [
    [-1.08, -0.72],
    [1.08, -0.72],
    [-1.08, 0.72],
    [1.08, 0.72],
  ]) {
    const leg = new Mesh(
      new BoxGeometry(0.14, 0.56, 0.14),
      woodMaterial,
    );
    leg.position.set(x, -0.1, z);
    group.add(leg);
  }

  for (const [x, z, sx, sz] of [
    [0, -0.84, 2.24, 0.08],
    [0, 0.84, 2.24, 0.08],
    [-1.08, 0, 0.08, 1.62],
    [1.08, 0, 0.08, 1.62],
  ] as const) {
    const rail = new Mesh(
      new BoxGeometry(sx, 0.08, sz),
      woodMaterial,
    );
    rail.position.set(x, 0.62, z);
    group.add(rail);
  }

  const bench = new Mesh(
    new BoxGeometry(0.92, 0.08, 0.24),
    woodMaterial,
  );
  bench.position.set(-0.42, 0.46, 0);
  group.add(bench);

  const benchBack = new Mesh(
    new BoxGeometry(0.92, 0.38, 0.08),
    woodMaterial,
  );
  benchBack.position.set(-0.42, 0.68, -0.12);
  group.add(benchBack);

  const telescopeBase = new Mesh(
    new CylinderGeometry(0.05, 0.06, 0.62, 6),
    accentMaterial,
  );
  telescopeBase.position.set(0.56, 0.54, -0.1);
  group.add(telescopeBase);

  const telescopeBarrel = new Mesh(
    new CylinderGeometry(0.07, 0.09, 0.84, 8),
    accentMaterial.clone(),
  );
  accentMaterials.push(telescopeBarrel.material as MeshStandardMaterial);
  telescopeBarrel.position.set(0.74, 0.92, -0.08);
  telescopeBarrel.rotation.z = -0.58;
  telescopeBarrel.rotation.x = Math.PI / 2;
  group.add(telescopeBarrel);

  for (const x of [-0.96, 0.96]) {
    const mast = new Mesh(
      new CylinderGeometry(0.05, 0.06, 1.62, 6),
      woodMaterial,
    );
    mast.position.set(x, 1.06, -0.76);
    group.add(mast);

    const pennant = new Mesh(
      new PlaneGeometry(0.36, 0.72),
      new MeshStandardMaterial({
        color: '#fff7e7',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.14,
        roughness: 0.24,
        transparent: true,
        opacity: 0.92,
        side: DoubleSide,
      }),
    );
    accentMaterials.push(pennant.material as MeshStandardMaterial);
    pennant.position.set(x + 0.24, 1.18, -0.72);
    pennant.rotation.y = Math.PI / 2;
    pennants.push(pennant);
    group.add(pennant);
  }

  for (const [x, z] of [
    [-0.92, 0.66],
    [0.94, 0.66],
  ]) {
    const lantern = new Mesh(
      new SphereGeometry(0.1, 10, 10),
      new MeshStandardMaterial({
        color: '#fff1c8',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.24,
        roughness: 0.18,
      }),
    );
    lantern.position.set(x, 0.88, z);
    lantern.userData.baseY = lantern.position.y;
    accentMaterials.push(lantern.material as MeshStandardMaterial);
    lanterns.push(lantern);
    group.add(lantern);
  }

  const flowers = createFlowerPatch('#fff6da', accentColor, 0.68, 6);
  flowers.position.set(0.74, 0.02, 0.42);
  group.add(flowers);

  applyShadowPolicy(group);
  return {
    group,
    accentMaterials,
    lanterns,
    pennants,
  };
}

function createBirdLaunchDais(accentColor: string): {
  group: Group;
  glowMaterials: MeshStandardMaterial[];
  lanterns: Mesh[];
} {
  const group = new Group();
  const glowMaterials: MeshStandardMaterial[] = [];
  const lanterns: Mesh[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#7b8793',
    roughness: 0.92,
  });
  const trimMaterial = new MeshStandardMaterial({
    color: '#f1f8ff',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.14,
    roughness: 0.24,
  });
  glowMaterials.push(trimMaterial);

  const dais = new Mesh(
    new CylinderGeometry(1.18, 1.36, 0.18, 14),
    stoneMaterial,
  );
  dais.position.y = 0.1;
  group.add(dais);

  const ring = new Mesh(
    new TorusGeometry(0.88, 0.06, 8, 24),
    trimMaterial,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;
  group.add(ring);

  for (let index = 0; index < 3; index += 1) {
    const angle = (index / 3) * Math.PI * 2 + 0.4;
    const perch = new Mesh(
      new CylinderGeometry(0.05, 0.06, 1.12, 6),
      stoneMaterial,
    );
    perch.position.set(Math.cos(angle) * 0.58, 0.62, Math.sin(angle) * 0.58);
    group.add(perch);

    const perchGlow = new Mesh(
      new SphereGeometry(0.09, 10, 10),
      new MeshStandardMaterial({
        color: '#fff5d7',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.24,
        roughness: 0.18,
      }),
    );
    perchGlow.position.set(Math.cos(angle) * 0.58, 1.2, Math.sin(angle) * 0.58);
    perchGlow.userData.baseY = perchGlow.position.y;
    glowMaterials.push(perchGlow.material as MeshStandardMaterial);
    lanterns.push(perchGlow);
    group.add(perchGlow);
  }

  const centerBloom = new Mesh(
    new SphereGeometry(0.16, 10, 10),
    new MeshStandardMaterial({
      color: '#eaf8ff',
      emissive: new Color(accentColor),
      emissiveIntensity: 0.28,
      roughness: 0.16,
    }),
  );
  centerBloom.position.y = 0.54;
  glowMaterials.push(centerBloom.material as MeshStandardMaterial);
  group.add(centerBloom);

  applyShadowPolicy(group);
  return {
    group,
    glowMaterials,
    lanterns,
  };
}

function createGardenPool(accentColor: string): {
  group: Group;
  waterMaterials: MeshStandardMaterial[];
  trimMaterials: MeshStandardMaterial[];
} {
  const group = new Group();
  const waterMaterials: MeshStandardMaterial[] = [];
  const trimMaterials: MeshStandardMaterial[] = [];

  const stoneMaterial = new MeshStandardMaterial({
    color: '#837569',
    roughness: 0.92,
  });
  const waterMaterial = new MeshStandardMaterial({
    color: '#7ccdc0',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.04,
    transparent: true,
    opacity: 0.7,
  });
  waterMaterials.push(waterMaterial);

  const trimMaterial = new MeshStandardMaterial({
    color: '#eef8ef',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.16,
    roughness: 0.26,
  });
  trimMaterials.push(trimMaterial);

  const basin = new Mesh(
    new CylinderGeometry(1.02, 1.2, 0.24, 16),
    stoneMaterial,
  );
  basin.position.y = 0.12;
  group.add(basin);

  const water = new Mesh(
    new CylinderGeometry(0.86, 0.98, 0.08, 16),
    waterMaterial,
  );
  water.position.y = 0.21;
  group.add(water);

  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const petal = new Mesh(
      new SphereGeometry(0.12, 10, 10),
      trimMaterial,
    );
    petal.scale.set(1.45, 0.36, 0.82);
    petal.position.set(Math.cos(angle) * 0.38, 0.27, Math.sin(angle) * 0.38);
    petal.rotation.y = angle;
    group.add(petal);
  }

  applyShadowPolicy(group);
  return {
    group,
    waterMaterials,
    trimMaterials,
  };
}

function createRootArch(accentColor: string, scale = 1): {
  group: Group;
  glowMaterials: MeshStandardMaterial[];
} {
  const group = new Group();
  const glowMaterials: MeshStandardMaterial[] = [];
  const barkMaterial = new MeshStandardMaterial({
    color: '#503d33',
    roughness: 0.88,
  });
  const mossMaterial = new MeshStandardMaterial({
    color: '#6ca26f',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.08,
    roughness: 0.34,
  });
  glowMaterials.push(mossMaterial);

  for (const [x, rotation] of [
    [-0.54, -0.34],
    [0.54, 0.34],
  ]) {
    const root = new Mesh(
      new CylinderGeometry(0.12 * scale, 0.18 * scale, 2.3 * scale, 8),
      barkMaterial,
    );
    root.position.set(x * scale, 0.88 * scale, 0);
    root.rotation.z = rotation;
    group.add(root);
  }

  const bridge = new Mesh(
    new CylinderGeometry(0.08 * scale, 0.1 * scale, 1.36 * scale, 8),
    barkMaterial,
  );
  bridge.position.set(0, 1.62 * scale, 0);
  bridge.rotation.z = Math.PI / 2;
  group.add(bridge);

  const moss = new Mesh(
    new SphereGeometry(0.22 * scale, 10, 10),
    mossMaterial,
  );
  moss.scale.set(1.8, 0.42, 1.1);
  moss.position.set(0, 1.78 * scale, 0);
  group.add(moss);

  for (const [x, z] of [
    [-0.18, 0.18],
    [0.22, -0.1],
  ]) {
    const podMaterial = new MeshStandardMaterial({
      color: accentColor,
      emissive: new Color(accentColor),
      emissiveIntensity: 0.22,
      roughness: 0.24,
    });
    glowMaterials.push(podMaterial);
    const pod = new Mesh(
      new SphereGeometry(0.08 * scale, 10, 10),
      podMaterial,
    );
    pod.position.set(x * scale, 1.28 * scale, z * scale);
    pod.scale.y = 1.3;
    group.add(pod);
  }

  applyShadowPolicy(group);
  return { group, glowMaterials };
}

function createPennantPost(accentColor: string): {
  group: Group;
  accentMaterials: MeshStandardMaterial[];
  pennant: Mesh;
  lantern: Mesh;
} {
  const group = new Group();
  const accentMaterials: MeshStandardMaterial[] = [];
  const woodMaterial = new MeshStandardMaterial({
    color: '#8a745d',
    roughness: 0.84,
  });
  const pennantMaterial = new MeshStandardMaterial({
    color: accentColor,
    emissive: new Color(accentColor),
    emissiveIntensity: 0.16,
    roughness: 0.28,
    side: DoubleSide,
  });
  accentMaterials.push(pennantMaterial);

  const lanternMaterial = new MeshStandardMaterial({
    color: '#fff0c5',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.26,
    roughness: 0.22,
  });
  accentMaterials.push(lanternMaterial);

  const post = new Mesh(
    new CylinderGeometry(0.08, 0.1, 2.4, 8),
    woodMaterial,
  );
  post.position.y = 1.2;
  group.add(post);

  const crossbar = new Mesh(
    new BoxGeometry(0.72, 0.08, 0.08),
    woodMaterial,
  );
  crossbar.position.set(0.24, 2.08, 0);
  group.add(crossbar);

  const pennant = new Mesh(
    new PlaneGeometry(0.42, 0.7),
    pennantMaterial,
  );
  pennant.position.set(0.44, 1.72, 0.02);
  pennant.rotation.y = Math.PI / 2;
  group.add(pennant);

  const lantern = new Mesh(
    new SphereGeometry(0.1, 10, 10),
    lanternMaterial,
  );
  lantern.position.set(0.24, 1.64, 0);
  group.add(lantern);

  const baseFlowers = createFlowerPatch('#fff2d2', accentColor, 0.52, 4);
  baseFlowers.position.set(-0.12, 0.02, 0.18);
  group.add(baseFlowers);

  applyShadowPolicy(group);
  return {
    group,
    accentMaterials,
    pennant,
    lantern,
  };
}

function createWindingPath(
  scene: Scene,
  points: Array<[number, number]>,
  baseColor: string,
  accentColor: string,
  width = 2.8,
): {
  pathMaterials: MeshStandardMaterial[];
  trimMaterials: MeshStandardMaterial[];
} {
  const pathMaterials: MeshStandardMaterial[] = [];
  const trimMaterials: MeshStandardMaterial[] = [];

  for (let index = 0; index < points.length - 1; index += 1) {
    const [startX, startZ] = points[index];
    const [endX, endZ] = points[index + 1];
    const deltaX = endX - startX;
    const deltaZ = endZ - startZ;
    const length = Math.hypot(deltaX, deltaZ);
    const angle = Math.atan2(deltaX, deltaZ);
    const midX = (startX + endX) / 2;
    const midZ = (startZ + endZ) / 2;

    const pathMaterial = new MeshStandardMaterial({
      color: baseColor,
      roughness: 0.94,
    });
    const segmentWidth = width - index * 0.08;
    const pathPiece = new Mesh(
      new BoxGeometry(length + 0.68, 0.018, segmentWidth),
      pathMaterial,
    );
    pathPiece.position.set(midX, 0.006, midZ);
    pathPiece.rotation.y = angle;
    pathPiece.receiveShadow = true;
    scene.add(pathPiece);
    pathMaterials.push(pathMaterial);

    const trackMaterial = new MeshStandardMaterial({
      color: '#b89a74',
      roughness: 0.9,
    });
    const track = new Mesh(
      new BoxGeometry(Math.max(length - 0.12, 0.9), 0.012, segmentWidth * 0.56),
      trackMaterial,
    );
    track.position.set(midX, 0.014, midZ);
    track.rotation.y = angle;
    track.receiveShadow = true;
    scene.add(track);
    pathMaterials.push(trackMaterial);

    for (const side of [-1, 1]) {
      const trimMaterial = new MeshStandardMaterial({
        color: '#f7f0d6',
        emissive: new Color(accentColor),
        emissiveIntensity: 0.1,
        roughness: 0.26,
        transparent: true,
        opacity: 0.7,
      });
      const trim = new Mesh(
        new BoxGeometry(Math.max(length - 0.12, 0.9), 0.012, 0.22),
        trimMaterial,
      );
      trim.position.set(
        midX + Math.cos(angle) * side * (segmentWidth * 0.42),
        0.018,
        midZ - Math.sin(angle) * side * (segmentWidth * 0.42),
      );
      trim.rotation.y = angle;
      scene.add(trim);
      trimMaterials.push(trimMaterial);
    }

    for (const t of [0.3, 0.7]) {
      const stepMaterial = new MeshStandardMaterial({
        color: '#cab59b',
        roughness: 0.95,
      });
      const step = new Mesh(new SphereGeometry(0.16, 10, 10), stepMaterial);
      step.scale.set(1.4, 0.08, 1.08);
      step.position.set(startX + deltaX * t, 0.014, startZ + deltaZ * t);
      step.receiveShadow = true;
      scene.add(step);
      pathMaterials.push(stepMaterial);
    }

    for (const side of [-1, 1]) {
      const patch = createFlowerPatch('#fff4d8', accentColor, 0.42 + index * 0.04, 4);
      patch.position.set(
        midX + Math.cos(angle + Math.PI / 2) * (segmentWidth * 0.56) * side,
        0,
        midZ + Math.sin(angle + Math.PI / 2) * (segmentWidth * 0.56) * side,
      );
      scene.add(patch);
    }
  }

  return {
    pathMaterials,
    trimMaterials,
  };
}

function createTaskInteractable(
  taskId: string,
  object: Group,
  color: string,
  guideNpcId: string,
  options: {
    toast: string;
    focusTarget?: [number, number, number];
    focusStrength?: number;
  },
): Interactable {
  return {
    id: taskId,
    object,
    isActive(currentWorld) {
      return (
        !currentWorld.isTaskComplete(taskId) &&
        currentWorld.areTaskPrerequisitesMet(taskId)
      );
    },
    getPrompt(currentWorld) {
      if (
        currentWorld.isTaskComplete(taskId) ||
        !currentWorld.areTaskPrerequisitesMet(taskId)
      ) {
        return null;
      }
      return `E ${currentWorld.getTaskDefinition(taskId).displayName}`;
    },
    interact(context) {
      const result = context.world.completeTask(taskId);
      if (!result) {
        return;
      }

      context.audio.playTaskCue(result.kind, result.taskId);
      context.bloom.spawnBurst(object.position.clone(), color, 1.5);

      const stage = context.world.getRegionStage(result.regionId);
      const npc = context.world.getNpcDefinition(guideNpcId);
      const line = context.world.pickNpcDialogue(guideNpcId, stage);
      context.dialogue.show(
        npc.displayName,
        line,
        {
          speakerId: guideNpcId,
          accent: npc.accent,
          subtitle: npc.title ?? npc.role,
        },
      );
      context.audio.playDialogueLine(guideNpcId, line);
      context.hud.setToast(options.toast);
    },
    getFocusTarget() {
      if (options.focusTarget) {
        return new Vector3(
          options.focusTarget[0],
          options.focusTarget[1],
          options.focusTarget[2],
        );
      }
      return object.position;
    },
    getFocusStrength() {
      return options.focusStrength ?? 0.58;
    },
  };
}

function createTaskAnchor(
  position: [number, number, number],
  color: string,
): Group {
  const anchor = new Group();
  anchor.position.set(position[0], position[1], position[2]);
  const trimMaterial = new MeshStandardMaterial({
    color,
    emissive: new Color(color),
    emissiveIntensity: 0.26,
    roughness: 0.28,
  });
  const stoneMaterial = new MeshStandardMaterial({
    color: '#6a6058',
    roughness: 0.92,
  });

  const dais = new Mesh(
    new CylinderGeometry(0.36, 0.46, 0.018, 20),
    stoneMaterial,
  );
  dais.position.y = 0.006;

  const ring = new Mesh(
    new TorusGeometry(0.47, 0.016, 8, 24),
    trimMaterial,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;

  const innerRing = new Mesh(
    new TorusGeometry(0.26, 0.01, 6, 18),
    trimMaterial.clone(),
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.024;

  const core = new Mesh(
    new SphereGeometry(0.08, 10, 10),
    new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.58,
      roughness: 0.22,
    }),
  );
  core.position.y = 0.052;
  core.scale.y = 0.36;

  for (const [x, z, rotation] of [
    [-0.25, 0.07, -0.52],
    [0.25, 0.07, 0.52],
    [-0.14, -0.22, -2.4],
    [0.13, -0.21, 2.4],
  ]) {
    const petal = new Mesh(
      new SphereGeometry(0.055, 8, 8),
      trimMaterial.clone(),
    );
    petal.scale.set(1.3, 0.1, 0.7);
    petal.position.set(x, 0.018, z);
    petal.rotation.y = rotation;
    anchor.add(petal);
  }

  anchor.add(dais, ring, innerRing, core);
  return anchor;
}

function createFlower(color: string, glow: string, scale = 1): Group {
  const flower = new Group();

  const stem = new Mesh(
    new CylinderGeometry(0.05, 0.06, 0.75 * scale, 8),
    new MeshStandardMaterial({
      color: '#87b56a',
      roughness: 0.78,
    }),
  );
  stem.position.y = (0.38 * scale) / 1;

  const bloom = new Mesh(
    new SphereGeometry(0.16 * scale, 10, 10),
    new MeshStandardMaterial({
      color,
      emissive: new Color(glow),
      emissiveIntensity: 0.45,
      roughness: 0.32,
    }),
  );
  bloom.scale.y = 0.7;
  bloom.position.y = 0.74 * scale;

  const petalA = new Mesh(
    new SphereGeometry(0.08 * scale, 8, 8),
    new MeshStandardMaterial({
      color: '#fff7d8',
      emissive: new Color(glow),
      emissiveIntensity: 0.2,
      roughness: 0.22,
    }),
  );
  petalA.scale.set(1.4, 0.42, 0.7);
  petalA.position.set(-0.08 * scale, 0.72 * scale, 0.02 * scale);

  const petalB = petalA.clone();
  petalB.position.set(0.08 * scale, 0.72 * scale, -0.02 * scale);
  petalB.rotation.y = 1.2;

  flower.add(stem, petalA, petalB, bloom);
  return flower;
}

function createCritter(color: string, accent: string, scale = 0.4): Group {
  const critter = new Group();
  const body = new Mesh(
    new SphereGeometry(0.26 * scale, 10, 10),
    new MeshStandardMaterial({
      color,
      emissive: new Color(accent),
      emissiveIntensity: 0.48,
      roughness: 0.32,
    }),
  );
  body.scale.set(1.5, 1, 1);
  const head = new Mesh(
    new SphereGeometry(0.16 * scale, 10, 10),
    new MeshStandardMaterial({
      color: '#fff4d6',
      roughness: 0.42,
    }),
  );
  head.position.set(0.18 * scale, 0.04 * scale, 0.16 * scale);

  const tail = new Mesh(
    new SphereGeometry(0.11 * scale, 8, 8),
    new MeshStandardMaterial({
      color,
      emissive: new Color(accent),
      emissiveIntensity: 0.22,
      roughness: 0.28,
    }),
  );
  tail.scale.set(0.6, 0.4, 1.2);
  tail.position.set(-0.22 * scale, 0.02 * scale, -0.1 * scale);

  const earA = new Mesh(
    new ConeGeometry(0.04 * scale, 0.12 * scale, 8),
    new MeshStandardMaterial({
      color: '#fff8e0',
      roughness: 0.34,
    }),
  );
  earA.position.set(0.22 * scale, 0.18 * scale, 0.22 * scale);
  earA.rotation.z = -0.2;

  const earB = earA.clone();
  earB.position.z = 0.1 * scale;
  earB.rotation.z = 0.18;

  critter.add(body, head, tail, earA, earB);
  return critter;
}

function setVisibleFraction(groups: Group[], count: number): void {
  groups.forEach((group, index) => {
    const visible = index < count;
    group.visible = visible;
    if (visible) {
      group.scale.setScalar(1);
    }
  });
}

function setMeshGlowBase(mesh: Mesh, intensity: number): void {
  if (!(mesh.material instanceof MeshStandardMaterial)) {
    return;
  }

  mesh.userData.emissiveBase = intensity;
  mesh.material.emissiveIntensity = intensity;
}

function animateGroupGlow(group: Group, elapsed: number, amplitude = 0.16): void {
  let glowIndex = 0;
  const boost = (group.userData.glowBoost as number | undefined) ?? 1;

  group.traverse((child) => {
    if (!(child instanceof Mesh) || !(child.material instanceof MeshStandardMaterial)) {
      return;
    }

    const base = child.userData.emissiveBase as number | undefined;
    if (typeof base !== 'number') {
      return;
    }

    child.material.emissiveIntensity = Math.max(
      0,
      base * boost + Math.sin(elapsed + glowIndex * 0.55) * amplitude * boost,
    );
    glowIndex += 1;
  });
}

function setGroupGlow(group: Group, intensity: number): void {
  group.userData.glowBoost = intensity;
  group.traverse((child) => {
    if (!(child instanceof Mesh) || !(child.material instanceof MeshStandardMaterial)) {
      return;
    }

    const base = child.userData.emissiveBase as number | undefined;
    if (typeof base === 'number') {
      child.material.emissiveIntensity = base * intensity;
    }
  });
}

function buildImportedPortalArch(
  color: string,
  options: {
    targetHeight?: number;
    sparkleCount?: number;
    sparkleScale?: [number, number, number];
    surfaceOpacity?: number;
  } = {},
): ImportedPortalArchRig {
  const group = new Group();
  group.userData.glowBoost = 1;
  const imported = createImportedReviewFigure({
    ...getLiveImportedAssetModelSpec('review-scenery-arch-user', {
      targetHeight: options.targetHeight ?? 3.0,
      rootScale: [1.06, 1, 1],
      theme: createImportedTheme({
        skin: '#f2ead8',
        primary: '#7e7161',
        secondary: '#5f554c',
        accent: color,
        metal: '#c9c2b5',
        trim: '#fff0d3',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#8a8277',
        eyes: '#2f3436',
      }),
      allowGlow: true,
    }),
    fallback: buildBloomArch(color),
    bobAmplitude: 0,
    bobSpeed: 0,
    yaw: -0.04,
  });
  group.add(imported.group);

  const surface = createPortalSurface(color);
  (surface.material as MeshBasicMaterial).opacity = options.surfaceOpacity ?? 0.46;
  group.add(surface);

  const halo = new Mesh(
    new TorusGeometry(1.06, 0.035, 8, 44),
    new MeshStandardMaterial({
      color: '#fff7dd',
      emissive: new Color(color),
      emissiveIntensity: 0.44,
      transparent: true,
      opacity: 0.72,
      roughness: 0.28,
    }),
  );
  halo.position.set(0, 1.72, 0.03);
  halo.rotation.x = Math.PI / 2;
  halo.renderOrder = 3;
  setMeshGlowBase(halo, 0.44);

  const core = new Mesh(
    new SphereGeometry(0.2, 14, 14),
    new MeshStandardMaterial({
      color: '#fff6d9',
      emissive: new Color(color),
      emissiveIntensity: 0.74,
      transparent: true,
      opacity: 0.86,
      roughness: 0.18,
    }),
  );
  core.position.set(0, 1.72, 0.08);
  core.renderOrder = 4;
  setMeshGlowBase(core, 0.74);

  const sparkles = new Sparkles({
    count: options.sparkleCount ?? 22,
    scale: options.sparkleScale ?? [2.2, 3, 2.2],
    size: 4.8,
    speed: 0.48,
    opacity: 0.86,
    color,
    noise: [1.3, 1.5, 1.3],
  });
  sparkles.position.set(0, 1.72, 0);

  group.add(halo, core, sparkles);
  return { group, surface, sparkles, core, halo, imported };
}

function animateImportedPortalArch(
  portal: ImportedPortalArchRig,
  elapsed: number,
  activation: number,
): void {
  portal.imported.update(elapsed);
  portal.sparkles.visible = true;
  portal.sparkles.update(elapsed);
  portal.halo.rotation.z = elapsed * (0.26 + activation * 0.04);
  const pulse = 0.96 + Math.sin(elapsed * 2.2) * 0.05;
  portal.core.scale.setScalar(pulse);
  (portal.surface.material as MeshBasicMaterial).opacity = 0.3 + activation * 0.23;
  setGroupGlow(portal.group, activation);
}

function buildBloomArch(color: string): Group {
  const group = new Group();
  group.userData.glowBoost = 1;

  const vineMaterial = new MeshStandardMaterial({
    color: '#7f9451',
    roughness: 0.76,
  });
  const archMaterial = new MeshStandardMaterial({
    color,
    emissive: new Color(color),
    emissiveIntensity: 0.62,
    roughness: 0.38,
  });
  const petalMaterial = new MeshStandardMaterial({
    color: '#ffecc8',
    emissive: new Color(color),
    emissiveIntensity: 0.22,
    roughness: 0.28,
  });
  const seedMaterial = new MeshStandardMaterial({
    color: '#fff2c8',
    emissive: new Color(color),
    emissiveIntensity: 0.34,
    roughness: 0.18,
  });

  const rootLeft = new Mesh(
    new SphereGeometry(0.28, 10, 10),
    vineMaterial,
  );
  rootLeft.scale.set(1.1, 0.8, 1.2);
  rootLeft.position.set(-1.48, 0.16, 0);
  const rootRight = rootLeft.clone();
  rootRight.position.x = 1.48;
  group.add(rootLeft, rootRight);

  for (const x of [-1.45, 1.45]) {
    const stem = new Mesh(
      new CylinderGeometry(0.12, 0.18, 2.18, 10),
      vineMaterial,
    );
    stem.position.set(x, 1.06, 0);
    group.add(stem);

    const innerStem = new Mesh(
      new CylinderGeometry(0.05, 0.08, 1.88, 8),
      vineMaterial,
    );
    innerStem.position.set(x * 0.94, 1.18, 0.12);
    innerStem.rotation.z = x < 0 ? 0.12 : -0.12;
    group.add(innerStem);
  }

  const archOuter = new Mesh(
    new TorusGeometry(1.62, 0.16, 12, 42, Math.PI),
    archMaterial,
  );
  archOuter.rotation.z = Math.PI;
  archOuter.position.y = 1.86;
  setMeshGlowBase(archOuter, 0.62);

  const archInner = new Mesh(
    new TorusGeometry(1.32, 0.08, 10, 36, Math.PI),
    archMaterial.clone(),
  );
  archInner.rotation.z = Math.PI;
  archInner.position.y = 1.82;
  setMeshGlowBase(archInner, 0.46);

  const halo = new Mesh(
    new TorusGeometry(0.54, 0.05, 8, 24),
    archMaterial.clone(),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 1.72, 0);
  setMeshGlowBase(halo, 0.28);

  const bloomCore = new Mesh(
    new SphereGeometry(0.34, 18, 18),
    new MeshStandardMaterial({
      color: '#fff5dd',
      emissive: new Color(color),
      emissiveIntensity: 0.56,
      roughness: 0.18,
      transparent: true,
      opacity: 0.9,
    }),
  );
  bloomCore.position.set(0, 1.72, 0);
  setMeshGlowBase(bloomCore, 0.56);

  group.add(archOuter, archInner, halo, bloomCore);

  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 9) * Math.PI;
    const blossom = new Mesh(
      new SphereGeometry(0.11 + (index % 2) * 0.015, 10, 10),
      petalMaterial.clone(),
    );
    blossom.scale.y = 0.72;
    blossom.position.set(Math.cos(angle - Math.PI) * 1.62, 1.86 + Math.sin(angle) * 1.58, 0.1);
    setMeshGlowBase(blossom, 0.22 + (index % 3) * 0.04);
    group.add(blossom);
  }

  for (const [x, y, z] of [
    [-1.08, 1.2, 0.16],
    [-0.92, 2.32, -0.12],
    [0.92, 2.28, 0.14],
    [1.12, 1.18, -0.1],
  ]) {
    const leaf = new Mesh(
      new SphereGeometry(0.2, 10, 10),
      vineMaterial,
    );
    leaf.scale.set(1.45, 0.44, 0.88);
    leaf.position.set(x, y, z);
    leaf.rotation.z = x < 0 ? -0.52 : 0.52;
    group.add(leaf);
  }

  for (const x of [-0.62, 0, 0.62]) {
    const cord = new Mesh(
      new CylinderGeometry(0.012, 0.012, 0.42, 6),
      vineMaterial,
    );
    cord.position.set(x, 2.06, 0.02);
    group.add(cord);

    const seed = new Mesh(
      new SphereGeometry(0.09, 10, 10),
      seedMaterial.clone(),
    );
    seed.scale.y = 1.28;
    seed.position.set(x, 1.76, 0.02);
    setMeshGlowBase(seed, 0.34 + Math.abs(x) * 0.12);
    group.add(seed);
  }

  return group;
}
