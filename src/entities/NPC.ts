import { Group } from 'three';
import type { Interactable, InteractionContext } from './Interactable';
import type { NpcDefinition, RegionStage } from '../world/types';
import type { WorldState } from '../world/WorldState';
import type { ModelLibrary } from '../assets/ModelLibrary';
import {
  createGardenerCharacter,
  type GardenerCharacterVisual,
} from '../assets/CharacterFactory';

export class NPC implements Interactable {
  readonly id: string;
  readonly object: Group;
  private readonly visual: GardenerCharacterVisual;
  private hoverOffset = Math.random() * Math.PI * 2;

  constructor(private readonly definition: NpcDefinition, models: ModelLibrary) {
    this.id = definition.id;
    this.object = new Group();
    this.object.position.fromArray(definition.position);
    this.visual = createGardenerCharacter({
      accent: definition.accent,
      models,
      variant: mapNpcVariant(definition.id),
    });
    this.object.add(this.visual.group);
  }

  update(elapsed: number): void {
    this.object.position.y = Math.sin(elapsed * 1.7 + this.hoverOffset) * 0.08;
  }

  isActive(_world: WorldState): boolean {
    return true;
  }

  getPrompt(_world: WorldState): string {
    return `E Listen to ${this.definition.displayName}`;
  }

  interact(context: InteractionContext): void {
    const stage = context.world.getNpcStage(this.id);
    const line = context.world.pickNpcDialogue(this.id, stage);
    context.dialogue.show(this.definition.displayName, line);
    context.audio.playDialogueLine(this.id, line);
    context.hud.setToast(`${this.definition.displayName} shared a memory.`);
  }

  applyStage(stage: RegionStage): void {
    this.visual.applyStage(stage);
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
