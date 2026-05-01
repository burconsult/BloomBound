import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  createFoxVisual,
  createImportedAnimalVisual,
} from '../../assets/AnimalFactory';
import { createMeadowCageProp } from '../../assets/PropFactory';
import { AnimalActor } from '../../entities/AnimalActor';
import type { Interactable } from '../../entities/Interactable';
import type { TraversalCollider } from '../../player/TraversalCollisionSystem';
import { ACTION_AREA_SCALE, REGION_LAYOUTS } from '../../content/layout/worldLayout';
import type { WorldState } from '../../world/WorldState';
import type { RegionSnapshot } from '../../world/types';
import type { RegionBundle } from './types';
import {
  createCharredStump,
  createFlower,
  createHeroChimeShrine,
  createRockCluster,
  createShrubCluster,
  createTaskAnchor,
  createTerrainRise,
  pushBoxCollider,
  pushCircleCollider,
  setVisibleFraction,
} from './regionPrimitives';
import { createTerrainBreakupPatch } from './terrainBreakup';
import { USE_IMPORTED_PLAYABLE_ART } from '../importedArtMode';

const FOX_IDLE_OFFSETS = [
  new Vector3(-0.24, 0.28, -0.1),
  new Vector3(0.18, 0.24, 0.1),
] as const;

const ACTION_COLLIDER_SCALE = 1.12;

export function buildCinderMeadowRegion(
  scene: Scene,
  world: WorldState,
  interactables: Interactable[],
  tickers: Array<(delta: number, elapsed: number, camera: PerspectiveCamera) => void>,
  colliders: TraversalCollider[],
): RegionBundle {
  const layout = REGION_LAYOUTS.cinder_meadow;
  const center = new Vector3(...layout.center);
  const regionGuide = 'ember';

  const baseMaterial = new MeshStandardMaterial({
    color: '#5d4741',
    roughness: 0.96,
  });
  const base = new Mesh(
    new CylinderGeometry(8.8 * ACTION_AREA_SCALE, 10.6 * ACTION_AREA_SCALE, 1.3, 32),
    baseMaterial,
  );
  base.position.set(center.x, -0.58, center.z);
  base.receiveShadow = true;
  scene.add(base);

  const reliefMounds: Mesh[] = [];
  for (const mound of layout.reliefMounds) {
    const rise = createTerrainRise(mound.scale, mound.color, USE_IMPORTED_PLAYABLE_ART);
    rise.position.set(mound.position[0], mound.position[1], mound.position[2]);
    reliefMounds.push(rise);
    scene.add(rise);
  }

  const ashChunks: Mesh[] = [];
  for (const [x, z, radius] of [
    [-33.6, -18.8, 0.92],
    [-31.8, -18.1, 0.72],
    [-30.3, -17.2, 0.62],
    [-29.6, -16.4, 0.56],
    [-28.4, -17.9, 0.48],
    [-27.2, -18.3, 0.58],
  ]) {
    const expandedX = center.x + (x - center.x) * ACTION_AREA_SCALE;
    const expandedZ = center.z + (z - center.z) * ACTION_AREA_SCALE;
    const rock = new Mesh(
      new SphereGeometry(radius, 12, 12),
      new MeshStandardMaterial({
        color: '#474040',
        roughness: 0.96,
      }),
    );
    rock.position.set(expandedX, radius * 0.36, expandedZ);
    rock.scale.set(1.4, 0.55, 1.1);
    ashChunks.push(rock);
    scene.add(rock);
  }

  const meadowFlowers: Group[] = [];
  const groundPatchBaseMaterials: MeshStandardMaterial[] = [];
  const groundPatchAccentMaterials: MeshStandardMaterial[] = [];
  const shrubs: Group[] = [];
  const stones: Group[] = [];
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const [x, z, scale] of [
      [-35.4, -20.4, 1.2],
      [-33.8, -12.9, 0.96],
      [-26.1, -22.1, 1.1],
      [-23.3, -17.8, 0.88],
      [-24.6, -11.6, 1.06],
    ]) {
      const stump = createCharredStump(scale);
      stump.position.set(x, 0, z);
      scene.add(stump);
      pushCircleCollider(colliders, x, z, 0.4 * scale + 0.2);
    }

    for (let index = 0; index < 38; index += 1) {
      const tuft = createFlower('#f6c570', '#ffc57b', 0.72 + (index % 5) * 0.08);
      const angle = (index / 38) * Math.PI * 2;
      const radius = 2.4 + (index % 7) * 0.82;
      tuft.position.set(
        center.x + Math.cos(angle) * radius,
        0.18,
        center.z + Math.sin(angle) * (2.4 + (index % 5) * 0.88),
      );
      meadowFlowers.push(tuft);
      scene.add(tuft);
    }

    for (const [x, z, scale] of [
      [-34.6, -12.8, 0.96],
      [-32.4, -10.9, 0.88],
      [-30.8, -12.4, 0.82],
      [-26.2, -11.2, 0.92],
      [-24.1, -13.3, 0.88],
      [-27.1, -22.4, 0.94],
      [-23.8, -20.8, 0.78],
    ]) {
      const shrub = createShrubCluster('#8d7742', '#ffcf7f', scale);
      shrub.position.set(x, 0, z);
      shrubs.push(shrub);
      scene.add(shrub);
    }

    for (const [x, z, scale] of [
      [-36.2, -15.6, 0.96],
      [-32.8, -21.8, 0.82],
      [-25.2, -20.4, 0.9],
      [-23.8, -15.2, 0.74],
    ]) {
      const rocks = createRockCluster('#5d4f49', '#84624d', scale);
      rocks.position.set(x, 0, z);
      stones.push(rocks);
      scene.add(rocks);
    }

    for (const patch of [
      { position: [-34.2, 0, -18.6], scale: 1.08, rotation: 0.42, baseColor: '#5f4a43', accentColor: '#f3aa63', kind: 'ash' as const },
      { position: [-31.1, 0, -13.7], scale: 0.92, rotation: -0.24, baseColor: '#684f45', accentColor: '#ffc57b', kind: 'petal' as const },
      { position: [-27.2, 0, -20.6], scale: 1.02, rotation: 0.88, baseColor: '#705444', accentColor: '#f6c570', kind: 'ash' as const },
      { position: [-25.3, 0, -12.1], scale: 0.96, rotation: -0.62, baseColor: '#735748', accentColor: '#ffcf7f', kind: 'petal' as const },
    ]) {
      const terrainPatch = createTerrainBreakupPatch({
        ...patch,
        blossomColor: '#ffe3b3',
        stoneColor: '#4a4040',
      });
      scene.add(terrainPatch.group);
      groundPatchBaseMaterials.push(...terrainPatch.baseMaterials);
      groundPatchAccentMaterials.push(...terrainPatch.accentMaterials);
    }
  }

  const pathLanterns: Mesh[] = [];
  for (const [index, [x, z]] of layout.landmarks.foxPath.entries()) {
    const lantern = new Mesh(
      new SphereGeometry(0.1 + (index % 2) * 0.02, 12, 12),
      new MeshStandardMaterial({
        color: '#fff0ce',
        emissive: new Color('#f3aa63'),
        emissiveIntensity: 0.12,
        roughness: 0.24,
      }),
    );
    lantern.position.set(x, 0.42 + (index % 2) * 0.03, z);
    lantern.userData.baseY = lantern.position.y;
    pathLanterns.push(lantern);
    scene.add(lantern);
  }

  const foxTrailFlowers: Group[] = [];
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const [index, [x, z]] of layout.landmarks.foxPath.entries()) {
      if (index === 0 || index === layout.landmarks.foxPath.length - 1) {
        continue;
      }
      const tuft = createFlower('#ffd88d', '#ffc57b', 0.56 + (index % 3) * 0.06);
      tuft.position.set(
        x + (index % 2 === 0 ? -0.34 : 0.34),
        0.12,
        z + (index % 2 === 0 ? 0.2 : -0.2),
      );
      foxTrailFlowers.push(tuft);
      scene.add(tuft);
    }
  }

  const chimeAnchor = createTaskAnchor(layout.landmarks.chimeAnchor, '#f6c570');
  const chimeShrine = createHeroChimeShrine('#f6c570');
  chimeAnchor.add(chimeShrine.structure);
  scene.add(chimeAnchor);
  pushBoxCollider(
    colliders,
    layout.landmarks.chimeAnchor[0],
    layout.landmarks.chimeAnchor[2],
    1.6 * ACTION_COLLIDER_SCALE,
    0.82 * ACTION_COLLIDER_SCALE,
  );

  const ashAnchor = createTaskAnchor(layout.landmarks.ashAnchor, '#ffb56c');
  scene.add(ashAnchor);

  const burrowAnchor = createTaskAnchor(layout.landmarks.burrow, '#ffc57b');
  const burrowRing = new Mesh(
    new SphereGeometry(0.92, 16, 16),
    new MeshStandardMaterial({
      color: '#6b543f',
      roughness: 0.94,
    }),
  );
  burrowRing.scale.set(1.32, 0.38, 1.05);
  burrowRing.position.y = 0.18;
  const burrowMouth = new Mesh(
    new SphereGeometry(0.46, 12, 12),
    new MeshStandardMaterial({
      color: '#2a231f',
      roughness: 1,
    }),
  );
  burrowMouth.position.set(0.2, 0.22, 0.32);
  burrowMouth.scale.set(1.22, 0.6, 0.72);
  burrowAnchor.add(burrowRing, burrowMouth);
  scene.add(burrowAnchor);
  pushCircleCollider(
    colliders,
    layout.landmarks.burrow[0],
    layout.landmarks.burrow[2],
    1.06 * ACTION_COLLIDER_SCALE,
  );

  const burrowGarden: Group[] = [];
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const [x, z, scale] of [
      [layout.landmarks.burrow[0] - 1.12, layout.landmarks.burrow[2] - 0.38, 0.84],
      [layout.landmarks.burrow[0] + 0.96, layout.landmarks.burrow[2] - 0.16, 0.72],
      [layout.landmarks.burrow[0] - 0.68, layout.landmarks.burrow[2] + 0.92, 0.76],
    ]) {
      const shrub = createShrubCluster('#8d7742', '#ffc57b', scale);
      shrub.position.set(x, 0, z);
      burrowGarden.push(shrub);
      scene.add(shrub);
    }
  }

  const foxCageAnchor = createTaskAnchor(layout.landmarks.foxCage, '#ffc57b');
  scene.add(foxCageAnchor);
  pushBoxCollider(
    colliders,
    layout.landmarks.foxCage[0],
    layout.landmarks.foxCage[2],
    1.28 * ACTION_COLLIDER_SCALE,
    0.92 * ACTION_COLLIDER_SCALE,
  );

  const cageFlowers: Group[] = [];
  if (!USE_IMPORTED_PLAYABLE_ART) {
    for (const [x, z, scale] of [
      [layout.landmarks.foxCage[0] - 0.92, layout.landmarks.foxCage[2] - 0.72, 0.62],
      [layout.landmarks.foxCage[0] + 0.94, layout.landmarks.foxCage[2] - 0.66, 0.68],
      [layout.landmarks.foxCage[0] - 0.76, layout.landmarks.foxCage[2] + 0.84, 0.58],
    ]) {
      const tuft = createFlower('#ffd996', '#ffb56c', scale);
      tuft.position.set(x, 0.1, z);
      cageFlowers.push(tuft);
      scene.add(tuft);
    }
  }

  const cageProp = createMeadowCageProp('#ffc57b');
  foxCageAnchor.add(cageProp.group);
  let cageDoorHinge: Group | null = cageProp.doorHinge;

  const foxActors = FOX_IDLE_OFFSETS.map((offset, index) => {
    const actor = new AnimalActor(createFoxVisual('#ffc57b'), 2.2, 0.02 + index * 0.004);
    actor.setPosition(
      new Vector3(layout.landmarks.foxCage[0], 0.32, layout.landmarks.foxCage[2]).add(offset),
    );
    actor.object.visible = true;
    scene.add(actor.object);
    return actor;
  });
  const deerActors = [
    {
      id: 'cinder_meadow_deer_1',
      path: [
        [-35.6, 0.02, -18.2],
        [-32.8, 0.02, -21.0],
        [-28.4, 0.02, -20.4],
        [-26.4, 0.02, -16.8],
        [-30.8, 0.02, -14.2],
        [-35.6, 0.02, -18.2],
      ],
    },
    {
      id: 'cinder_meadow_deer_2',
      path: [
        [-22.8, 0.02, -13.0],
        [-19.8, 0.02, -15.8],
        [-20.6, 0.02, -20.4],
        [-24.6, 0.02, -22.0],
        [-26.1, 0.02, -17.4],
        [-22.8, 0.02, -13.0],
      ],
    },
  ].map((spec, index) => {
    const actor = new AnimalActor(
      createImportedAnimalVisual('review-animal-deer', {
        targetHeight: 0.9,
      }),
      0.72,
      0.018,
    );
    const path = spec.path.map(([x, y, z]) => (
      new Vector3(
        center.x + (x - center.x) * ACTION_AREA_SCALE,
        y,
        center.z + (z - center.z) * ACTION_AREA_SCALE,
      )
    ));
    actor.setPosition(path[0]);
    actor.object.rotation.y = index === 0 ? 0.8 : -1.1;
    scene.add(actor.object);
    actor.startPath(path, 1.7 + index * 1.1);
    return { id: spec.id, actor, path, loopDelay: 4.0 + index * 0.8 };
  });

  const foxPathWorld = layout.landmarks.foxPath.map(
    ([x, z]) => new Vector3(x, 0.28, z),
  );
  const perimeterLoop: Vector3[] = [
    [-25.8, -12.0],
    [-24.2, -14.4],
    [-23.0, -17.6],
    [-25.4, -20.2],
    [-28.8, -21.0],
    [-32.4, -19.4],
    [-34.8, -16.6],
    [-35.2, -13.2],
    [-33.4, -11.4],
    [-30.0, -11.0],
  ].map(([x, z]) => (
    new Vector3(
      center.x + (x - center.x) * ACTION_AREA_SCALE,
      0.02,
      center.z + (z - center.z) * ACTION_AREA_SCALE,
    )
  ));
  const foxRoamStarted = [false, false];
  let foxesReleased = world.isTaskComplete('guide_foxes_home');
  let foxReleaseStarted = false;
  let doorOpen = foxesReleased ? 1 : 0;
  if (foxesReleased) {
    foxActors.forEach((fox, index) => {
      fox.setPosition(perimeterLoop[index * 5 % perimeterLoop.length].clone());
      const offset = index * 5;
      const loopPath = [
        ...perimeterLoop.slice(offset),
        ...perimeterLoop.slice(0, offset),
      ];
      fox.startPath(loopPath, 0);
      foxRoamStarted[index] = true;
    });
  }

  interactables.push(
    createStandardTaskInteractable('clear_ash_beds', ashAnchor, '#ffb56c', regionGuide, world, {
      toast: 'The ash beds loosened and warm color returned to the field.',
      focusTarget: [layout.landmarks.ashAnchor[0], 1.05, layout.landmarks.ashAnchor[2]],
      focusStrength: 0.54,
    }),
    createStandardTaskInteractable('ring_wind_chimes', chimeAnchor, '#f6c570', regionGuide, world, {
      toast: 'The meadow chimes caught the wind again.',
      focusTarget: [layout.landmarks.chimeAnchor[0], 1.8, layout.landmarks.chimeAnchor[2]],
      focusStrength: 0.68,
    }),
    createFoxReleaseInteractable(),
    createFoxAmbientInteractable(0),
    createFoxAmbientInteractable(1),
    createDeerAmbientInteractable(0),
    createDeerAmbientInteractable(1),
  );

  tickers.push((delta, elapsed) => {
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
        (ember.userData.baseY as number) + Math.sin(elapsed * 2.2 + index * 0.7) * 0.08;
    });

    if (cageDoorHinge) {
      const target = foxesReleased ? Math.PI * 0.68 : 0;
      doorOpen += (target - doorOpen) * 0.1;
      cageDoorHinge.rotation.y = -doorOpen;
    }

    if (foxesReleased && !foxReleaseStarted) {
      foxActors.forEach((fox, index) => {
        fox.startPath(foxPathWorld.slice(index), index * 0.28);
      });
      foxReleaseStarted = true;
    }

    foxActors.forEach((fox, index) => {
      fox.update(delta, elapsed);
      if (foxesReleased && foxReleaseStarted && !fox.isActive) {
        const offset = (index * 5 + (foxRoamStarted[index] ? 3 : 0)) % perimeterLoop.length;
        const loopPath = [
          ...perimeterLoop.slice(offset),
          ...perimeterLoop.slice(0, offset),
        ];
        fox.startPath(loopPath, 0.6 + index * 0.4);
        foxRoamStarted[index] = true;
      }
    });
    deerActors.forEach((deer) => {
      deer.actor.update(delta, elapsed);
      if (!deer.actor.isActive) {
        deer.actor.startPath(deer.path, deer.loopDelay);
      }
    });

    pathLanterns.forEach((lantern, index) => {
      lantern.position.y =
        (lantern.userData.baseY as number) + Math.sin(elapsed * 1.8 + index * 0.6) * 0.06;
      const material = lantern.material as MeshStandardMaterial;
      material.emissiveIntensity =
        0.12 +
        (world.isTaskComplete('guide_foxes_home') ? 0.72 : 0) +
        Math.sin(elapsed * 2 + index) * 0.05;
    });
  });

  return {
    center,
    apply(snapshot: RegionSnapshot) {
      const ratio = snapshot.completionRatio;
      baseMaterial.color.copy(new Color('#5b4541').lerp(new Color('#8a7547'), ratio));

      ashChunks.forEach((rock, index) => {
        const scale = Math.max(0.001, 1 - ratio * 1.18 - (index % 3) * 0.04);
        rock.scale.set(1.4 * scale, 0.55 * scale, 1.1 * scale);
        rock.visible = scale > 0.03;
      });

      setVisibleFraction(meadowFlowers, Math.round(meadowFlowers.length * Math.max(ratio, 0.12)));
      setVisibleFraction(shrubs, Math.round(shrubs.length * Math.max(ratio, 0.28)));
      setVisibleFraction(foxTrailFlowers, Math.round(foxTrailFlowers.length * Math.max(ratio, 0.42)));
      setVisibleFraction(burrowGarden, Math.round(burrowGarden.length * Math.max(ratio, 0.36)));
      setVisibleFraction(cageFlowers, Math.round(cageFlowers.length * Math.max(0.22, 1 - ratio * 0.42)));

      chimeShrine.bellMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.24 + ratio * 0.84 + (index % 2) * 0.04;
      });
      chimeShrine.trimMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.42 + (index % 2) * 0.04;
      });
      chimeShrine.emberMaterials.forEach((material) => {
        material.emissiveIntensity = 0.28 + ratio * 0.92;
      });
      groundPatchBaseMaterials.forEach((material) => {
        material.color.lerp(new Color('#8a744f'), ratio * 0.24);
      });
      groundPatchAccentMaterials.forEach((material, index) => {
        material.emissiveIntensity = 0.08 + ratio * 0.52 + (index % 3) * 0.04;
      });

      const burrowAccent = (burrowAnchor.children[0] as Mesh).material as MeshStandardMaterial;
      burrowAccent.emissiveIntensity = 0.08 + ratio * 0.24;
      foxesReleased = world.isTaskComplete('guide_foxes_home');
    },
  };

  function createFoxReleaseInteractable(): Interactable {
    return {
      id: 'guide_foxes_home',
      object: foxCageAnchor,
      isActive(currentWorld) {
        return (
          !currentWorld.isTaskComplete('guide_foxes_home') &&
          currentWorld.areTaskPrerequisitesMet('guide_foxes_home')
        );
      },
      getPrompt(currentWorld) {
        if (
          currentWorld.isTaskComplete('guide_foxes_home') ||
          !currentWorld.areTaskPrerequisitesMet('guide_foxes_home')
        ) {
          return null;
        }
        return 'E Release the foxes from the meadow cage';
      },
      interact(context) {
        const result = context.world.completeTask('guide_foxes_home');
        if (!result) {
          return;
        }

        foxesReleased = true;
        foxReleaseStarted = false;
        context.audio.playTaskCue(result.kind, result.taskId);
        context.bloom.spawnBurst(foxCageAnchor.position.clone(), '#ffc57b', 1.8);

        const npc = context.world.getNpcDefinition(regionGuide);
        const line = context.world.pickNpcDialogue(regionGuide, context.world.getRegionStage(result.regionId));
        context.dialogue.show(npc.displayName, line, {
          speakerId: regionGuide,
          accent: npc.accent,
          subtitle: npc.title ?? npc.role,
        });
        context.audio.playDialogueLine(regionGuide, line);
        context.hud.setToast('The meadow cage opened and two foxes raced home.');
      },
      getFocusTarget() {
        return new Vector3(layout.landmarks.foxCage[0], 1.35, layout.landmarks.foxCage[2]);
      },
      getFocusStrength() {
        return 0.64;
      },
    };
  }

  function createFoxAmbientInteractable(index: number): Interactable {
    const actor = foxActors[index];
    return {
      id: `cinder_meadow_fox_${index + 1}`,
      object: actor.object,
      isActive() {
        return foxesReleased;
      },
      getPrompt() {
        return foxesReleased ? 'E Greet the meadow fox' : null;
      },
      interact(context) {
        context.recordCreatureInteraction(`cinder_meadow_fox_${index + 1}`);
        context.audio.playReviewAnimalCue('fox');
        context.bloom.spawnBurst(actor.object.position.clone(), '#ffc57b', 0.7);
        context.hud.setToast('A fox chirped and darted through the warm grass.');
      },
      getFocusTarget() {
        return actor.object.position.clone().add(new Vector3(0, 0.58, 0));
      },
      getFocusStrength() {
        return 0.24;
      },
    };
  }

  function createDeerAmbientInteractable(index: number): Interactable {
    const deer = deerActors[index];
    return {
      id: deer.id,
      object: deer.actor.object,
      isActive() {
        return true;
      },
      getPrompt() {
        return 'E Greet the meadow deer';
      },
      interact(context) {
        context.recordCreatureInteraction(deer.id);
        context.audio.playReviewAnimalCue('deer');
        context.bloom.spawnBurst(deer.actor.object.position.clone(), '#f3aa63', 0.7);
        context.hud.setToast('The meadow deer snorted softly and kept to the warm grass.');
      },
      getFocusTarget() {
        return deer.actor.object.position.clone().add(new Vector3(0, 0.72, 0));
      },
      getFocusStrength() {
        return 0.24;
      },
    };
  }
}

function createStandardTaskInteractable(
  taskId: string,
  object: Group,
  color: string,
  guideNpcId: string,
  world: WorldState,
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
      return !currentWorld.isTaskComplete(taskId) && currentWorld.areTaskPrerequisitesMet(taskId);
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

      const stage = world.getRegionStage(result.regionId);
      const npc = world.getNpcDefinition(guideNpcId);
      const line = world.pickNpcDialogue(guideNpcId, stage);
      context.dialogue.show(npc.displayName, line, {
        speakerId: guideNpcId,
        accent: npc.accent,
        subtitle: npc.title ?? npc.role,
      });
      context.audio.playDialogueLine(guideNpcId, line);
      context.hud.setToast(options.toast);
    },
    getFocusTarget() {
      return options.focusTarget ? new Vector3(...options.focusTarget) : object.position.clone();
    },
    getFocusStrength() {
      return options.focusStrength ?? 0.52;
    },
  };
}
