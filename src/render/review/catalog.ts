import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
  ImportedMeshTweak,
} from '../../assets/ImportedCharacterThemes';
import {
  REVIEW_FOX_ROLES,
  REVIEW_IGLOO_ROLES,
  REVIEW_STAG_ROLES,
  REVIEW_WHEELBARROW_ROLES,
  REVIEW_WINDMILL_ROLES,
  HOODED_ADVENTURER_TWEAKS,
  QUATERNIUS_ANIMATED_HUMAN_ROLES,
  QUATERNIUS_CASUAL_HUMAN_ROLES,
  ROLE_THEMES,
  createImportedTheme,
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
  meshRoles?: Record<string, ImportedMaterialRole>;
  stripTextures?: boolean;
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
  interactionMode?: 'repair' | 'observe';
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
    reviewLine:
      'The channels remember the river. They just need someone gentle enough to wake them.',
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
    reviewLine:
      'Ash looks heavy, but it only needs one hopeful motion to break.',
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
    reviewLine:
      'The hollow forgot how to glow all at once. Start with one lantern and the rest will follow.',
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
    reviewLine:
      'Once the ropes hold, the whole sky path will open.',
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
    reviewLine:
      "The Heart Grove is listening. It just hasn't heard enough joy lately.",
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
    reviewLine:
      "The valley isn't gone. It's only waiting for someone to start the first good chain reaction.",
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
    reviewLine:
      'I keep collecting festival ribbons just in case the lights ever return.',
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
    reviewLine:
      "The old portal arch hasn't bloomed in ages. It only answers to living places.",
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
    plinthScale: [1.56, 1, 1.56],
    interactionMode: 'repair',
    reviewModel: {
      url: '/models/review-house.glb',
      targetHeight: 2.86,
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
    id: 'review-scenery-wheelbarrow',
    accent: '#8ff0b2',
    position: [-2.8, 0, 17.4],
    rotation: 0.18,
    title: 'Wheelbarrow Candidate',
    subtitle: 'Wheelbarrow / Poly by Google',
    notes: [
      'Small, clean, and extremely review-friendly. This is the kind of opaque imported prop that fits the jam constraints better than glitchy foliage cutouts.',
      'Could work as path or homestead dressing if we want a handful of stronger hand-made props around NPC spaces.',
      'At roughly 89 KB, it is light enough to stay under control.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.86,
    plinthScale: [1.12, 1, 1.12],
    reviewModel: {
      url: '/models/review-wheelbarrow-google.glb',
      targetHeight: 1.24,
      yaw: 0.18,
      materialRoles: REVIEW_WHEELBARROW_ROLES,
      theme: createImportedTheme({
        skin: '#f2ead8',
        primary: '#7f654c',
        secondary: '#caa06e',
        accent: '#ffd88c',
        metal: '#b9b0a2',
        trim: '#efe6d4',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#857b72',
        eyes: '#2f3436',
      }),
      stripTextures: true,
    },
  },
  {
    id: 'review-scenery-igloo',
    accent: '#ffbdd2',
    position: [3.4, 0, 17.2],
    rotation: -0.12,
    title: 'Igloo Candidate',
    subtitle: 'Igloo / Poly by Google',
    notes: [
      'Another simple opaque structure candidate. It is not a direct Bloombound fit, but it is useful as a test of how well the Google Poly material language holds up against the Quaternius set.',
      'Because it is simple and low-noise, it is a better comparison asset than the cutout foliage entries.',
      'At roughly 250 KB, it is still small enough for review-only use.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.98,
    plinthScale: [1.18, 1, 1.18],
    reviewModel: {
      url: '/models/review-igloo-google.glb',
      targetHeight: 1.62,
      yaw: -0.12,
      materialRoles: REVIEW_IGLOO_ROLES,
      theme: createImportedTheme({
        skin: '#f2ead8',
        primary: '#d9edf4',
        secondary: '#b4d4e5',
        accent: '#9fd9ff',
        metal: '#c9d3d8',
        trim: '#f8fbff',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#8a9aa3',
        eyes: '#2f3436',
      }),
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
    plinthScale: [1.52, 1, 1.52],
    interactionMode: 'repair',
    reviewModel: {
      url: '/models/review-windmill-poly-google.glb',
      targetHeight: 4.26,
      yaw: -0.24,
      materialRoles: REVIEW_WINDMILL_ROLES,
      theme: createImportedTheme({
        skin: '#f2ead8',
        primary: '#d7c4a6',
        secondary: '#8f7052',
        accent: '#ffe29a',
        metal: '#beb6aa',
        trim: '#fff5e0',
        hair: '#5b534a',
        boots: '#5d4a3a',
        neutral: '#897e73',
        eyes: '#2f3436',
      }),
      stripTextures: true,
    },
  },
  {
    id: 'review-animal-fox',
    accent: '#ffb56c',
    position: [18.9, 0, 1.6],
    rotation: -0.24,
    title: 'Fox Candidate',
    subtitle: 'Fox / Quaternius',
    notes: [
      'Much stronger candidate than the static procedural fox if we decide imported animals are worth the cost.',
      'Includes useful idle, walk, and gallop clips, so it is a very practical animal review asset rather than just a pretty mesh.',
      'At just under 1 MB, it is viable for review and maybe for selective live use.',
    ],
    displayLift: 0.42,
    colliderRadius: 0.9,
    plinthScale: [1.08, 1, 1.08],
    interactionMode: 'observe',
    reviewModel: {
      url: '/models/review-fox-quaternius.glb',
      targetHeight: 0.82,
      yaw: -0.24,
      materialRoles: REVIEW_FOX_ROLES,
      theme: createImportedTheme({
        skin: '#f2ead8',
        primary: '#d68b53',
        secondary: '#f5d7b8',
        accent: '#ffbf7b',
        metal: '#c9c2b5',
        trim: '#fff2dd',
        hair: '#6c4634',
        boots: '#3f2f2b',
        neutral: '#80675f',
        eyes: '#23211f',
      }),
      ambientClipMatchers: ['idle_2', 'idle', 'eating'],
      interactionClipMatchers: ['walk', 'gallop'],
    },
  },
  {
    id: 'review-animal-stag',
    accent: '#d9c9a7',
    position: [15.2, 0, -1.9],
    rotation: -0.34,
    title: 'Stag Candidate',
    subtitle: 'Stag / Quaternius',
    notes: [
      'Strong silhouette and useful movement set for distant ambient wildlife or a more ceremonial creature encounter.',
      'This is heavier than the fox, but still reasonable enough to evaluate in the garden.',
      'If it reads well in motion, it could become a strong premium fauna candidate for future regions.',
    ],
    displayLift: 0.42,
    colliderRadius: 1.02,
    plinthScale: [1.16, 1, 1.16],
    interactionMode: 'observe',
    reviewModel: {
      url: '/models/review-stag-quaternius.glb',
      targetHeight: 1.42,
      yaw: -0.34,
      materialRoles: REVIEW_STAG_ROLES,
      meshRoles: {
        Stag_Horns: 'trim',
      },
      theme: createImportedTheme({
        skin: '#f2ead8',
        primary: '#8d745c',
        secondary: '#b89c7e',
        accent: '#d8c8a0',
        metal: '#c9c2b5',
        trim: '#efe5cf',
        hair: '#6b5649',
        boots: '#4f4039',
        neutral: '#8a7a6f',
        eyes: '#22201e',
      }),
      ambientClipMatchers: ['idle_headlow', 'idle_2', 'idle'],
      interactionClipMatchers: ['walk', 'gallop'],
    },
  },
];
