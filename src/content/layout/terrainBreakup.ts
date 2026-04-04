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
}

export const TERRAIN_BREAKUP_SPECS: readonly TerrainBreakupSpec[] = [
  {
    id: 'heart-grove-moss-bands',
    regionId: 'heart_grove',
    kind: 'moss',
    center: [0, 0, 0],
    spread: [15, 12],
    count: 9,
    scaleRange: [0.62, 1.12],
    baseColor: '#53724d',
    accentColor: '#8de3d0',
    glowColor: '#ffdb92',
  },
  {
    id: 'sunken-garden-wet-banks',
    regionId: 'sunken_garden',
    kind: 'wetbank',
    center: [28, 0, -16],
    spread: [13, 10],
    count: 8,
    scaleRange: [0.58, 1.08],
    baseColor: '#5f7163',
    accentColor: '#8de3d0',
    glowColor: '#9ee8da',
  },
  {
    id: 'cinder-meadow-ash-fractures',
    regionId: 'cinder_meadow',
    kind: 'ash',
    center: [-29, 0, -16],
    spread: [12, 10],
    count: 9,
    scaleRange: [0.5, 0.98],
    baseColor: '#56433e',
    accentColor: '#f3aa63',
    glowColor: '#ffd08a',
  },
  {
    id: 'mosslight-root-arches',
    regionId: 'mosslight_hollow',
    kind: 'root',
    center: [-24, 0, 26],
    spread: [11, 12],
    count: 8,
    scaleRange: [0.62, 1.08],
    baseColor: '#415349',
    accentColor: '#8ff0b2',
    glowColor: '#c5fff2',
  },
  {
    id: 'cloudmill-ridge-ridge-lines',
    regionId: 'cloudmill_ridge',
    kind: 'ridge',
    center: [28, 0, 25],
    spread: [13, 12],
    count: 8,
    scaleRange: [0.58, 1.06],
    baseColor: '#6a8091',
    accentColor: '#b0d6ff',
    glowColor: '#f0fbff',
  },
] as const;

export function getTerrainBreakupSpecs(regionId?: string): TerrainBreakupSpec[] {
  return regionId
    ? TERRAIN_BREAKUP_SPECS.filter((spec) => spec.regionId === regionId)
    : [...TERRAIN_BREAKUP_SPECS];
}
