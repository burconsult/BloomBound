import {
  BoxGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { PointLight } from 'three';
import { NPC } from '../entities/NPC';
import type { Interactable, InteractionContext } from '../entities/Interactable';
import { createLighting } from './Lighting';
import { Palette } from './Materials';
import type { RegionSnapshot, TaskKind } from '../world/types';
import type { PortalSystem } from '../world/PortalSystem';
import type { WorldState } from '../world/WorldState';

interface RegionBundle {
  center: Vector3;
  apply(snapshot: RegionSnapshot): void;
  tick?(elapsed: number): void;
}

interface BuiltHeartGrove {
  bundle: RegionBundle;
  portalSpawn: Vector3;
}

export interface SceneRuntime {
  scene: Scene;
  interactables: Interactable[];
  npcs: NPC[];
  defaultSpawn: Vector3;
  portalSpawn: Vector3;
  applyRegion(regionId: string, snapshot: RegionSnapshot): void;
  getActiveRegionId(position: Vector3): string;
  tick(delta: number, elapsed: number): void;
}

const REGION_GUIDES: Record<string, string> = {
  sunken_garden: 'ferrin',
  cinder_meadow: 'ember',
  mosslight_hollow: 'lumen',
  cloudmill_ridge: 'tavi',
};

export function createSceneRuntime(
  world: WorldState,
  portal: PortalSystem,
): SceneRuntime {
  const scene = new Scene();
  const lighting = createLighting(scene);
  const interactables: Interactable[] = [];
  const npcs: NPC[] = [];
  const bundles = new Map<string, RegionBundle>();
  const tickers: Array<(elapsed: number) => void> = [];

  const terrain = new Mesh(
    new PlaneGeometry(92, 92),
    new MeshStandardMaterial({
      color: '#2f4f35',
      roughness: 0.98,
      metalness: 0.02,
    }),
  );
  terrain.rotation.x = -Math.PI / 2;
  scene.add(terrain);

  const heart = buildHeartGrove(scene, world, portal, interactables, tickers, lighting.heartGlow);
  bundles.set('heart_grove', heart.bundle);

  bundles.set(
    'sunken_garden',
    buildSunkenGarden(scene, world, interactables, tickers),
  );
  bundles.set(
    'cinder_meadow',
    buildCinderMeadow(scene, world, interactables, tickers),
  );
  bundles.set(
    'mosslight_hollow',
    buildMosslightHollow(scene, world, interactables, tickers),
  );
  bundles.set(
    'cloudmill_ridge',
    buildCloudmillRidge(scene, world, interactables, tickers),
  );

  for (const npcDefinition of world.getNpcDefinitions()) {
    const npc = new NPC(npcDefinition);
    npcs.push(npc);
    interactables.push(npc);
    scene.add(npc.object);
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
    applyRegion(regionId, snapshot) {
      bundles.get(regionId)?.apply(snapshot);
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
    tick(_delta, elapsed) {
      for (const tick of tickers) {
        tick(elapsed);
      }
    },
  };
}

function buildHeartGrove(
  scene: Scene,
  world: WorldState,
  portal: PortalSystem,
  interactables: Interactable[],
  tickers: Array<(elapsed: number) => void>,
  heartGlow: PointLight,
): BuiltHeartGrove {
  const center = new Vector3(0, 0, 0);

  const moundMaterial = new MeshStandardMaterial({
    color: '#375d3d',
    roughness: 0.94,
  });
  const mound = new Mesh(
    new CylinderGeometry(10.5, 12.5, 1.8, 32),
    moundMaterial,
  );
  mound.position.set(0, -0.45, 0);
  scene.add(mound);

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

  const heartTree = new Group();
  heartTree.add(trunk, canopy);
  scene.add(heartTree);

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
  scene.add(ribbonGroup);

  const pathMaterial = new MeshStandardMaterial({
    color: '#6c5b46',
    roughness: 0.88,
  });
  const pathMarkers: Mesh[] = [];
  const paths = [
    { position: [11, 0.01, -7], rotation: -0.48, color: '#8dd5c2' },
    { position: [-12, 0.01, -6], rotation: 0.42, color: '#f3aa63' },
    { position: [-8, 0.01, 13], rotation: -0.6, color: '#8ff0b2' },
    { position: [13, 0.01, 12], rotation: 0.64, color: '#b0d6ff' },
  ] as const;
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
    marker.position.set(path.position[0] * 1.55, 1.15, path.position[2] * 1.55);
    scene.add(marker);
    pathMarkers.push(marker);
  }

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

  const portalSpawn = new Vector3(-2.5, 1.1, 5.3);
  const arrivalPortal = buildBloomArch('#9fe6ff');
  arrivalPortal.position.copy(portalSpawn.clone().add(new Vector3(0, 0, 0.9)));
  arrivalPortal.visible = portal.context.fromPortal || portal.hasReturnPortal();
  scene.add(arrivalPortal);

  const exitPortal = buildBloomArch('#ffd98e');
  exitPortal.position.set(5.2, 0, 4.8);
  scene.add(exitPortal);

  interactables.push({
    id: 'return_portal',
    object: arrivalPortal,
    isActive: () => portal.hasReturnPortal(),
    getPrompt: () => 'E Return through the bloom portal',
    interact(context) {
      context.audio.playReleaseTone();
      context.portal.navigateToReturn(context.playerSpeed);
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
    interact(context) {
      const summary = context.world.getValleySummary();
      if (summary.thrivingRegions !== summary.totalRegions) {
        context.hud.setToast(
          `The bloom arch needs the whole valley. ${summary.thrivingRegions}/${summary.totalRegions} regions are thriving.`,
        );
        return;
      }

      context.audio.playReleaseTone();
      context.portal.navigateToExit(context.playerSpeed);
    },
  });

  tickers.push((elapsed) => {
    lanterns.forEach((lantern, index) => {
      lantern.position.y = 1.22 + Math.sin(elapsed * 1.45 + index) * 0.12;
    });

    [arrivalPortal, exitPortal].forEach((arch) => {
      arch.rotation.y += 0.005;
      arch.children.forEach((child, index) => {
        if (child instanceof Mesh && child.material instanceof MeshStandardMaterial) {
          child.material.emissiveIntensity =
            0.55 + Math.sin(elapsed * 2.4 + index) * 0.18;
        }
      });
    });

    pathMarkers.forEach((marker, index) => {
      marker.rotation.z = Math.sin(elapsed + index) * 0.12;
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

        lanterns.forEach((lantern, index) => {
          const material = lantern.material as MeshStandardMaterial;
          material.emissiveIntensity = 0.35 + ratio * 1.4 + (index % 2) * 0.06;
        });
        ribbons.forEach((ribbon) => {
          const material = ribbon.material as MeshStandardMaterial;
          material.emissiveIntensity = 0.16 + ratio * 0.9;
        });
        setGroupGlow(
          exitPortal,
          snapshot.stage === 'thriving' ? 1.25 : 0.45 + ratio * 0.5,
        );
        finaleGroup.visible = snapshot.stage === 'thriving';
      },
    },
  };
}

function buildSunkenGarden(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<(elapsed: number) => void>,
): RegionBundle {
  const center = new Vector3(23, 0, -14);
  const regionGuide = REGION_GUIDES.sunken_garden;

  const baseMaterial = new MeshStandardMaterial({
    color: Palette.gardenGround,
    roughness: 0.92,
  });
  const base = new Mesh(new CylinderGeometry(8.5, 10.5, 1.4, 30), baseMaterial);
  base.position.set(center.x, -0.5, center.z);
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
  scene.add(waterRibbon);

  const greenhousePieces: Mesh[] = [];
  for (const offset of [-3.2, 3.2]) {
    const column = new Mesh(
      new BoxGeometry(0.4, 2.8, 0.4),
      new MeshStandardMaterial({
        color: '#7d6b60',
        roughness: 0.84,
      }),
    );
    column.position.set(23 + offset, 1.4, -18);
    greenhousePieces.push(column);
    scene.add(column);
  }
  const arch = new Mesh(
    new TorusGeometry(3.5, 0.2, 10, 24, Math.PI),
    new MeshStandardMaterial({
      color: '#9b8b81',
      roughness: 0.75,
    }),
  );
  arch.position.set(23, 2.7, -18);
  arch.rotation.z = Math.PI;
  greenhousePieces.push(arch);
  scene.add(arch);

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
  for (const position of [...flowerPositions, ...flowerPositions.map(([x, y, z]) => [x - 0.6, y, z + 2.9])]) {
    const flower = createFlower('#ffbfd1', '#b9537f', 0.88 + Math.random() * 0.2);
    flower.position.set(position[0], position[1], position[2]);
    scene.add(flower);
    flowerMeshes.push(flower);
  }

  const gateAnchor = createTaskAnchor([16.5, 0, -13.2], '#8de3d0');
  const gateStone = new Mesh(
    new BoxGeometry(2.4, 2, 0.7),
    new MeshStandardMaterial({
      color: '#796c68',
      roughness: 0.88,
    }),
  );
  gateStone.position.y = 1;
  const gateCoreMaterial = new MeshStandardMaterial({
    color: '#5e9ba0',
    emissive: new Color('#60c2c9'),
    emissiveIntensity: 0.15,
    roughness: 0.32,
  });
  const gateCore = new Mesh(new BoxGeometry(1.2, 1.1, 0.2), gateCoreMaterial);
  gateCore.position.set(0, 1, 0.36);
  gateAnchor.add(gateStone, gateCore);
  scene.add(gateAnchor);

  const soilAnchor = createTaskAnchor([24.8, 0, -13.8], '#ffbfd1');
  const soilPatch = new Mesh(
    new CircleGeometry(1.4, 24),
    new MeshStandardMaterial({
      color: '#7b6550',
      roughness: 1,
    }),
  );
  soilPatch.rotation.x = -Math.PI / 2;
  soilPatch.position.y = 0.03;
  soilAnchor.add(soilPatch);
  scene.add(soilAnchor);

  const cageAnchor = createTaskAnchor([29.3, 0, -13.2], '#ffe18f');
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

  const bees = new Group();
  for (let index = 0; index < 12; index += 1) {
    const bee = createCritter('#ffe18f', '#ffcf5d', 0.22);
    bees.add(bee);
  }
  bees.position.set(28.8, 1.5, -13.2);
  bees.visible = false;
  scene.add(bees);

  interactables.push(
    createTaskInteractable('repair_irrigation', gateAnchor, '#8de3d0', regionGuide, {
      toast: 'Water surged back into the Sunken Garden.',
    }),
    createTaskInteractable('plant_lotus_seeds', soilAnchor, '#ffbfd1', regionGuide, {
      toast: 'The flooded beds burst into bloom.',
    }),
    createTaskInteractable('free_pollinators', cageAnchor, '#ffe18f', regionGuide, {
      toast: 'The bees returned and the greenhouse woke up.',
    }),
  );

  tickers.push((elapsed) => {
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
      greenhousePieces.forEach((piece) => {
        const material = piece.material as MeshStandardMaterial;
        material.color.copy(
          new Color('#7d6b60').lerp(new Color('#a2c395'), ratio * 0.65),
        );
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

      const visibleFlowers = Math.round(flowerMeshes.length * ratio);
      setVisibleFraction(flowerMeshes, visibleFlowers);

      gateCore.scale.y = world.isTaskComplete('repair_irrigation') ? 0.25 : 1;
      gateCore.position.y = world.isTaskComplete('repair_irrigation') ? 0.68 : 1;
      gateCoreMaterial.emissiveIntensity = world.isTaskComplete('repair_irrigation')
        ? 1.2
        : 0.15;

      cageBars.forEach((bar) => {
        bar.visible = !world.isTaskComplete('free_pollinators');
      });
      bees.visible = world.isTaskComplete('free_pollinators');
    },
  };
}

function buildCinderMeadow(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<(elapsed: number) => void>,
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

  const chimeAnchor = createTaskAnchor([-19.8, 0, -12.8], '#f6c570');
  const chimeBells: Mesh[] = [];
  for (const x of [-1, 0, 1]) {
    const pole = new Mesh(
      new CylinderGeometry(0.1, 0.12, 2.1, 10),
      new MeshStandardMaterial({
        color: '#7d6953',
        roughness: 0.78,
      }),
    );
    pole.position.set(x, 1.05, 0);
    chimeAnchor.add(pole);
  }
  const crossbar = new Mesh(
    new BoxGeometry(2.6, 0.12, 0.12),
    new MeshStandardMaterial({
      color: '#9d876a',
      roughness: 0.58,
    }),
  );
  crossbar.position.set(0, 2.02, 0);
  chimeAnchor.add(crossbar);
  for (const x of [-0.8, 0, 0.8]) {
    const bell = new Mesh(
      new ConeGeometry(0.2, 0.5, 12),
      new MeshStandardMaterial({
        color: '#ffe39b',
        emissive: new Color('#c08535'),
        emissiveIntensity: 0.15,
        roughness: 0.36,
      }),
    );
    bell.position.set(x, 1.55, 0);
    bell.rotation.x = Math.PI;
    chimeBells.push(bell);
    chimeAnchor.add(bell);
  }
  scene.add(chimeAnchor);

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

  tickers.push((elapsed) => {
    chimeBells.forEach((bell, index) => {
      bell.rotation.z =
        world.isTaskComplete('ring_wind_chimes')
          ? Math.sin(elapsed * 2.6 + index) * 0.18
          : 0;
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

      chimeBells.forEach((bell) => {
        const material = bell.material as MeshStandardMaterial;
        material.emissiveIntensity = 0.15 + ratio * 0.9;
      });

      foxes.visible = world.isTaskComplete('guide_foxes_home');
    },
  };
}

function buildMosslightHollow(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<(elapsed: number) => void>,
): RegionBundle {
  const center = new Vector3(-18, 0, 18);
  const regionGuide = REGION_GUIDES.mosslight_hollow;

  const baseMaterial = new MeshStandardMaterial({
    color: '#28443e',
    roughness: 0.96,
  });
  const base = new Mesh(new CylinderGeometry(8.3, 10.1, 1.35, 28), baseMaterial);
  base.position.set(center.x, -0.5, center.z);
  scene.add(base);

  const mushroomCaps: Mesh[] = [];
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
    mushroomCaps.push(cap);
  }

  const lanternAnchor = createTaskAnchor([-20.3, 0, 18.6], '#8ff0b2');
  scene.add(lanternAnchor);

  const cageAnchor = createTaskAnchor([-14.9, 0, 17.1], '#9fe8d7');
  const cageBody = new Mesh(
    new BoxGeometry(1.6, 1.5, 1.6),
    new MeshStandardMaterial({
      color: '#65726a',
      roughness: 0.84,
    }),
  );
  cageBody.position.y = 1.05;
  cageAnchor.add(cageBody);
  const cageBars: Mesh[] = [];
  for (const z of [-0.5, 0, 0.5]) {
    const bar = new Mesh(
      new BoxGeometry(0.08, 1.5, 0.08),
      new MeshStandardMaterial({
        color: '#d7f6e3',
        roughness: 0.34,
      }),
    );
    bar.position.set(0.7, 1.05, z);
    cageBars.push(bar);
    cageAnchor.add(bar);
  }
  const spiritOrb = new Mesh(
    new SphereGeometry(0.24, 14, 14),
    new MeshStandardMaterial({
      color: '#b7fff0',
      emissive: new Color('#6ff1d3'),
      emissiveIntensity: 0.2,
      roughness: 0.18,
    }),
  );
  spiritOrb.position.set(0, 1.06, 0);
  cageAnchor.add(spiritOrb);
  scene.add(cageAnchor);

  const whisperAnchor = createTaskAnchor([-18.6, 0, 22.5], '#aef8cf');
  const whisperTrunk = new Mesh(
    new CylinderGeometry(0.7, 0.95, 3.9, 12),
    new MeshStandardMaterial({
      color: '#4b3a2f',
      roughness: 0.9,
    }),
  );
  whisperTrunk.position.y = 1.9;
  const whisperCanopy = new Mesh(
    new SphereGeometry(2.1, 20, 20),
    new MeshStandardMaterial({
      color: '#4e7e58',
      emissive: new Color('#275d3f'),
      emissiveIntensity: 0.22,
      roughness: 0.74,
    }),
  );
  whisperCanopy.position.y = 4.6;
  whisperAnchor.add(whisperTrunk, whisperCanopy);
  scene.add(whisperAnchor);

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
    }),
    createTaskInteractable('free_forest_spirit', cageAnchor, '#9fe8d7', regionGuide, {
      toast: 'The forest spirit unfurled and scattered soft spores through the grove.',
    }),
    createTaskInteractable('listen_to_whisper_tree', whisperAnchor, '#aef8cf', regionGuide, {
      toast: 'The Whisper Tree answered and the hollow brightened all at once.',
    }),
  );

  tickers.push((elapsed) => {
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

    spiritOrb.position.y =
      1.05 + Math.sin(elapsed * 2.1) * (world.isTaskComplete('free_forest_spirit') ? 0.18 : 0.06);
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      baseMaterial.color.copy(
        new Color('#28443e').lerp(new Color('#3f7a58'), ratio),
      );
      mushroomCaps.forEach((cap, index) => {
        const material = cap.material as MeshStandardMaterial;
        material.emissiveIntensity = 0.08 + ratio * 1.05;
        cap.visible = index < Math.round(mushroomCaps.length * Math.max(ratio, 0.2));
      });
      cageBars.forEach((bar) => {
        bar.visible = !world.isTaskComplete('free_forest_spirit');
      });
      (spiritOrb.material as MeshStandardMaterial).emissiveIntensity =
        world.isTaskComplete('free_forest_spirit') ? 1.35 : 0.2 + ratio * 0.35;
      (whisperCanopy.material as MeshStandardMaterial).emissiveIntensity =
        0.22 + ratio * 0.95;
      spores.visible = world.isTaskComplete('free_forest_spirit');
    },
  };
}

function buildCloudmillRidge(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<(elapsed: number) => void>,
): RegionBundle {
  const center = new Vector3(20, 0, 18);
  const regionGuide = REGION_GUIDES.cloudmill_ridge;

  const baseMaterial = new MeshStandardMaterial({
    color: '#4b6272',
    roughness: 0.9,
  });
  const base = new Mesh(new CylinderGeometry(8.5, 10.4, 1.25, 28), baseMaterial);
  base.position.set(center.x, -0.45, center.z);
  scene.add(base);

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

  const windmillAnchor = createTaskAnchor([20.8, 0, 16.2], '#b0d6ff');
  const tower = new Mesh(
    new CylinderGeometry(0.55, 0.85, 4.6, 12),
    new MeshStandardMaterial({
      color: '#dad6cf',
      roughness: 0.78,
    }),
  );
  tower.position.y = 2.3;
  const blades = new Group();
  for (let index = 0; index < 4; index += 1) {
    const blade = new Mesh(
      new BoxGeometry(0.18, 2.2, 0.18),
      new MeshStandardMaterial({
        color: '#f8f5e9',
        emissive: new Color('#c1e0ff'),
        emissiveIntensity: 0.08,
        roughness: 0.42,
      }),
    );
    blade.position.y = 0.9;
    blade.rotation.z = (index / 4) * Math.PI * 2;
    blades.add(blade);
  }
  blades.position.y = 4;
  windmillAnchor.add(tower, blades);
  scene.add(windmillAnchor);

  const ropeAnchor = createTaskAnchor([18, 0, 20.2], '#cce4ff');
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
  scene.add(ropeAnchor);

  const birdsAnchor = createTaskAnchor([24.6, 0, 18.8], '#d7f1ff');
  scene.add(birdsAnchor);

  const birds = new Group();
  for (let index = 0; index < 8; index += 1) {
    const bird = createCritter('#d7f1ff', '#b0d6ff', 0.28);
    birds.add(bird);
  }
  birds.visible = false;
  scene.add(birds);

  interactables.push(
    createTaskInteractable('restart_windmill', windmillAnchor, '#b0d6ff', regionGuide, {
      toast: 'The ridge windmill caught the breeze and started turning.',
    }),
    createTaskInteractable('mend_rope_route', ropeAnchor, '#cce4ff', regionGuide, {
      toast: 'The rope route stretched tight across the ridge again.',
    }),
    createTaskInteractable('guide_birds_skyward', birdsAnchor, '#d7f1ff', regionGuide, {
      toast: 'The flock lifted together and the ridge filled with motion.',
    }),
  );

  tickers.push((elapsed) => {
    if (world.isTaskComplete('restart_windmill')) {
      blades.rotation.z += 0.06;
    }

    if (birds.visible) {
      birds.children.forEach((child, index) => {
        const bird = child as Group;
        const angle = elapsed * 0.9 + index * 0.75;
        const radius = 3.2 + (index % 3) * 0.35;
        bird.position.set(
          center.x + Math.cos(angle) * radius,
          3.8 + Math.sin(elapsed * 2 + index) * 0.45,
          center.z + Math.sin(angle) * radius,
        );
      });
    }
  });

  return {
    center,
    apply(snapshot) {
      const ratio = snapshot.completionRatio;
      baseMaterial.color.copy(
        new Color('#4b6272').lerp(new Color('#84b0d8'), ratio),
      );
      cloudPuffs.forEach((puff) => {
        const material = puff.material as MeshStandardMaterial;
        material.emissiveIntensity = 0.08 + ratio * 0.45;
      });
      bridgePlanks.forEach((plank, index) => {
        plank.visible = index < Math.round(bridgePlanks.length * Math.max(ratio, 0.15));
      });
      blades.children.forEach((child) => {
        const material = (child as Mesh).material as MeshStandardMaterial;
        material.emissiveIntensity = 0.08 + ratio * 0.65;
      });
      birds.visible = world.isTaskComplete('guide_birds_skyward');
    },
  };
}

function createTaskInteractable(
  taskId: string,
  object: Group,
  color: string,
  guideNpcId: string,
  options: { toast: string },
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

      playTaskTone(result.kind, context);
      context.bloom.spawnBurst(object.position.clone(), color, 1.5);

      const stage = context.world.getRegionStage(result.regionId);
      const npc = context.world.getNpcDefinition(guideNpcId);
      context.dialogue.show(
        npc.displayName,
        context.world.pickNpcDialogue(guideNpcId, stage),
      );
      context.hud.setToast(options.toast);
    },
  };
}

function playTaskTone(kind: TaskKind, context: InteractionContext): void {
  switch (kind) {
    case 'plant':
      context.audio.playPlantTone();
      break;
    case 'free':
      context.audio.playReleaseTone();
      break;
    case 'repair':
      context.audio.playRepairTone();
      break;
    case 'guide':
      context.audio.playPulseTone();
      break;
    case 'listen':
      context.audio.playVoiceTone();
      break;
  }
}

function createTaskAnchor(
  position: [number, number, number],
  color: string,
): Group {
  const anchor = new Group();
  anchor.position.set(position[0], position[1], position[2]);

  const ring = new Mesh(
    new TorusGeometry(0.82, 0.08, 10, 24),
    new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.42,
      roughness: 0.3,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.1;

  const core = new Mesh(
    new SphereGeometry(0.16, 12, 12),
    new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.82,
      roughness: 0.22,
    }),
  );
  core.position.y = 0.45;

  anchor.add(ring, core);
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

  flower.add(stem, bloom);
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
  critter.add(body, head);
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

function setGroupGlow(group: Group, intensity: number): void {
  group.children.forEach((child) => {
    if (child instanceof Mesh && child.material instanceof MeshStandardMaterial) {
      child.material.emissiveIntensity = intensity;
    }
  });
}

function buildBloomArch(color: string): Group {
  const group = new Group();

  const arch = new Mesh(
    new TorusGeometry(1.6, 0.18, 12, 42, Math.PI),
    new MeshStandardMaterial({
      color,
      emissive: new Color(color),
      emissiveIntensity: 0.65,
      roughness: 0.42,
    }),
  );
  arch.rotation.z = Math.PI;
  arch.position.y = 1.8;

  const stemLeft = new Mesh(
    new CylinderGeometry(0.12, 0.18, 2.1, 10),
    new MeshStandardMaterial({
      color: '#7f9451',
      roughness: 0.78,
    }),
  );
  stemLeft.position.set(-1.45, 1.02, 0);

  const stemRight = stemLeft.clone();
  stemRight.position.x = 1.45;

  const bloomCore = new Mesh(
    new SphereGeometry(0.35, 18, 18),
    new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      side: DoubleSide,
    }),
  );
  bloomCore.position.set(0, 1.7, 0);

  group.add(arch, stemLeft, stemRight, bloomCore);
  return group;
}
