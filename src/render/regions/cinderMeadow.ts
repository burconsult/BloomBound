import {
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three';
import { createWoodlandAnimal } from '../../assets/AnimalFactory';
import { AnimalActor } from '../../entities/AnimalActor';
import type { Interactable } from '../../entities/Interactable';
import type { TraversalCollider } from '../../player/TraversalCollisionSystem';
import { REGION_LAYOUTS } from '../../content/layout/worldLayout';
import type { WorldState } from '../../world/WorldState';
import type { RegionSnapshot } from '../../world/types';
import type { RegionBundle } from './types';
import { pushBoxCollider, pushCircleCollider } from './regionPrimitives';
import { getGardenTaskAge } from '../ValleyLandscape';
import { createAshGarden, createFoxDen, createHurdlePen, createWindChimes } from './CinderLandmarks';
import { createFieldShelter } from './CinderFieldShelter';
import { mountCinderShelterbelt } from './CinderScenery';
import { gardenGeometry } from '../BotanicalGeometry';

const FOX_IDLE_OFFSETS = [
  new Vector3(-0.19, 0.025, -0.34),
  new Vector3(0.22, 0.025, 0.33),
] as const;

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

  mountCinderShelterbelt(scene, center, colliders);
  scene.add(createFieldShelter(center, colliders));
  const scentTrail = new Group();
  scentTrail.name = 'Fox scent trail';
  const print = gardenGeometry();
  // Ground-level paw prints catch the light when the scent marks are reconnected.
  for (const [cx, cz, width, depth] of [[0, 0, 0.085, 0.068], [-0.074, 0.064, 0.03, 0.041],
    [-0.026, 0.093, 0.034, 0.047], [0.029, 0.095, 0.033, 0.046], [0.075, 0.067, 0.03, 0.04]]) {
    const middle = print.vertex(cx, 0.033, cz, '#efba77');
    const ring: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      ring.push(print.vertex(cx + Math.cos(a) * width, 0.026, cz + Math.sin(a) * depth, '#b8834e'));
    }
    ring.forEach((v, i) => print.tri(middle, ring[(i + 1) % ring.length], v));
  }
  const printGeo = print.finish();
  const printMaterial = new MeshStandardMaterial({vertexColors:true, emissive:'#f5b970', emissiveIntensity:0.035});
  const route = layout.landmarks.foxPath;
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1], [bx, bz] = route[i];
    const yaw = Math.atan2(bx - ax, bz - az);
    for (let step = 0; step < 3; step++) {
      const t = (step + 0.5) / 3;
      const paw = new Mesh(printGeo, printMaterial);
      paw.position.set(ax + (bx - ax) * t + Math.cos(yaw) * (step % 2 ? 0.11 : -0.11), 0.01,
        az + (bz - az) * t - Math.sin(yaw) * (step % 2 ? 0.11 : -0.11));
      paw.rotation.y = yaw;
      scentTrail.add(paw);
    }
  }
  scene.add(scentTrail);

  const chimes = createWindChimes();
  const chimeAnchor = chimes.group;
  chimeAnchor.position.fromArray(layout.landmarks.chimeAnchor);
  scene.add(chimeAnchor);
  pushBoxCollider(colliders, chimeAnchor.position.x, chimeAnchor.position.z, 1.58, 0.27);

  const beds = createAshGarden();
  const ashAnchor = beds.group;
  ashAnchor.position.fromArray(layout.landmarks.ashAnchor);
  scene.add(ashAnchor);

  const burrowAnchor = new Group();
  burrowAnchor.position.fromArray(layout.landmarks.burrow);
  const den = createFoxDen();
  const approach = route[route.length - 2];
  den.rotation.y = Math.atan2(approach[0] - burrowAnchor.position.x, approach[1] - burrowAnchor.position.z);
  burrowAnchor.add(den);
  scene.add(burrowAnchor);
  pushCircleCollider(colliders, burrowAnchor.position.x, burrowAnchor.position.z, 0.86);

  const cage = createHurdlePen();
  const foxCageAnchor = cage.group;
  foxCageAnchor.position.fromArray(layout.landmarks.foxCage);
  scene.add(foxCageAnchor);
  const pen = foxCageAnchor.position;
  pushBoxCollider(colliders, pen.x - 1.18, pen.z, 0.065, 0.86);
  for (const side of [-1, 1]) pushBoxCollider(colliders, pen.x, pen.z + side * 0.86, 1.18, 0.065);
  const doorCollider = { kind: 'box' as const, x: pen.x + 1.18, z: pen.z, halfX: 0.055, halfZ: 0.84, rotation: 0 };
  colliders.push(doorCollider);

  const foxActors = FOX_IDLE_OFFSETS.map((offset, index) => {
    const actor = new AnimalActor(createWoodlandAnimal('fox'), 2.2, 0.02 + index * 0.004);
    actor.setPosition(
      foxCageAnchor.position.clone().add(offset),
    );
    actor.object.scale.setScalar(0.76);
    actor.object.rotation.y = Math.PI * 0.47 + index * 0.22;
    scene.add(actor.object);
    return actor;
  });
  const localRoute = (points: number[][]) => points.map(([x, z]) => new Vector3(center.x + x, 0.02, center.z + z));
  const deerActors = [
    {
      id: 'cinder_meadow_deer_1',
      path: [
        [-8.18, -2.73],
        [-4.74, -6.12],
        [0.30, -5.60],
        [0.44, -3.24],
        [2.80, -1.0],
        [-2.0, 1.50],
        [-3.55, -0.44],
        [-6.0, -0.60],
        [-8.18, -2.73],
      ],
    },
    {
      id: 'cinder_meadow_deer_2',
      path: [
        [7.69, 3.72],
        [11.41, 0.24],
        [10.42, -5.45],
        [5.46, -7.44],
        [5.50, -3.2],
        [3.60, -1.74],
        [7.69, 3.72],
      ],
    },
  ].map((spec, index) => {
    const actor = new AnimalActor(
      createWoodlandAnimal('deer', 0.9, {antlers: index === 1}),
      0.72,
      0.018,
    );
    const path = localRoute(spec.path);
    actor.setPosition(path[0]);
    actor.object.rotation.y = index === 0 ? 0.8 : -1.1;
    scene.add(actor.object);
    actor.startPath(path, 1.7 + index * 1.1);
    return { id: spec.id, actor, path, loopDelay: 4.0 + index * 0.8 };
  });

  const foxPathWorld = layout.landmarks.foxPath.map(
    ([x, z]) => new Vector3(x, 0.025, z),
  );
  const perimeterLoop = localRoute([
    [3.08, 4.28],
    [5.95, 1.98],
    [7.44, -1.98],
    [4.46, -5.21],
    [0.25, -6.20],
    [-4.22, -4.22],
    [-7.19, -0.74],
    [-7.68, 3.47],
    [-5.46, 5.70],
    [-1.24, 6.20],
  ]);
  let foxesReleased = world.isTaskComplete('guide_foxes_home');
  const roamPaths = foxActors.map((_, index) => {
    const offset = foxesReleased && index === 1 ? Math.floor(perimeterLoop.length / 2) : 0;
    return [...perimeterLoop.slice(offset), ...perimeterLoop.slice(0, offset)];
  });
  let foxReleaseStarted = foxesReleased;
  const openAngle = Math.PI * 0.54;
  let doorOpen = foxesReleased ? openAngle : 0;
  if (foxesReleased) {
    foxActors.forEach((fox, index) => {
      fox.setPosition(roamPaths[index][0]);
      fox.startPath(roamPaths[index], 0);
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
    beds.update(getGardenTaskAge(scene, 'clear_ash_beds'));
    const singing = world.isTaskComplete('ring_wind_chimes');
    chimes.bells.forEach((bell, i) => {
      bell.rotation.z = Math.sin(elapsed * (1.34 + i * 0.225) + i * 2.1) * (singing ? 0.14 : 0.022);
    });

    const target = foxesReleased ? openAngle : 0;
    doorOpen += (target - doorOpen) * (1 - Math.exp(-delta * 7.4));
    cage.door.rotation.y = doorOpen;
    doorCollider.rotation = -doorOpen;
    doorCollider.x = pen.x + 1.18 + Math.sin(doorOpen) * doorCollider.halfZ;
    doorCollider.z = pen.z - 0.86 + Math.cos(doorOpen) * doorCollider.halfZ;
    if (foxesReleased && !foxReleaseStarted) {
      foxActors.forEach((fox, index) => {
        fox.startPath(foxPathWorld.slice(index), index * 0.28);
      });
      foxReleaseStarted = true;
    }

    foxActors.forEach((fox, index) => {
      fox.update(delta, elapsed, scene.userData.reducedMotion);
      if (foxesReleased && foxReleaseStarted && !fox.isActive) {
        fox.startPath(roamPaths[index], 0.6 + index * 0.4);
      }
    });
    deerActors.forEach((deer) => {
      deer.actor.update(delta, elapsed, scene.userData.reducedMotion);
      if (!deer.actor.isActive) {
        deer.actor.startPath(deer.path, deer.loopDelay);
      }
    });

  });

  return {
    center,
    apply(snapshot: RegionSnapshot) {
      chimes.bronze.emissiveIntensity = 0.04 + snapshot.completionRatio * 0.21;
      printMaterial.emissiveIntensity = world.isTaskComplete('guide_foxes_home') ? 0.57 : 0.035;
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
        actor.greet();
        context.recordCreatureInteraction(`cinder_meadow_fox_${index + 1}`);
        context.audio.playReviewAnimalCue('fox');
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
        deer.actor.greet();
        context.recordCreatureInteraction(deer.id);
        context.audio.playReviewAnimalCue('deer');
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
        fieldCaption: true,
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
