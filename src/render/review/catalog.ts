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
  ambientClipMatchers?: string[];
  interactionClipMatchers?: string[];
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
  reviewLine: string;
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
    reviewLine: 'The water remembers the shape of every root. I would tend the whole grove this gently.',
    reviewModel: {
      url: '/models/review-farmer.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.ferrin,
      ambientClipMatchers: ['interact', 'walk'],
      interactionClipMatchers: ['interact', 'wave'],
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
    reviewLine: 'I would give Cinder Meadow a brave stride and a little spark of warmth back.',
    reviewModel: {
      url: '/models/review-adventurer-f.glb',
      targetHeight: 1.82,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.ember,
      ambientClipMatchers: ['interact', 'walk'],
      interactionClipMatchers: ['interact', 'run'],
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
    reviewLine: 'A quieter silhouette helps the glow speak first. This one keeps the mystery without becoming muddy.',
    reviewModel: {
      url: '/models/review-hooded-adventurer.glb',
      targetHeight: 1.88,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.lumen,
      meshTweaks: HOODED_ADVENTURER_TWEAKS,
      ambientClipMatchers: ['idle_neutral', 'interact'],
      interactionClipMatchers: ['interact'],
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
    reviewLine: 'Good boots, clear posture, quick hands. This one could believably keep the ridge routes open.',
    reviewModel: {
      url: '/models/review-worker.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.tavi,
      ambientClipMatchers: ['wave', 'walk'],
      interactionClipMatchers: ['wave', 'interact'],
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
    reviewLine: 'The host should feel welcoming before they speak. This candidate has the right softness for the festival.',
    reviewModel: {
      url: '/models/review-animated-woman.glb',
      targetHeight: 1.8,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.juniper,
      ambientClipMatchers: ['interact', 'walk'],
      interactionClipMatchers: ['interact'],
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
    reviewLine: 'If the player changes, the grove stewards should still feel like kin. This one keeps that family resemblance.',
    reviewModel: {
      url: '/models/review-adventurer.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_ANIMATED_HUMAN_ROLES,
      theme: ROLE_THEMES.rowan,
      ambientClipMatchers: ['walk', 'interact'],
      interactionClipMatchers: ['interact', 'walk'],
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
    reviewLine: 'A gentler civilian shape helps Mira feel like a real person in the grove, not another adventurer shell.',
    reviewModel: {
      url: '/models/review-woman-dress.glb',
      targetHeight: 1.8,
      materialRoles: QUATERNIUS_CASUAL_HUMAN_ROLES,
      theme: ROLE_THEMES.mira,
      ambientClipMatchers: ['female_standing', 'female_walk', 'female_clapping'],
      interactionClipMatchers: ['female_clapping', 'female_walk'],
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
    reviewLine: 'Sable works best when he looks observant rather than flashy. This one keeps the restraint intact.',
    reviewModel: {
      url: '/models/review-man-long-sleeves.glb',
      targetHeight: 1.84,
      materialRoles: QUATERNIUS_CASUAL_HUMAN_ROLES,
      theme: ROLE_THEMES.sable,
      ambientClipMatchers: ['man_standing', 'man_walk', 'man_clapping'],
      interactionClipMatchers: ['man_clapping', 'man_walk'],
    },
  },
];

export const REVIEW_GARDEN_SCENERY_DISPLAYS: ReviewGardenSceneryDisplaySpec[] = [
  {
    id: 'review-scenery-house',
    accent: '#ffe29a',
    position: [-15.2, 0, 12.2],
    rotation: 0.12,
    title: 'House Candidate',
    subtitle: 'House / Quaternius',
    notes: [
      'Very cheap little shelter candidate with a clear low-poly silhouette and no texture noise.',
      'Good benchmark for whether small imported structures can coexist with the procedural valley kit without looking too literal.',
      'At roughly 106 KB, this is the kind of scenery import that still respects the jam download budget.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.18,
    plinthScale: [1.44, 1, 1.44],
    reviewModel: {
      url: '/models/review-house.glb',
      targetHeight: 2.18,
      yaw: 0.12,
    },
  },
  {
    id: 'review-scenery-pine-trees',
    accent: '#b8f3c6',
    position: [-9.2, 0, 15.6],
    rotation: -0.1,
    title: 'Pine Trees Candidate',
    subtitle: 'Pine Trees / Quaternius',
    notes: [
      'Best lightweight tree candidate from the user batch. It keeps the Quaternius silhouette without the earlier multi-megabyte cost.',
      'A good fit for boundary forest belts and Cloudmill Ridge support dressing if we ever promote imported foliage.',
      'At roughly 97 KB, it is dramatically safer than the earlier heavy tree pilots.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.24,
    plinthScale: [1.34, 1, 1.34],
    reviewModel: {
      url: '/models/review-pine-trees-small.glb',
      targetHeight: 3.05,
      yaw: -0.08,
    },
  },
  {
    id: 'review-scenery-bush',
    accent: '#8ff0b2',
    position: [-2.8, 0, 17.4],
    rotation: 0.18,
    title: 'Bush Candidate',
    subtitle: 'Bush / Quaternius',
    notes: [
      'Strong little foliage mass with much better size-to-payoff than the older plant imports.',
      'This one uses cutout foliage, so it is also a good test of the revised alpha handling in the review loader.',
      'At roughly 161 KB, it is cheap enough to stay in consideration for small repeated accents.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.92,
    plinthScale: [1.12, 1, 1.12],
    reviewModel: {
      url: '/models/review-bush.glb',
      targetHeight: 1.16,
      yaw: 0.18,
    },
  },
  {
    id: 'review-scenery-flowers',
    accent: '#ffbdd2',
    position: [3.4, 0, 17.2],
    rotation: -0.12,
    title: 'Flowers Candidate',
    subtitle: 'Flowers / Quaternius',
    notes: [
      'One of the best direct Bloombound fits from the user batch. The color and shape language already land close to the current valley tone.',
      'Also uses cutout foliage, so this is a good real check that the white-edge artefact path is fixed.',
      'At roughly 364 KB, it is still moderate enough for review while offering more personality than plain grass.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.86,
    plinthScale: [1.1, 1, 1.1],
    reviewModel: {
      url: '/models/review-flowers.glb',
      targetHeight: 1.08,
      yaw: -0.12,
    },
  },
  {
    id: 'review-scenery-rock-large',
    accent: '#f3d58d',
    position: [9.4, 0, 15.4],
    rotation: 0.16,
    title: 'Rock Large Candidate',
    subtitle: 'Rock Large / Quaternius',
    notes: [
      'Extremely cheap large-rock benchmark. Good for checking whether imported stone can beat the procedural kit without paying a meaningful size penalty.',
      'The silhouette is strong enough for route edges, boundary dressing, or region-local landmark support.',
      'At roughly 18 KB, this is the most cost-effective scenery import in the batch.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.94,
    plinthScale: [1.14, 1, 1.14],
    reviewModel: {
      url: '/models/review-rock-large-small.glb',
      targetHeight: 1.34,
      yaw: 0.16,
    },
  },
  {
    id: 'review-scenery-rock',
    accent: '#b9d7ff',
    position: [15.2, 0, 12.0],
    rotation: -0.18,
    title: 'Rock Candidate',
    subtitle: 'Rock / Quaternius',
    notes: [
      'Cheap companion rock to the larger stone candidate. Useful for testing a coherent imported rock family instead of a one-off hero prop.',
      'A good comparison against the procedural path and barrier stones because it is small, clean, and almost free in size terms.',
      'At roughly 28 KB, it stays well inside the jam-friendly import budget.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.86,
    plinthScale: [1.06, 1, 1.06],
    reviewModel: {
      url: '/models/review-rock-small.glb',
      targetHeight: 0.96,
      yaw: -0.18,
    },
  },
  {
    id: 'review-scenery-windmill-google',
    accent: '#ffe29a',
    position: [19.2, 0, 7.6],
    rotation: -0.24,
    title: 'Windmill Candidate',
    subtitle: 'Windmill / Poly by Google',
    notes: [
      'Very strong silhouette for Cloudmill Ridge and only about 275 KB, so it is much more realistic than the earlier huge tree imports.',
      'This source is Creative Commons Attribution rather than CC0, so it is viable only if we keep credits rigorous.',
      'Good benchmark for repairable landmark imports because the overall shape reads clearly at gameplay distance.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.22,
    plinthScale: [1.36, 1, 1.36],
    reviewModel: {
      url: '/models/review-windmill-poly-google.glb',
      targetHeight: 3.2,
      yaw: -0.24,
    },
  },
];
