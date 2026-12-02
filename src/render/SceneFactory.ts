import { createKeeperCottage, createGardenWell, createGateLantern } from './GroveLandmarks';
import { createGardenBarrow } from './GroveBarrow';
import { lampFootings } from './GroveJourney';
import { festivalFootings } from './BloomFestival';
import { fieldwork } from '../content/fieldwork';
import { createMillBothy } from './RidgeBothy';
import { createPottingBench } from './SunkenPottingBench';
import { createRidgeMill } from './RidgeMill';
import { createBirdStation } from './RidgeBirdStation';
import { createRidgeBridge, ridgeDeck } from './RidgeBridge';
import { brookFootprints } from './RidgeBrook';
import { addDeepPoolColliders } from './GardenPond';
import { createRidgeOutcrops } from './RidgeStone';
import {
  Color,
  MathUtils,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { aqueductPiers, springFootprints, createLotusFont, createPollinatorHall, createSluice } from './SunkenWaterworks';
import { createWaterWillows } from './SunkenWillows';
import { createAlderSprings, mossCrossingStones } from './MosslightSprings';
import { createHollowWoodland } from './MosslightWood';
import { createHollowMotes, createListeningTree, createMooncapShrine, createSpiritCocoon } from './MosslightLandmarks';
import { createGatePaving } from './GroveMasonry';
import { addGardenBoundary } from './ValleyTerrain';
import { createGroveWaygate } from './GroveWaygate';
import { disposeValleyScene } from './disposeValleyScene';
import { createGroveWoodland } from './GroveWoodland';
import { ValleyLandscape, getSunkenWaterLevels, getGardenTaskAge } from './ValleyLandscape';
import { Sparkles } from '@pmndrs/vanilla/core/Sparkles.js';
import { createWoodlandAnimal, type WoodlandSpecies } from '../assets/AnimalFactory';
import { createHummingbird, createPerchedCrow, type HummingbirdColor } from '../assets/GardenBirds';
import { BloomCharm } from '../entities/BloomCharm';
import { NPC } from '../entities/NPC';
import { AnimalActor } from '../entities/AnimalActor';
import type { Interactable } from '../entities/Interactable';
import { createLighting, type LightingRig } from './Lighting';
import { Palette } from './Materials';
import type { PortalSystem } from '../world/PortalSystem';
import type { WorldState } from '../world/WorldState';
import type { NpcDefinition, RegionSnapshot } from '../world/types';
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
import type { GameSceneId, RegionBundle, SceneRuntime } from './regions/types';

interface BuiltHeartGrove {
  bundle: RegionBundle;
  portalSpawn: Vector3;
  portalSurfaces: Mesh[];
}

interface PortalArchRig {
  group: Group;
  surface: Mesh;
  sparkles: Sparkles;
}

interface AtmosphereRig {
  lighting: LightingRig;
  terrainMaterial: MeshStandardMaterial;
}

const REGION_GUIDES: Record<string, string> = {
  sunken_garden: 'ferrin',
  cinder_meadow: 'ember',
  mosslight_hollow: 'lumen',
  cloudmill_ridge: 'tavi',
};

const WALKABLE_PLANE_Y = 1.1;
// The visible, irregular bank defines traversal. This outer clamp is a fallback for world coordinates.
const HUB_BOUNDS_HALF_EXTENT = 32;
const PORTAL_WORLD_BOUNDS_HALF_EXTENT = 59;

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

const returnGateOffsets: Record<PortalWorldSceneId, [number, number]> = {
  sunken_garden: [3, 12.5], cinder_meadow: [1.9, 14],
  mosslight_hollow: [2, 14.7], cloudmill_ridge: [0.5, 15],
};

function mountPortalWorldElevationSurfaces(
  elevationSurfaces: ElevationSurface[],
  sceneId: PortalWorldSceneId,
  center: Vector3,
): void {
  pushElevationSurface(elevationSurfaces, center.x, center.z, 6.4, 5.4, 1.13);
  const [x, z] = returnGateOffsets[sceneId];
  pushElevationSurface(elevationSurfaces, center.x + x, center.z + z, 2.7, 2.1, 1.14);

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

  if (sceneId === 'mosslight_hollow') {
    for (const stone of mossCrossingStones) elevationSurfaces.push({
      kind: 'box', x: center.x + stone.x, z: center.z + stone.z, halfX: stone.width * 0.46,
      halfZ: stone.depth * 0.48, rotation: stone.yaw, topY: WALKABLE_PLANE_Y + stone.height - 0.016, footing: 'stone',
    });
  }
  if (sceneId === 'cloudmill_ridge') {
    elevationSurfaces.push({
      kind: 'box', x: center.x + ridgeDeck.centerX, z: center.z + ridgeDeck.centerZ,
      halfX: ridgeDeck.halfX, halfZ: ridgeDeck.halfZ, topY: WALKABLE_PLANE_Y + ridgeDeck.top, footing: 'wood',
    });
  }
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
        { offset: [-0.25, -8.2], halfX: 2.55, halfZ: 1.9, topY: 1.14 },
      ];
    case 'cloudmill_ridge':
      return [
        { offset: [1.0, -2.85], halfX: 2.85, halfZ: 2.15, topY: 1.15 },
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
  scale = 1,
): void {
  const forecourt = createGatePaving(scale);
  forecourt.position.set(position[0], 0, position[2]);
  forecourt.rotation.y = rotation;
  applyShadowPolicy(forecourt);
  scene.add(forecourt);
}

function createHubSceneRuntime(world: WorldState, portal: PortalSystem): SceneRuntime {
  const scene = new Scene();
  const lighting = createLighting(scene);
  const interactables: Interactable[] = [];
  const npcs: NPC[] = [];
  const colliders: TraversalCollider[] = [];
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
  const landscape = new ValleyLandscape(scene, 'hub', new Vector3(), lighting, terrainMaterial);
  addGardenBoundary(colliders, 'hub', 0, 0);
  colliders.push(...lampFootings);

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
    },
  );
  bundles.set('heart_grove', heart.bundle);
  scene.add(createGroveWoodland(colliders));
  mountGroveLandmarks(scene, colliders);
  mountHubRegionPortals(
    scene,
    world,
    interactables,
    colliders,
    heart.portalSurfaces,
    tickers,
  );
  mountHubFlyingAccents(scene, interactables, ambientUpdaters, world);
  mountHubRoamingFauna(scene, interactables, ambientUpdaters, world);

  for (const npcDefinition of world
    .getNpcDefinitions()
    .filter((definition) => definition.regionId === 'heart_grove')) {
    const npc = createSceneNpc(npcDefinition);
    npcs.push(npc);
    interactables.push(npc);
    pushCircleCollider(colliders, npc.object.position.x, npc.object.position.z, 0.25);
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

  const invite = festivalGuests(scene, world, npcs, interactables, colliders);
  const defaultSpawn = new Vector3(0, 1.1, 13.6);
  const spawnFacingYaw = getSpawnFacingYaw(heart.portalSpawn, [0, 0, 0]);
  applySceneStageMood(
    scene,
    landscape,
    world.getRegionSnapshot('heart_grove'),
  );

  return {
    id: 'hub',
    setJourneyScene(phase) {
      landscape.setJourneyScene(phase);
      invite(phase === 'homecoming' || phase === 'farewell');
    },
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
    elevationSurfaces: [],
    applyRegion(regionId, snapshot) {
      bundles.get(regionId)?.apply(snapshot);
      if (regionId === 'heart_grove') {
        applySceneStageMood(scene, landscape, snapshot);
      }
    },
    getActiveRegionId() {
      return 'heart_grove';
    },
    tick(delta, elapsed, camera, _audio, gardener) {
      landscape.tick(delta, gardener);
      for (const tick of tickers) {
        tick(delta, elapsed, camera);
      }
      for (const updater of ambientUpdaters) {
        updater(delta, elapsed);
      }
    },
    dispose() {
      landscape.dispose();
      disposeValleyScene(scene);
    },
  };
}

// The four garden keepers visit in person. They retain their wardrobes, gestures and restored dialogue.
function festivalGuests(
  scene: Scene, world: WorldState, residents: NPC[], interactables: Interactable[], colliders: TraversalCollider[],
) {
  const places: Record<string, [number,number,number]> = {
    ferrin: [-2.77,0,8.48], ember: [2.65,0,6.13], lumen: [-4.69,0,-1.84], tavi: [3.76,0,-0.32],
  };
  const visitors: NPC[] = [];
  const footings: TraversalCollider[] = [...festivalFootings];
  let attending = false;
  return (active: boolean) => {
    if (attending === active) return;
    attending = active;
    if (active) {
      if (!visitors.length) {
        for (const definition of world.getNpcDefinitions()) {
          const position = places[definition.id];
          if (!position) continue;
          const npc = new NPC({...definition,position});
          npc.object.name = definition.displayName + ' at the Heart Tree';
          npc.object.userData.baseRotationY = Math.atan2(-position[0], 3.3 - position[2]);
          npc.applyStage(world.getNpcStage(npc.id));
          visitors.push(npc);
          scene.add(npc.object);
          footings.push({kind:'circle',x:position[0],z:position[2],radius:0.25});
        }
      }
      visitors.forEach(npc => { npc.object.visible = true; });
      residents.push(...visitors);
      interactables.push(...visitors);
      colliders.push(...footings);
    } else {
      for (const npc of visitors) {
        npc.object.visible = false;
        residents.splice(residents.indexOf(npc),1);
        interactables.splice(interactables.indexOf(npc),1);
      }
      for (const footing of footings) colliders.splice(colliders.indexOf(footing),1);
    }
  };
}

function createPortalWorldSceneRuntime(
  world: WorldState,
  _portal: PortalSystem,
  sceneId: PortalWorldSceneId,
): SceneRuntime {
  const scene = new Scene();
  const lighting = createLighting(scene);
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
  const landscape = new ValleyLandscape(scene, sceneId, new Vector3(...REGION_LAYOUTS[sceneId].center), lighting, terrainMaterial);

  const bundle = buildPortalWorldRegion(
    sceneId,
    scene,
    world,
    interactables,
    tickers,
    colliders,
  );
  addGardenBoundary(colliders, sceneId, bundle.center.x, bundle.center.z);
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
  // The path and first restoration landmark share the arrival frame with the guide.
  const arrivalViews: Record<PortalWorldSceneId, [number, number]> = {
    sunken_garden: [-9.1, 1.1], cinder_meadow: [1.3, 0.6],
    mosslight_hollow: [-1.8, 1.2], cloudmill_ridge: [0.34, -2.8],
  };
  const [lookX, lookZ] = arrivalViews[sceneId];
  const spawnFacingYaw = getSpawnFacingYaw(spawnPoint, [bundle.center.x + lookX, 0, bundle.center.z + lookZ]);

  for (const npcDefinition of world
    .getNpcDefinitions()
    .filter((definition) => definition.regionId === sceneId)) {
    const npc = createSceneNpc(npcDefinition);
    npcs.push(npc);
    interactables.push(npc);
    scene.add(npc.object);
    pushCircleCollider(colliders, npc.object.position.x, npc.object.position.z, 0.25);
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

  const taskSites = world.getTasksForRegion(sceneId).map(task => {
    const site = interactables.find(candidate => candidate.id === task.id)!;
    const position = site.object.getWorldPosition(new Vector3()).sub(bundle.center);
    const activity = fieldwork[task.id];
    const finish = activity?.kind === 'trail' ? activity.stops[activity.stops.length - 1] : [0, 0];
    return {id: task.id, x: position.x + finish[0], z: position.z + finish[1]};
  });
  landscape.configureSites(taskSites);
  applySceneStageMood(
    scene,
    landscape,
    world.getRegionSnapshot(sceneId),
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
    applyRegion(regionId, snapshot, gardener) {
      if (regionId === sceneId) {
        bundle.apply(snapshot);
        applySceneStageMood(scene, landscape, snapshot, gardener);
      }
    },
    getActiveRegionId() {
      return sceneId;
    },
    tick(delta, elapsed, camera) {
      landscape.tick(delta);
      bundle.tick?.(elapsed);
      for (const tick of tickers) {
        tick(delta, elapsed, camera);
      }
    },
    dispose() {
      landscape.dispose();
      disposeValleyScene(scene);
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
      return buildMosslightHollow(scene, world, interactables, tickers, colliders);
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
    portal: PortalArchRig;
    lantern: ReturnType<typeof createGateLantern>;
  }> = [];

  for (const sceneId of PORTAL_WORLD_SCENES) {
    const color = PORTAL_WORLD_COLORS[sceneId];
    const placement = HUB_PORTAL_PLACEMENTS[sceneId];
    mountPortalForecourt(scene, placement.position, placement.rotation, 0.86);
    const portal = buildPortalArch(color, {
        targetHeight: 3.08,
      sparkleCount: 28,
      sparkleScale: [2.4, 3.25, 2.4],
    });
    const arch = portal.group;
    portal.surface.userData.destination = sceneId;
    arch.position.set(...placement.position);
    arch.rotation.y = placement.rotation;
    arch.scale.setScalar(0.86);
    applyShadowPolicy(arch);
    scene.add(arch);
    portalSurfaces.push(portal.surface);
    addWaygateCollider(colliders, arch);
    const lantern = createGateLantern(color);
    lantern.group.position.set(1.76, 0, -0.80);
    arch.add(lantern.group);
    const foot = lantern.group.getWorldPosition(new Vector3());
    pushCircleCollider(colliders, foot.x, foot.z, 0.21);
    portalEntries.push({ sceneId, portal, lantern });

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
    portalEntries.forEach((entry) => {
      const stage = world.getRegionStage(entry.sceneId);
      const activation = stage === 'thriving' ? 1.18 : stage === 'awakening' ? 0.82 : 0.52;
      entry.lantern.setStage(stage);
      animatePortalArch(entry.portal, elapsed, activation);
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
  const [x, z] = returnGateOffsets[sceneId];
  const portalPosition = center.clone().add(new Vector3(x, 0, z));
  const arrivalOffset = sceneId === 'cloudmill_ridge' ? [-5.8, 9.1] : [-2.2, 6.7];
  const spawnPoint = center.clone().add(new Vector3(arrivalOffset[0], 1.1, arrivalOffset[1]));
  const outwardYaw = Math.atan2(x - arrivalOffset[0], z - arrivalOffset[1]);
  mountPortalForecourt(
    scene,
    [portalPosition.x, portalPosition.y, portalPosition.z],
    outwardYaw,
    0.94,
  );
  const portal = buildPortalArch(color, {
    targetHeight: 3.08,
    sparkleCount: 26,
    sparkleScale: [2.5, 3.25, 2.5],
  });
  const arch = portal.group;
  arch.position.copy(portalPosition);
  arch.rotation.y = outwardYaw;
  arch.scale.setScalar(0.94);
  applyShadowPolicy(arch);
  scene.add(arch);
  portalSurfaces.push(portal.surface);
  addWaygateCollider(colliders, arch);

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
      animatePortalArch(portal, elapsed, 0.94 + Math.sin(elapsed * 1.7) * 0.08);
    },
  });

  return spawnPoint;
}

interface PortalWorldFlyingAccent {
  id?: string;
  plumage: HummingbirdColor;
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
  cue: WoodlandSpecies;
  antlers?: boolean;
  moveSpeed?: number;
  bobAmplitude?: number;
  initialDelay?: number;
  loopDelay?: number;
  targetHeight?: number;
  path: Array<[number, number, number]>;
}

interface PortalWorldStaticAnimalSpec {
  id: string;
  label: string;
  toast: string;
  cue: WildlifeCueId;
  position: [number, number, number];
  rotation?: number;
  targetHeight: number;
}

function applySceneStageMood(
  scene: Scene,
  landscape: ValleyLandscape,
  snapshot: RegionSnapshot,
  gardener?: Vector3,
): void {
  const {stage, completionRatio} = snapshot;
  const ratio = Math.min(Math.max(completionRatio, 0), 1);
  const stageLift =
    stage === 'blighted' ? 0 : stage === 'awakening' ? 0.05 : 0.1;
  // The high-key pocket paintings and pale petals keep their detail as the gardens revive.
  const grove = snapshot.id === 'heart_grove';
  scene.userData.toneMappingExposure = 1.08 + (stageLift + ratio * 0.05) * (grove ? 1 : 0.37);
  scene.userData.bloomIntensityScale = grove
    ? 0.9 + stageLift * 1.3 + ratio * 0.18
    : 0.79 + ratio * 0.12;
  const groveThreshold = {blighted: 0.05, awakening: 0.01, thriving: -0.04};
  scene.userData.bloomThresholdLift = grove ? groveThreshold[stage] : 0.08 - stageLift * 0.25;

  landscape.setHealing(ratio, snapshot.completedTasks, gardener);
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
  const ambientUpdaters: Array<(delta: number, elapsed: number) => void> = [];

  switch (sceneId) {
    case 'sunken_garden':
      mountSunkenGardenScenery(scene, interactables, colliders, ambientUpdaters, center);
      break;
    case 'cinder_meadow':
      mountCinderMeadowScenery(scene, interactables, ambientUpdaters, center);
      break;
    case 'mosslight_hollow':
      mountMosslightHollowScenery(scene, interactables, colliders, ambientUpdaters, center);
      break;
    case 'cloudmill_ridge':
      mountCloudmillRidgeScenery(scene, interactables, colliders, ambientUpdaters, center);
      break;
  }

  tickers.push((delta, elapsed) => {
    for (const update of ambientUpdaters) {
      update(delta, elapsed);
    }
  });
}

function mountSunkenGardenScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  scene.add(createWaterWillows(center, colliders));
  addDeepPoolColliders(colliders,center.x,center.z);
  for (const ledge of springFootprints) {
    pushCircleCollider(colliders, center.x + ledge.x, center.z + ledge.z, ledge.radius);
  }
  for (const pier of aqueductPiers) {
    pushCircleCollider(colliders, center.x + pier.x, center.z + pier.z, 0.47);
  }

  mountPortalWorldFlyingAccents(scene, interactables, ambientUpdaters, center, [
    { id: 'sunken_hummingbird_mint', label: 'Greet the mint hummingbird', toast: 'The hummingbird flickered over the water with a soft flutter.', cue: 'hummingbird', plumage: 'jade', center: [-7.4, 1.4, 0.8], radiusX: 1.2, radiusZ: 0.7, speed: 1.0, phase: 0.4, targetHeight: 0.22 },
    { id: 'sunken_hummingbird_gold', label: 'Greet the gold hummingbird', toast: 'The gold hummingbird hummed above the fountain spray.', cue: 'hummingbird', plumage: 'gold', center: [6.8, 1.5, -4.8], radiusX: 1.0, radiusZ: 0.74, speed: 1.12, phase: 1.6, targetHeight: 0.22 },
    { id: 'sunken_hummingbird_rose', label: 'Greet the rose hummingbird', toast: 'The rose hummingbird hovered close, then zipped away.', cue: 'hummingbird', plumage: 'rose', center: [4.9, 1.2, -6.6], radiusX: 0.72, radiusZ: 0.5, speed: 1.2, phase: 2.1, targetHeight: 0.2 },
  ]);

  mountPortalWorldRoamingFauna(scene, interactables, ambientUpdaters, center, [
    {
      id: 'sunken_garden_deer',
      cue: 'deer',
      label: 'Greet the reed deer',
      toast: 'The deer snorted softly and stepped back toward the reeds.',
      targetHeight: 0.9,
      moveSpeed: 0.74,
      path: [
        [-11.8, 0.02, 8.36],
        [-9.4, 0.02, 10.8],
        [-5.4, 0.02, 11.6],
        [-3.2, 0.02, 8.6],
        [-5.8, 0.02, 6.32],
        [-11.8, 0.02, 8.36],
      ],
    },
    {
      id: 'sunken_garden_fox',
      cue: 'fox',
      label: 'Greet the reed fox',
      toast: 'The fox chirped and slipped through the reeds.',
      moveSpeed: 0.82,
      path: [
        [8.8, 0.02, -8.6],
        [13.75, 0.02, -7.55],
        [14.6, 0.02, -3.8],
        [11.2, 0.02, -1.6],
        [8.1, 0.02, -4.8],
        [8.8, 0.02, -8.6],
      ],
    },
  ]);
  const bench = createPottingBench();
  bench.position.set(center.x - 14.8,0,center.z + 9.46);
  bench.rotation.y = -0.24;
  scene.add(bench);
  pushBoxCollider(colliders,bench.position.x,bench.position.z,1.04,0.38,-bench.rotation.y);
}

function mountCinderMeadowScenery(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  mountPortalWorldFlyingAccents(scene, interactables, ambientUpdaters, center, [
    { id: 'cinder_hummingbird_ember', label: 'Greet the ember hummingbird', toast: 'The hummingbird shimmered through the warm meadow air.', cue: 'hummingbird', plumage: 'gold', center: [-11.2, 1.5, -5.8], radiusX: 1.1, radiusZ: 0.72, speed: 1.08, phase: 1.2, targetHeight: 0.22 },
  ]);
  mountPortalWorldStaticAnimals(scene, interactables, ambientUpdaters, center, [
    { id: 'cinder_perched_crow', label: 'Listen to the perched crow', toast: 'The crow gave a dry caw from the deadwood.', cue: 'crow', position: [-12.0, 2.85, -5.4], rotation: 0.7, targetHeight: 0.44 },
  ]);
}

function mountMosslightHollowScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  const springs = createAlderSprings(center, colliders);
  scene.add(createHollowWoodland(center, colliders), springs.group);
  ambientUpdaters.push(delta => springs.update(delta, scene.userData.reducedMotion));

  mountPortalWorldFlyingAccents(scene, interactables, ambientUpdaters, center, [
    { id: 'hollow_hummingbird_rose', label: 'Greet the hollow hummingbird', toast: 'The hummingbird fluttered between the lantern caps.', cue: 'hummingbird', plumage: 'rose', center: [-5.6, 1.42, 2.8], radiusX: 1.0, radiusZ: 0.72, speed: 1.08, phase: 0.8, targetHeight: 0.2 },
    { id: 'hollow_hummingbird_mint', label: 'Greet the green hummingbird', toast: 'The green hummingbird answered with a tiny wing trill.', cue: 'hummingbird', plumage: 'jade', center: [9.4, 1.68, -5.8], radiusX: 1.0, radiusZ: 0.7, speed: 1.02, phase: 2.4, targetHeight: 0.22 },
  ]);
  mountPortalWorldStaticAnimals(scene, interactables, ambientUpdaters, center, [
    { id: 'hollow_perched_crow', label: 'Listen to the watchful crow', toast: 'The crow clicked once from its silver alder bough.', cue: 'crow', position: [12.0, 2.68, -6.6], rotation: -0.45, targetHeight: 0.42 },
  ]);

  mountPortalWorldRoamingFauna(scene, interactables, ambientUpdaters, center, [
    {
      id: 'mosslight_hollow_wolf',
      cue: 'wolf',
      label: 'Listen to the mist wolf',
      toast: 'The wolf answered with a soft, distant howl.',
      targetHeight: 0.94,
      moveSpeed: 0.78,
      path: [
        [9.4, 0.02, 7.8],
        [12.6, 0.02, 10.6],
        [12.4, 0.02, 14.0],
        [10.9, 0.02, 16.4],
        [7.6, 0.02, 13.2],
        [9.4, 0.02, 7.8],
      ],
    },
    {
      id: 'mosslight_hollow_fox',
      cue: 'fox',
      label: 'Greet the moss fox',
      toast: 'The fox circled once and vanished into the lantern grass.',
      targetHeight: 0.86,
      moveSpeed: 0.8,
      path: [
        [-13.4, 0.02, 9.8],
        [-15.8, 0.02, 12.9],
        [-15.9, 0.02, 15.2],
        [-13.2, 0.02, 16.5],
        [-9.4, 0.02, 15.2],
        [-9.8, 0.02, 11.2],
        [-13.4, 0.02, 9.8],
      ],
    },
    {
      id: 'mosslight_hollow_deer',
      cue: 'deer',
      label: 'Greet the mooncap deer',
      toast: 'The deer dipped its head beside the mooncap ring.',
      targetHeight: 0.9,
      moveSpeed: 0.72,
      path: [
        [-4.6, 0.02, -3.6],
        [-1.8, 0.02, -3.3],
        [1.4, 0.02, -1.2],
        [-1.1, 0.02, 2.8],
        [-6.0, 0.02, 1.4],
        [-4.6, 0.02, -3.6],
      ],
    },
  ]);
}

function mountCloudmillRidgeScenery(
  scene: Scene,
  interactables: Interactable[],
  colliders: TraversalCollider[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
): void {
  scene.add(createRidgeOutcrops(center, colliders));
  for (const ledge of brookFootprints) pushCircleCollider(colliders,center.x+ledge.x,center.z+ledge.z,ledge.radius);

  mountPortalWorldFlyingAccents(scene, interactables, ambientUpdaters, center, [
    { id: 'cloud_hummingbird_gold', label: 'Greet the sky hummingbird', toast: 'The sky hummingbird zipped through the lift current.', cue: 'hummingbird', plumage: 'gold', center: [-5.4, 2.0, -2.8], radiusX: 1.3, radiusZ: 0.9, speed: 0.98, phase: 0.6, targetHeight: 0.22 },
    { id: 'cloud_hummingbird_blue', label: 'Greet the ridge hummingbird', toast: 'The ridge hummingbird fluttered above the rope route.', cue: 'hummingbird', plumage: 'jade', center: [-5.5, 1.45, 3.6], radiusX: 1.4, radiusZ: 0.82, speed: 1.16, phase: 2.0, targetHeight: 0.22 },
  ]);
  mountPortalWorldStaticAnimals(scene, interactables, ambientUpdaters, center, [
    { id: 'cloud_perched_crow', label: 'Listen to the lookout crow', toast: 'The crow called once from the lookout post.', cue: 'crow', position: [8.152, 1.87, -2.352], rotation: 0.35, targetHeight: 0.42 },
  ]);

  mountPortalWorldRoamingFauna(scene, interactables, ambientUpdaters, center, [
    {
      id: 'cloudmill_ridge_deer',
      cue: 'deer',
      antlers: true,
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
}

function mountPortalWorldFlyingAccents(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
  flyers: PortalWorldFlyingAccent[],
): void {
  const mounted = flyers.map((flyer, index) => {
    const bird = createHummingbird(flyer.plumage, flyer.targetHeight);
    bird.group.position.set(
      center.x + flyer.center[0],
      flyer.center[1],
      center.z + flyer.center[2],
    );
    scene.add(bird.group);
    if (flyer.id && flyer.label && flyer.toast && flyer.cue) {
      interactables.push(createWildlifeInteractable({
        id: flyer.id,
        label: flyer.label,
        toast: flyer.toast,
        cue: flyer.cue,
      }, bird.group, bird.greet));
    }
    return {
      ...flyer,
      bird,
      center: new Vector3(center.x + flyer.center[0], flyer.center[1], center.z + flyer.center[2]),
      phase: flyer.phase + index * 0.27,
    };
  });

  ambientUpdaters.push((_delta, elapsed) => {
    mounted.forEach((flyer) => {
      flyer.bird.update(elapsed + flyer.phase, scene.userData.reducedMotion);
      const heading = elapsed * flyer.speed + flyer.phase;
      const nextX = flyer.center.x + Math.cos(heading) * flyer.radiusX;
      const nextZ = flyer.center.z + Math.sin(heading * 1.07) * flyer.radiusZ;
      flyer.bird.group.position.set(
        nextX,
        flyer.center.y + Math.sin(heading * 1.8) * 0.1,
        nextZ,
      );
      const tangentX = -Math.sin(heading) * flyer.radiusX;
      const tangentZ = Math.cos(heading * 1.07) * flyer.radiusZ * 1.07;
      flyer.bird.group.rotation.y = Math.atan2(tangentX, tangentZ);
      flyer.bird.group.rotation.z = Math.sin(heading * 1.4) * 0.08;
    });
  });
}

function mountPortalWorldStaticAnimals(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
  animals: PortalWorldStaticAnimalSpec[],
): void {
  for (const animal of animals) {
    const bird = createPerchedCrow(animal.targetHeight);
    bird.group.rotation.y = animal.rotation ?? 0;
    bird.group.position.set(
      center.x + animal.position[0],
      animal.position[1],
      center.z + animal.position[2],
    );
    applyShadowPolicy(bird.group);
    scene.add(bird.group);
    ambientUpdaters.push((_delta, elapsed) => bird.update(elapsed, scene.userData.reducedMotion));
    interactables.push(createWildlifeInteractable(animal, bird.group, bird.greet));
  }
}

function mountPortalWorldRoamingFauna(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  center: Vector3,
  fauna: PortalWorldRoamingAnimalSpec[],
): void {
  const animals = fauna.map((spec, index) => {
    const visual = createWoodlandAnimal(spec.cue, spec.targetHeight, {antlers: spec.antlers});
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
    interactables.push(createWildlifeInteractable(spec, actor.object, () => actor.greet()));
    return {
      actor,
      path,
      loopDelay: spec.loopDelay ?? 3.2 + index * 0.6,
    };
  });

  ambientUpdaters.push((delta, elapsed) => {
    animals.forEach((animal) => {
      animal.actor.update(delta, elapsed, scene.userData.reducedMotion);
      if (!animal.actor.isActive) {
        animal.actor.startPath(animal.path, animal.loopDelay);
      }
    });
  });
}

function createWildlifeInteractable(
  spec: {id: string; label: string; toast: string; cue: WildlifeCueId},
  object: Group,
  greet: () => void,
): Interactable {
  return {
    id: spec.id,
    object,
    isActive: () => object.visible,
    getPrompt: () => object.visible ? `E ${spec.label}` : null,
    interact(context) {
      greet();
      context.recordCreatureInteraction(spec.id);
      context.audio.playReviewAnimalCue(spec.cue);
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

function mountGroveLandmarks(scene: Scene, colliders: TraversalCollider[]) {
  const well = createGardenWell();
  well.position.set(-14.1, 0, 11.4);
  well.rotation.y = -0.36;
  const cottage = createKeeperCottage();
  cottage.position.set(12.1, 0, -13.8);
  cottage.rotation.y = -0.52;
  cottage.scale.setScalar(1.25);
  const barrow = createGardenBarrow();
  barrow.position.set(12.67, 0.012, -11.22);
  barrow.rotation.y = 0.75;
  scene.add(well, cottage, barrow);
  pushCircleCollider(colliders, well.position.x, well.position.z, 0.71);
  pushBoxCollider(colliders, cottage.position.x, cottage.position.z, 1.56, 1.34, -cottage.rotation.y);
  const cask = cottage.localToWorld(new Vector3(1.53, 0, 0.38));
  pushCircleCollider(colliders, cask.x, cask.z, 0.30);
  pushBoxCollider(colliders, barrow.position.x, barrow.position.z, 0.33, 0.88, -barrow.rotation.y);
}

function mountHubFlyingAccents(
  scene: Scene,
  interactables: Interactable[],
  ambientUpdaters: Array<(delta: number, elapsed: number) => void>,
  world: WorldState,
): void {
  const flyers = [
    {
      id: 'hub_sunken_hummingbird',
      unlockRegion: 'sunken_garden',
      label: 'Greet the grove hummingbird',
      toast: 'The hummingbird fluttered back from the restored water path.',
      plumage: 'gold',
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
      plumage: 'rose',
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
      plumage: 'jade',
      center: [-8.8, 1.42, -6.4] as [number, number, number],
      radiusX: 1.15,
      radiusZ: 0.78,
      speed: 1.18,
      phase: 2.2,
    },
  ] as const;
  const mounted = flyers.map((spec) => {
    const bird = createHummingbird(spec.plumage, 0.22);
    bird.group.position.set(...spec.center);
    bird.group.visible = false;
    scene.add(bird.group);
    interactables.push(createWildlifeInteractable({
      id: spec.id,
      label: spec.label,
      toast: spec.toast,
      cue: 'hummingbird',
    }, bird.group, bird.greet));
    return {
      ...spec,
      bird,
      center: new Vector3(...spec.center),
    };
  });

  ambientUpdaters.push((_delta, elapsed) => {
    mounted.forEach((flyer, index) => {
      const visible = world.getRegionStage(flyer.unlockRegion) === 'thriving';
      flyer.bird.group.visible = visible;
      if (!visible) {
        return;
      }
      flyer.bird.update(elapsed + flyer.phase, scene.userData.reducedMotion);
      const heading = elapsed * flyer.speed + flyer.phase + index * 0.42;
      const nextX = flyer.center.x + Math.cos(heading) * flyer.radiusX;
      const nextZ = flyer.center.z + Math.sin(heading * 1.08) * flyer.radiusZ;
      flyer.bird.group.position.set(
        nextX,
        flyer.center.y + Math.sin(heading * 1.9) * 0.08,
        nextZ,
      );
      const tangentX = -Math.sin(heading) * flyer.radiusX;
      const tangentZ = Math.cos(heading * 1.08) * flyer.radiusZ * 1.08;
      flyer.bird.group.rotation.y = Math.atan2(tangentX, tangentZ);
      flyer.bird.group.rotation.z = Math.sin(heading * 1.5) * 0.08;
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
      cue: 'deer' as WoodlandSpecies,
      label: 'Greet the grove deer',
      toast: 'The deer snorted softly beside the restored water path.',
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
      cue: 'fox' as WoodlandSpecies,
      label: 'Greet the returning fox',
      toast: 'The fox chirped from the warm grove grass.',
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
      cue: 'wolf' as WoodlandSpecies,
      label: 'Listen to the grove wolf',
      toast: 'The wolf gave a quiet, echoing howl.',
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
      cue: 'deer' as WoodlandSpecies,
      label: 'Greet the sky-route deer',
      toast: 'The deer lifted its head toward the reopened sky route.',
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
    const height = spec.cue === 'wolf' ? 0.96 : spec.cue === 'deer' ? 0.90 : 0.84;
    const visual = createWoodlandAnimal(spec.cue, height, {antlers: spec.unlockRegion === 'cloudmill_ridge'});
    visual.object.scale.setScalar(0.98 - index * 0.035);
    applyShadowPolicy(visual.object);
    const actor = new AnimalActor(visual, spec.speed, spec.bobAmplitude);
    const path = spec.path.map(([x, y, z]) => new Vector3(x, y, z));
    actor.setPosition(path[0]);
    actor.object.rotation.y = index === 1 ? -1.2 : 0.8;
    actor.object.visible = false;
    scene.add(actor.object);
    interactables.push(createWildlifeInteractable(spec, actor.object, () => actor.greet()));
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
      entry.actor.update(delta, elapsed, scene.userData.reducedMotion);
      if (!entry.actor.isActive) {
        entry.actor.startPath(entry.path, entry.loopDelay);
      }
    });
  });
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
  const { lighting, terrainMaterial } = atmosphere;
  const { heartGlow } = lighting;

  pushCircleCollider(colliders, center.x, center.z, 1.68);

  const portalSpawn = new Vector3(-17.2, 1.1, 2.8);
  const portalSurfaces: Mesh[] = [];
  const arrivalPortal = buildPortalArch('#9fe6ff', {
    targetHeight: 3.0,
    sparkleCount: 24,
    sparkleScale: [2.4, 3.2, 2.4],
  });
  const arrivalPortalPosition = new Vector3(portalSpawn.x - 0.3, -0.08, portalSpawn.z - 3.02);
  arrivalPortal.group.position.copy(arrivalPortalPosition);
  arrivalPortal.group.rotation.y = Math.atan2(-0.30, -3.02);
  mountPortalForecourt(
    scene,
    [
      arrivalPortal.group.position.x,
      arrivalPortal.group.position.y,
      arrivalPortal.group.position.z,
    ],
    arrivalPortal.group.rotation.y,
    0.9,
  );
  portalSurfaces.push(arrivalPortal.surface);
  applyShadowPolicy(arrivalPortal.group);
  scene.add(arrivalPortal.group);
  addWaygateCollider(colliders, arrivalPortal.group);

  const exitPortal = buildPortalArch('#ffd98e', {
    targetHeight: 3.16,
    sparkleCount: 28,
    sparkleScale: [2.6, 3.4, 2.6],
  });
  exitPortal.group.position.set(7.6, -0.06, 6.2);
  exitPortal.group.rotation.y = Math.atan2(1.7, -0.8);
  mountPortalForecourt(
    scene,
    [exitPortal.group.position.x, exitPortal.group.position.y, exitPortal.group.position.z],
    exitPortal.group.rotation.y,
    0.92,
  );
  portalSurfaces.push(exitPortal.surface);
  applyShadowPolicy(exitPortal.group);
  scene.add(exitPortal.group);
  addWaygateCollider(colliders, exitPortal.group);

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
        ? 'E Leave through the Bloom Arch'
        : `E Visit the Bloom Arch (${summary.thrivingRegions}/${summary.totalRegions} gardens restored)`;
    },
    getFocusTarget: () => exitPortal.group.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.92,
    interact(context) {
      const summary = context.world.getValleySummary();
      if (summary.thrivingRegions !== summary.totalRegions) {
        context.audio.playReleaseTone();
        context.beginPortalTransition('exit', context.playerSpeed, { early: true });
        return;
      }

      context.audio.playReleaseTone();
      context.beginPortalTransition('exit', context.playerSpeed);
    },
  });

  tickers.push((_delta, elapsed) => {
    const summary = world.getValleySummary();
    animatePortalArch(
      arrivalPortal,
      elapsed,
      portal.hasReturnPortal() || portal.context.fromPortal ? 1.08 : 0.76,
    );
    animatePortalArch(
      exitPortal,
      elapsed,
      summary.thrivingRegions === summary.totalRegions ? 1.24 : 0.44,
    );

  });

  return {
    portalSpawn,
    bundle: {
      center,
      apply(snapshot) {
        const ratio = snapshot.completionRatio;
        terrainMaterial.color.copy(
          new Color('#2f4f35').lerp(new Color('#72945a'), ratio * 0.84),
        );
        heartGlow.intensity =
          snapshot.stage === 'blighted'
            ? 1
            : snapshot.stage === 'awakening'
              ? 1.65
              : 2.35;
        heartGlow.color.copy(
          new Color(Palette.heartGlow).lerp(new Color('#fff2b8'), ratio * 0.72),
        );

        setGroupGlow(
          exitPortal.group,
          snapshot.stage === 'thriving' ? 1.25 : 0.45 + ratio * 0.5,
        );
        arrivalPortal.group.visible = true;
        arrivalPortal.surface.visible = true;
        arrivalPortal.sparkles.visible = true;
        exitPortal.surface.visible = true;
        exitPortal.sparkles.visible = true;
      },
    },
    portalSurfaces,
  };
}

function buildSunkenGarden(
  scene: Scene,
  _world: WorldState,
  interactables: Interactable[],
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  colliders: TraversalCollider[],
): RegionBundle {
  const center = new Vector3(...REGION_LAYOUTS.sunken_garden.legacyCenter);
  const landmarks = {
    gate: expandAroundCenter(center, [16.6, 0, -13.4]),
    nursery: expandAroundCenter(center, [23.8, 0, -11.9]),
    hall: expandAroundCenter(center, [29, 0, -16.2]),
  };
  const gate = createSluice();
  const font = createLotusFont();
  const hall = createPollinatorHall();
  const sites = [
    { anchor: gate.group, position: landmarks.gate, yaw: 1.71, height: 1.5, task: 'repair_irrigation', outlet: [1.49, -0.74],
      color: '#8de3d0', toast: 'Water surged back into the Sunken Garden.' },
    { anchor: font.group, position: landmarks.nursery, yaw: 0, height: 0.72, task: 'plant_lotus_seeds', outlet: [3.66, 1.88],
      color: '#ffbfd1', toast: 'The flooded beds burst into bloom.' },
    { anchor: hall.group, position: landmarks.hall, yaw: -0.20, height: 1.3, task: 'free_pollinators', outlet: [0.54, 1.23],
      color: '#ffe18f', toast: 'The bees returned and the greenhouse woke up.' },
  ];
  for (const site of sites) {
    site.anchor.position.fromArray(site.position);
    site.anchor.rotation.y = site.yaw;
    scene.add(site.anchor);
    const task = createTaskInteractable(site.task, site.anchor, site.color, REGION_GUIDES.sunken_garden,
      { toast: site.toast, focusStrength: 0.68 });
    task.getRestorationFocus = () => site.anchor.position.clone().add(new Vector3(site.outlet[0], -0.82, site.outlet[1]));
    task.getFocusTarget = () => site.anchor.position.clone().add(new Vector3(0, site.height, 0));
    interactables.push(task);
  }
  pushBoxCollider(colliders, landmarks.gate[0], landmarks.gate[2], 1.34, 0.47, -gate.group.rotation.y);
  pushCircleCollider(colliders, landmarks.nursery[0], landmarks.nursery[2], 1.03);
  pushBoxCollider(colliders, landmarks.hall[0], landmarks.hall[2], 1.17, 0.99, -hall.group.rotation.y);
  const updateWaterworks = () => {
    const levels = getSunkenWaterLevels(scene);
    if (!levels) return;
    gate.restore(levels[0]);
    font.plant(levels[1]);
    hall.release(levels[2]);
  };
  tickers.push((_delta, elapsed) => {
    updateWaterworks();
    hall.tick(elapsed);
  });

  return {center, apply: updateWaterworks};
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
  const center = new Vector3(...REGION_LAYOUTS.mosslight_hollow.center);
  const mooncaps = createMooncapShrine();
  const spirit = createSpiritCocoon();
  const tree = createListeningTree();
  const lights = createHollowMotes();
  lights.position.copy(center);
  scene.add(lights);

  const mountTask = (
    id: string, prop: Group, x: number, z: number, radius: number,
    focusHeight: number, color: string, toast: string,
  ) => {
    prop.position.set(center.x + x, 0, center.z + z);
    scene.add(prop);
    pushCircleCollider(colliders, prop.position.x, prop.position.z, radius);
    interactables.push(createTaskInteractable(id, prop, color, REGION_GUIDES.mosslight_hollow, {
      toast, focusTarget: [prop.position.x, focusHeight, prop.position.z], focusStrength: 0.70,
    }));
  };
  mountTask('awaken_fungi_lanterns', mooncaps.group, -3.968, 0.496, 0.98, 1.06, '#8ff0b2',
    'The lantern fungi began glowing through the hollow.');
  mountTask('free_forest_spirit', spirit.group, 4.464, -1.86, 0.73, 1.30, '#9fe8d7',
    'The forest spirit unfurled and scattered soft spores through the grove.');
  mountTask('listen_to_whisper_tree', tree.group, -0.25, -8.2, 1.13, 2.35, '#aef8cf',
    'The Whisper Tree answered and the hollow brightened all at once.');

  lights.visible = world.isTaskComplete('free_forest_spirit');
  lights.material.opacity = 0;
  let lastMooncapAge = Number.NaN;
  let lastSongAge = Number.NaN;
  tickers.push((_delta, elapsed) => {
    const fungiAge = getGardenTaskAge(scene, 'awaken_fungi_lanterns');
    const songAge = getGardenTaskAge(scene, 'listen_to_whisper_tree');
    if (fungiAge !== lastMooncapAge) mooncaps.wake(fungiAge);
    if (songAge !== lastSongAge) tree.listen(songAge);
    lastMooncapAge = fungiAge;
    lastSongAge = songAge;

    const flight = spirit.animate(elapsed, getGardenTaskAge(scene, 'free_forest_spirit'), scene.userData.reducedMotion);
    if (lights.visible) {
      lights.material.opacity = 0.85 * flight;
      lights.rotation.y = elapsed * 0.037;
      lights.position.y = 0.12 * Math.sin(elapsed * 0.86);
    }
  });
  return {
    center,
    apply(snapshot) {
      lights.visible = snapshot.completedTasks.includes('free_forest_spirit');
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
  const regionGuide = REGION_GUIDES.cloudmill_ridge;
  const landmarks = {
    windmill: expandAroundCenter(center, [20.8, 0, 15.6]),
    ropeRoute: expandAroundCenter(center, [15.8, 0, 22.2]),
    birds: expandAroundCenter(center, [25.8, 0, 20.8]),
    lookout: expandAroundCenter(center, [25.8, 0, 14.7]),
  };

  const windmillAnchor = new Group();
  windmillAnchor.position.fromArray(landmarks.windmill);
  const windmill = createRidgeMill();
  windmillAnchor.add(windmill.group);
  scene.add(windmillAnchor);
  pushCircleCollider(colliders, landmarks.windmill[0], landmarks.windmill[2], 1.57);

  const ropeAnchor = new Group();
  ropeAnchor.position.fromArray(landmarks.ropeRoute);
  const ropeBridge = createRidgeBridge(world.isTaskComplete('mend_rope_route'));
  ropeAnchor.add(ropeBridge.group);
  scene.add(ropeAnchor);
  for (const side of [-1, 1]) {
    pushBoxCollider(colliders, landmarks.ropeRoute[0]+2.22, landmarks.ropeRoute[2]+side*0.69, 2.23, 0.04);
  }

  const birdsAnchor = new Group();
  birdsAnchor.position.set(...landmarks.birds);
  const station = createBirdStation();
  birdsAnchor.add(station.group);
  scene.add(birdsAnchor);
  pushBoxCollider(colliders, landmarks.birds[0], landmarks.birds[2], 0.85, 0.15);

  const bothy = createMillBothy();
  bothy.position.fromArray(landmarks.lookout);
  scene.add(bothy);
  pushBoxCollider(colliders,bothy.position.x,bothy.position.z,1.36,1.04);
  pushCircleCollider(colliders,bothy.position.x+0.96,bothy.position.z+1.74,0.065);

  const flock = [
    {plumage: 'jade', radius: 2.9, phase: 0, height: 3.9, speed: 0.92},
    {plumage: 'rose', radius: 3.2, phase: 1.2, height: 4.15, speed: 1.06},
    {plumage: 'gold', radius: 3.45, phase: 2.4, height: 4.0, speed: 0.98},
    {plumage: 'jade', radius: 3.9, phase: 3.1, height: 4.45, speed: 1.12},
  ] as const;
  const birds = flock.map(entry => {
    const bird = createHummingbird(entry.plumage, 0.24);
    scene.add(bird.group);
    return {...entry, bird};
  });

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

  tickers.push((delta, elapsed) => {
    const flight = MathUtils.smoothstep(getGardenTaskAge(scene, 'guide_birds_skyward'), 0, 3.7);
    windmill.update(delta, world.isTaskComplete('restart_windmill'));
    ropeBridge.update(getGardenTaskAge(scene, 'mend_rope_route'), delta);
    birds.forEach((entry, index) => {
      entry.bird.update(elapsed + entry.phase, scene.userData.reducedMotion);
      const angle = elapsed * entry.speed + entry.phase + index * 0.22;
      const radius = 0.72 + (entry.radius - 0.72) * flight;
      const height = 1.17 + (entry.height - 1.17) * flight;
      entry.bird.group.rotation.y = Math.atan2(-Math.sin(angle), 0.749 * Math.cos(angle * 1.04));
      entry.bird.group.position.set(
        birdsAnchor.position.x + Math.cos(angle) * radius,
        height + Math.sin(elapsed * (1.6 + index * 0.14) + entry.phase) * 0.22,
        birdsAnchor.position.z + Math.sin(angle * 1.04) * (radius * 0.72),
      );
    });
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      windmill.heal(ratio);
      station.glass.emissiveIntensity = 0.12 + ratio * 0.31;
    },
  };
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


function createPortalSurface(color: string): Mesh {
  const width = 0.90, shoulder = 1.63, bottom = 0.13;
  const shape = new Shape();
  shape.moveTo(-width, bottom);
  shape.lineTo(width, bottom);
  shape.lineTo(width, shoulder);
  shape.absarc(0, shoulder, width, 0, Math.PI, false);
  shape.closePath();
  const geometry = new ShapeGeometry(shape, 24);
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, positions.getX(i) / (2 * width) + 0.5, (positions.getY(i) - bottom) / (shoulder + width - bottom));
  }
  const surface = new Mesh(geometry, new MeshBasicMaterial({color, side: DoubleSide}));
  surface.userData.portalAccent = color;
  surface.renderOrder = 2;
  return surface;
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
  const focusOffset = options.focusTarget
    ? new Vector3(...options.focusTarget).sub(object.position) : null;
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
          fieldCaption: true,
          accent: npc.accent,
          subtitle: npc.title ?? npc.role,
        },
      );
      context.audio.playDialogueLine(guideNpcId, line);
      context.hud.setToast(options.toast);
    },
    getFocusTarget() {
      if (focusOffset) return object.getWorldPosition(new Vector3()).add(focusOffset);
      return object.position;
    },
    getFocusStrength() {
      return options.focusStrength ?? 0.58;
    },
  };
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

function addWaygateCollider(colliders: TraversalCollider[], arch: Group): void {
  // The painted membrane and both stone piers share a narrow rectangular footprint.
  pushBoxCollider(colliders, arch.position.x, arch.position.z,
    1.48 * arch.scale.x, 0.44 * arch.scale.z, -arch.rotation.y);
}

function buildPortalArch(
  color: string,
  options: {
    targetHeight?: number;
    sparkleCount?: number;
    sparkleScale?: [number, number, number];
  } = {},
): PortalArchRig {
  const group = new Group();
  group.userData.glowBoost = 1;
  const height = options.targetHeight ?? 3;
  group.add(createGroveWaygate(color, height));

  const surface = createPortalSurface(color);
  group.add(surface);

  const sparkles = new Sparkles({
    count: options.sparkleCount ?? 22,
    scale: options.sparkleScale ?? [2.2, 3, 2.2],
    size: 2.5,
    speed: 0.34,
    opacity: 0.56,
    color,
    noise: [1.3, 1.5, 1.3],
  });
  sparkles.position.set(0, 1.72, 0);

  group.add(sparkles);
  return { group, surface, sparkles };
}

function animatePortalArch(
  portal: PortalArchRig,
  elapsed: number,
  activation: number,
): void {
  portal.sparkles.visible = true;
  portal.sparkles.update(elapsed);
  setGroupGlow(portal.group, activation);
}
