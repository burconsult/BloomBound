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
  private hoverOffset = Math.random() * Math.PI * 2;
  private readonly hoverSpeed: number;
  private readonly hoverAmplitude: number;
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
    const idle = getNpcIdle(definition.visualTheme);
    this.hoverSpeed = idle.speed;
    this.hoverAmplitude = idle.amplitude;
  }

  update(elapsed: number): void {
    const baseRotationY =
      typeof this.object.userData.baseRotationY === 'number'
        ? this.object.userData.baseRotationY
        : 0;
    this.object.position.y =
      Math.sin(elapsed * this.hoverSpeed + this.hoverOffset) * this.hoverAmplitude;
    this.object.rotation.y =
      baseRotationY +
      Math.sin(elapsed * (this.hoverSpeed * 0.28) + this.hoverOffset) *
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
    context.audio.playDialogueLine(this.id, line);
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

function getNpcIdle(theme: string | undefined): { speed: number; amplitude: number } {
  switch (theme) {
    case 'waterkeeper':
      return { speed: 1.2, amplitude: 0.06 };
    case 'songtender':
      return { speed: 1.9, amplitude: 0.09 };
    case 'glowkeeper':
      return { speed: 1.4, amplitude: 0.07 };
    case 'skyroute':
      return { speed: 2.1, amplitude: 0.1 };
    case 'festival-gardener':
      return { speed: 1.6, amplitude: 0.08 };
    case 'wayfinder':
      return { speed: 1.3, amplitude: 0.06 };
    case 'ribbon-archivist':
      return { speed: 1.8, amplitude: 0.08 };
    case 'portal-warden':
      return { speed: 1.1, amplitude: 0.05 };
    default:
      return { speed: 1.7, amplitude: 0.08 };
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
