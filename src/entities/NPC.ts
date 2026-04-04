import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';
import type { Interactable, InteractionContext } from './Interactable';
import type { NpcDefinition, RegionStage } from '../world/types';
import type { WorldState } from '../world/WorldState';

export class NPC implements Interactable {
  readonly id: string;
  readonly object: Group;
  private readonly bodyMaterial: MeshStandardMaterial;
  private readonly glowMaterial: MeshStandardMaterial;
  private hoverOffset = Math.random() * Math.PI * 2;

  constructor(private readonly definition: NpcDefinition) {
    this.id = definition.id;
    this.object = new Group();
    this.object.position.fromArray(definition.position);

    const body = new Mesh(
      new CylinderGeometry(0.4, 0.55, 1.35, 10),
      new MeshStandardMaterial({
        color: '#f7e8c4',
        roughness: 0.72,
      }),
    );
    body.position.y = 0.7;

    const head = new Mesh(
      new SphereGeometry(0.34, 18, 18),
      new MeshStandardMaterial({
        color: '#f6ddb0',
        roughness: 0.65,
      }),
    );
    head.position.y = 1.62;

    const glow = new Mesh(
      new SphereGeometry(0.22, 14, 14),
      new MeshStandardMaterial({
        color: definition.accent,
        emissive: new Color(definition.accent),
        emissiveIntensity: 1.3,
        roughness: 0.28,
      }),
    );
    glow.position.set(0, 1.16, 0.22);

    const scarf = new Mesh(
      new CylinderGeometry(0.42, 0.42, 0.08, 14, 1, true),
      new MeshStandardMaterial({
        color: definition.accent,
        emissive: new Color(definition.accent),
        emissiveIntensity: 0.42,
        roughness: 0.42,
      }),
    );
    scarf.position.y = 1.15;
    scarf.rotation.x = Math.PI / 2;

    this.bodyMaterial = body.material as MeshStandardMaterial;
    this.glowMaterial = glow.material as MeshStandardMaterial;

    this.object.add(body, head, glow, scarf);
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
    switch (stage) {
      case 'blighted': {
        this.bodyMaterial.color.set('#d4c3a0');
        this.glowMaterial.emissiveIntensity = 0.85;
        break;
      }
      case 'awakening': {
        this.bodyMaterial.color.set('#efe2ba');
        this.glowMaterial.emissiveIntensity = 1.45;
        break;
      }
      case 'thriving': {
        this.bodyMaterial.color.set('#fff0c8');
        this.glowMaterial.emissiveIntensity = 1.9;
        break;
      }
    }
  }
}
