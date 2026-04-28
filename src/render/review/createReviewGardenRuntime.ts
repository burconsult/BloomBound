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
import { Water } from 'three/addons/objects/Water.js';
import type { AudioManager } from '../../audio/AudioManager';
import { createGardenerCharacter } from '../../assets/CharacterFactory';
import {
  getImportedAssetEntry,
  type AssetEntry,
  type ImportedAssetFamily,
} from '../../assets/ImportedAssetCatalog';
import { getImportedAssetMetric } from '../../assets/ImportedAssetMetrics';
import { createImportedTheme } from '../../assets/ImportedCharacterThemes';
import { createImportedReviewFigure } from '../../assets/ImportedReviewFigure';
import { NPC } from '../../entities/NPC';
import type { Interactable } from '../../entities/Interactable';
import { createLighting, type LightingRig } from '../Lighting';
import type { PortalSystem } from '../../world/PortalSystem';
import type { WorldState } from '../../world/WorldState';
import { applyShadowPolicy } from '../../assets/PrefabFactory';
import type { ElevationSurface } from '../../player/ElevationSurface';
import type { TraversalCollider } from '../../player/TraversalCollisionSystem';
import { WORLD_HALF_EXTENT } from '../../content/layout/worldLayout';
import type { SceneRuntime } from '../regions/types';
import {
  REVIEW_GARDEN_CHARACTER_DISPLAYS,
  REVIEW_GARDEN_SCENERY_DISPLAYS,
  type ReviewGardenCharacterDisplaySpec,
  type ReviewGardenInspectableDisplaySpec,
  type ReviewGardenSceneryDisplaySpec,
} from './catalog';
import { createReviewPlacard } from './createReviewPlacard';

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


export function createReviewGardenRuntime(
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
  lighting.sun.shadow.camera.left = -34;
  lighting.sun.shadow.camera.right = 34;
  lighting.sun.shadow.camera.top = 30;
  lighting.sun.shadow.camera.bottom = -30;
  lighting.sun.shadow.camera.near = 3;
  lighting.sun.shadow.camera.far = 82;
  lighting.sun.shadow.camera.updateProjectionMatrix();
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
    id: 'review',
    scene,
    interactables,
    npcs,
    boundsHalfExtent: WORLD_HALF_EXTENT,
    spawnPoint: defaultSpawn.clone(),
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
    dispose() {
      scene.clear();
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
  const wheelMaterial = new MeshStandardMaterial({
    color: '#58483d',
    roughness: 0.92,
  });
  const hubMaterial = new MeshStandardMaterial({
    color: '#d8b27a',
    roughness: 0.54,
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

  const wheel = new Mesh(new CylinderGeometry(0.08, 0.08, 0.04, 14), wheelMaterial);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0.24, 0.09, 0.01);
  group.add(wheel);

  const hub = new Mesh(new CylinderGeometry(0.032, 0.032, 0.052, 12), hubMaterial);
  hub.rotation.z = Math.PI / 2;
  hub.position.set(0.24, 0.09, 0.01);
  group.add(hub);

  const sprig = new Mesh(new BoxGeometry(0.08, 0.16, 0.08), blossomMaterial.clone());
  sprig.position.set(-0.12, 0.3, 0.08);
  sprig.scale.set(0.72, 1.2, 0.72);
  group.add(sprig);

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
        roamer.imported.setLoop([
          roamer.sprinting ? 'gallop' : 'walk',
          'walk',
        ]);
        roamer.nextAnimationAt = elapsed + 1.6 + Math.random() * 2.4;
      }

      if (!roamer.moving) {
        return;
      }

      if (elapsed >= roamer.nextAnimationAt) {
        roamer.moving = false;
        roamer.imported.setLoop(['idle_headlow', 'idle_2', 'idle']);
        roamer.imported.triggerInteraction(['eating', 'idle_headlow', 'idle_2', 'idle']);
        roamer.nextStateAt = elapsed + 1.2 + Math.random() * 2.4;
        return;
      }

      const offset = roamer.target.clone().sub(roamer.imported.group.position);
      offset.y = 0;
      const distance = offset.length();
      if (distance < 0.12) {
        roamer.moving = false;
        roamer.imported.setLoop(['idle_headlow', 'idle_2', 'idle']);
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
  lighting.sun.shadow.radius = levelIndex === 0 ? 1.15 : levelIndex === 1 ? 1.35 : 1.65;
  lighting.sun.shadow.bias =
    levelIndex === 0 ? -0.0003 : levelIndex === 1 ? -0.00034 : levelIndex === 2 ? -0.00038 : -0.00036;
  lighting.sun.shadow.normalBias =
    levelIndex === 0 ? 0.0035 : levelIndex === 1 ? 0.0045 : levelIndex === 2 ? 0.006 : 0.005;
  lighting.heartGlow.intensity = level.glow;
  scene.userData.toneMappingExposure = level.exposure;
  scene.userData.bloomIntensityScale =
    levelIndex === 0 ? 0.42 : levelIndex === 1 ? 0.68 : 1;
  scene.userData.bloomThresholdLift =
    levelIndex === 0 ? 0.16 : levelIndex === 1 ? 0.08 : 0;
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
