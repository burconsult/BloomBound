import { Group, Scene } from 'three';
import { LANDFORM_SPECS } from '../../content/layout/landformLayout';
import type { TraversalCollider } from '../../player/TraversalCollisionSystem';
import {
  animateWindReactiveObject,
  createFlower,
  createRockCluster,
  createShrubCluster,
  createTerrainRise,
} from './regionPrimitives';

export interface LandformRig {
  groups: Group[];
  tick(elapsed: number): void;
}

export function createLandformRig(
  scene: Scene,
  colliders: TraversalCollider[],
): LandformRig {
  const groups: Group[] = [];

  for (const spec of LANDFORM_SPECS) {
    const group = new Group();
    group.position.set(spec.position[0], spec.position[1], spec.position[2]);
    group.userData.windPhase = Math.random() * Math.PI * 2;

    const primary = createTerrainRise(spec.primaryScale, spec.earthColor);
    primary.position.y -= spec.primaryScale[1] * 0.14;
    group.add(primary);

    if (spec.secondaryScale && spec.secondaryOffset) {
      const shoulder = createTerrainRise(spec.secondaryScale, spec.earthColor);
      shoulder.position.set(
        spec.secondaryOffset[0],
        spec.secondaryOffset[1] - spec.secondaryScale[1] * 0.16,
        spec.secondaryOffset[2],
      );
      group.add(shoulder);
    }

    for (const [x, z, scale] of rockPattern(spec.biome)) {
      const rocks = createRockCluster(spec.rockColor, spec.shrubColor, scale);
      rocks.position.set(x, 0, z);
      group.add(rocks);
    }

    for (const [x, z, scale] of shrubPattern(spec.biome)) {
      const shrub = createShrubCluster(spec.shrubColor, spec.accentColor, scale);
      shrub.position.set(x, 0, z);
      group.add(shrub);
    }

    for (const [x, z, scale] of flowerPattern(spec.biome)) {
      const flower = createFlower(spec.flowerColor, spec.accentColor, scale);
      flower.position.set(x, 0, z);
      group.add(flower);
    }

    scene.add(group);
    groups.push(group);

    if (spec.colliderRadius) {
      colliders.push({
        kind: 'circle',
        x: spec.position[0],
        z: spec.position[2],
        radius: spec.colliderRadius,
      });
    }
  }

  return {
    groups,
    tick(elapsed) {
      groups.forEach((group, index) => {
        const phase = (group.userData.windPhase as number | undefined) ?? 0;
        group.rotation.z = Math.sin(elapsed * 0.22 + phase + index * 0.1) * 0.012;
        animateWindReactiveObject(group, elapsed, 0.9);
      });
    },
  };
}

function rockPattern(biome: string): Array<[number, number, number]> {
  switch (biome) {
    case 'ridge':
      return [
        [-2.2, 1.4, 1.16],
        [2.1, 0.9, 1.02],
        [0.6, -1.8, 0.92],
      ];
    case 'cinder':
      return [
        [-2, -0.8, 1.04],
        [1.8, -1.2, 0.96],
        [0.4, 1.5, 0.82],
      ];
    default:
      return [
        [-1.8, 1.2, 1],
        [1.7, 0.8, 0.94],
        [0.2, -1.5, 0.8],
      ];
  }
}

function shrubPattern(biome: string): Array<[number, number, number]> {
  switch (biome) {
    case 'garden':
      return [
        [-2.5, -0.4, 0.96],
        [2.2, 1.6, 0.92],
        [0.8, 2.1, 0.76],
      ];
    case 'hollow':
      return [
        [-2.2, 1.1, 0.98],
        [2.3, -0.5, 0.84],
        [0.4, 2.2, 0.8],
      ];
    case 'ridge':
      return [
        [-2.6, -0.6, 0.88],
        [2.4, 1.4, 0.9],
        [0.6, 2.2, 0.74],
      ];
    default:
      return [
        [-2.3, 0.4, 0.9],
        [2.2, -0.8, 0.88],
        [0.9, 1.9, 0.74],
      ];
  }
}

function flowerPattern(biome: string): Array<[number, number, number]> {
  switch (biome) {
    case 'cinder':
      return [
        [-1.1, 2, 0.44],
        [1.5, 1.7, 0.48],
        [2.4, -0.1, 0.42],
      ];
    case 'ridge':
      return [
        [-0.8, 2.2, 0.42],
        [1.7, 1.9, 0.46],
        [2.5, -0.2, 0.38],
      ];
    default:
      return [
        [-1.2, 2.1, 0.46],
        [1.4, 1.8, 0.48],
        [2.3, -0.2, 0.4],
      ];
  }
}
