import { Group } from 'three';
import type { Interactable, InteractionContext } from './Interactable';
import type { NpcDefinition, RegionStage } from '../world/types';
import type { WorldState } from '../world/WorldState';
import { createGardenerCharacter } from '../assets/CharacterFactory';
import type { GardenerCharacterVisual } from '../assets/CharacterVisual';

export class NPC implements Interactable {
  readonly id: string;
  readonly object: Group;
  private readonly visual: GardenerCharacterVisual;
  private readonly gestureOffset = Math.random() * Math.PI * 2;
  private speaking = false;

  constructor(private readonly definition: NpcDefinition) {
    this.id = definition.id;
    this.object = new Group();
    this.object.position.fromArray(definition.position);
    this.visual = createGardenerCharacter({
      accent: definition.accent,
      variant: mapNpcVariant(definition.id),
    });
    this.object.add(this.visual.group);
  }

  update(elapsed: number): void {
    const baseRotationY =
      typeof this.object.userData.baseRotationY === 'number'
        ? this.object.userData.baseRotationY
        : 0;
    this.object.position.y = this.definition.position[1];
    this.object.rotation.y =
      baseRotationY +
      Math.sin(elapsed * 0.38 + this.gestureOffset) *
      (this.speaking ? 0.08 : 0.05);
    this.visual.setSpeaking(this.speaking);
    this.visual.updateMotion(elapsed, 0, true, false);
  }

  isActive(_world: WorldState): boolean {
    return true;
  }

  getPrompt(_world: WorldState): string {
    return this.definition.title
      ? `E Listen to ${this.definition.displayName}, ${this.definition.title}`
      : `E Listen to ${this.definition.displayName}`;
  }

  interact(context: InteractionContext): void {
    const stage = context.world.getNpcStage(this.id);
    const line = context.world.pickNpcDialogue(this.id, stage);
    context.dialogue.show(this.definition.displayName, line, {
      speakerId: this.id,
      accent: this.definition.accent,
      subtitle: this.definition.title ?? this.definition.role,
    });
    this.setSpeaking(true);
    const duration = context.audio.playDialogueLine(this.id, line);
    window.setTimeout(() => {
      this.setSpeaking(false);
    }, Math.max(1200, duration * 1000));
    context.hud.setToast(
      this.definition.role
        ? `${this.definition.displayName} shared a ${this.definition.role.toLowerCase()} memory.`
        : `${this.definition.displayName} shared a memory.`,
    );
    context.world.recordNpcInteraction(this.id);
  }

  applyStage(stage: RegionStage): void {
    this.visual.applyStage(stage);
  }

  getFocusTarget(): Group['position'] {
    return this.object.position;
  }

  getFocusStrength(): number {
    return this.speaking ? 1 : 0.7;
  }

  setSpeaking(active: boolean): void {
    this.speaking = active;
    this.visual.setSpeaking(active);
  }
}

function mapNpcVariant(npcId: string): Parameters<typeof createGardenerCharacter>[0]['variant'] {
  switch (npcId) {
    case 'ferrin':
    case 'ember':
    case 'lumen':
    case 'tavi':
    case 'juniper':
    case 'rowan':
    case 'mira':
    case 'sable':
      return npcId;
    default:
      return 'juniper';
  }
}
