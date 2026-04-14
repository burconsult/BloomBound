import type { GardenerCharacterVisual } from '../assets/CharacterVisual';
import { createImportedPlayerAvatar } from '../assets/ImportedPlayerAvatar';

export function buildPlayerAvatar(
  accent: string,
): GardenerCharacterVisual {
  return createImportedPlayerAvatar(accent);
}
