import type { Group } from 'three';
import type { ReelPlayhead } from '../content/festivalReel';
import type { RegionStage } from '../world/types';

export type GardenerGesture = 'greet' | 'offer' | 'tend' | 'pulse' | 'dance';

export interface CharacterGaze {
  yaw: number;
  pitch: number;
}

export interface GardenerCharacterVisual {
  group: Group;
  setAccent(color: string): void;
  applyStage(stage: RegionStage): void;
  setSpeaking(active: boolean): void;
  startReel?(playhead: ReelPlayhead): void;
  setAttention?(yaw: number, proximity: number, reducedMotion: boolean): void;
  updateMotion(
    elapsed: number,
    movementRatio: number,
    grounded: boolean,
    sprinting: boolean,
    gaze?: Readonly<CharacterGaze>,
  ): void;
}

export interface PlayerCharacterVisual extends GardenerCharacterVisual {
  setRestoredWorlds(count: number): void;
  playGesture(gesture: GardenerGesture | null, playhead?: ReelPlayhead): void;
  setReducedMotion(reduced: boolean): void;
}
