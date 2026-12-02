import type { Object3D, Vector3 } from 'three';
import type { AudioManager } from '../audio/AudioManager';
import type { BloomReactionSystem } from '../render/BloomReactionSystem';
import type { DialoguePanel } from '../ui/DialoguePanel';
import type { Hud } from '../ui/Hud';
import type { PortalSystem } from '../world/PortalSystem';
import type { WorldState } from '../world/WorldState';
import type { GameSceneId } from '../render/regions/types';

export type PortalTransitionKind = 'exit' | 'return';

export interface PortalTransitionOptions {
  early?: boolean;
}

export interface InteractionContext {
  world: WorldState;
  bloom: BloomReactionSystem;
  audio: AudioManager;
  dialogue: DialoguePanel;
  hud: Hud;
  portal: PortalSystem;
  playerSpeed: number;
  recordCreatureInteraction(creatureId: string): void;
  beginPortalTransition(
    kind: PortalTransitionKind,
    speed: number,
    options?: PortalTransitionOptions,
  ): void;
  beginSceneTransition(sceneId: GameSceneId): void;
}

export interface Interactable {
  id: string;
  object: Object3D;
  isActive(world: WorldState): boolean;
  getPrompt(world: WorldState): string | null;
  interact(context: InteractionContext): void;
  getFocusTarget?(): Vector3 | null;
  getFocusStrength?(): number;
  getRestorationFocus?(): Vector3;
  update?(elapsed: number): void;
}
