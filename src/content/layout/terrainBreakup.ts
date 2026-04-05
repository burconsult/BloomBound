export interface TerrainBreakupSpec {
  id: string;
  regionId: string;
  kind: 'moss' | 'petal' | 'ash' | 'reed' | 'stone' | 'wetbank' | 'ridge' | 'root';
  center: [number, number, number];
  spread: [number, number];
  count: number;
  scaleRange: [number, number];
  baseColor: string;
  accentColor: string;
  glowColor: string;
  baseVisibility: number;
  peakVisibility: number;
}

export const TERRAIN_BREAKUP_SPECS: readonly TerrainBreakupSpec[] = [
  {
    id: 'heart-grove-moss-bands',
    regionId: 'heart_grove',
    kind: 'moss',
    center: [0, 0, 0],
    spread: [15, 12],
    count: 10,
    scaleRange: [0.62, 1.12],
    baseColor: '#53724d',
    accentColor: '#8de3d0',
    glowColor: '#ffdb92',
    baseVisibility: 0.42,
    peakVisibility: 1,
  },
  {
    id: 'heart-grove-petal-verges',
    regionId: 'heart_grove',
    kind: 'petal',
    center: [0, 0, 0],
    spread: [11, 9],
    count: 8,
    scaleRange: [0.48, 0.96],
    baseColor: '#607c55',
    accentColor: '#ffbfcf',
    glowColor: '#fff0b8',
    baseVisibility: 0.2,
    peakVisibility: 0.82,
  },
  {
    id: 'sunken-garden-wet-banks',
    regionId: 'sunken_garden',
    kind: 'wetbank',
    center: [28, 0, -16],
    spread: [13, 10],
    count: 10,
    scaleRange: [0.58, 1.08],
    baseColor: '#5f7163',
    accentColor: '#8de3d0',
    glowColor: '#9ee8da',
    baseVisibility: 0.24,
    peakVisibility: 1,
  },
  {
    id: 'sunken-garden-reed-rim',
    regionId: 'sunken_garden',
    kind: 'reed',
    center: [29.6, 0, -17.4],
    spread: [10, 7],
    count: 8,
    scaleRange: [0.54, 0.96],
    baseColor: '#61765d',
    accentColor: '#9ee8da',
    glowColor: '#c7fff3',
    baseVisibility: 0.16,
    peakVisibility: 0.86,
  },
  {
    id: 'cinder-meadow-ash-fractures',
    regionId: 'cinder_meadow',
    kind: 'ash',
    center: [-29, 0, -16],
    spread: [12, 10],
    count: 10,
    scaleRange: [0.5, 0.98],
    baseColor: '#56433e',
    accentColor: '#f3aa63',
    glowColor: '#ffd08a',
    baseVisibility: 0.34,
    peakVisibility: 1,
  },
  {
    id: 'cinder-meadow-regrowth',
    regionId: 'cinder_meadow',
    kind: 'petal',
    center: [-27.8, 0, -15.2],
    spread: [8.6, 6.4],
    count: 7,
    scaleRange: [0.46, 0.88],
    baseColor: '#6c5443',
    accentColor: '#ffc57b',
    glowColor: '#ffe5a1',
    baseVisibility: 0.08,
    peakVisibility: 0.78,
  },
  {
    id: 'mosslight-root-arches',
    regionId: 'mosslight_hollow',
    kind: 'root',
    center: [-24, 0, 26],
    spread: [11, 12],
    count: 9,
    scaleRange: [0.62, 1.08],
    baseColor: '#415349',
    accentColor: '#8ff0b2',
    glowColor: '#c5fff2',
    baseVisibility: 0.32,
    peakVisibility: 1,
  },
  {
    id: 'mosslight-moss-rim',
    regionId: 'mosslight_hollow',
    kind: 'moss',
    center: [-23, 0, 25.8],
    spread: [8.8, 7.2],
    count: 8,
    scaleRange: [0.5, 0.92],
    baseColor: '#4a604f',
    accentColor: '#8ff0b2',
    glowColor: '#dcfff4',
    baseVisibility: 0.18,
    peakVisibility: 0.84,
  },
  {
    id: 'cloudmill-ridge-ridge-lines',
    regionId: 'cloudmill_ridge',
    kind: 'ridge',
    center: [28, 0, 25],
    spread: [13, 12],
    count: 9,
    scaleRange: [0.58, 1.06],
    baseColor: '#6a8091',
    accentColor: '#b0d6ff',
    glowColor: '#f0fbff',
    baseVisibility: 0.26,
    peakVisibility: 1,
  },
  {
    id: 'cloudmill-ridge-stone-rim',
    regionId: 'cloudmill_ridge',
    kind: 'stone',
    center: [28.6, 0, 24.4],
    spread: [9.2, 7.8],
    count: 7,
    scaleRange: [0.5, 0.92],
    baseColor: '#778da0',
    accentColor: '#c9e6ff',
    glowColor: '#f0fbff',
    baseVisibility: 0.14,
    peakVisibility: 0.72,
  },
] as const;

export function getTerrainBreakupSpecs(regionId?: string): TerrainBreakupSpec[] {
  return regionId
    ? TERRAIN_BREAKUP_SPECS.filter((spec) => spec.regionId === regionId)
    : [...TERRAIN_BREAKUP_SPECS];
}
