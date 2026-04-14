import {
  getImportedAssetModelSpec,
  type ImportedAssetRenderSpec,
} from './ImportedAssetCatalog';
import {
  HOODED_ADVENTURER_TWEAKS,
  QUATERNIUS_ANIMATED_HUMAN_ROLES,
  QUATERNIUS_CASUAL_HUMAN_ROLES,
  ROLE_THEMES,
  createImportedTheme,
} from './ImportedCharacterThemes';
import type { CharacterVariant } from './CharacterRecipes';

type LiveCharacterVariant = Exclude<CharacterVariant, 'player'>;

const LIVE_CHARACTER_IMPORT_MODELS: Record<
  LiveCharacterVariant,
  ImportedAssetRenderSpec
> = {
  ferrin: getImportedAssetModelSpec('review-ferrin-farmer', {
    targetHeight: 1.84,
    materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
    theme: ROLE_THEMES.ferrin,
    ambientClipMatchers: ['interact', 'walk'],
    interactionClipMatchers: ['interact', 'wave'],
  }),
  ember: getImportedAssetModelSpec('review-ember-adventurer-f', {
    targetHeight: 1.82,
    materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
    theme: ROLE_THEMES.ember,
    ambientClipMatchers: ['interact', 'walk'],
    interactionClipMatchers: ['interact', 'run'],
  }),
  lumen: getImportedAssetModelSpec('review-lumen-hooded-adventurer', {
    targetHeight: 1.88,
    materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
    theme: ROLE_THEMES.lumen,
    meshTweaks: HOODED_ADVENTURER_TWEAKS,
    ambientClipMatchers: ['idle_neutral', 'interact'],
    interactionClipMatchers: ['interact'],
  }),
  tavi: getImportedAssetModelSpec('review-tavi-worker', {
    targetHeight: 1.84,
    materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
    theme: ROLE_THEMES.tavi,
    ambientClipMatchers: ['wave', 'walk'],
    interactionClipMatchers: ['wave', 'interact'],
  }),
  juniper: getImportedAssetModelSpec('review-juniper-animated-woman', {
    targetHeight: 1.8,
    materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
    theme: ROLE_THEMES.juniper,
    ambientClipMatchers: ['interact', 'walk'],
    interactionClipMatchers: ['interact'],
  }),
  rowan: getImportedAssetModelSpec('review-rowan-adventurer', {
    targetHeight: 1.84,
    materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
    theme: createImportedTheme({
      skin: '#e9dcc9',
      primary: '#1f2328',
      secondary: '#3b4048',
      accent: '#88919e',
      metal: '#c0b7a9',
      trim: '#d9dde2',
      hair: '#111317',
      boots: '#16181c',
      neutral: '#555d66',
      eyes: '#1a1d22',
    }),
    ambientClipMatchers: ['walk', 'interact'],
    interactionClipMatchers: ['interact', 'walk'],
  }),
  mira: getImportedAssetModelSpec('review-mira-woman-dress', {
    targetHeight: 1.8,
    materialRoles: QUATERNIUS_CASUAL_HUMAN_ROLES,
    theme: ROLE_THEMES.mira,
    ambientClipMatchers: ['female_standing', 'female_walk', 'female_clapping'],
    interactionClipMatchers: ['female_clapping', 'female_walk'],
  }),
  sable: getImportedAssetModelSpec('review-sable-man-long-sleeves', {
    targetHeight: 1.84,
    materialRoles: QUATERNIUS_CASUAL_HUMAN_ROLES,
    theme: ROLE_THEMES.sable,
    ambientClipMatchers: ['man_standing', 'man_walk', 'man_clapping'],
    interactionClipMatchers: ['man_clapping', 'man_walk'],
  }),
};

export function getLiveCharacterImportModel(
  variant: LiveCharacterVariant,
): ImportedAssetRenderSpec {
  return LIVE_CHARACTER_IMPORT_MODELS[variant];
}
