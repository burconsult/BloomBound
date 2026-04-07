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
  PerspectiveCamera,
  PointLight,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { Cloud, Clouds } from '@pmndrs/vanilla/core/Cloud.js';
import { Sparkles } from '@pmndrs/vanilla/core/Sparkles.js';
import { Water } from 'three/addons/objects/Water.js';
import type { AudioManager } from '../audio/AudioManager';
import {
  createBloomLanternProp,
  createPathBeaconProp,
} from '../assets/PropFactory';
import { createGardenerCharacter } from '../assets/CharacterFactory';
import {
  getImportedAssetEntry,
  getImportedAssetModelSpec,
  type AssetEntry,
  type ImportedAssetFamily,
} from '../assets/ImportedAssetCatalog';
import { getImportedAssetMetric } from '../assets/ImportedAssetMetrics';
import { createImportedTheme } from '../assets/ImportedCharacterThemes';
import { createImportedReviewFigure } from '../assets/ImportedReviewFigure';
import { BloomCharm } from '../entities/BloomCharm';
import { NPC } from '../entities/NPC';
import type { Interactable } from '../entities/Interactable';
import { createLighting, type LightingRig } from './Lighting';
import { USE_IMPORTED_PLAYABLE_ART } from './importedArtMode';
import { Palette } from './Materials';
import type { PortalSystem } from '../world/PortalSystem';
import type { WorldState } from '../world/WorldState';
import { applyShadowPolicy } from '../assets/PrefabFactory';
import type { ElevationSurface } from '../player/ElevationSurface';
import type { TraversalCollider } from '../player/TraversalCollisionSystem';
import { BLOOM_CHARMS, REGION_LAYOUTS, WORLD_HALF_EXTENT } from '../content/layout/worldLayout';
import { buildCinderMeadowRegion } from './regions/cinderMeadow';
import { createImportedValleyRig } from './regions/importedValley';
import { createLandformRig } from './regions/landforms';
import { buildShiftedLegacyRegion } from './regions/legacyShift';
import { createTerrainRise } from './regions/regionPrimitives';
import { createTerrainBreakupPatch } from './regions/terrainBreakup';
import type { RegionBundle, SceneRuntime } from './regions/types';
import {
  REVIEW_GARDEN_CHARACTER_DISPLAYS,
  REVIEW_GARDEN_SCENERY_DISPLAYS,
  type ReviewGardenCharacterDisplaySpec,
  type ReviewGardenInspectableDisplaySpec,
  type ReviewGardenSceneryDisplaySpec,
} from './review/catalog';
import { createReviewPlacard } from './review/createReviewPlacard';

interface BuiltHeartGrove {
  bundle: RegionBundle;
  portalSpawn: Vector3;
  portalSurfaces: Mesh[];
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

export type GameWorldMode = 'valley' | 'review';

interface ReviewCatalogSectionDefinition {
  key:
    | 'characters'
    | 'animals'
    | 'flora'
    | 'structures'
    | 'paths'
    | 'landmarks'
    | 'geology';
  title: string;
  subtitle: string;
  families: ImportedAssetFamily[];
  anchor: [number, number, number];
  columns: number;
  columnSpacing: number;
  rowSpacing: number;
  placardMode: 'east' | 'west' | 'south';
  accent: string;
}

interface ReviewCatalogPlacement {
  position: [number, number, number];
  rotation: number;
  placardPosition: [number, number, number];
  placardRotation: number;
}

interface ReviewCatalogSectionMarker {
  title: string;
  subtitle: string;
  accent: string;
  position: [number, number, number];
  rotation: number;
}

const REVIEW_FAMILY_LABELS: Record<ImportedAssetFamily, string> = {
  character: 'Character',
  animal: 'Animal',
  rock: 'Rock / Barrier',
  tree: 'Tree',
  structure: 'Structure / Prop',
  path: 'Path',
  flora: 'Flora',
  landmark: 'Landmark',
};

const REVIEW_CATALOG_SECTIONS: ReviewCatalogSectionDefinition[] = [
  {
    key: 'characters',
    title: 'Characters',
    subtitle: 'Imported cast candidates',
    families: ['character'],
    anchor: [-29.5, 0, 16.4],
    columns: 4,
    columnSpacing: 5.4,
    rowSpacing: 6,
    placardMode: 'east',
    accent: '#b8ecff',
  },
  {
    key: 'animals',
    title: 'Animals',
    subtitle: 'Ambient fauna and task creatures',
    families: ['animal'],
    anchor: [28.6, 0, 16.4],
    columns: 3,
    columnSpacing: 5.8,
    rowSpacing: 5.8,
    placardMode: 'west',
    accent: '#ffe2a3',
  },
  {
    key: 'paths',
    title: 'Paths',
    subtitle: 'Route pieces and walkways',
    families: ['path'],
    anchor: [0, 0, 16.4],
    columns: 2,
    columnSpacing: 8,
    rowSpacing: 6.4,
    placardMode: 'south',
    accent: '#d8e5f5',
  },
  {
    key: 'flora',
    title: 'Trees And Flora',
    subtitle: 'Vegetation and soft dressing',
    families: ['tree', 'flora'],
    anchor: [-29.5, 0, -1.2],
    columns: 4,
    columnSpacing: 5.4,
    rowSpacing: 5.8,
    placardMode: 'east',
    accent: '#bce7b4',
  },
  {
    key: 'structures',
    title: 'Structures And Props',
    subtitle: 'Buildings, utilities, fences, and camp pieces',
    families: ['structure'],
    anchor: [28.6, 0, -3.6],
    columns: 4,
    columnSpacing: 5.4,
    rowSpacing: 5.8,
    placardMode: 'west',
    accent: '#f0d6b0',
  },
  {
    key: 'landmarks',
    title: 'Landmarks',
    subtitle: 'Portal, shrine, and hero-scene candidates',
    families: ['landmark'],
    anchor: [0, 0, -8.8],
    columns: 3,
    columnSpacing: 6.4,
    rowSpacing: 5.8,
    placardMode: 'south',
    accent: '#f4c8dd',
  },
  {
    key: 'geology',
    title: 'Rocks And Barriers',
    subtitle: 'Mountains, rock kits, and hard edge pieces',
    families: ['rock'],
    anchor: [-29.5, 0, -24.4],
    columns: 2,
    columnSpacing: 6.4,
    rowSpacing: 6,
    placardMode: 'east',
    accent: '#c5d0dc',
  },
];

export function createSceneRuntime(
  world: WorldState,
  portal: PortalSystem,
  mode: GameWorldMode = 'valley',
): SceneRuntime {
  if (mode === 'review') {
    return createReviewGardenRuntime(world, portal);
  }

  const scene = new Scene();
  const lighting = createLighting(scene);
  const interactables: Interactable[] = [];
  const npcs: NPC[] = [];
  const colliders: TraversalCollider[] = [];
  const elevationSurfaces: ElevationSurface[] = [];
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
  const landforms = createLandformRig(scene, colliders);
  const islandEdge = createIslandEdgeBackdrop(scene, tickers);

  const terrain = new Mesh(
    new PlaneGeometry(WORLD_HALF_EXTENT * 2.2, WORLD_HALF_EXTENT * 2.2),
    terrainMaterial,
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  scene.add(terrain);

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

  bundles.set(
    'sunken_garden',
    buildShiftedLegacyRegion(
      scene,
      colliders,
      getRegionOffset('sunken_garden'),
      () => buildSunkenGarden(scene, world, interactables, tickers, colliders),
    ),
  );
  bundles.set(
    'cinder_meadow',
    buildCinderMeadowRegion(scene, world, interactables, tickers, colliders),
  );
  bundles.set(
    'mosslight_hollow',
    buildShiftedLegacyRegion(
      scene,
      colliders,
      getRegionOffset('mosslight_hollow'),
      () => buildMosslightHollow(scene, world, interactables, tickers, colliders),
    ),
  );
  bundles.set(
    'cloudmill_ridge',
    buildShiftedLegacyRegion(
      scene,
      colliders,
      getRegionOffset('cloudmill_ridge'),
      () => buildCloudmillRidge(scene, world, interactables, tickers, colliders),
    ),
  );

  const importedValley = createImportedValleyRig(scene, world, colliders);
  mountPlayableLightDimmer(scene, interactables, lighting);

  for (const npcDefinition of world.getNpcDefinitions()) {
    const npc = new NPC(offsetNpcDefinition(npcDefinition));
    npcs.push(npc);
    interactables.push(npc);
    scene.add(npc.object);
  }

  for (const charm of BLOOM_CHARMS) {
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
    );
    interactables.push(collectible);
    scene.add(collectible.object);
  }

  const defaultSpawn = portal.createPortalVector(
    world.getRegionDefinition('heart_grove').spawnPoint,
  );

  return {
    scene,
    interactables,
    npcs,
    defaultSpawn,
    portalSpawn: heart.portalSpawn,
    portalSurfaces: heart.portalSurfaces,
    colliders,
    elevationSurfaces,
    applyRegion(regionId, snapshot) {
      bundles.get(regionId)?.apply(snapshot);
      importedValley.applyRegion(regionId, snapshot);
    },
    getActiveRegionId(position) {
      let closestId = 'heart_grove';
      let closestDistance = Number.POSITIVE_INFINITY;

      for (const [regionId, bundle] of bundles.entries()) {
        const distance = bundle.center.distanceToSquared(position);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestId = regionId;
        }
      }

      return closestId;
    },
    tick(delta, elapsed, camera) {
      landforms.tick(elapsed);
      islandEdge.tick(elapsed);
      importedValley.tick(delta, elapsed, camera);
      for (const tick of tickers) {
        tick(delta, elapsed, camera);
      }
    },
  };
}

function createReviewGardenRuntime(
  _world: WorldState,
  _portal: PortalSystem,
): SceneRuntime {
  const scene = new Scene();
  const lighting = createLighting(scene);
  const colliders: TraversalCollider[] = [];
  const elevationSurfaces: ElevationSurface[] = [];
  const interactables: Interactable[] = [];
  const npcs: NPC[] = [];
  const portalSurfaces: Mesh[] = [];
  const tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  > = [];
  const audioTickers: Array<(elapsed: number, audio: AudioManager) => void> = [];
  const characterDisplays = REVIEW_GARDEN_CHARACTER_DISPLAYS;
  const sceneryDisplays = REVIEW_GARDEN_SCENERY_DISPLAYS;
  const catalogLayout = buildReviewGardenCatalogLayout(
    characterDisplays,
    sceneryDisplays,
  );
  const sceneryDisplayMap = new Map(
    sceneryDisplays.map((display) => [display.id, display] as const),
  );
  const visuals: Array<ReturnType<typeof createGardenerCharacter>> = [];
  const importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>> = [];
  const sceneryEffects: Array<{ update(elapsed: number): void }> = [];
  const REVIEW_GROUND_Y = 0.02;

  scene.background = new Color('#8ec8e8');
  lighting.sky.color.set('#c4efff');
  lighting.sky.groundColor.set('#577247');
  lighting.sky.intensity = 1.52;
  lighting.sun.color.set('#fff3cf');
  lighting.sun.intensity = 2.18;
  lighting.sun.position.set(8, 18, 10);
  const reviewLightState = { index: 2 };
  applyReviewLightLevel(scene, lighting, reviewLightState.index);

  const terrainMaterial = new MeshStandardMaterial({
    color: '#6f9561',
    roughness: 0.96,
    metalness: 0.02,
  });
  const terrain = new Mesh(
    new PlaneGeometry(WORLD_HALF_EXTENT * 1.6, WORLD_HALF_EXTENT * 1.6),
    terrainMaterial,
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  scene.add(terrain);

  const reviewDecorMaterials: MeshStandardMaterial[] = [];

  for (const section of catalogLayout.sectionMarkers) {
    const placard = createReviewPlacard(
      section.title,
      section.subtitle,
      section.accent,
    );
    placard.group.position.set(
      section.position[0],
      section.position[1],
      section.position[2],
    );
    placard.group.rotation.y = section.rotation;
    scene.add(placard.group);
  }

  for (const display of characterDisplays) {
    const placement = catalogLayout.placements.get(display.id);
    if (!placement) {
      continue;
    }

    const visual = createGardenerCharacter({
      accent: display.accent,
      variant: display.variant,
    });
    visual.applyStage('thriving');
    visuals.push(visual);

    if (display.reviewModel) {
      visual.group.position.set(0, 0, 0);
      visual.group.rotation.y = placement.rotation;
      const imported = createImportedReviewFigure({
        ...display.reviewModel,
        bobAmplitude: 0.012,
        bobSpeed: 1.35,
        fallback: visual.group,
      });
      imported.group.position.set(
        placement.position[0],
        REVIEW_GROUND_Y,
        placement.position[2],
      );
      scene.add(imported.group);
      importedDisplays.push(imported);
      interactables.push(createReviewCharacterInteractable(display, imported.group, imported));
    } else {
      visual.group.position.set(
        placement.position[0],
        REVIEW_GROUND_Y,
        placement.position[2],
      );
      visual.group.rotation.y = placement.rotation;
      scene.add(visual.group);
      interactables.push(createReviewCharacterInteractable(display, visual.group));
    }

    pushCircleCollider(colliders, placement.position[0], placement.position[2], 0.88);

    const placard = createReviewPlacard(
      display.title,
      display.subtitle,
      display.accent,
    );
    placard.group.position.set(
      placement.placardPosition[0],
      placement.placardPosition[1],
      placement.placardPosition[2],
    );
    placard.group.rotation.y = placement.placardRotation;
    scene.add(placard.group);
    interactables.push(
      createReviewDisplayInteractable(
        display,
        placard.group,
        placard.focusTarget,
      ),
    );
  }

  for (const display of sceneryDisplays) {
    const placement = catalogLayout.placements.get(display.id);
    if (!placement) {
      continue;
    }
    const placard = createReviewPlacard(
      display.title,
      display.subtitle,
      display.accent,
    );
    placard.group.position.set(
      placement.placardPosition[0],
      placement.placardPosition[1],
      placement.placardPosition[2],
    );
    placard.group.rotation.y = placement.placardRotation;
    scene.add(placard.group);

    if (display.samplePlacements && display.samplePlacements.length > 0) {
      for (const sample of display.samplePlacements) {
        const sampleRotation =
          (display.reviewModel.yaw ?? placement.rotation) + (sample.rotation ?? 0);
        const imported = createImportedReviewFigure({
          ...display.reviewModel,
          bobAmplitude: 0,
          bobSpeed: 0,
          yaw: sampleRotation,
        });
        const sampleX = placement.position[0] + sample.offset[0];
        const sampleY = REVIEW_GROUND_Y + sample.offset[1];
        const sampleZ = placement.position[2] + sample.offset[2];
        imported.group.position.set(sampleX, sampleY, sampleZ);
        scene.add(imported.group);
        importedDisplays.push(imported);
        if (display.sampleColliderBox) {
          pushBoxCollider(
            colliders,
            sampleX,
            sampleZ,
            display.sampleColliderBox[0],
            display.sampleColliderBox[1],
            sampleRotation,
          );
        }
      }
      interactables.push(
        createReviewDisplayInteractable(
          display,
          placard.group,
          placard.focusTarget,
        ),
      );
    } else {
      const imported = createImportedReviewFigure({
        ...display.reviewModel,
        bobAmplitude: 0,
        bobSpeed: 0,
      });
      imported.group.position.set(
        placement.position[0],
        REVIEW_GROUND_Y,
        placement.position[2],
      );
      scene.add(imported.group);
      importedDisplays.push(imported);

      if (display.adornment === 'wheelbarrow-load') {
        imported.group.add(createReviewWheelbarrowAdornment(display.accent));
      }

      if (display.interactionMode === 'repair') {
        const rig = createRepairPreviewRig(
          display.id === 'review-scenery-house'
            ? 'house'
            : display.id === 'review-scenery-fountain-isa'
              ? 'fountain'
              : 'windmill',
          imported.group,
          display.accent,
          display.reviewModel.targetHeight,
        );
        sceneryEffects.push(rig);
        interactables.push(
          createReviewRepairInteractable(display, imported.group, rig),
        );
      } else if (display.interactionMode === 'ignite') {
        const rig = createBonfirePreviewRig(imported.group, display.accent);
        sceneryEffects.push(rig);
        interactables.push(
          createReviewBonfireInteractable(display, imported.group, rig),
        );
      } else if (display.interactionMode === 'observe') {
        interactables.push(
          createReviewAnimatedSceneryInteractable(display, imported.group, imported),
        );
      } else {
        interactables.push(
          createReviewDisplayInteractable(
            display,
            imported.group,
            new Vector3(0, 1.05, 0),
          ),
        );
      }
    }

    pushReviewSceneryCollider(colliders, display, placement.position, placement.rotation);
  }

  mountReviewForestSample(scene, colliders, importedDisplays, sceneryDisplayMap);
  mountReviewMixedGroundPatch(scene, importedDisplays, sceneryDisplayMap);
  mountReviewMountainRing(scene, colliders, importedDisplays, sceneryDisplayMap);
  mountReviewWaterSample(scene, tickers, lighting);
  mountReviewBridgeCrossing(
    scene,
    colliders,
    elevationSurfaces,
    interactables,
    importedDisplays,
    tickers,
    audioTickers,
    lighting,
    sceneryDisplayMap,
  );
  mountReviewCoastline(scene, tickers, lighting);
  mountReviewSeaShipSample(scene, importedDisplays, tickers, sceneryDisplayMap);
  mountReviewRoamingAnimals(scene, importedDisplays, tickers, sceneryDisplayMap);
  mountReviewLightDimmer(scene, interactables, lighting, reviewLightState);

  const defaultSpawn = new Vector3(0, 1.1, 8.4);
  const portalSpawn = defaultSpawn.clone();

  return {
    scene,
    interactables,
    npcs,
    defaultSpawn,
    portalSpawn,
    portalSurfaces,
    colliders,
    elevationSurfaces,
    applyRegion() {
      reviewDecorMaterials.forEach((material) => {
        material.emissiveIntensity = 0.1;
      });
    },
    getActiveRegionId() {
      return 'heart_grove';
    },
    tick(delta, elapsed, camera, audio) {
      void delta;
      void camera;
      for (const tick of tickers) {
        tick(delta, elapsed, camera);
      }
      if (audio) {
        for (const tick of audioTickers) {
          tick(elapsed, audio);
        }
      }
      visuals.forEach((visual) => {
        visual.setSpeaking(false);
        visual.updateMotion(elapsed, 0, true, false);
      });
      importedDisplays.forEach((display) => {
        display.update(elapsed);
      });
      sceneryEffects.forEach((effect) => {
        effect.update(elapsed);
      });
    },
  };
}

function buildReviewGardenCatalogLayout(
  characterDisplays: ReviewGardenCharacterDisplaySpec[],
  sceneryDisplays: ReviewGardenSceneryDisplaySpec[],
): {
  placements: Map<string, ReviewCatalogPlacement>;
  sectionMarkers: ReviewCatalogSectionMarker[];
} {
  const records = [
    ...characterDisplays.map((display) => ({
      id: display.id,
      title: display.title,
      rotation: display.rotation,
      entry: getImportedAssetEntry(display.id),
    })),
    ...sceneryDisplays.map((display) => ({
      id: display.id,
      title: display.title,
      rotation: display.rotation,
      entry: getImportedAssetEntry(display.id),
    })),
  ];

  const placements = new Map<string, ReviewCatalogPlacement>();
  const sectionMarkers: ReviewCatalogSectionMarker[] = [];

  for (const section of REVIEW_CATALOG_SECTIONS) {
    const sectionRecords = records
      .filter((record) => section.families.includes(record.entry.family))
      .sort((left, right) => left.title.localeCompare(right.title));

    if (sectionRecords.length === 0) {
      continue;
    }

    const rowCount = Math.ceil(sectionRecords.length / section.columns);
    const sectionDepth = Math.max(0, (rowCount - 1) * section.rowSpacing);
    sectionMarkers.push({
      title: section.title,
      subtitle: `${section.subtitle} • ${sectionRecords.length} items`,
      accent: section.accent,
      position: [
        section.anchor[0],
        section.anchor[1],
        section.anchor[2] + 4.1,
      ],
      rotation: getReviewLookRotation(
        new Vector3(section.anchor[0], 0, section.anchor[2] + 4.1),
        new Vector3(section.anchor[0], 0, section.anchor[2] - sectionDepth * 0.28),
      ),
    });

    sectionRecords.forEach((record, index) => {
      const column = index % section.columns;
      const row = Math.floor(index / section.columns);
      const x =
        section.anchor[0] +
        (column - (section.columns - 1) * 0.5) * section.columnSpacing;
      const z = section.anchor[2] - row * section.rowSpacing;
      const { placardPosition, placardRotation } = getReviewPlacardPlacement(
        section.placardMode,
        x,
        z,
      );

      placements.set(record.id, {
        position: [x, 0, z],
        rotation: record.rotation,
        placardPosition,
        placardRotation,
      });
    });
  }

  return {
    placements,
    sectionMarkers,
  };
}

function getReviewPlacardPlacement(
  mode: ReviewCatalogSectionDefinition['placardMode'],
  x: number,
  z: number,
): {
  placardPosition: [number, number, number];
  placardRotation: number;
} {
  const assetPosition = new Vector3(x, 0, z);
  let placardPosition = new Vector3(x, 0, z);

  switch (mode) {
    case 'east':
      placardPosition = new Vector3(x + 1.54, 0, z);
      break;
    case 'west':
      placardPosition = new Vector3(x - 1.54, 0, z);
      break;
    case 'south':
      placardPosition = new Vector3(x, 0, z + 1.72);
      break;
  }

  return {
    placardPosition: [placardPosition.x, placardPosition.y, placardPosition.z],
    placardRotation: getReviewLookRotation(placardPosition, assetPosition),
  };
}

function getReviewLookRotation(from: Vector3, to: Vector3): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

function createReviewWheelbarrowAdornment(accentColor: string): Group {
  const group = new Group();
  const crateMaterial = new MeshStandardMaterial({
    color: '#8b6a4e',
    roughness: 0.84,
  });
  const blossomMaterial = new MeshStandardMaterial({
    color: '#f7d6e6',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.04,
    roughness: 0.52,
  });
  const ribbonMaterial = new MeshStandardMaterial({
    color: '#8fc8ff',
    roughness: 0.42,
  });

  const crate = new Mesh(new BoxGeometry(0.42, 0.2, 0.34), crateMaterial);
  crate.position.set(-0.03, 0.18, -0.02);
  group.add(crate);

  const sack = new Mesh(new SphereGeometry(0.11, 10, 10), blossomMaterial);
  sack.position.set(0.12, 0.25, 0.04);
  sack.scale.set(1, 0.82, 1.08);
  group.add(sack);

  const ribbon = new Mesh(new BoxGeometry(0.26, 0.04, 0.1), ribbonMaterial);
  ribbon.position.set(0.06, 0.33, 0.01);
  ribbon.rotation.z = -0.22;
  group.add(ribbon);

  group.position.set(0.02, 0.1, 0.02);

  applyShadowPolicy(group);
  return group;
}

function mountReviewForestSample(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  sceneryDisplays: Map<string, ReviewGardenSceneryDisplaySpec>,
): void {
  const forestPlacements: Array<{
    sourceId: string;
    position: [number, number, number];
    rotation?: number;
    colliderRadius?: number;
    modelOverride?: Partial<ReviewGardenSceneryDisplaySpec['reviewModel']>;
  }> = [
    {
      sourceId: 'review-scenery-autumn-tree',
      position: [-27.4, 0.02, 29.4],
      rotation: 0.18,
      colliderRadius: 1.02,
    },
    {
      sourceId: 'review-scenery-pine-trees',
      position: [-35.0, 0.02, 30.8],
      rotation: 0.06,
      colliderRadius: 1.04,
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-24.8, 0.02, 32.2],
      rotation: -0.12,
      colliderRadius: 0.96,
    },
    {
      sourceId: 'review-scenery-tree-cluster-rts',
      position: [-33.4, 0.02, 23.4],
      rotation: 0.12,
      colliderRadius: 0.94,
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-28.8, 0.02, 24.4],
      rotation: 0.1,
      colliderRadius: 0,
      modelOverride: {
        targetHeight: 0.52,
        yaw: 0.1,
        materialRoles: {
          White: 'trim',
          LightRed: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#a575d4',
          secondary: '#e0bfd6',
          accent: '#f5b7ff',
          metal: '#c9c2b5',
          trim: '#fff0fb',
          hair: '#5b534a',
          boots: '#604256',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-30.4, 0.02, 25.2],
      rotation: -0.18,
      colliderRadius: 0,
      modelOverride: {
        targetHeight: 0.44,
        yaw: -0.18,
        materialRoles: {
          White: 'trim',
          LightRed: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#db8c68',
          secondary: '#f1c6af',
          accent: '#ffd08f',
          metal: '#c9c2b5',
          trim: '#fff5e7',
          hair: '#5b534a',
          boots: '#604256',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-mushroom-quaternius',
      position: [-27.6, 0.02, 23.6],
      rotation: 0.22,
      colliderRadius: 0,
      modelOverride: {
        targetHeight: 0.38,
        yaw: 0.22,
        materialRoles: {
          White: 'trim',
          LightRed: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#72b57c',
          secondary: '#d6edba',
          accent: '#b6ffb2',
          metal: '#c9c2b5',
          trim: '#eefce5',
          hair: '#5b534a',
          boots: '#604256',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-plant-big',
      position: [-33.1, 0.02, 27.8],
      rotation: 0.16,
      colliderRadius: 0,
      modelOverride: {
        targetHeight: 0.68,
        yaw: 0.16,
        materialRoles: {
          Leaves: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#5f9965',
          secondary: '#a3c77d',
          accent: '#d5f0a8',
          metal: '#c9c2b5',
          trim: '#eef8da',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        stripTextures: true,
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-plant-big',
      position: [-24.9, 0.02, 27.4],
      rotation: -0.22,
      colliderRadius: 0,
      modelOverride: {
        targetHeight: 0.92,
        yaw: -0.22,
        materialRoles: {
          Leaves: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#9cae63',
          secondary: '#c8d38b',
          accent: '#e5f3aa',
          metal: '#c9c2b5',
          trim: '#f1f7d4',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        stripTextures: true,
        allowGlow: false,
      },
    },
  ];

  for (const placement of forestPlacements) {
    const source = sceneryDisplays.get(placement.sourceId);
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

function mountReviewWaterSample(
  scene: Scene,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  lighting: LightingRig,
): void {
  const pond = new Group();
  pond.position.set(-8.4, 0.03, 25.2);

  const bank = new Mesh(
    new CircleGeometry(3.8, 36),
    new MeshStandardMaterial({
      color: '#6f8c5f',
      roughness: 0.94,
    }),
  );
  bank.rotation.x = -Math.PI / 2;
  pond.add(bank);

  const shallowsMaterial = new MeshStandardMaterial({
    color: '#8fc2c8',
    emissive: new Color('#aee7f6'),
    emissiveIntensity: 0.04,
    roughness: 0.3,
    transparent: true,
    opacity: 0.86,
  });
  const shallows = new Mesh(new CircleGeometry(3.1, 36), shallowsMaterial);
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.y = 0.012;
  pond.add(shallows);

  const water = new Water(new CircleGeometry(2.42, 48), {
    textureWidth: 256,
    textureHeight: 256,
    waterNormals: getReviewWaterNormalsTexture(),
    sunDirection: lighting.sun.position.clone().normalize(),
    sunColor: '#fff7dc',
    waterColor: '#4f8fa7',
    distortionScale: 1.6,
    alpha: 0.9,
    fog: true,
    side: DoubleSide,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.026;
  pond.add(water);

  const foamMaterial = new MeshStandardMaterial({
    color: '#e8fbff',
    emissive: new Color('#f4ffff'),
    emissiveIntensity: 0.08,
    roughness: 0.22,
    transparent: true,
    opacity: 0.76,
  });
  const foamRing = new Mesh(
    new TorusGeometry(2.56, 0.09, 10, 42),
    foamMaterial,
  );
  foamRing.rotation.x = Math.PI / 2;
  foamRing.position.y = 0.032;
  pond.add(foamRing);

  const bubbleMeshes: Mesh[] = [];
  for (const [x, z, phase] of [
    [-0.42, 0.18, 0.2],
    [0.34, -0.26, 0.9],
    [0.82, 0.38, 1.4],
    [-0.96, -0.44, 2.1],
  ]) {
    const bubble = new Mesh(
      new SphereGeometry(0.08, 10, 10),
      new MeshStandardMaterial({
        color: '#d4f6ff',
        emissive: new Color('#b8f2ff'),
        emissiveIntensity: 0.1,
        roughness: 0.1,
        transparent: true,
        opacity: 0.72,
      }),
    );
    bubble.position.set(x, 0.16, z);
    bubble.userData.phase = phase;
    bubble.userData.baseX = x;
    bubble.userData.baseZ = z;
    pond.add(bubble);
    bubbleMeshes.push(bubble);
  }

  for (const [x, z, color, scale] of [
    [-1.3, 0.86, '#8ac58c', 0.44],
    [1.06, -0.74, '#9fc874', 0.38],
    [0.26, 1.34, '#7fb279', 0.42],
  ] as const) {
    const lily = new Mesh(
      new CircleGeometry(scale, 18),
      new MeshStandardMaterial({
        color,
        roughness: 0.84,
      }),
    );
    lily.rotation.x = -Math.PI / 2;
    lily.position.set(x, 0.035, z);
    pond.add(lily);
  }

  applyShadowPolicy(pond);
  scene.add(pond);

  tickers.push((_delta, elapsed) => {
    water.position.y = 0.026 + Math.sin(elapsed * 1.2) * 0.01;
    const waterMaterial = water.material as {
      uniforms?: {
        time?: { value: number };
        sunDirection?: { value: Vector3 };
      };
    };
    if (waterMaterial.uniforms?.time) {
      waterMaterial.uniforms.time.value = elapsed * 0.45;
    }
    if (waterMaterial.uniforms?.sunDirection) {
      waterMaterial.uniforms.sunDirection.value
        .copy(lighting.sun.position)
        .normalize();
    }
    foamRing.rotation.z = elapsed * 0.04;
    bubbleMeshes.forEach((bubble, index) => {
      const phase = bubble.userData.phase as number;
      const baseX = bubble.userData.baseX as number;
      const baseZ = bubble.userData.baseZ as number;
      bubble.position.y = 0.12 + Math.sin(elapsed * 2.4 + phase) * 0.06;
      bubble.scale.setScalar(0.92 + Math.sin(elapsed * 3.1 + phase) * 0.1);
      bubble.position.x = baseX + Math.sin(elapsed * 0.2 + index) * 0.08;
      bubble.position.z = baseZ + Math.cos(elapsed * 0.18 + phase) * 0.06;
    });
  });
}

function mountReviewCoastline(
  scene: Scene,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  lighting: LightingRig,
): void {
  const coast = new Group();
  coast.position.set(2.8, 0.01, -52.5);

  const beach = new Mesh(
    new PlaneGeometry(52, 14),
    new MeshStandardMaterial({
      color: '#d8c6a5',
      roughness: 0.94,
    }),
  );
  beach.rotation.x = -Math.PI / 2;
  coast.add(beach);

  const dunes = new Mesh(
    new PlaneGeometry(54, 5.8),
    new MeshStandardMaterial({
      color: '#cab28f',
      roughness: 0.96,
    }),
  );
  dunes.rotation.x = -Math.PI / 2;
  dunes.position.set(0.4, 0.018, -3.1);
  coast.add(dunes);

  const sea = new Water(new PlaneGeometry(62, 34), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: getReviewWaterNormalsTexture(),
    sunDirection: lighting.sun.position.clone().normalize(),
    sunColor: '#fff7dc',
    waterColor: '#4e87a5',
    distortionScale: 1.4,
    alpha: 0.92,
    fog: true,
    side: DoubleSide,
  });
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.015, -18.4);
  coast.add(sea);

  const foamStrips: Mesh[] = [];
  for (const [x, z, scaleX] of [
    [-16, -7.5, 1.1],
    [-5.2, -8.2, 0.92],
    [7.8, -8.1, 1.04],
    [19.4, -7.6, 0.96],
  ] as const) {
    const foam = new Mesh(
      new PlaneGeometry(7.6 * scaleX, 0.7),
      new MeshStandardMaterial({
        color: '#edf9ff',
        emissive: new Color('#dff7ff'),
        emissiveIntensity: 0.08,
        roughness: 0.18,
        transparent: true,
        opacity: 0.72,
      }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(x, 0.024, z);
    coast.add(foam);
    foamStrips.push(foam);
  }

  const shorelineRocks = new Group();
  for (const [x, y, z, sx, sy, sz] of [
    [-18.4, 0.18, -4.6, 1.2, 0.7, 0.9],
    [-11.2, 0.16, -5.1, 0.9, 0.58, 0.8],
    [-1.6, 0.22, -4.2, 1.3, 0.74, 1.0],
    [9.8, 0.18, -5.0, 1.0, 0.62, 0.86],
    [18.4, 0.2, -4.4, 1.22, 0.68, 0.94],
  ] as const) {
    const rock = new Mesh(
      new SphereGeometry(0.52, 12, 10),
      new MeshStandardMaterial({
        color: '#9ca1a8',
        roughness: 0.94,
      }),
    );
    rock.position.set(x, y, z);
    rock.scale.set(sx, sy, sz);
    shorelineRocks.add(rock);
  }
  coast.add(shorelineRocks);

  const reedMaterial = new MeshStandardMaterial({
    color: '#88a86f',
    roughness: 0.9,
  });
  const reeds: Group[] = [];
  for (const [x, z, rot] of [
    [-15.4, -2.8, 0.1],
    [-4.8, -2.4, -0.14],
    [6.2, -2.6, 0.08],
    [15.2, -2.3, -0.1],
  ] as const) {
    const clump = new Group();
    clump.position.set(x, 0.02, z);
    clump.rotation.y = rot;
    for (const [offsetX, height] of [
      [-0.12, 0.7],
      [0, 0.82],
      [0.11, 0.62],
    ] as const) {
      const reed = new Mesh(new CylinderGeometry(0.018, 0.026, height, 6), reedMaterial);
      reed.position.set(offsetX, height * 0.5, 0);
      clump.add(reed);
    }
    coast.add(clump);
    reeds.push(clump);
  }

  applyShadowPolicy(coast);
  scene.add(coast);

  tickers.push((_delta, elapsed) => {
    const seaMaterial = sea.material as {
      uniforms?: {
        time?: { value: number };
        sunDirection?: { value: Vector3 };
      };
    };
    if (seaMaterial.uniforms?.time) {
      seaMaterial.uniforms.time.value = elapsed * 0.32;
    }
    if (seaMaterial.uniforms?.sunDirection) {
      seaMaterial.uniforms.sunDirection.value
        .copy(lighting.sun.position)
        .normalize();
    }
    sea.position.y = -0.015 + Math.sin(elapsed * 0.9) * 0.014;
    foamStrips.forEach((foam, index) => {
      (foam.material as MeshStandardMaterial).opacity =
        0.64 + Math.sin(elapsed * 2.1 + index * 0.8) * 0.1;
      foam.position.z = -7.9 + Math.sin(elapsed * 1.1 + index * 0.6) * 0.22;
    });
    reeds.forEach((clump, index) => {
      clump.rotation.z = Math.sin(elapsed * 1.2 + index) * 0.06;
    });
  });
}

function mountReviewBridgeCrossing(
  scene: Scene,
  colliders: TraversalCollider[],
  elevationSurfaces: ElevationSurface[],
  interactables: Interactable[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  audioTickers: Array<(elapsed: number, audio: AudioManager) => void>,
  lighting: LightingRig,
  sceneryDisplays: Map<string, ReviewGardenSceneryDisplaySpec>,
): void {
  const bridgeDisplay = sceneryDisplays.get('review-scenery-small-bridge-user');
  const pathDisplay = sceneryDisplays.get('review-scenery-cobblestone-path');
  const rockDisplay = sceneryDisplays.get('review-scenery-rocks-rts');
  const grassDisplay = sceneryDisplays.get('review-scenery-grass-rts');
  const flowerDisplay = sceneryDisplays.get('review-scenery-flowers-creative');
  const birchDisplay = sceneryDisplays.get('review-scenery-birch-tree-user');
  const flagDisplay = sceneryDisplays.get('review-scenery-flag-user');
  const crowDisplay = sceneryDisplays.get('review-animal-crow');
  const deerDisplay = sceneryDisplays.get('review-animal-deer');
  if (!bridgeDisplay || !pathDisplay) {
    return;
  }

  const crossing = new Group();
  crossing.position.set(25.6, 0.02, 27.8);

  const bankSouth = new Mesh(
    new PlaneGeometry(8.6, 5.6),
    new MeshStandardMaterial({
      color: '#7da067',
      roughness: 0.96,
    }),
  );
  bankSouth.rotation.x = -Math.PI / 2;
  bankSouth.position.set(0, 0, 4.05);
  bankSouth.receiveShadow = true;
  crossing.add(bankSouth);

  const bankNorth = new Mesh(
    new PlaneGeometry(8.6, 5.6),
    new MeshStandardMaterial({
      color: '#7fa46d',
      roughness: 0.96,
    }),
  );
  bankNorth.rotation.x = -Math.PI / 2;
  bankNorth.position.set(0, 0, -4.05);
  bankNorth.receiveShadow = true;
  crossing.add(bankNorth);

  const shallows = new Mesh(
    new PlaneGeometry(18.4, 4.1),
    new MeshStandardMaterial({
      color: '#8eb9bf',
      emissive: new Color('#a8dde6'),
      emissiveIntensity: 0.04,
      roughness: 0.34,
      transparent: true,
      opacity: 0.84,
      side: DoubleSide,
    }),
  );
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.set(0, -0.025, 0);
  crossing.add(shallows);

  const water = new Water(new PlaneGeometry(17.6, 4.1), {
    textureWidth: 256,
    textureHeight: 256,
    waterNormals: getReviewWaterNormalsTexture(),
    sunDirection: lighting.sun.position.clone().normalize(),
    sunColor: '#fff7dc',
    waterColor: '#4a86a2',
    distortionScale: 1.45,
    alpha: 0.9,
    fog: true,
    side: DoubleSide,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.006, 0);
  crossing.add(water);

  const pathShoulderMaterial = new MeshStandardMaterial({
    color: '#5a6153',
    roughness: 0.98,
    metalness: 0.02,
  });
  for (const x of [-0.92, 0.92]) {
    const shoulder = new Mesh(new PlaneGeometry(0.44, 9.2), pathShoulderMaterial);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(x, 0.008, 0.05);
    shoulder.receiveShadow = true;
    crossing.add(shoulder);
  }

  const pathCenter = new Mesh(
    new PlaneGeometry(1.2, 8.8),
    new MeshStandardMaterial({
      color: '#92907d',
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  pathCenter.rotation.x = -Math.PI / 2;
  pathCenter.position.set(0, 0.009, 0.05);
  pathCenter.receiveShadow = true;
  crossing.add(pathCenter);

  const foamBands: Mesh[] = [];
  for (const z of [-1.8, 1.8]) {
    const foam = new Mesh(
      new PlaneGeometry(16.8, 0.5),
      new MeshStandardMaterial({
        color: '#eefbff',
        emissive: new Color('#dbf7ff'),
        emissiveIntensity: 0.08,
        roughness: 0.18,
        transparent: true,
        opacity: 0.72,
        side: DoubleSide,
      }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(0, 0.024, z);
    crossing.add(foam);
    foamBands.push(foam);
  }

  scene.add(crossing);

  const bridge = createImportedReviewFigure({
    ...bridgeDisplay.reviewModel,
    bobAmplitude: 0,
    bobSpeed: 0,
    yaw: Math.PI / 2,
    theme: createImportedTheme({
      skin: '#f2ead8',
      primary: '#7a5b3f',
      secondary: '#b59470',
      accent: '#e7cf9e',
      metal: '#c9c2b5',
      trim: '#f7e9d3',
      hair: '#5b534a',
      boots: '#5d4a3a',
      neutral: '#88796b',
      eyes: '#2f3436',
    }),
  });
  bridge.group.position.set(25.6, 0.02, 27.8);
  scene.add(bridge.group);
  importedDisplays.push(bridge);

  for (const z of [23.95, 25.5, 30.1, 31.65]) {
    const path = createImportedReviewFigure({
      ...pathDisplay.reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: Math.PI / 2,
      rootScale: [0.84, 1, 0.62],
    });
    path.group.position.set(25.6, 0.005, z);
    scene.add(path.group);
    importedDisplays.push(path);
  }

  for (const surface of [
    { z: 25.65, halfZ: 0.55, topY: 1.26 },
    { z: 26.55, halfZ: 0.5, topY: 1.48 },
    { z: 27.8, halfZ: 0.74, topY: 1.7 },
    { z: 29.05, halfZ: 0.5, topY: 1.48 },
    { z: 29.95, halfZ: 0.55, topY: 1.26 },
  ] as const) {
    elevationSurfaces.push({
      kind: 'box',
      x: 25.6,
      z: surface.z,
      halfX: 0.66,
      halfZ: surface.halfZ,
      topY: surface.topY,
      rotation: Math.PI / 2,
    });
  }

  if (rockDisplay) {
    for (const [x, z, yaw] of [
      [17.7, 26.4, -0.18],
      [33.2, 26.8, 0.12],
      [17.4, 29.2, 0.2],
      [33.4, 29.4, -0.16],
    ] as const) {
      const rocks = createImportedReviewFigure({
        ...rockDisplay.reviewModel,
        bobAmplitude: 0,
        bobSpeed: 0,
        yaw,
      });
      rocks.group.position.set(x, 0.02, z);
      scene.add(rocks.group);
      importedDisplays.push(rocks);
    }
  }

  if (grassDisplay) {
    for (const [x, z, yaw] of [
      [21.9, 24.2, 0.12],
      [28.9, 24.1, -0.1],
      [21.7, 31.3, 0.08],
      [29.4, 31.25, -0.12],
      [23.3, 32.2, 0.18],
      [27.8, 23.2, -0.16],
    ] as const) {
      const grass = createImportedReviewFigure({
        ...grassDisplay.reviewModel,
        bobAmplitude: 0,
        bobSpeed: 0,
        yaw,
      });
      grass.group.position.set(x, 0.02, z);
      scene.add(grass.group);
      importedDisplays.push(grass);
    }
  }

  if (flowerDisplay) {
    for (const [x, z, yaw] of [
      [23.9, 24.7, 0.1],
      [27.2, 24.75, -0.08],
      [23.85, 30.95, 0.12],
      [27.2, 31.05, -0.06],
      [29.05, 25.4, -0.1],
      [21.9, 30.5, 0.14],
    ] as const) {
      const flowers = createImportedReviewFigure({
        ...flowerDisplay.reviewModel,
        bobAmplitude: 0,
        bobSpeed: 0,
        yaw,
      });
      flowers.group.position.set(x, 0.02, z);
      scene.add(flowers.group);
      importedDisplays.push(flowers);
    }
  }

  if (birchDisplay) {
    const birch = createImportedReviewFigure({
      ...birchDisplay.reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: -0.22,
      rootScale: [0.94, 1, 0.94],
    });
    birch.group.position.set(30.25, 0.02, 22.9);
    scene.add(birch.group);
    importedDisplays.push(birch);
  }

  if (deerDisplay) {
    const deer = createImportedReviewFigure({
      ...deerDisplay.reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: -2.24,
      rootScale: [0.92, 0.92, 0.92],
    });
    deer.group.position.set(29.5, 0.02, 32.9);
    scene.add(deer.group);
    importedDisplays.push(deer);
  }

  let crow: ReturnType<typeof createImportedReviewFigure> | null = null;
  if (flagDisplay) {
    const flag = createImportedReviewFigure({
      ...flagDisplay.reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: -0.16,
      rootScale: [0.9, 1, 0.9],
    });
    flag.group.position.set(21.55, 0.02, 24.1);
    scene.add(flag.group);
    importedDisplays.push(flag);

    if (crowDisplay) {
      crow = createImportedReviewFigure({
        ...crowDisplay.reviewModel,
        bobAmplitude: 0.01,
        bobSpeed: 0.9,
        yaw: -0.24,
        motionMode: 'glide',
        rootOffset: [0, 2.14, 0],
        rootScale: [0.9, 0.9, 0.9],
      });
      crow.group.position.set(21.62, 0.02, 24.08);
      scene.add(crow.group);
      importedDisplays.push(crow);
    }
  }

  pushBoxCollider(colliders, 19.2, 27.8, 5.3, 2.05);
  pushBoxCollider(colliders, 32.0, 27.8, 5.3, 2.05);

  const placard = createReviewPlacard(
    'Bridge Crossing Demo',
    'Imported bridge over blocked water',
    bridgeDisplay.accent,
  );
  placard.group.position.set(20.8, 0, 33.4);
  placard.group.rotation.y = Math.atan2(25.6 - 20.8, 27.8 - 33.4);
  scene.add(placard.group);
  interactables.push({
    id: 'review-bridge-crossing',
    object: placard.group,
    isActive: () => true,
    getPrompt: () => 'E Inspect bridge traversal demo',
    getFocusTarget: () => bridge.group.position.clone().add(new Vector3(0, 1.2, 0)),
    getFocusStrength: () => 0.86,
    interact(context) {
      context.audio.playPulseTone();
      context.dialogue.show(
        'Bridge Crossing Demo',
        'The imported bridge now spans the channel, and stepped deck surfaces lift the player onto the crossing.',
        {
          accent: bridgeDisplay.accent,
          subtitle: 'Localized bridge elevation test',
        },
      );
      context.hud.setToast('Cross the bridge to test a stepped walkable surface without enabling full terrain heights.');
    },
  });

  tickers.push((_delta, elapsed) => {
    const waterMaterial = water.material as {
      uniforms?: {
        time?: { value: number };
        sunDirection?: { value: Vector3 };
      };
    };
    if (waterMaterial.uniforms?.time) {
      waterMaterial.uniforms.time.value = elapsed * 0.38;
    }
    if (waterMaterial.uniforms?.sunDirection) {
      waterMaterial.uniforms.sunDirection.value
        .copy(lighting.sun.position)
        .normalize();
    }
    water.position.y = 0.006 + Math.sin(elapsed * 1.1) * 0.008;
    foamBands.forEach((foam, index) => {
      (foam.material as MeshStandardMaterial).opacity =
        0.64 + Math.sin(elapsed * 2 + index * 0.8) * 0.08;
      foam.position.z = (index === 0 ? -1.8 : 1.8) + Math.sin(elapsed * 1.2 + index) * 0.08;
    });
  });

  let nextCrowAt = 4.2;
  audioTickers.push((elapsed, audio) => {
    if (!crow || !audio.experimentalFx) {
      return;
    }
    if (elapsed < nextCrowAt) {
      return;
    }
    audio.playReviewAnimalCue('crow');
    nextCrowAt = elapsed + 7 + Math.random() * 6;
  });
}

function mountReviewSeaShipSample(
  scene: Scene,
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  sceneryDisplays: Map<string, ReviewGardenSceneryDisplaySpec>,
): void {
  const source = sceneryDisplays.get('review-scenery-sail-ship-user');
  if (!source) {
    return;
  }

  const imported = createImportedReviewFigure({
    ...source.reviewModel,
    bobAmplitude: 0,
    bobSpeed: 0,
  });
  imported.group.position.set(0, 0.08, -69.5);
  scene.add(imported.group);
  importedDisplays.push(imported);

  tickers.push((_delta, elapsed) => {
    const heading = elapsed * 0.26;
    const radiusX = 9.2;
    const radiusZ = 3.4;
    imported.group.position.x = Math.cos(heading) * radiusX;
    imported.group.position.z = -67.8 + Math.sin(heading * 1.08) * radiusZ;
    imported.group.position.y = 0.09 + Math.sin(elapsed * 1.8) * 0.06;
    const tangentX = -Math.sin(heading) * radiusX;
    const tangentZ = Math.cos(heading * 1.08) * radiusZ * 1.08;
    imported.group.rotation.y = Math.atan2(tangentX, tangentZ) + Math.PI * 0.5;
    imported.group.rotation.z = Math.sin(elapsed * 1.8) * 0.06;
    imported.group.rotation.x = Math.sin(elapsed * 1.4) * 0.04;
  });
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
    throw new Error('Unable to create review water normal texture.');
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

function mountReviewMixedGroundPatch(
  scene: Scene,
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  sceneryDisplays: Map<string, ReviewGardenSceneryDisplaySpec>,
): void {
  const patchPlacements: Array<{
    sourceId: string;
    position: [number, number, number];
    rotation?: number;
    modelOverride?: Partial<ReviewGardenSceneryDisplaySpec['reviewModel']>;
  }> = [
    {
      sourceId: 'review-scenery-rocks-rts',
      position: [7.2, 0.02, 29.0],
      rotation: -0.18,
    },
    {
      sourceId: 'review-scenery-gold-rocks-rts',
      position: [10.1, 0.02, 30.2],
      rotation: 0.14,
      modelOverride: {
        targetHeight: 1.04,
        yaw: 0.14,
        materialRoles: {
          Stone: 'secondary',
          Gold: 'accent',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#8b929e',
          secondary: '#9aa29a',
          accent: '#d2c792',
          metal: '#c9c2b5',
          trim: '#ece3c7',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [6.1, 0.02, 27.6],
      rotation: 0.06,
    },
    {
      sourceId: 'review-scenery-grass-rts',
      position: [9.5, 0.02, 27.1],
      rotation: -0.12,
      modelOverride: {
        targetHeight: 0.66,
        yaw: -0.12,
        materialRoles: {
          Atlas: 'primary',
          Dirt: 'secondary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#84aa73',
          secondary: '#9d8468',
          accent: '#cfe8a8',
          metal: '#c9c2b5',
          trim: '#e7efcf',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#817c72',
          eyes: '#2f3436',
        }),
        stripTextures: true,
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [8.0, 0.02, 27.8],
      rotation: -0.1,
    },
    {
      sourceId: 'review-scenery-flowers-creative',
      position: [11.1, 0.02, 28.3],
      rotation: 0.18,
      modelOverride: {
        targetHeight: 0.7,
        yaw: 0.18,
        materialRoles: {
          Material: 'accent',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#7fa46c',
          secondary: '#c2ab8b',
          accent: '#f4c58a',
          metal: '#c9c2b5',
          trim: '#fff2e4',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        stripTextures: true,
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-plant-big',
      position: [12.6, 0.02, 29.9],
      rotation: 0.16,
      modelOverride: {
        targetHeight: 0.64,
        yaw: 0.16,
        materialRoles: {
          Leaves: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#719b73',
          secondary: '#b0cb91',
          accent: '#dff0b8',
          metal: '#c9c2b5',
          trim: '#eef8da',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        stripTextures: true,
        allowGlow: false,
      },
    },
    {
      sourceId: 'review-scenery-plant-big',
      position: [5.2, 0.02, 30.6],
      rotation: -0.2,
      modelOverride: {
        targetHeight: 0.58,
        yaw: -0.2,
        materialRoles: {
          Leaves: 'primary',
        },
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: '#82a969',
          secondary: '#c4d997',
          accent: '#f2c29b',
          metal: '#c9c2b5',
          trim: '#f8edd7',
          hair: '#5b534a',
          boots: '#5d4a3a',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        stripTextures: true,
        allowGlow: false,
      },
    },
  ];

  for (const placement of patchPlacements) {
    const source = sceneryDisplays.get(placement.sourceId);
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
  }
}

function mountReviewMountainRing(
  scene: Scene,
  colliders: TraversalCollider[],
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  sceneryDisplays: Map<string, ReviewGardenSceneryDisplaySpec>,
): void {
  const source = sceneryDisplays.get('review-scenery-mountain-rts');
  if (!source) {
    return;
  }

  const mountainPlacements = [
    [-45.5, 0.02, 34.0, 4.8, -0.12],
    [-50.0, 0.02, 10.4, 4.1, 0.08],
    [-47.2, 0.02, -16.0, 4.5, -0.24],
    [-17.4, 0.02, 47.5, 3.8, 0.1],
    [15.6, 0.02, 48.6, 4.0, -0.08],
    [44.5, 0.02, 33.5, 4.4, 0.14],
    [49.6, 0.02, 2.8, 4.9, -0.18],
    [44.1, 0.02, -28.8, 4.2, 0.16],
    [10.8, 0.02, -45.6, 4.1, -0.12],
    [-18.6, 0.02, -44.8, 3.9, 0.06],
  ] as const;

  for (const [x, y, z, height, yaw] of mountainPlacements) {
    const imported = createImportedReviewFigure({
      ...source.reviewModel,
      bobAmplitude: 0,
      bobSpeed: 0,
      targetHeight: height,
      yaw,
    });
    imported.group.position.set(x, y, z);
    scene.add(imported.group);
    importedDisplays.push(imported);
    pushCircleCollider(colliders, x, z, Math.max(2.8, height * 0.78));
  }
}

function mountReviewRoamingAnimals(
  scene: Scene,
  importedDisplays: Array<ReturnType<typeof createImportedReviewFigure>>,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
  sceneryDisplays: Map<string, ReviewGardenSceneryDisplaySpec>,
): void {
  const roamingSpecs: Array<{
    sourceId: string;
    center: [number, number, number];
    bounds: [number, number];
    walkSpeed: number;
    runSpeed: number;
    phase: number;
  }> = [
    {
      sourceId: 'review-animal-fox',
      center: [17.8, 0.02, -7.2],
      bounds: [2.6, 1.5],
      walkSpeed: 1.1,
      runSpeed: 2.2,
      phase: 0.4,
    },
    {
      sourceId: 'review-animal-deer',
      center: [11.4, 0.02, -18.2],
      bounds: [3.4, 1.8],
      walkSpeed: 0.92,
      runSpeed: 1.8,
      phase: 1.3,
    },
    {
      sourceId: 'review-animal-shiba',
      center: [2.3, 0.02, -17.1],
      bounds: [2.2, 1.3],
      walkSpeed: 1.04,
      runSpeed: 1.9,
      phase: 2.2,
    },
  ];

  const roamers = roamingSpecs
    .map((spec) => {
      const source = sceneryDisplays.get(spec.sourceId);
      if (!source) {
        return null;
      }

      const imported = createImportedReviewFigure({
        ...source.reviewModel,
        bobAmplitude: 0,
        bobSpeed: 0,
      });
      imported.group.position.set(spec.center[0], spec.center[1], spec.center[2]);
      scene.add(imported.group);
      importedDisplays.push(imported);

      return {
        imported,
        center: new Vector3(spec.center[0], spec.center[1], spec.center[2]),
        bounds: spec.bounds,
        walkSpeed: spec.walkSpeed,
        runSpeed: spec.runSpeed,
        phase: spec.phase,
        target: new Vector3(spec.center[0], spec.center[1], spec.center[2]),
        speed: 0,
        moving: false,
        sprinting: false,
        nextStateAt: 3.4 + Math.random() * 2.6,
        nextAnimationAt: 0,
      };
    })
    .filter(Boolean) as Array<{
    imported: ReturnType<typeof createImportedReviewFigure>;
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

  tickers.push((delta, elapsed) => {
    roamers.forEach((roamer, index) => {
      if (!roamer.moving && elapsed >= roamer.nextStateAt) {
        const heading = elapsed * 0.37 + roamer.phase + index * 0.8;
        roamer.target.set(
          roamer.center.x +
            Math.cos(heading) * (0.6 + Math.random() * roamer.bounds[0]),
          roamer.center.y,
          roamer.center.z +
            Math.sin(heading * 1.14) * (0.4 + Math.random() * roamer.bounds[1]),
        );
        roamer.sprinting = Math.random() < 0.24;
        roamer.speed = roamer.sprinting ? roamer.runSpeed : roamer.walkSpeed;
        roamer.moving = true;
        roamer.imported.triggerInteraction([
          roamer.sprinting ? 'gallop' : 'walk',
          'walk',
        ]);
        roamer.nextAnimationAt = elapsed + (roamer.sprinting ? 0.72 : 1.1);
      }

      if (!roamer.moving) {
        return;
      }

      if (elapsed >= roamer.nextAnimationAt) {
        roamer.imported.triggerInteraction([
          roamer.sprinting ? 'gallop' : 'walk',
          'walk',
        ]);
        roamer.nextAnimationAt = elapsed + (roamer.sprinting ? 0.72 : 1.1);
      }

      const offset = roamer.target.clone().sub(roamer.imported.group.position);
      offset.y = 0;
      const distance = offset.length();
      if (distance < 0.12) {
        roamer.moving = false;
        roamer.imported.triggerInteraction(['eating', 'idle_headlow', 'idle_2', 'idle']);
        roamer.nextStateAt =
          elapsed + 1.8 + Math.random() * 3.2 + index * 0.18;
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
  });
}

function mountReviewLightDimmer(
  scene: Scene,
  interactables: Interactable[],
  lighting: LightingRig,
  state: { index: number },
): void {
  const dimmer = new Group();
  dimmer.position.set(-17.4, 0, 23.2);

  const base = new Mesh(
    new CylinderGeometry(0.48, 0.56, 0.28, 18),
    new MeshStandardMaterial({
      color: '#6a5a48',
      roughness: 0.88,
    }),
  );
  base.position.y = 0.14;
  dimmer.add(base);

  const stem = new Mesh(
    new CylinderGeometry(0.1, 0.12, 0.9, 12),
    new MeshStandardMaterial({
      color: '#8c7a63',
      roughness: 0.74,
    }),
  );
  stem.position.y = 0.72;
  dimmer.add(stem);

  const crystal = new Mesh(
    new OctahedronGeometry(0.24, 0),
    new MeshStandardMaterial({
      color: '#aee7ff',
      emissive: new Color('#9fdcff'),
      emissiveIntensity: 0.24,
      roughness: 0.2,
    }),
  );
  crystal.position.y = 1.3;
  dimmer.add(crystal);

  applyShadowPolicy(dimmer);
  scene.add(dimmer);

  interactables.push({
    id: 'review-light-dimmer',
    object: dimmer,
    isActive: () => true,
    getPrompt: () => 'E Cycle review lighting',
    interact(context) {
      state.index = (state.index + 1) % REVIEW_LIGHT_LEVELS.length;
      applyReviewLightLevel(scene, lighting, state.index);
      context.audio.playPulseTone();
      context.dialogue.show(
        'Review Light Dimmer',
        REVIEW_LIGHT_LEVELS[state.index].label,
        {
          accent: '#9fdcff',
          subtitle: 'Shadow and mood tester',
        },
      );
    },
  });
}

function mountPlayableLightDimmer(
  scene: Scene,
  interactables: Interactable[],
  lighting: LightingRig,
): void {
  const state = { index: 2 };
  const dimmer = new Group();
  dimmer.position.set(-20.2, 0, 8.9);

  const base = new Mesh(
    new CylinderGeometry(0.42, 0.5, 0.22, 18),
    new MeshStandardMaterial({
      color: '#655543',
      roughness: 0.9,
    }),
  );
  base.position.y = 0.12;
  dimmer.add(base);

  const stem = new Mesh(
    new CylinderGeometry(0.08, 0.1, 0.82, 12),
    new MeshStandardMaterial({
      color: '#8c7a63',
      roughness: 0.76,
    }),
  );
  stem.position.y = 0.64;
  dimmer.add(stem);

  const crystal = new Mesh(
    new OctahedronGeometry(0.2, 0),
    new MeshStandardMaterial({
      color: '#aee7ff',
      emissive: new Color('#9fdcff'),
      emissiveIntensity: 0.28,
      roughness: 0.22,
    }),
  );
  crystal.position.y = 1.12;
  dimmer.add(crystal);

  applyShadowPolicy(dimmer);
  scene.add(dimmer);

  interactables.push({
    id: 'valley-light-dimmer',
    object: dimmer,
    isActive: () => true,
    getPrompt: () => 'E Cycle valley lighting',
    interact(context) {
      state.index = (state.index + 1) % REVIEW_LIGHT_LEVELS.length;
      applyReviewLightLevel(scene, lighting, state.index);
      context.audio.playPulseTone();
      context.dialogue.show(
        'Bloom Dial',
        REVIEW_LIGHT_LEVELS[state.index].label,
        {
          speakerId: 'juniper',
          accent: '#f1d68f',
          subtitle: 'Lighting review control',
        },
      );
      context.hud.setToast(`Valley lighting: ${REVIEW_LIGHT_LEVELS[state.index].label}`);
    },
  });
}

const REVIEW_LIGHT_LEVELS = [
  {
    label: 'Twilight review preset',
    background: '#364150',
    fog: '#2f3844',
    sky: '#5f7283',
    ground: '#262d22',
    skyIntensity: 0.18,
    sunColor: '#9fa2a8',
    sunIntensity: 0.22,
    glow: 0.52,
    exposure: 0.82,
  },
  {
    label: 'Overcast review preset',
    background: '#5d6d7d',
    fog: '#53606b',
    sky: '#8ea4b3',
    ground: '#3d4a37',
    skyIntensity: 0.42,
    sunColor: '#c9c3b6',
    sunIntensity: 0.56,
    glow: 0.76,
    exposure: 0.9,
  },
  {
    label: 'Sunny review preset',
    background: '#8ec8e8',
    fog: '#84b5c8',
    sky: '#c4efff',
    ground: '#577247',
    skyIntensity: 1.52,
    sunColor: '#fff3cf',
    sunIntensity: 2.18,
    glow: 1.2,
    exposure: 1,
  },
  {
    label: 'Golden review preset',
    background: '#ceb98e',
    fog: '#b39a77',
    sky: '#e9d0ad',
    ground: '#575a3b',
    skyIntensity: 0.66,
    sunColor: '#f6cf92',
    sunIntensity: 1.34,
    glow: 0.96,
    exposure: 0.94,
  },
] as const;

function applyReviewLightLevel(
  scene: Scene,
  lighting: LightingRig,
  levelIndex: number,
): void {
  const level = REVIEW_LIGHT_LEVELS[levelIndex] ?? REVIEW_LIGHT_LEVELS[2];
  if (scene.background instanceof Color) {
    scene.background.set(level.background);
  } else {
    scene.background = new Color(level.background);
  }
  if (scene.fog && 'color' in scene.fog) {
    scene.fog.color.set(level.fog);
  }
  lighting.sky.color.set(level.sky);
  lighting.sky.groundColor.set(level.ground);
  lighting.sky.intensity = level.skyIntensity;
  lighting.sun.color.set(level.sunColor);
  lighting.sun.intensity = level.sunIntensity;
  lighting.sun.shadow.radius = levelIndex === 0 ? 4.5 : levelIndex === 1 ? 3.8 : 3;
  lighting.sun.shadow.bias =
    levelIndex === 0 ? -0.00008 : levelIndex === 1 ? -0.00012 : levelIndex === 2 ? -0.00018 : -0.00016;
  lighting.sun.shadow.normalBias =
    levelIndex === 0 ? 0.01 : levelIndex === 1 ? 0.012 : levelIndex === 2 ? 0.018 : 0.022;
  lighting.heartGlow.intensity = level.glow;
  scene.userData.toneMappingExposure = level.exposure;
}

function pushReviewSceneryCollider(
  colliders: TraversalCollider[],
  display: ReviewGardenSceneryDisplaySpec,
  position: [number, number, number],
  rotation: number,
): void {
  if (display.colliderRadius <= 0) {
    return;
  }

  switch (display.id) {
    case 'review-scenery-market-stalls-rts':
      pushBoxCollider(
        colliders,
        position[0],
        position[2],
        1.46,
        0.9,
        rotation,
      );
      return;
    case 'review-scenery-village-market-rts':
      pushBoxCollider(
        colliders,
        position[0],
        position[2],
        1.82,
        1.14,
        rotation,
      );
      return;
    case 'review-scenery-wooden-fortress-rts':
      pushBoxCollider(
        colliders,
        position[0],
        position[2],
        2.46,
        1.34,
        rotation,
      );
      return;
    default:
      pushCircleCollider(
        colliders,
        position[0],
        position[2],
        display.colliderRadius,
      );
  }
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const delta = Math.atan2(
    Math.sin(target - current),
    Math.cos(target - current),
  );
  return current + delta * alpha;
}

function buildReviewInspection(
  display: ReviewGardenInspectableDisplaySpec,
  entry: AssetEntry,
  options: {
    preface?: string;
    interactionLabel?: string;
  } = {},
): {
  subtitle: string;
  line: string;
  toast: string;
} {
  const lines: string[] = [];
  const metric = getImportedAssetMetric(entry.id);
  if (options.preface) {
    lines.push(options.preface, '');
  }
  lines.push(
    `Catalog label: ${display.subtitle}`,
    `Family: ${REVIEW_FAMILY_LABELS[entry.family]} • Status: ${formatPromotionStatus(entry.status)} • Live valley: ${entry.liveAllowed ? 'yes' : 'review only'}`,
    `Source: ${entry.source} • License: ${entry.license} • Catalog target: ~${entry.compressedSizeKb} KB`,
    `Theme: ${entry.themeProfile}`,
    `Collider: ${formatColliderProfile(entry.colliderProfile)}`,
    `Animation: ${formatAnimationProfile(entry.animationProfile)}`,
  );
  if (metric) {
    lines.push(
      `Payload audit: ${metric.actualSizeKb.toFixed(1)} KB shipped • ${metric.meshGpuKb.toFixed(1)} KB mesh upload • ${metric.materialCount} materials • ${metric.textureCount} textures • ${metric.animationCount} clips`,
      `Colors: ${metric.colorReview}`,
      `Shadows: ${metric.shadowReview}`,
      `Runtime: ${metric.runtimeReview}`,
      `Optimization priority: ${metric.optimizationPriority.toUpperCase()} • ${metric.recommendation}`,
    );
  }
  if (options.interactionLabel) {
    lines.push(`Interaction: ${options.interactionLabel}`);
  }
  if (display.notes.length > 0) {
    lines.push('', 'Review notes:');
    lines.push(...display.notes.map((note) => `- ${note}`));
  }

  return {
    subtitle: `${REVIEW_FAMILY_LABELS[entry.family]} • ${entry.source} • ${entry.license} • ${metric ? `${metric.actualSizeKb.toFixed(1)} KB shipped` : `${entry.compressedSizeKb} KB`}`,
    line: lines.join('\n'),
    toast: `${formatPromotionStatus(entry.status)} • ${entry.liveAllowed ? 'live allowed' : 'review only'} • ${formatColliderProfile(entry.colliderProfile)}${metric ? ` • ${metric.optimizationPriority} priority` : ''}`,
  };
}

function formatPromotionStatus(status: AssetEntry['status']): string {
  switch (status) {
    case 'needs_edit':
      return 'Needs Edit';
    case 'approved':
      return 'Approved';
    case 'live':
      return 'Live';
    case 'review':
      return 'In Review';
    case 'rejected':
      return 'Rejected';
    default:
      return status;
  }
}

function formatColliderProfile(profile: AssetEntry['colliderProfile']): string {
  switch (profile.kind) {
    case 'circle':
      return `circle r=${profile.radius?.toFixed(2) ?? '0.00'}`;
    case 'box':
      return `box ${profile.halfX?.toFixed(2) ?? '0.00'} x ${profile.halfZ?.toFixed(2) ?? '0.00'}`;
    default:
      return 'none';
  }
}

function formatAnimationProfile(profile: AssetEntry['animationProfile']): string {
  if (profile.kind === 'none') {
    return 'none';
  }

  const pieces: string[] = [profile.kind];
  const clipKinds: Array<keyof Omit<AssetEntry['animationProfile'], 'kind'>> = [
    'idle',
    'ambient',
    'interact',
    'walk',
    'run',
  ];
  for (const kind of clipKinds) {
    const clips = profile[kind];
    if (clips && clips.length > 0) {
      pieces.push(`${kind}:${clips.join('/')}`);
    }
  }
  return pieces.join(' • ');
}

function createReviewDisplayInteractable(
  display: ReviewGardenInspectableDisplaySpec,
  placard: Group,
  focusOffset: Vector3,
): Interactable {
  const entry = getImportedAssetEntry(display.id);
  return {
    id: display.id,
    object: placard,
    isActive: () => true,
    getPrompt: () => 'E Inspect asset details',
    getFocusTarget: () => placard.position.clone().add(focusOffset),
    getFocusStrength: () => 0.74,
    interact(context) {
      context.audio.playPulseTone();
      const inspection = buildReviewInspection(display, entry, {
        preface: 'Catalog inspection active.',
      });
      context.dialogue.show(
        display.title,
        inspection.line,
        {
          accent: display.accent,
          subtitle: inspection.subtitle,
        },
      );
      context.hud.setToast(inspection.toast);
    },
  };
}

function createReviewCharacterInteractable(
  display: ReviewGardenCharacterDisplaySpec,
  target: Group,
  imported?: ReturnType<typeof createImportedReviewFigure>,
): Interactable {
  const entry = getImportedAssetEntry(display.id);
  return {
    id: `${display.id}-voice`,
    object: target,
    isActive: () => true,
    getPrompt: () => `E Greet ${display.title}`,
    getFocusTarget: () => target.position.clone().add(new Vector3(0, 1.3, 0)),
    getFocusStrength: () => 0.88,
    interact(context) {
      context.audio.playDialogueLine(display.variant, display.reviewLine);
      const inspection = buildReviewInspection(display, entry, {
        preface: `Voice preview: "${display.reviewLine}"`,
        interactionLabel: 'Greeting / character voice test',
      });
      context.dialogue.show(display.title, inspection.line, {
        speakerId: display.variant,
        accent: display.accent,
        subtitle: inspection.subtitle,
      });
      context.hud.setToast(inspection.toast);
      imported?.triggerInteraction();
    },
  };
}

function createReviewAnimatedSceneryInteractable(
  display: ReviewGardenInspectableDisplaySpec,
  target: Group,
  imported: ReturnType<typeof createImportedReviewFigure>,
): Interactable {
  const entry = getImportedAssetEntry(display.id);
  return {
    id: `${display.id}-observe`,
    object: target,
    isActive: () => true,
    getPrompt: () => `E Observe ${display.title}`,
    getFocusTarget: () => target.position.clone().add(new Vector3(0, 1.4, 0)),
    getFocusStrength: () => 0.82,
    interact(context) {
      imported.triggerInteraction();
      const playedCue = playReviewSceneryCue(context.audio, display.id);
      if (!playedCue) {
        context.audio.playPulseTone();
      }
      const inspection = buildReviewInspection(display, entry, {
        preface: 'Interaction preview triggered.',
        interactionLabel: 'Observe / ambient clip preview',
      });
      context.dialogue.show(display.title, inspection.line, {
        accent: display.accent,
        subtitle: inspection.subtitle,
      });
      context.hud.setToast(inspection.toast);
    },
  };
}

function playReviewSceneryCue(
  audio: AudioManager,
  displayId: string,
): boolean {
  switch (displayId) {
    case 'review-animal-wolf':
      audio.playReviewAnimalCue('wolf');
      return true;
    case 'review-animal-fox':
      audio.playReviewAnimalCue('fox');
      return true;
    case 'review-animal-crow':
      audio.playReviewAnimalCue('crow');
      return true;
    case 'review-animal-hummingbird':
    case 'review-animal-hummingbird-rose':
    case 'review-animal-hummingbird-gold':
      audio.playReviewAnimalCue('hummingbird');
      return true;
    case 'review-animal-stag':
    case 'review-animal-deer':
      audio.playReviewAnimalCue('deer');
      return true;
    default:
      return false;
  }
}

function createReviewRepairInteractable(
  display: ReviewGardenInspectableDisplaySpec,
  target: Group,
  rig: ReturnType<typeof createRepairPreviewRig>,
): Interactable {
  const entry = getImportedAssetEntry(display.id);
  return {
    id: `${display.id}-repair`,
    object: target,
    isActive: () => true,
    getPrompt: () => 'E Toggle repair preview',
    getFocusTarget: () => target.position.clone().add(new Vector3(0, 1.55, 0)),
    getFocusStrength: () => 0.88,
    interact(context) {
      const restored = rig.toggle();
      context.audio.playTaskCue('repair');
      const inspection = buildReviewInspection(display, entry, {
        preface: restored
          ? 'Restored preview active. This is the fully healed landmark read.'
          : 'Broken preview active. This is the pre-restoration landmark read.',
        interactionLabel: 'Repair-state comparison',
      });
      context.dialogue.show(
        display.title,
        inspection.line,
        {
          accent: display.accent,
          subtitle: inspection.subtitle,
        },
      );
      context.hud.setToast(inspection.toast);
    },
  };
}

function createReviewBonfireInteractable(
  display: ReviewGardenInspectableDisplaySpec,
  target: Group,
  rig: ReturnType<typeof createBonfirePreviewRig>,
): Interactable {
  const entry = getImportedAssetEntry(display.id);
  return {
    id: `${display.id}-ignite`,
    object: target,
    isActive: () => true,
    getPrompt: () => 'E Light bonfire preview',
    getFocusTarget: () => target.position.clone().add(new Vector3(0, 1.0, 0)),
    getFocusStrength: () => 0.84,
    interact(context) {
      const lit = rig.toggle();
      context.audio.playTaskCue(lit ? 'repair' : 'free');
      const inspection = buildReviewInspection(display, entry, {
        preface: lit
          ? 'Lit preview active. This reads as a welcoming route or festival fire.'
          : 'Dormant preview active. This is the unlit staging read.',
        interactionLabel: 'Bonfire ignition preview',
      });
      context.dialogue.show(
        display.title,
        inspection.line,
        {
          accent: display.accent,
          subtitle: inspection.subtitle,
        },
      );
      context.hud.setToast(inspection.toast);
    },
  };
}

function createRepairPreviewRig(
  kind: 'house' | 'windmill' | 'fountain',
  importedGroup: Group,
  accentColor: string,
  targetHeight: number,
): {
  toggle(): boolean;
  update(elapsed: number): void;
} {
  const effects = new Group();
  importedGroup.add(effects);

  const brokenBoards = new Group();
  effects.add(brokenBoards);

  const boardMaterial = new MeshStandardMaterial({
    color: '#6f5847',
    roughness: 0.88,
  });
  const glowMaterial = new MeshStandardMaterial({
    color: '#fff4d4',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.24,
    roughness: 0.26,
    transparent: true,
    opacity: 0.82,
  });
  const smokeMaterial = new MeshStandardMaterial({
    color: '#e8e1d3',
    roughness: 1,
    transparent: true,
    opacity: 0.55,
  });

  const smokePuffs: Mesh[] = [];
  const smokeAnchors: Array<{ baseY: number; spread: number; phase: number }> = [];
  const bubblePuffs: Mesh[] = [];
  const bubbleAnchors: Array<{ baseY: number; radius: number; phase: number }> = [];
  let restored = false;
  let initialized = false;

  if (kind === 'house') {
    for (const [x, y, z, rot] of [
      [0, targetHeight * 0.36, targetHeight * 0.2, 0.58],
      [0.08, targetHeight * 0.5, targetHeight * 0.2, -0.62],
      [-0.08, targetHeight * 0.64, targetHeight * 0.2, 0.48],
    ]) {
      const plank = new Mesh(
        new BoxGeometry(targetHeight * 0.38, targetHeight * 0.06, targetHeight * 0.04),
        boardMaterial,
      );
      plank.userData.reviewFx = true;
      plank.position.set(x, y, z);
      plank.rotation.z = rot;
      brokenBoards.add(plank);
    }

    for (const [x, y] of [
      [-targetHeight * 0.14, targetHeight * 0.44],
      [targetHeight * 0.14, targetHeight * 0.44],
    ]) {
      const glow = new Mesh(
        new BoxGeometry(targetHeight * 0.14, targetHeight * 0.12, 0.02),
        glowMaterial.clone(),
      );
      glow.userData.reviewFx = true;
      glow.position.set(x, y, targetHeight * 0.19);
      glow.visible = false;
      effects.add(glow);
    }

    for (let index = 0; index < 5; index += 1) {
      const puff = new Mesh(new SphereGeometry(targetHeight * 0.07, 10, 10), smokeMaterial.clone());
      puff.userData.reviewFx = true;
      puff.visible = false;
      effects.add(puff);
      smokePuffs.push(puff);
      smokeAnchors.push({
        baseY: targetHeight * 0.82 + index * targetHeight * 0.02,
        spread: targetHeight * 0.04 + index * targetHeight * 0.01,
        phase: index * 0.8,
      });
    }
  } else {
    if (kind === 'windmill') {
      for (const [x, y, rot] of [
        [0, targetHeight * 0.28, 0.42],
        [0.1, targetHeight * 0.44, -0.38],
      ]) {
        const plank = new Mesh(
          new BoxGeometry(targetHeight * 0.26, targetHeight * 0.05, targetHeight * 0.035),
          boardMaterial,
        );
        plank.userData.reviewFx = true;
        plank.position.set(x, y, targetHeight * 0.18);
        plank.rotation.z = rot;
        brokenBoards.add(plank);
      }
    } else {
      for (const [x, z, scale] of [
        [-0.12, 0.08, 0.9],
        [0.14, -0.02, 0.84],
        [0.04, -0.18, 0.72],
      ]) {
        const blight = new Mesh(
          new SphereGeometry(targetHeight * 0.08 * scale, 10, 10),
          new MeshStandardMaterial({
            color: '#4f5d4f',
            emissive: '#29362e',
            emissiveIntensity: 0.08,
            roughness: 0.92,
          }),
        );
        blight.userData.reviewFx = true;
        blight.position.set(x * targetHeight, targetHeight * 0.46, z * targetHeight);
        brokenBoards.add(blight);
      }

      for (let index = 0; index < 7; index += 1) {
        const bubble = new Mesh(
          new SphereGeometry(targetHeight * 0.035, 10, 10),
          new MeshStandardMaterial({
            color: '#d7f4ff',
            emissive: new Color(accentColor),
            emissiveIntensity: 0.18,
            roughness: 0.14,
            transparent: true,
            opacity: 0.7,
          }),
        );
        bubble.userData.reviewFx = true;
        bubble.visible = false;
        effects.add(bubble);
        bubblePuffs.push(bubble);
        bubbleAnchors.push({
          baseY: targetHeight * 0.34 + index * targetHeight * 0.018,
          radius: targetHeight * (0.06 + (index % 3) * 0.018),
          phase: index * 0.42,
        });
      }
    }
  }

  return {
    toggle() {
      restored = !restored;
      initialized = false;
      return restored;
    },
    update(elapsed) {
      if (!initialized) {
        initialized = applyImportedStructureState();
      }

      brokenBoards.visible = !restored;

      if (kind === 'house') {
        effects.children
          .filter((child) => child !== brokenBoards)
          .forEach((child) => {
            child.visible = restored;
          });
        smokePuffs.forEach((puff, index) => {
          if (!restored) {
            return;
          }
          const anchor = smokeAnchors[index];
          const phase = (elapsed * 0.42 + anchor.phase) % 1;
          puff.position.set(
            targetHeight * 0.13 + Math.sin(elapsed * 0.9 + index) * anchor.spread,
            anchor.baseY + phase * targetHeight * 0.36,
            -targetHeight * 0.04 + Math.cos(elapsed * 0.8 + index) * anchor.spread * 0.35,
          );
          const scale = 0.72 + phase * 0.8;
          puff.scale.setScalar(scale);
          const material = puff.material as MeshStandardMaterial;
          material.opacity = (1 - phase) * 0.44;
        });
      } else if (kind === 'fountain') {
        bubblePuffs.forEach((bubble, index) => {
          bubble.visible = restored;
          if (!restored) {
            return;
          }
          const anchor = bubbleAnchors[index];
          const phase = (elapsed * 0.58 + anchor.phase) % 1;
          bubble.position.set(
            Math.sin(elapsed * 1.8 + index) * anchor.radius,
            anchor.baseY + phase * targetHeight * 0.44,
            Math.cos(elapsed * 1.5 + index) * anchor.radius,
          );
          const scale = 0.44 + phase * 0.8;
          bubble.scale.setScalar(scale);
          const material = bubble.material as MeshStandardMaterial;
          material.opacity = (1 - phase) * 0.64;
        });
      }
    },
  };

  function applyImportedStructureState(): boolean {
    let foundMesh = false;
    importedGroup.traverse((child) => {
      if (!(child instanceof Mesh) || child.userData.reviewFx) {
        return;
      }

      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        if (!(material instanceof MeshStandardMaterial)) {
          continue;
        }
        foundMesh = true;
        if (!material.userData.reviewBaseColor) {
          material.userData.reviewBaseColor = material.color.getHexString();
          material.userData.reviewBaseRoughness = material.roughness;
          material.userData.reviewBaseMetalness = material.metalness;
        }
        const baseColor = new Color(`#${material.userData.reviewBaseColor as string}`);
        if (restored) {
          material.color.copy(baseColor);
          material.roughness = material.userData.reviewBaseRoughness as number;
          material.metalness = material.userData.reviewBaseMetalness as number;
          material.emissive.set(baseColor);
          material.emissiveIntensity = kind === 'house' ? 0.04 : kind === 'fountain' ? 0.05 : 0.03;
        } else {
          material.color.copy(baseColor).multiplyScalar(kind === 'house' ? 0.62 : kind === 'fountain' ? 0.54 : 0.58);
          material.roughness = Math.max(material.roughness, 0.9);
          material.metalness = Math.min(material.metalness, 0.04);
          material.emissive.set('#000000');
          material.emissiveIntensity = 0;
        }

        if (kind === 'fountain') {
          const childName = child.name.toLowerCase();
          if (childName.includes('water')) {
            material.color.set(restored ? accentColor : '#5b676d');
            material.emissive.set(restored ? accentColor : '#203038');
            material.emissiveIntensity = restored ? 0.2 : 0.02;
            material.roughness = restored ? 0.12 : 0.84;
            material.metalness = restored ? 0.04 : 0;
          } else if (childName.includes('leaves')) {
            material.color.set(restored ? '#7da86e' : '#617060');
            material.emissive.set(restored ? '#8bdca7' : '#000000');
            material.emissiveIntensity = restored ? 0.05 : 0;
          } else if (childName.includes('fountain')) {
            material.color.set(restored ? '#b9a68e' : '#7c736a');
          }
        }
        material.needsUpdate = true;
      }
    });
    return foundMesh;
  }
}

function getRegionOffset(regionId: keyof typeof REGION_LAYOUTS): Vector3 {
  const layout = REGION_LAYOUTS[regionId];
  return new Vector3(
    layout.center[0] - layout.legacyCenter[0],
    0,
    layout.center[2] - layout.legacyCenter[2],
  );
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

function createBonfirePreviewRig(
  importedGroup: Group,
  accentColor: string,
): {
  toggle(): boolean;
  update(elapsed: number): void;
} {
  const effects = new Group();
  importedGroup.add(effects);

  const emberMaterial = new MeshStandardMaterial({
    color: '#ffd48c',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.32,
    roughness: 0.32,
    transparent: true,
    opacity: 0.92,
  });
  const flameMaterial = new MeshStandardMaterial({
    color: '#fff0bf',
    emissive: new Color('#ffb76a'),
    emissiveIntensity: 0.78,
    roughness: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  const smokeMaterial = new MeshStandardMaterial({
    color: '#e7ddd2',
    roughness: 1,
    transparent: true,
    opacity: 0.42,
  });

  const emberBed = new Mesh(
    new SphereGeometry(0.11, 12, 12),
    emberMaterial,
  );
  emberBed.scale.set(1.05, 0.38, 1.0);
  emberBed.position.set(0, 0.09, 0);
  emberBed.visible = false;
  effects.add(emberBed);

  const flames: Mesh[] = [];
  const flameOffsets = [
    [-0.05, 0.28, 0.02, 0.18],
    [0.06, 0.34, -0.03, -0.12],
    [0.01, 0.4, 0.04, 0.08],
  ] as const;
  for (const [x, y, z, rot] of flameOffsets) {
    const flame = new Mesh(
      new ConeGeometry(0.16, 0.62, 12),
      flameMaterial.clone(),
    );
    flame.position.set(x, y, z);
    flame.rotation.z = rot;
    flame.visible = false;
    effects.add(flame);
    flames.push(flame);
  }

  const fireLight = new PointLight('#ffb76a', 0, 8, 2);
  fireLight.position.set(0, 0.7, 0);
  effects.add(fireLight);

  const smokePuffs: Mesh[] = [];
  for (let index = 0; index < 3; index += 1) {
    const puff = new Mesh(
      new SphereGeometry(0.08 + index * 0.02, 10, 10),
      smokeMaterial.clone(),
    );
    puff.position.set(index * 0.03 - 0.03, 0.42 + index * 0.08, 0);
    puff.visible = false;
    effects.add(puff);
    smokePuffs.push(puff);
  }

  applyShadowPolicy(effects);
  let lit = false;

  return {
    toggle() {
      lit = !lit;
      emberBed.visible = lit;
      flames.forEach((flame) => {
        flame.visible = lit;
      });
      smokePuffs.forEach((puff) => {
        puff.visible = lit;
      });
      fireLight.intensity = lit ? 0.82 : 0;
      return lit;
    },
    update(elapsed) {
      if (!lit) {
        effects.rotation.y = 0;
        return;
      }

      effects.rotation.y = Math.sin(elapsed * 0.8) * 0.05;
      emberBed.scale.y = 0.3 + Math.sin(elapsed * 3.8) * 0.05;
      emberMaterial.opacity = 0.74 + Math.sin(elapsed * 4.6) * 0.08;
      fireLight.intensity = 0.82 + Math.sin(elapsed * 5.2) * 0.08;

      flames.forEach((flame, index) => {
        flame.scale.setScalar(1.04 + Math.sin(elapsed * (5.2 + index) + index) * 0.18);
        flame.position.y = 0.28 + index * 0.09 + Math.sin(elapsed * 4.2 + index * 0.7) * 0.06;
        flame.rotation.y = elapsed * (0.8 + index * 0.26);
      });

      smokePuffs.forEach((puff, index) => {
        puff.position.y = 0.4 + index * 0.08 + Math.sin(elapsed * 1.6 + index * 0.8) * 0.06;
        puff.position.x = Math.sin(elapsed * 1.1 + index) * 0.04;
        puff.scale.setScalar(0.92 + Math.sin(elapsed * 1.4 + index) * 0.12);
      });
    },
  };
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
  const mound = new Mesh(
    new CylinderGeometry(10.5, 12.5, 1.8, 32),
    moundMaterial,
  );
  mound.position.set(0, -0.45, 0);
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
  if (!USE_IMPORTED_PLAYABLE_ART) {
    applyShadowPolicy(lanternGroup);
    scene.add(lanternGroup);
  }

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
  if (!USE_IMPORTED_PLAYABLE_ART) {
    applyShadowPolicy(ribbonGroup);
    scene.add(ribbonGroup);
  }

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
  const arrivalPortal = buildBloomArch('#9fe6ff');
  arrivalPortal.position.copy(portalSpawn.clone().add(new Vector3(0, 0, -1.6)));
  arrivalPortal.visible = portal.context.fromPortal || portal.hasReturnPortal();
  const arrivalWindow = createPortalSurface('#9fe6ff');
  arrivalPortal.add(arrivalWindow);
  const arrivalSparkles = new Sparkles({
    count: 20,
    scale: [2.4, 3.2, 2.4],
    size: 5,
    speed: 0.45,
    opacity: 0.85,
    color: '#b9f0ff',
    noise: [1.4, 1.8, 1.4],
  });
  arrivalSparkles.position.set(0, 1.72, 0);
  arrivalPortal.add(arrivalSparkles);
  portalSurfaces.push(arrivalWindow);
  applyShadowPolicy(arrivalPortal);
  scene.add(arrivalPortal);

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

  const exitPortal = buildBloomArch('#ffd98e');
  exitPortal.position.set(7.6, 0, 6.2);
  const exitWindow = createPortalSurface('#ffd98e');
  exitPortal.add(exitWindow);
  const exitSparkles = new Sparkles({
    count: 24,
    scale: [2.6, 3.4, 2.6],
    size: 5.4,
    speed: 0.52,
    opacity: 0.92,
    color: '#ffe1a2',
    noise: [1.2, 1.6, 1.2],
  });
  exitSparkles.position.set(0, 1.72, 0);
  exitPortal.add(exitSparkles);
  portalSurfaces.push(exitWindow);
  applyShadowPolicy(exitPortal);
  scene.add(exitPortal);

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
    object: arrivalPortal,
    isActive: () => portal.hasReturnPortal(),
    getPrompt: () => 'E Return through the bloom portal',
    getFocusTarget: () => arrivalPortal.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.82,
    interact(context) {
      context.audio.playReleaseTone();
      context.beginPortalTransition('return', context.playerSpeed);
    },
  });

  interactables.push({
    id: 'exit_portal',
    object: exitPortal,
    isActive: () => true,
    getPrompt() {
      const summary = world.getValleySummary();
      return summary.thrivingRegions === summary.totalRegions
        ? 'E Enter the Vibeverse bloom arch'
        : `Restore all four regions (${summary.thrivingRegions}/${summary.totalRegions})`;
    },
    getFocusTarget: () => exitPortal.position.clone().add(new Vector3(0, 1.8, 0)),
    getFocusStrength: () => 0.92,
    interact(context) {
      const summary = context.world.getValleySummary();
      if (summary.thrivingRegions !== summary.totalRegions) {
        context.hud.setToast(
          `The bloom arch needs the whole valley. ${summary.thrivingRegions}/${summary.totalRegions} regions are thriving.`,
        );
        return;
      }

      context.audio.playReleaseTone();
      context.beginPortalTransition('exit', context.playerSpeed);
    },
  });

  interactables.push({
    id: 'future_gate_hook',
    object: futureGate,
    isActive: () => true,
    getPrompt: () => 'E Inspect the sealed bloom route',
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

    [arrivalPortal, exitPortal, futureGate].forEach((arch, index) => {
      arch.rotation.y += 0.005;
      animateGroupGlow(arch, elapsed * 2.4 + index * 0.6, 0.12);
    });
    arrivalSparkles.update(elapsed);
    exitSparkles.update(elapsed);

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
          exitPortal,
          snapshot.stage === 'thriving' ? 1.25 : 0.45 + ratio * 0.5,
        );
        arrivalWindow.visible = portal.context.fromPortal || portal.hasReturnPortal();
        arrivalSparkles.visible = arrivalWindow.visible;
        exitWindow.visible = true;
        exitSparkles.visible = true;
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
  const center = new Vector3(23, 0, -14);
  const importedUpdaters: Array<(elapsed: number) => void> = [];
  const regionGuide = REGION_GUIDES.sunken_garden;
  const landmarks = {
    gate: [16.6, 0, -13.4] as [number, number, number],
    lotusDais: [23.8, 0, -11.9] as [number, number, number],
    conservatory: [29, 0, -16.2] as [number, number, number],
    pollinatorCage: [29, 0, -16.2] as [number, number, number],
  };

  const baseMaterial = new MeshStandardMaterial({
    color: Palette.gardenGround,
    roughness: 0.92,
  });
  const base = new Mesh(new CylinderGeometry(8.5, 10.5, 1.4, 30), baseMaterial);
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
  const waterRibbon = new Mesh(new BoxGeometry(14, 0.18, 1.8), waterMaterial);
  waterRibbon.position.set(22, 0.1, -14);
  waterRibbon.receiveShadow = true;
  scene.add(waterRibbon);

  let islandShallows: Mesh | null = null;
  let moatWater: Water | null = null;
  let moatFoam: Mesh | null = null;
  if (USE_IMPORTED_PLAYABLE_ART) {
    islandShallows = new Mesh(
      new CircleGeometry(12.6, 64),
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

    moatWater = new Water(new CircleGeometry(11.8, 72), {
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
      new TorusGeometry(10.6, 0.26, 10, 64),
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
    1.9,
    1.34,
  );

  for (const bank of [
    { position: [18.8, 0, -16.8], scale: [2.2, 0.5, 1.7] as [number, number, number], color: '#4f6a55' },
    { position: [27.2, 0, -11.4], scale: [2.1, 0.46, 1.8] as [number, number, number], color: '#54715a' },
    { position: [23.4, 0, -18.5], scale: [2.5, 0.56, 1.9] as [number, number, number], color: '#48634f' },
  ]) {
    const rise = createTerrainRise(bank.scale, bank.color, USE_IMPORTED_PLAYABLE_ART);
    rise.position.set(bank.position[0], 0, bank.position[2]);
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
    const pool = createGardenPool('#9ee8da');
    pool.group.position.set(x, 0, z);
    pool.group.scale.setScalar(0.9);
    scene.add(pool.group);
    pondWaterMaterials.push(...pool.waterMaterials);
    pondTrimMaterials.push(...pool.trimMaterials);

    const bed = createFlowerPatch('#ffd4df', '#9ee8da', 0.74, 6);
    bed.position.set(x + 1.1, 0, z + 0.2);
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
  pushCircleCollider(colliders, landmarks.gate[0], landmarks.gate[2], 1.24);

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
      const flowers = createImportedReviewFigure({
        ...getImportedAssetModelSpec('review-scenery-flowers-creative', {
          theme: flowerThemes[index % flowerThemes.length],
          targetHeight: 0.74 + (index % 2) * 0.06,
        }),
        bobAmplitude: 0,
        bobSpeed: 0,
        yaw: index * 0.5,
      });
      flowers.group.position.set(x, 0.02, z);
      flowers.group.visible = false;
      scene.add(flowers.group);
      importedLotusClusters.push(flowers);
      importedUpdaters.push((elapsed) => flowers.update(elapsed));
    }
  }
  scene.add(soilAnchor);
  lotusGlowMaterials.push(...lotusDais.petalMaterials);
  lotusWaterMaterials.push(...lotusDais.waterMaterials);
  pushCircleCollider(colliders, landmarks.lotusDais[0], landmarks.lotusDais[2], 1.06);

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
  pushCircleCollider(colliders, landmarks.pollinatorCage[0], landmarks.pollinatorCage[2], 1.08);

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
  const center = new Vector3(-18, 0, 18);
  const regionGuide = REGION_GUIDES.mosslight_hollow;
  const landmarks = {
    lanternShrine: [-21.2, 0, 18.4] as [number, number, number],
    spiritCage: [-14.4, 0, 16.5] as [number, number, number],
    whisperTree: [-18.2, 0, 24.3] as [number, number, number],
  };

  const baseMaterial = new MeshStandardMaterial({
    color: '#28443e',
    roughness: 0.96,
  });
  const base = new Mesh(new CylinderGeometry(8.3, 10.1, 1.35, 28), baseMaterial);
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
  const mushroomCaps: Mesh[] = [];

  for (const rise of [
    { position: [-22.1, 0, 20.6], scale: [2.1, 0.52, 1.8] as [number, number, number], color: '#355046' },
    { position: [-15.4, 0, 14.8], scale: [2.3, 0.48, 1.7] as [number, number, number], color: '#324a41' },
    { position: [-17.4, 0, 23.8], scale: [2.5, 0.56, 1.9] as [number, number, number], color: '#39574b' },
  ]) {
    const mound = createTerrainRise(rise.scale, rise.color, USE_IMPORTED_PLAYABLE_ART);
    mound.position.set(rise.position[0], 0, rise.position[2]);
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
  pushCircleCollider(colliders, landmarks.lanternShrine[0], landmarks.lanternShrine[2], 1.06);

  const cageAnchor = createTaskAnchor(landmarks.spiritCage, '#9fe8d7');
  const spiritCage = createSpiritLanternCage('#9fe8d7');
  cageAnchor.add(spiritCage.group);
  scene.add(cageAnchor);
  spiritCageGlowMaterials.push(...spiritCage.glowMaterials);
  pushCircleCollider(colliders, landmarks.spiritCage[0], landmarks.spiritCage[2], 1.12);

  const whisperAnchor = createTaskAnchor(landmarks.whisperTree, '#aef8cf');
  const whisperDais = createWhisperSanctum('#aef8cf');
  const whisperTree = createHeroWhisperTree('#aef8cf');
  whisperAnchor.add(whisperDais.group, whisperTree.structure);
  scene.add(whisperAnchor);
  whisperDaisGlowMaterials.push(...whisperDais.glowMaterials);
  pushCircleCollider(colliders, landmarks.whisperTree[0], landmarks.whisperTree[2], 1.48);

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
      mushroomCaps.forEach((cap, index) => {
        const material = cap.material as MeshStandardMaterial;
        material.emissiveIntensity = 0.08 + ratio * 1.05;
        cap.visible = index < Math.round(mushroomCaps.length * Math.max(ratio, 0.2));
      });
      setVisibleFraction(
        lanternMushrooms,
        Math.round(lanternMushrooms.length * Math.max(ratio, 0.25)),
      );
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
  const center = new Vector3(20, 0, 18);
  const importedBirdDisplays: Array<{
    imported: ReturnType<typeof createImportedReviewFigure>;
    radius: number;
    phase: number;
    height: number;
    speed: number;
  }> = [];
  const regionGuide = REGION_GUIDES.cloudmill_ridge;
  const landmarks = {
    windmill: [20.8, 0, 16.2] as [number, number, number],
    ropeRoute: [18, 0, 20.2] as [number, number, number],
    birds: [24.6, 0, 18.8] as [number, number, number],
    lookout: [25.6, 0, 17] as [number, number, number],
  };

  const baseMaterial = new MeshStandardMaterial({
    color: '#4b6272',
    roughness: 0.9,
  });
  const base = new Mesh(new CylinderGeometry(8.5, 10.4, 1.25, 28), baseMaterial);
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
  const birdDaisMaterials: MeshStandardMaterial[] = [];
  const birdDaisLanterns: Mesh[] = [];
  const groundPatchBaseMaterials: MeshStandardMaterial[] = [];
  const groundPatchAccentMaterials: MeshStandardMaterial[] = [];

  for (const rise of [
    { position: [17.2, 0, 16.2], scale: [2.4, 0.52, 1.8] as [number, number, number], color: '#597284' },
    { position: [23.8, 0, 15.5], scale: [2.3, 0.48, 1.7] as [number, number, number], color: '#556d7d' },
    { position: [24.8, 0, 21.7], scale: [2.1, 0.5, 1.9] as [number, number, number], color: '#628096' },
  ]) {
    const ridgeShoulder = createTerrainRise(rise.scale, rise.color, USE_IMPORTED_PLAYABLE_ART);
    ridgeShoulder.position.set(rise.position[0], 0, rise.position[2]);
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
  pushCircleCollider(colliders, landmarks.windmill[0], landmarks.windmill[2], 1.92);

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
  pushBoxCollider(colliders, 20.3, 20.2, 2.92, 0.86);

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
  pushBoxCollider(colliders, landmarks.lookout[0], landmarks.lookout[2], 1.36, 1.04);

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
      { assetId: 'review-animal-crow', radius: 4.1, phase: 3.1, height: 4.6, speed: 0.58 },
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
      bridgePlanks.forEach((plank, index) => {
        plank.visible = index < Math.round(bridgePlanks.length * Math.max(ratio, 0.15));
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

function createIslandEdgeBackdrop(
  scene: Scene,
  tickers: Array<
    (delta: number, elapsed: number, camera: PerspectiveCamera) => void
  >,
): { tick(elapsed: number): void } {
  const waterMaterial = new MeshStandardMaterial({
    color: '#6eb7d6',
    emissive: new Color('#8fd7ee'),
    emissiveIntensity: 0.08,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
  });
  const shallowsMaterial = new MeshStandardMaterial({
    color: '#9fd4b7',
    emissive: new Color('#a9ead7'),
    emissiveIntensity: 0.04,
    roughness: 0.42,
    metalness: 0.02,
    transparent: true,
    opacity: 0.82,
  });
  const foamMaterial = new MeshStandardMaterial({
    color: '#dff7ff',
    emissive: new Color('#dff7ff'),
    emissiveIntensity: 0.06,
    roughness: 0.34,
    metalness: 0.01,
    transparent: true,
    opacity: 0.48,
  });

  const water = new Mesh(
    new CircleGeometry(WORLD_HALF_EXTENT * 1.9, 96),
    waterMaterial,
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.45;
  water.receiveShadow = true;
  scene.add(water);

  const shallows = new Mesh(
    new CircleGeometry(WORLD_HALF_EXTENT * 1.48, 96),
    shallowsMaterial,
  );
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.y = -0.72;
  scene.add(shallows);

  const foamRings: Mesh[] = [];
  for (const radius of [WORLD_HALF_EXTENT * 1.28, WORLD_HALF_EXTENT * 1.58]) {
    const foam = new Mesh(new CircleGeometry(radius, 84), foamMaterial.clone());
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = radius > WORLD_HALF_EXTENT * 1.4 ? -1.28 : -0.98;
    scene.add(foam);
    foamRings.push(foam);
  }

  const farMountains = new Group();
  const mountainPositions = [
    [-70, -1.1, -18],
    [-58, -1.05, 36],
    [-12, -1.2, 68],
    [34, -1.15, 66],
    [68, -1.05, 12],
    [61, -1.1, -44],
    [8, -1.2, -70],
    [-42, -1.1, -62],
  ] as const;
  for (const [x, y, z] of mountainPositions) {
    const rise = createTerrainRise([11.5, 4.8, 9.2], '#53646d');
    rise.position.set(x, y, z);
    rise.userData.baseY = y;
    rise.scale.y = 1 + Math.abs(z) * 0.004;
    farMountains.add(rise);

    const shoulder = createTerrainRise([7.4, 2.8, 6.2], '#6d7b84');
    shoulder.position.set(x + 4.2, y - 0.2, z + 2.8);
    shoulder.userData.baseY = y - 0.2;
    farMountains.add(shoulder);
  }
  scene.add(farMountains);

  tickers.push((_delta, elapsed) => {
    waterMaterial.emissiveIntensity = 0.06 + Math.sin(elapsed * 0.34) * 0.015;
    water.position.y = -1.45 + Math.sin(elapsed * 0.42) * 0.04;
    shallows.position.y = -0.72 + Math.sin(elapsed * 0.46 + 0.8) * 0.03;
    foamRings.forEach((ring, index) => {
      const material = ring.material as MeshStandardMaterial;
      material.opacity = 0.36 + Math.sin(elapsed * (0.58 + index * 0.1) + index) * 0.08;
    });
    farMountains.rotation.y = Math.sin(elapsed * 0.04) * 0.03;
  });

  return {
    tick(elapsed) {
      farMountains.children.forEach((child, index) => {
        child.position.y =
          ((child.userData.baseY as number | undefined) ?? child.position.y) +
          Math.sin(elapsed * 0.18 + index * 0.5) * 0.06;
      });
    },
  };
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
      new BoxGeometry(length + 0.82, 0.12, pathWidth),
      pathPieceMaterial,
    );
    pathPiece.position.set(midX, 0.03, midZ);
    pathPiece.rotation.y = angle;
    pathPiece.receiveShadow = true;
    scene.add(pathPiece);
    pathMaterials.push(pathPieceMaterial);

    const packedMaterial = new MeshStandardMaterial({
      color: '#b89972',
      roughness: 0.9,
    });
    const packedTrack = new Mesh(
      new BoxGeometry(Math.max(length - 0.18, 1.2), 0.04, pathWidth * 0.62),
      packedMaterial,
    );
    packedTrack.position.set(midX, 0.09, midZ);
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
        new BoxGeometry(Math.max(length - 0.22, 1.1), 0.03, 0.28),
        trimMaterial,
      );
      trim.position.set(
        midX + Math.cos(angle) * side * (pathWidth * 0.42),
        0.1,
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
      stone.scale.set(1.5, 0.28, 1.1);
      stone.position.set(
        startX + deltaX * t,
        0.08,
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
      new BoxGeometry(length + 0.68, 0.1, segmentWidth),
      pathMaterial,
    );
    pathPiece.position.set(midX, 0.04, midZ);
    pathPiece.rotation.y = angle;
    pathPiece.receiveShadow = true;
    scene.add(pathPiece);
    pathMaterials.push(pathMaterial);

    const trackMaterial = new MeshStandardMaterial({
      color: '#b89a74',
      roughness: 0.9,
    });
    const track = new Mesh(
      new BoxGeometry(Math.max(length - 0.12, 0.9), 0.03, segmentWidth * 0.56),
      trackMaterial,
    );
    track.position.set(midX, 0.09, midZ);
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
        new BoxGeometry(Math.max(length - 0.12, 0.9), 0.03, 0.22),
        trimMaterial,
      );
      trim.position.set(
        midX + Math.cos(angle) * side * (segmentWidth * 0.42),
        0.09,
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
      step.scale.set(1.4, 0.24, 1.08);
      step.position.set(startX + deltaX * t, 0.08, startZ + deltaZ * t);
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
    new CylinderGeometry(0.72, 0.94, 0.18, 20),
    stoneMaterial,
  );
  dais.position.y = 0.09;

  const ring = new Mesh(
    new TorusGeometry(0.82, 0.08, 10, 24),
    trimMaterial,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;

  const innerRing = new Mesh(
    new TorusGeometry(0.48, 0.035, 8, 20),
    trimMaterial.clone(),
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.34;

  const core = new Mesh(
    new SphereGeometry(0.16, 12, 12),
    new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.82,
      roughness: 0.22,
    }),
  );
  core.position.y = 0.56;
  core.scale.y = 1.18;

  for (const [x, z, rotation] of [
    [-0.42, 0.12, -0.52],
    [0.42, 0.12, 0.52],
    [-0.24, -0.36, -2.4],
    [0.22, -0.34, 2.4],
  ]) {
    const petal = new Mesh(
      new SphereGeometry(0.1, 8, 8),
      trimMaterial.clone(),
    );
    petal.scale.set(1.45, 0.34, 0.82);
    petal.position.set(x, 0.18, z);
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
