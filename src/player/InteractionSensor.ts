import type { Vector3 } from 'three';
import type { Interactable } from '../entities/Interactable';
import type { WorldState } from '../world/WorldState';

export class InteractionSensor {
  constructor(private readonly range: number) {}

  resolve(
    position: Vector3,
    interactables: Interactable[],
    world: WorldState,
  ): Interactable | null {
    let best: Interactable | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const interactable of interactables) {
      if (!interactable.isActive(world)) {
        continue;
      }

      const prompt = interactable.getPrompt(world);
      if (!prompt) {
        continue;
      }

      const distance = interactable.object.position.distanceTo(position);
      if (distance < this.range && distance < bestDistance) {
        bestDistance = distance;
        best = interactable;
      }
    }

    return best;
  }
}
