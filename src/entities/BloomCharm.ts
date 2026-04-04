import { Group, Mesh, MeshStandardMaterial, OctahedronGeometry, Color } from 'three';
import type { ModelLibrary } from '../assets/ModelLibrary';
import { applyShadowPolicy } from '../assets/PrefabFactory';
import type { Interactable, InteractionContext } from './Interactable';
import type { WorldState } from '../world/WorldState';

export class BloomCharm implements Interactable {
  readonly object: Group;
  private readonly holder = new Group();

  constructor(
    readonly id: string,
    position: [number, number, number],
    accent: string,
    private readonly world: WorldState,
    private readonly models: ModelLibrary,
    private readonly unlocksWhen?: (world: WorldState) => boolean,
  ) {
    this.object = new Group();
    this.object.position.set(position[0], position[1], position[2]);
    this.object.add(this.holder);

    const preview = new Mesh(
      new OctahedronGeometry(0.24, 1),
      new MeshStandardMaterial({
        color: '#fff3d2',
        emissive: new Color(accent),
        emissiveIntensity: 1.1,
        roughness: 0.18,
      }),
    );
    preview.scale.set(0.92, 1.42, 0.92);
    preview.userData.forceShadow = true;
    this.holder.add(preview);
    applyShadowPolicy(this.object);

    this.models.swapIn('bloomCharm', this.holder, {
      accent,
      glow: accent,
    });
    this.syncVisibility();
  }

  isActive(world: WorldState): boolean {
    return !world.isBloomCharmCollected(this.id) && this.isUnlocked(world);
  }

  getPrompt(world: WorldState): string | null {
    return this.isActive(world) ? 'E Gather Bloom Charm' : null;
  }

  interact(context: InteractionContext): void {
    if (!this.isUnlocked(context.world)) {
      return;
    }

    const result = context.world.collectBloomCharm(this.id);
    if (!result) {
      return;
    }

    context.audio.playPulseTone();
    context.bloom.spawnBurst(this.object.position.clone(), result.accent, 1.15);
    context.hud.setToast(
      `Bloom Charm gathered. ${result.collected}/${result.total} found.`,
    );
    this.syncVisibility();
  }

  update(elapsed: number): void {
    this.syncVisibility();
    if (!this.object.visible) {
      return;
    }

    this.holder.rotation.y += 0.012;
    this.holder.position.y = Math.sin(elapsed * 2.2) * 0.08;
  }

  private isUnlocked(world: WorldState): boolean {
    return this.unlocksWhen ? this.unlocksWhen(world) : true;
  }

  private syncVisibility(): void {
    this.object.visible = !this.world.isBloomCharmCollected(this.id) && this.isUnlocked(this.world);
  }
}
