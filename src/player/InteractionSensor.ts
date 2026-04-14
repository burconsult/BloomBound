import { Vector2, Vector3 } from 'three';
import type { Vector3 as ThreeVector3 } from 'three';
import type { Interactable } from '../entities/Interactable';
import type { WorldState } from '../world/WorldState';

const SWITCH_ADVANTAGE = 0.65;
const ANCHOR = new Vector2();
const PLAYER = new Vector2();
const ANCHOR_WORLD = new Vector3();

export class InteractionSensor {
  private current: Interactable | null = null;

  constructor(private readonly range: number) {}

  clear(): void {
    this.current = null;
  }

  resolve(
    position: ThreeVector3,
    interactables: Interactable[],
    world: WorldState,
  ): Interactable | null {
    let best: Interactable | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    const currentDistance = this.getActivePromptDistance(
      this.current,
      position,
      world,
    );
    const keepCurrent =
      this.current !== null &&
      currentDistance !== null &&
      currentDistance < this.range;

    for (const interactable of interactables) {
      const distance = this.getActivePromptDistance(interactable, position, world);
      if (distance === null) {
        continue;
      }

      if (distance < this.range && distance < bestDistance) {
        bestDistance = distance;
        best = interactable;
      }
    }

    if (keepCurrent) {
      const shouldSwitch =
        best !== null &&
        best !== this.current &&
        currentDistance !== null &&
        bestDistance + SWITCH_ADVANTAGE < currentDistance;

      if (!shouldSwitch) {
        return this.current;
      }
    }

    this.current = best;
    return this.current;
  }

  private getActivePromptDistance(
    interactable: Interactable | null,
    position: ThreeVector3,
    world: WorldState,
  ): number | null {
    if (!interactable?.isActive(world)) {
      return null;
    }

    const prompt = interactable.getPrompt(world);
    if (!prompt) {
      return null;
    }

    const anchor = interactable.object.getWorldPosition(ANCHOR_WORLD);
    ANCHOR.set(anchor.x, anchor.z);
    PLAYER.set(position.x, position.z);
    return ANCHOR.distanceTo(PLAYER);
  }
}
