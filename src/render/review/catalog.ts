import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
  ImportedMeshTweak,
} from '../../assets/ImportedCharacterThemes';
import {
  HOODED_ADVENTURER_TWEAKS,
  QUATERNIUS_ANIMATED_HUMAN_ROLES,
  ROLE_THEMES,
} from '../../assets/ImportedCharacterThemes';
import type { CharacterVariant } from '../../assets/CharacterRecipes';

export interface ReviewGardenDisplaySpec {
  id: string;
  variant: CharacterVariant;
  accent: string;
  position: [number, number, number];
  rotation: number;
  title: string;
  subtitle: string;
  notes: string[];
  reviewModel?: {
    url: string;
    targetHeight: number;
    yaw?: number;
    idleClipMatchers?: string[];
    rootScale?: [number, number, number];
    rootOffset?: [number, number, number];
    materialRoles?: Record<string, ImportedMaterialRole>;
    theme?: ImportedCharacterTheme;
    meshTweaks?: ImportedMeshTweak[];
  };
}

export const REVIEW_GARDEN_CHARACTER_DISPLAYS: ReviewGardenDisplaySpec[] = [
  {
    id: 'review-ferrin-farmer',
    variant: 'ferrin',
    accent: '#8de3d0',
    position: [-11.2, 0, -1.6],
    rotation: 0.38,
    title: 'Ferrin Candidate',
    subtitle: 'Farmer / Quaternius',
    notes: [
      'Best fit for Ferrin so far. The apron, hat, and grounded silhouette already read as a water-tender.',
      'Shares the same animation family as the imported player, so it is a strong cast-consistency candidate.',
      'Themed into Ferrin greens and mint highlights for the review pass.',
    ],
    reviewModel: {
      url: '/models/review-farmer.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.ferrin,
    },
  },
  {
    id: 'review-ember-adventurer-f',
    variant: 'ember',
    accent: '#ffb56c',
    position: [-7.1, 0, -7.2],
    rotation: 0.18,
    title: 'Ember Candidate',
    subtitle: 'Adventurer F / Quaternius',
    notes: [
      'The layered skirt and lighter stance fit Ember better than the Viking pilot.',
      'This is still from the same animated family, so movement compatibility is preserved.',
      'Warm leather and ember-gold palette applied for Bloombound review.',
    ],
    reviewModel: {
      url: '/models/review-adventurer-f.glb',
      targetHeight: 1.82,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.ember,
    },
  },
  {
    id: 'review-lumen-hooded-adventurer',
    variant: 'lumen',
    accent: '#8ff0b2',
    position: [-1.8, 0, -10.2],
    rotation: 0.04,
    title: 'Lumen Candidate',
    subtitle: 'Hooded Adventurer / Quaternius',
    notes: [
      'Strongest direct fit for Lumen. The hooded, ritual silhouette already lands in the right space.',
      'Bow clutter is hidden in the review pass so it reads more sanctuary-guide than combat adventurer.',
      'Moss and lantern-bloom palette applied for coherence with Mosslight Hollow.',
    ],
    reviewModel: {
      url: '/models/review-hooded-adventurer.glb',
      targetHeight: 1.88,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.lumen,
      meshTweaks: HOODED_ADVENTURER_TWEAKS,
    },
  },
  {
    id: 'review-tavi-worker',
    variant: 'tavi',
    accent: '#b0d6ff',
    position: [4.0, 0, -9.2],
    rotation: -0.1,
    title: 'Tavi Candidate',
    subtitle: 'Worker / Quaternius',
    notes: [
      'This is the clearest route-rigger fit for Tavi. Vest and workwear silhouette align with Cloudmill Ridge duties.',
      'Shared Quaternius clips make it compatible with the imported player family.',
      'Recolored into cool ridge blues and pale cloud trim for review.',
    ],
    reviewModel: {
      url: '/models/review-worker.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.tavi,
    },
  },
  {
    id: 'review-juniper-animated-woman',
    variant: 'juniper',
    accent: '#ffbdd2',
    position: [9.4, 0, -5.4],
    rotation: -0.28,
    title: 'Juniper Candidate',
    subtitle: 'Animated Woman / Quaternius',
    notes: [
      'Elegant and soft enough for a Heart Grove festival host once recolored.',
      'Very readable at gameplay distance and compatible with the shared clip family.',
      'This one is the strongest ceremonial Heart Grove candidate in the batch.',
    ],
    reviewModel: {
      url: '/models/review-animated-woman.glb',
      targetHeight: 1.8,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.juniper,
    },
  },
  {
    id: 'review-rowan-adventurer',
    variant: 'rowan',
    accent: '#f3d58d',
    position: [12.1, 0, 0.8],
    rotation: -0.42,
    title: 'Rowan Candidate',
    subtitle: 'Adventurer / Quaternius',
    notes: [
      'This is a solid all-rounder for Rowan or another Heart Grove steward.',
      'Closer to the player family than the older review pilots, so cast cohesion is much better.',
      'Neutral gold-and-stone palette applied for a ceremonial but grounded feel.',
    ],
    reviewModel: {
      url: '/models/review-adventurer.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.rowan,
    },
  },
];
