import type { Group } from 'three';
import type { RegionStage } from '../world/types';

export interface GardenerCharacterVisual {
  group: Group;
  setAccent(color: string): void;
  applyStage(stage: RegionStage): void;
  setSpeaking(active: boolean): void;
  updateMotion(
    elapsed: number,
    movementRatio: number,
    grounded: boolean,
    sprinting: boolean,
  ): void;
}
