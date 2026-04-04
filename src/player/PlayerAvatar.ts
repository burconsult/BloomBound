import type { ModelLibrary } from '../assets/ModelLibrary';
import {
  createGardenerCharacter,
  type GardenerCharacterVisual,
} from '../assets/CharacterFactory';

export function buildPlayerAvatar(
  accent: string,
  models: ModelLibrary,
): GardenerCharacterVisual {
  return createGardenerCharacter({
    accent,
    models,
    variant: 'player',
  });
}
