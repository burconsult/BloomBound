import type { GardenerCharacterVisual } from '../assets/CharacterFactory';
import { createImportedPlayerAvatar } from '../assets/ImportedPlayerAvatar';

export function buildPlayerAvatar(
  accent: string,
): GardenerCharacterVisual {
  return createImportedPlayerAvatar(accent);
}
