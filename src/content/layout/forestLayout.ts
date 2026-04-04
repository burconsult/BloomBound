export type ForestTreeVariant =
  | 'puff'
  | 'blossom'
  | 'fir'
  | 'willow'
  | 'lantern'
  | 'spire';

export interface ForestZoneDefinition {
  id: string;
  center: [number, number, number];
  innerRadius: number;
  outerRadius: number;
  count: number;
  variants: ForestTreeVariant[];
  trunkColor: string;
  canopyColor: string;
  accentColor: string;
  blossomColor?: string;
  colliderEvery?: number;
  scale: [number, number];
}

export const FOREST_ZONES: readonly ForestZoneDefinition[] = [
  {
    id: 'heart-west-grove',
    center: [-14, 0, 2],
    innerRadius: 3.5,
    outerRadius: 8.2,
    count: 9,
    variants: ['blossom', 'puff', 'lantern'],
    trunkColor: '#755b4c',
    canopyColor: '#6f9b69',
    accentColor: '#ffb5c6',
    blossomColor: '#ffdbe9',
    colliderEvery: 3,
    scale: [0.9, 1.4],
  },
  {
    id: 'heart-east-grove',
    center: [14, 0, 3],
    innerRadius: 3.8,
    outerRadius: 8.4,
    count: 9,
    variants: ['puff', 'blossom', 'spire'],
    trunkColor: '#7b614e',
    canopyColor: '#7da36e',
    accentColor: '#a1f1c4',
    blossomColor: '#fff2d9',
    colliderEvery: 3,
    scale: [0.92, 1.36],
  },
  {
    id: 'heart-north-rim',
    center: [0, 0, -17],
    innerRadius: 4.8,
    outerRadius: 10.6,
    count: 10,
    variants: ['spire', 'puff', 'lantern'],
    trunkColor: '#6e594a',
    canopyColor: '#618a60',
    accentColor: '#ffe38d',
    blossomColor: '#fdf0c6',
    colliderEvery: 4,
    scale: [0.96, 1.48],
  },
  {
    id: 'sunken-garden-ring',
    center: [28, 0, -16],
    innerRadius: 7.8,
    outerRadius: 13.8,
    count: 12,
    variants: ['willow', 'lantern', 'puff'],
    trunkColor: '#6b5b4e',
    canopyColor: '#79a48c',
    accentColor: '#8de3d0',
    blossomColor: '#d9fff4',
    colliderEvery: 4,
    scale: [0.98, 1.56],
  },
  {
    id: 'cinder-meadow-ring',
    center: [-29, 0, -16],
    innerRadius: 8.4,
    outerRadius: 14.6,
    count: 12,
    variants: ['fir', 'lantern', 'puff'],
    trunkColor: '#6a4d44',
    canopyColor: '#79854d',
    accentColor: '#f3aa63',
    blossomColor: '#ffd7ab',
    colliderEvery: 4,
    scale: [0.96, 1.5],
  },
  {
    id: 'mosslight-hollow-ring',
    center: [-24, 0, 26],
    innerRadius: 7.6,
    outerRadius: 14.2,
    count: 13,
    variants: ['lantern', 'willow', 'puff'],
    trunkColor: '#5b504a',
    canopyColor: '#62896a',
    accentColor: '#8ff0b2',
    blossomColor: '#d5ffe2',
    colliderEvery: 4,
    scale: [0.94, 1.52],
  },
  {
    id: 'cloudmill-ridge-ring',
    center: [28, 0, 25],
    innerRadius: 8.2,
    outerRadius: 14.8,
    count: 12,
    variants: ['fir', 'spire', 'puff'],
    trunkColor: '#6b5a53',
    canopyColor: '#7f93a8',
    accentColor: '#b0d6ff',
    blossomColor: '#eef7ff',
    colliderEvery: 4,
    scale: [0.98, 1.58],
  },
  {
    id: 'valley-northwest',
    center: [-42, 0, -41],
    innerRadius: 3.2,
    outerRadius: 9.4,
    count: 8,
    variants: ['fir', 'spire', 'puff'],
    trunkColor: '#705b4d',
    canopyColor: '#6f855f',
    accentColor: '#ffd28f',
    blossomColor: '#fff0d3',
    colliderEvery: 5,
    scale: [1, 1.62],
  },
  {
    id: 'valley-northeast',
    center: [42, 0, -42],
    innerRadius: 3.4,
    outerRadius: 9.8,
    count: 8,
    variants: ['spire', 'willow', 'puff'],
    trunkColor: '#6f5f53',
    canopyColor: '#70908c',
    accentColor: '#9de7dd',
    blossomColor: '#e3fff8',
    colliderEvery: 5,
    scale: [1, 1.62],
  },
  {
    id: 'valley-southwest',
    center: [-43, 0, 42],
    innerRadius: 3.4,
    outerRadius: 9.8,
    count: 8,
    variants: ['lantern', 'fir', 'puff'],
    trunkColor: '#6b564b',
    canopyColor: '#6b8655',
    accentColor: '#ffc57b',
    blossomColor: '#ffe5bf',
    colliderEvery: 5,
    scale: [1, 1.6],
  },
  {
    id: 'valley-southeast',
    center: [43, 0, 42],
    innerRadius: 3.4,
    outerRadius: 9.8,
    count: 8,
    variants: ['spire', 'fir', 'puff'],
    trunkColor: '#6d5b53',
    canopyColor: '#8a9cb0',
    accentColor: '#c2ddff',
    blossomColor: '#f2f7ff',
    colliderEvery: 5,
    scale: [1, 1.62],
  },
] as const;
