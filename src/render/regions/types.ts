import type { Mesh, PerspectiveCamera, Scene, Vector3 } from 'three';
import type { AudioManager } from '../../audio/AudioManager';
import type { Interactable } from '../../entities/Interactable';
import type { NPC } from '../../entities/NPC';
import type { ElevationSurface } from '../../player/ElevationSurface';
import type { TraversalCollider } from '../../player/TraversalCollisionSystem';
import type { RegionSnapshot } from '../../world/types';

export interface RegionBundle {
  center: Vector3;
  apply(snapshot: RegionSnapshot): void;
  tick?(elapsed: number): void;
}

export interface SceneRuntime {
  scene: Scene;
  interactables: Interactable[];
  npcs: NPC[];
  defaultSpawn: Vector3;
  portalSpawn: Vector3;
  portalSurfaces: Mesh[];
  colliders: TraversalCollider[];
  elevationSurfaces: ElevationSurface[];
  applyRegion(regionId: string, snapshot: RegionSnapshot): void;
  setActiveRegion?(regionId: string): void;
  getActiveRegionId(position: Vector3): string;
  tick(
    delta: number,
    elapsed: number,
    camera: PerspectiveCamera,
    audio?: AudioManager,
  ): void;
}
