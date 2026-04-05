import {
  createGardenerCharacter,
  type GardenerCharacterVisual,
} from '../assets/CharacterFactory';

export function buildPlayerAvatar(
  accent: string,
): GardenerCharacterVisual {
  return createGardenerCharacter({
    accent,
    variant: 'player',
  });
}
