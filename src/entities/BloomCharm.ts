import { Group } from 'three';
import { createBloomCharm, createRegionalKeepsake } from '../assets/RegionalKeepsakes';
import type { Interactable, InteractionContext } from './Interactable';
import type { WorldState } from '../world/WorldState';
export class BloomCharm implements Interactable {
  readonly object: Group;
  private readonly holder = new Group();
  private readonly phase: number;

  constructor(
    readonly id: string,
    position: [number, number, number],
    accent: string,
    private readonly world: WorldState,
    private readonly unlocksWhen?: (world: WorldState) => boolean,
    private readonly displayName = 'Bloom Charm',
    private readonly discoveryText?: string,
  ) {
    this.object = new Group();
    this.object.position.set(position[0], position[1], position[2]);
    this.object.add(this.holder);

    this.holder.add(createRegionalKeepsake(id) ?? createBloomCharm(accent));
    this.phase = position[0] * 0.17 + position[2] * 0.23;
    this.syncVisibility();
  }

  isActive(world: WorldState): boolean {
    return !world.isBloomCharmCollected(this.id) && this.isUnlocked(world);
  }

  getPrompt(world: WorldState): string | null {
    return this.isActive(world) ? `E Gather ${this.displayName}` : null;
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
    const countLabel = `${result.collected}/${result.total} found`;
    context.hud.setToast(
      this.discoveryText
        ? `${this.displayName} found. ${this.discoveryText} (${countLabel})`
        : `Bloom Charm gathered. ${countLabel}.`,
    );
    this.syncVisibility();
  }

  update(elapsed: number): void {
    this.syncVisibility();
    if (!this.object.visible) {
      return;
    }

    this.holder.rotation.y = elapsed * 0.62 + this.phase;
    this.holder.position.y = Math.sin(elapsed * 1.7 + this.phase) * 0.065;
  }

  private isUnlocked(world: WorldState): boolean {
    return this.unlocksWhen ? this.unlocksWhen(world) : true;
  }

  private syncVisibility(): void {
    this.object.visible = !this.world.isBloomCharmCollected(this.id) && this.isUnlocked(this.world);
  }
}
