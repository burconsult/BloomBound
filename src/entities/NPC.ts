import { Group, MathUtils, type Vector3 } from 'three';
import type { Interactable, InteractionContext } from './Interactable';
import type { NpcDefinition, RegionStage } from '../world/types';
import type { WorldState } from '../world/WorldState';
import { createGardenerCharacter } from '../assets/CharacterFactory';
import { GUIDE_PALETTES, type GroveGuideId } from '../assets/GroveGuidePortraits';
import type { GardenerCharacterVisual } from '../assets/CharacterVisual';
import { festivalReel, type ReelPlayhead } from '../content/festivalReel';

export class NPC implements Interactable {
  readonly id: string;
  readonly object: Group;
  private readonly visual: GardenerCharacterVisual;
  private proximity = 0;
  private reducedMotion = false;
  private facingVisitor = false;
  private reel: ReelPlayhead | null = null;
  private visitorYaw: number | null = null;
  private lastUpdate: number | null = null;

  constructor(private readonly definition: NpcDefinition) {
    this.id = definition.id;
    this.object = new Group();
    this.object.position.fromArray(definition.position);
    this.visual = createGardenerCharacter({
      accent: definition.accent,
      variant: getGuideAppearance(definition.id, definition.visualTheme),
    });
    this.object.add(this.visual.group);
  }

  update(elapsed: number): void {
    const baseRotationY =
      typeof this.object.userData.baseRotationY === 'number'
        ? this.object.userData.baseRotationY
        : 0;
    this.object.position.y = this.definition.position[1];
    const visitorOffset = shortestTurn((this.visitorYaw ?? baseRotationY) - baseRotationY);
    // Let the eyes and neck lead at a distance. Turn the feet fully toward a conversation.
    if (this.reel && this.reel.age() >= festivalReel.duration) this.reel = null;
    const desiredYaw = (this.facingVisitor || this.reel) && this.visitorYaw !== null
      ? this.visitorYaw : baseRotationY + MathUtils.clamp(visitorOffset, -1.1, 1.1) * this.proximity * 0.42;
    if (this.lastUpdate === null || (this.reducedMotion && this.facingVisitor)) {
      this.object.rotation.y = desiredYaw;
    } else {
      const delta = Math.min(0.1, Math.max(0, elapsed - this.lastUpdate));
      const difference = desiredYaw - this.object.rotation.y;
      this.object.rotation.y += shortestTurn(difference) * (1 - Math.exp(-delta * 3.5));
    }
    this.lastUpdate = elapsed;
    const headYaw = shortestTurn((this.visitorYaw ?? this.object.rotation.y) - this.object.rotation.y);
    this.visual.setAttention?.(MathUtils.clamp(headYaw, -0.76, 0.76), this.proximity, this.reducedMotion);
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
    return this.facingVisitor ? 1 : 0.7;
  }

  joinFirstDance(playhead: ReelPlayhead): void {
    this.reel = playhead;
    this.visual.startReel?.(playhead);
  }

  setSpeaking(active: boolean, visitor?: Vector3, reducedMotion = this.reducedMotion, facingVisitor = active): void {
    if (visitor) {
      const dx = visitor.x - this.object.position.x, dz = visitor.z - this.object.position.z;
      const distance = Math.hypot(dx, dz);
      this.proximity = 1 - MathUtils.smoothstep(distance, 1.45, 4.3);
      if (distance > 0.16) this.visitorYaw = Math.atan2(dx, dz);
    }
    this.facingVisitor = facingVisitor;
    this.reducedMotion = reducedMotion;
    this.visual.setSpeaking(active);
  }
}

function shortestTurn(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

const guideThemes: Record<string, GroveGuideId> = {
  waterkeeper: 'ferrin', songtender: 'ember', glowkeeper: 'lumen', skyroute: 'tavi',
  'festival-gardener': 'juniper', wayfinder: 'rowan', 'ribbon-archivist': 'mira', 'portal-warden': 'sable',
};

/** A new speaker can reuse a wardrobe, tool and performance by declaring its visualTheme. */
export function getGuideAppearance(id: string, theme?: string): GroveGuideId {
  if (theme && Object.hasOwn(guideThemes, theme)) return guideThemes[theme];
  return Object.hasOwn(GUIDE_PALETTES, id) ? id as GroveGuideId : 'juniper';
}
