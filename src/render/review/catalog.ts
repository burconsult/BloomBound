import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
  ImportedMeshTweak,
} from '../../assets/ImportedCharacterThemes';
import {
  HOODED_ADVENTURER_TWEAKS,
  QUATERNIUS_ANIMATED_HUMAN_ROLES,
  QUATERNIUS_CASUAL_HUMAN_ROLES,
  ROLE_THEMES,
} from '../../assets/ImportedCharacterThemes';
import type { CharacterVariant } from '../../assets/CharacterRecipes';

export interface ImportedReviewModelSpec {
  url: string;
  targetHeight: number;
  yaw?: number;
  idleClipMatchers?: string[];
  rootScale?: [number, number, number];
  rootOffset?: [number, number, number];
  materialRoles?: Record<string, ImportedMaterialRole>;
  theme?: ImportedCharacterTheme;
  meshTweaks?: ImportedMeshTweak[];
}

export interface ReviewGardenInspectableDisplaySpec {
  id: string;
  accent: string;
  position: [number, number, number];
  rotation: number;
  title: string;
  subtitle: string;
  notes: string[];
}

export interface ReviewGardenCharacterDisplaySpec
  extends ReviewGardenInspectableDisplaySpec {
  variant: CharacterVariant;
  reviewModel?: ImportedReviewModelSpec;
}

export interface ReviewGardenSceneryDisplaySpec
  extends ReviewGardenInspectableDisplaySpec {
  reviewModel: ImportedReviewModelSpec;
  displayLift: number;
  colliderRadius: number;
  plinthScale?: [number, number, number];
}

export const REVIEW_GARDEN_CHARACTER_DISPLAYS: ReviewGardenCharacterDisplaySpec[] = [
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
    subtitle: 'Animated Woman (2022) / Quaternius',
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
  {
    id: 'review-mira-woman-dress',
    variant: 'mira',
    accent: '#94ddff',
    position: [-5.2, 0, 3.4],
    rotation: 0.24,
    title: 'Mira Candidate',
    subtitle: 'Woman in Dress / Quaternius',
    notes: [
      'The softer dress silhouette fits Mira better than the more rugged adventurer set.',
      'This pack uses a second but still compatible Quaternius animation family: Female_Idle, Female_Walk, and Female_Run.',
      'Promoting it into the live cast would only need a clip-name map, not a new animation system.',
    ],
    reviewModel: {
      url: '/models/review-woman-dress.glb',
      targetHeight: 1.8,
      materialRoles: QUATERNIUS_CASUAL_HUMAN_ROLES,
      theme: ROLE_THEMES.mira,
    },
  },
  {
    id: 'review-sable-man-long-sleeves',
    variant: 'sable',
    accent: '#ffe38d',
    position: [5.2, 0, 3.4],
    rotation: -0.24,
    title: 'Sable Candidate',
    subtitle: 'Man in Long Sleeves / Quaternius',
    notes: [
      'Grounded and restrained enough for Sable without drifting into modern-casual territory.',
      'This pack uses the companion HumanArmature|Man_* clip set, which can be handled by the same state machine style as the current player.',
      'Good proof that not every imported Quaternius candidate needs the heavier adventurer silhouette to fit Bloombound.',
    ],
    reviewModel: {
      url: '/models/review-man-long-sleeves.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_CASUAL_HUMAN_ROLES,
      theme: ROLE_THEMES.sable,
    },
  },
];

export const REVIEW_GARDEN_SCENERY_DISPLAYS: ReviewGardenSceneryDisplaySpec[] = [
  {
    id: 'review-scenery-twisted-tree',
    accent: '#b8f3c6',
    position: [-15.2, 0, 12.2],
    rotation: 0.12,
    title: 'Twisted Tree Candidate',
    subtitle: 'Twisted Tree / Quaternius',
    notes: [
      'Strong Mosslight Hollow and boundary-forest candidate. The silhouette is distinct enough to break up repeated canopies.',
      'Static prop only. It uses the same normalization and review path as characters, but there are no animation clips to map.',
      'At 2.9 MB it is too heavy for casual repetition. Treat this as a landmark or hero-tree candidate unless it is optimized further.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.7,
    plinthScale: [1.58, 1, 1.58],
    reviewModel: {
      url: '/models/review-tree-twisted.glb',
      targetHeight: 4.2,
      yaw: 0.12,
    },
  },
  {
    id: 'review-scenery-pine',
    accent: '#b9d7ff',
    position: [-9.2, 0, 15.6],
    rotation: -0.1,
    title: 'Pine Candidate',
    subtitle: 'Pine / Quaternius',
    notes: [
      'Best current fit for Cloudmill Ridge and the outer forest barrier line.',
      'Static prop only, but visually coherent with the same Quaternius nature pack as the other scenery candidates.',
      'Also heavier than the small props, so this is better as a repeated regional hero tree than as dense always-loaded filler.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.45,
    plinthScale: [1.42, 1, 1.42],
    reviewModel: {
      url: '/models/review-tree-pine.glb',
      targetHeight: 3.8,
      yaw: -0.08,
    },
  },
  {
    id: 'review-scenery-rock-medium',
    accent: '#f3d58d',
    position: [-2.8, 0, 17.4],
    rotation: 0.18,
    title: 'Rock Candidate',
    subtitle: 'Rock Medium / Quaternius',
    notes: [
      'Most likely shared rock-kit candidate. It is readable at distance without becoming noisy.',
      'Static prop with a single material, so it is a good first target for color remapping if we promote imported environment assets into the valley.',
      'At about 1 MB it is manageable for region-local use but still too heavy for careless blanket scattering.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.05,
    plinthScale: [1.22, 1, 1.22],
    reviewModel: {
      url: '/models/review-rock-medium.glb',
      targetHeight: 1.7,
      yaw: 0.18,
    },
  },
  {
    id: 'review-scenery-path-square',
    accent: '#ffe29a',
    position: [3.4, 0, 17.2],
    rotation: -0.12,
    title: 'Path Stone Candidate',
    subtitle: 'Rock Path Square Wide / Quaternius',
    notes: [
      'Strong path-builder candidate for the route language between Heart Grove and the outer regions.',
      'Static prop with no animation or theming complexity, so it is one of the lowest-risk environment imports to promote.',
      'Because it is just under 1 MB, it is better used as a repeated building block than as a huge unique landmark.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.96,
    plinthScale: [1.1, 1, 1.1],
    reviewModel: {
      url: '/models/review-path-square-wide.glb',
      targetHeight: 0.72,
      yaw: -0.12,
    },
  },
  {
    id: 'review-scenery-plant-big',
    accent: '#8ff0b2',
    position: [9.4, 0, 15.4],
    rotation: 0.16,
    title: 'Plant Big Candidate',
    subtitle: 'Plant Big / Quaternius',
    notes: [
      'Good candidate for lush region edges, especially Sunken Garden and Mosslight Hollow.',
      'Static foliage import. It currently relies on the source material colors, so promotion into the main world would benefit from palette remapping or a shader-wind pass.',
      'Medium-size foliage like this is a good compromise between hero props and purely procedural filler.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.92,
    plinthScale: [1.16, 1, 1.16],
    reviewModel: {
      url: '/models/review-plant-big.glb',
      targetHeight: 1.35,
      yaw: 0.16,
    },
  },
  {
    id: 'review-scenery-plant',
    accent: '#ffbdd2',
    position: [15.2, 0, 12.0],
    rotation: -0.18,
    title: 'Plant Candidate',
    subtitle: 'Plant / Quaternius',
    notes: [
      'Smallest and safest imported foliage candidate in the current environment batch.',
      'Likely best used as a comparison point against the procedural plant kit rather than as a direct replacement for every flower cluster.',
      'The shape language is good enough that a small imported foliage subset could coexist with procedural filler if the load budget stays controlled.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.84,
    plinthScale: [1.06, 1, 1.06],
    reviewModel: {
      url: '/models/review-plant.glb',
      targetHeight: 1.12,
      yaw: -0.18,
    },
  },
];
