export type AmbientSceneryKind =
  | 'birds'
  | 'butterflies'
  | 'fireflies'
  | 'spirits'
  | 'sails'
  | 'arches';

export interface AmbientScenerySpec {
  id: string;
  kind: AmbientSceneryKind;
  center: [number, number, number];
  radius: [number, number];
  count: number;
  height: [number, number];
  speed: [number, number];
  size: [number, number];
  accent: string;
  glow: string;
  opacity: number;
}

export interface DistantSetDressingSpec {
  id: string;
  kind: 'arch' | 'sail' | 'spire' | 'treeLine';
  position: [number, number, number];
  scale: [number, number, number];
  accent: string;
  glow: string;
  opacity: number;
}

export const AMBIENT_SCENERY_SPECS: readonly AmbientScenerySpec[] = [
  {
    id: 'heart-grove-birds',
    kind: 'birds',
    center: [0, 10.8, 0],
    radius: [8, 18],
    count: 6,
    height: [9.2, 12.6],
    speed: [0.18, 0.34],
    size: [0.24, 0.34],
    accent: '#f0fbff',
    glow: '#b0d6ff',
    opacity: 0.88,
  },
  {
    id: 'sunken-garden-butterflies',
    kind: 'butterflies',
    center: [28, 2.2, -16],
    radius: [3.5, 7.2],
    count: 8,
    height: [1.2, 3.2],
    speed: [0.48, 0.68],
    size: [0.12, 0.18],
    accent: '#ffd8d0',
    glow: '#8de3d0',
    opacity: 0.76,
  },
  {
    id: 'cinder-meadow-fireflies',
    kind: 'fireflies',
    center: [-29, 1.2, -16],
    radius: [3.5, 8.2],
    count: 12,
    height: [0.6, 2.4],
    speed: [0.8, 1.28],
    size: [0.05, 0.08],
    accent: '#ffd08a',
    glow: '#ffd08a',
    opacity: 0.86,
  },
  {
    id: 'mosslight-spirits',
    kind: 'spirits',
    center: [-24, 4.2, 26],
    radius: [4.6, 9.4],
    count: 7,
    height: [2.4, 5.8],
    speed: [0.34, 0.54],
    size: [0.08, 0.16],
    accent: '#c5fff2',
    glow: '#8ff0b2',
    opacity: 0.58,
  },
] as const;

export const DISTANT_SET_DRESSING_SPECS: readonly DistantSetDressingSpec[] = [
  {
    id: 'north-bloom-arches',
    kind: 'arch',
    position: [0, 0, -48],
    scale: [18, 8.5, 4],
    accent: '#8de3d0',
    glow: '#b0d6ff',
    opacity: 0.26,
  },
  {
    id: 'east-ridge-sails',
    kind: 'sail',
    position: [42, 8, 10],
    scale: [6, 10, 2.8],
    accent: '#b0d6ff',
    glow: '#f0fbff',
    opacity: 0.32,
  },
  {
    id: 'south-arch-silhouette',
    kind: 'arch',
    position: [0, 0, 50],
    scale: [16, 7.5, 4.2],
    accent: '#f3aa63',
    glow: '#ffd08a',
    opacity: 0.22,
  },
  {
    id: 'west-tree-line',
    kind: 'treeLine',
    position: [-48, 0, 0],
    scale: [10, 7, 4],
    accent: '#8ff0b2',
    glow: '#c5fff2',
    opacity: 0.18,
  },
] as const;

export function getAmbientScenerySpecs(kind?: AmbientSceneryKind): AmbientScenerySpec[] {
  return kind
    ? AMBIENT_SCENERY_SPECS.filter((spec) => spec.kind === kind)
    : [...AMBIENT_SCENERY_SPECS];
}
