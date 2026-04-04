export interface GuideNpcHeroSpec {
  id: string;
  displayName: string;
  regionId: string;
  modelId: 'ferrinGuide' | 'emberGuide' | 'lumenGuide' | 'taviGuide';
  silhouette: 'waterkeeper' | 'songtender' | 'glowkeeper' | 'skyroute';
  posture: 'anchored' | 'winded' | 'mossy' | 'uplifted';
  scale: number;
  palette: {
    coat: string;
    accent: string;
    glow: string;
    hair: string;
    trim: string;
  };
  props: string[];
  notes: string[];
}

export const GUIDE_NPC_HERO_SPECS: readonly GuideNpcHeroSpec[] = [
  {
    id: 'ferrin',
    displayName: 'Ferrin',
    regionId: 'sunken_garden',
    modelId: 'ferrinGuide',
    silhouette: 'waterkeeper',
    posture: 'anchored',
    scale: 1.04,
    palette: {
      coat: '#d8d6b7',
      accent: '#ffd18f',
      glow: '#9ee8da',
      hair: '#6e5f4f',
      trim: '#f5e9c8',
    },
    props: ['reed-hat', 'channel-staff', 'basin-key', 'water-filigree'],
    notes: [
      'Broad lower silhouette with a grounded, tidal shape.',
      'Hero model should read as a listener to hidden water.',
      'Use soft apron layers and damp-glass accents.',
    ],
  },
  {
    id: 'ember',
    displayName: 'Ember',
    regionId: 'cinder_meadow',
    modelId: 'emberGuide',
    silhouette: 'songtender',
    posture: 'winded',
    scale: 1,
    palette: {
      coat: '#f2d2af',
      accent: '#ffb56c',
      glow: '#ffd08a',
      hair: '#7a4f43',
      trim: '#fff0cf',
    },
    props: ['ribbon-sash', 'fox-bell', 'wind-chime-tags', 'warm-cloak'],
    notes: [
      'Sharper, breezier silhouette with loose ribbons.',
      'Hero model should feel like a caretaker of heat and movement.',
      'Use ember-lit trims and asymmetrical cloth layers.',
    ],
  },
  {
    id: 'lumen',
    displayName: 'Lumen',
    regionId: 'mosslight_hollow',
    modelId: 'lumenGuide',
    silhouette: 'glowkeeper',
    posture: 'mossy',
    scale: 1.02,
    palette: {
      coat: '#d4ebdd',
      accent: '#8ff0b2',
      glow: '#c5fff2',
      hair: '#4d5b4c',
      trim: '#eef9f1',
    },
    props: ['spore-lantern', 'mooncap-vial', 'spirit-mantle', 'luminous-hood'],
    notes: [
      'Rounder, sanctuary-like silhouette with layered canopy pieces.',
      'Hero model should feel quiet, protective, and bioluminescent.',
      'Favor soft shoulders and translucent fungus-inspired shapes.',
    ],
  },
  {
    id: 'tavi',
    displayName: 'Tavi',
    regionId: 'cloudmill_ridge',
    modelId: 'taviGuide',
    silhouette: 'skyroute',
    posture: 'uplifted',
    scale: 0.98,
    palette: {
      coat: '#d7deee',
      accent: '#b0d6ff',
      glow: '#f0fbff',
      hair: '#5b6274',
      trim: '#eef4ff',
    },
    props: ['kite-harness', 'pennant-scarf', 'rope-glider', 'ridge-cap'],
    notes: [
      'Lean, upward-facing silhouette with motion-ready panels.',
      'Hero model should feel buoyant and built for wind.',
      'Use sail shapes, narrow legs, and lifted accessory lines.',
    ],
  },
] as const;

export function getGuideNpcHeroSpec(id: string): GuideNpcHeroSpec | undefined {
  return GUIDE_NPC_HERO_SPECS.find((spec) => spec.id === id);
}
