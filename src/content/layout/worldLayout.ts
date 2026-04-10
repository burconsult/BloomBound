export interface TerrainMoundLayout {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
}

export interface BloomCharmDefinition {
  id: string;
  regionId: string;
  position: [number, number, number];
  accent: string;
  unlock?: 'always' | 'all_regions_thriving';
}

export const WORLD_HALF_EXTENT = 68;

export const REGION_LAYOUTS = {
  heart_grove: {
    center: [0, 0, 0],
    legacyCenter: [0, 0, 0],
    travelRoute: [] as [number, number][],
    futureGate: [0, 0, 9.4] as [number, number, number],
    reliefMounds: [
      { position: [-7, -0.38, -2.6], scale: [5.2, 1.3, 3.4], color: '#3f5f46' },
      { position: [7.6, -0.4, 2.1], scale: [4.6, 1.2, 3.2], color: '#41674b' },
      { position: [0, -0.42, -7.9], scale: [7.8, 1.2, 2.8], color: '#37563e' },
    ] satisfies TerrainMoundLayout[],
  },
  sunken_garden: {
    center: [28, 0, -16],
    legacyCenter: [23, 0, -14],
    travelRoute: [
      [5.4, -1.8],
      [10.2, -5.5],
      [15.4, -9.2],
      [21.2, -12.3],
      [26.2, -15.2],
    ] as [number, number][],
    reliefMounds: [
      { position: [25.6, -0.38, -20.2], scale: [4.2, 1.1, 2.8], color: '#526056' },
      { position: [31.4, -0.34, -11.5], scale: [3.6, 0.9, 2.3], color: '#61715f' },
    ] satisfies TerrainMoundLayout[],
  },
  cinder_meadow: {
    center: [-29, 0, -16],
    legacyCenter: [-22, 0, -12],
    travelRoute: [
      [-4.8, -1.6],
      [-10.1, -5.2],
      [-15.7, -8.8],
      [-21.3, -12.6],
      [-27.2, -15.5],
    ] as [number, number][],
    landmarks: {
      ashAnchor: [-31.2, 0, -17.8] as [number, number, number],
      chimeAnchor: [-26.8, 0, -19.6] as [number, number, number],
      foxCage: [-33.6, 0, -14.9] as [number, number, number],
      burrow: [-25.6, 0, -11.9] as [number, number, number],
      foxPath: [
        [-32.5, -15.2],
        [-30.3, -15.0],
        [-28.4, -14.1],
        [-26.8, -13.1],
        [-25.8, -12.0],
      ] as [number, number][],
    },
    reliefMounds: [
      { position: [-35.6, -0.44, -17.6], scale: [4.4, 1.1, 2.8], color: '#54423d' },
      { position: [-28.1, -0.42, -21.4], scale: [5.6, 1.2, 3.2], color: '#584540' },
      { position: [-24.6, -0.4, -12.8], scale: [3.8, 0.95, 2.4], color: '#675146' },
    ] satisfies TerrainMoundLayout[],
  },
  mosslight_hollow: {
    center: [-24, 0, 26],
    legacyCenter: [-18, 0, 18],
    travelRoute: [
      [-3.4, 4.2],
      [-7.8, 9.4],
      [-12.6, 14.5],
      [-17.6, 19.8],
      [-22.1, 24.2],
    ] as [number, number][],
    reliefMounds: [
      { position: [-26.4, -0.38, 21.8], scale: [4.6, 1.15, 3.4], color: '#3d5347' },
      { position: [-20.1, -0.44, 29.8], scale: [4.1, 1.05, 2.6], color: '#324c41' },
    ] satisfies TerrainMoundLayout[],
  },
  cloudmill_ridge: {
    center: [28, 0, 25],
    legacyCenter: [20, 0, 18],
    travelRoute: [
      [4.1, 4.6],
      [9.2, 9.1],
      [14.6, 13.1],
      [19.8, 17.5],
      [25.2, 22.4],
    ] as [number, number][],
    reliefMounds: [
      { position: [22.8, -0.36, 22.4], scale: [4.2, 1, 2.4], color: '#617b90' },
      { position: [31.1, -0.32, 28.7], scale: [4.9, 1.18, 2.7], color: '#71879d' },
    ] satisfies TerrainMoundLayout[],
  },
} as const;

export const BLOOM_CHARMS: readonly BloomCharmDefinition[] = [
  { id: 'charm-sunken-overlook', regionId: 'sunken_garden', position: [20.8, 0.88, -18.7], accent: '#8de3d0' },
  { id: 'charm-sunken-lotus', regionId: 'sunken_garden', position: [30.2, 0.96, -11.8], accent: '#8de3d0' },
  { id: 'charm-sunken-ruin', regionId: 'sunken_garden', position: [33.8, 1.02, -19.4], accent: '#8de3d0' },
  { id: 'charm-cinder-berm', regionId: 'cinder_meadow', position: [-35.1, 1.02, -19.8], accent: '#f3aa63' },
  { id: 'charm-cinder-burrow', regionId: 'cinder_meadow', position: [-24.4, 0.92, -10.8], accent: '#f3aa63' },
  { id: 'charm-cinder-trail', regionId: 'cinder_meadow', position: [-28.4, 0.84, -13.6], accent: '#f3aa63' },
  { id: 'charm-hollow-root', regionId: 'mosslight_hollow', position: [-27.8, 0.92, 23.8], accent: '#8ff0b2' },
  { id: 'charm-hollow-cap', regionId: 'mosslight_hollow', position: [-20.8, 1.06, 30.2], accent: '#8ff0b2' },
  { id: 'charm-hollow-ring', regionId: 'mosslight_hollow', position: [-24.1, 1.12, 26.9], accent: '#8ff0b2' },
  { id: 'charm-cloudmill-ridge', regionId: 'cloudmill_ridge', position: [23.4, 0.96, 23.2], accent: '#b0d6ff' },
  { id: 'charm-cloudmill-sky', regionId: 'cloudmill_ridge', position: [31.8, 1.02, 29.4], accent: '#b0d6ff' },
  { id: 'charm-cloudmill-rope', regionId: 'cloudmill_ridge', position: [28.7, 1.16, 20.4], accent: '#b0d6ff' },
  { id: 'charm-heart-finale', regionId: 'heart_grove', position: [0, 1.1, 8.2], accent: '#ffdb92', unlock: 'all_regions_thriving' },
] as const;

export const TOTAL_BLOOM_CHARMS = BLOOM_CHARMS.length;
