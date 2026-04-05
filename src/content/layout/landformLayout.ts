export type LandformBiome =
  | 'grove'
  | 'garden'
  | 'cinder'
  | 'hollow'
  | 'ridge';

export interface LandformSpec {
  id: string;
  biome: LandformBiome;
  position: [number, number, number];
  primaryScale: [number, number, number];
  secondaryScale?: [number, number, number];
  secondaryOffset?: [number, number, number];
  earthColor: string;
  rockColor: string;
  shrubColor: string;
  accentColor: string;
  flowerColor: string;
  colliderRadius?: number;
}

export const LANDFORM_SPECS: readonly LandformSpec[] = [
  {
    id: 'north-crown-hill',
    biome: 'grove',
    position: [0, 0, -24],
    primaryScale: [9.8, 2.4, 6.8],
    secondaryScale: [6.6, 1.6, 4.8],
    secondaryOffset: [-1.8, 0, 2.4],
    earthColor: '#486347',
    rockColor: '#7b6d63',
    shrubColor: '#6f935d',
    accentColor: '#ffdb92',
    flowerColor: '#fff0d9',
    colliderRadius: 4.8,
  },
  {
    id: 'garden-approach-bank',
    biome: 'garden',
    position: [17.8, 0, -9.2],
    primaryScale: [6.6, 1.45, 4.1],
    secondaryScale: [4.4, 0.9, 2.8],
    secondaryOffset: [1.2, 0, -1.4],
    earthColor: '#5d7261',
    rockColor: '#7f7669',
    shrubColor: '#78a18a',
    accentColor: '#8de3d0',
    flowerColor: '#e8fff8',
    colliderRadius: 3.2,
  },
  {
    id: 'cinder-approach-berm',
    biome: 'cinder',
    position: [-18.6, 0, -8.9],
    primaryScale: [6.8, 1.5, 4.4],
    secondaryScale: [4.8, 0.88, 2.9],
    secondaryOffset: [-1.4, 0, -1.1],
    earthColor: '#5b4a42',
    rockColor: '#6f6059',
    shrubColor: '#867548',
    accentColor: '#f3aa63',
    flowerColor: '#ffe3bd',
    colliderRadius: 3.3,
  },
  {
    id: 'hollow-approach-rise',
    biome: 'hollow',
    position: [-15.4, 0, 15.8],
    primaryScale: [6.2, 1.35, 4.6],
    secondaryScale: [4.1, 0.84, 2.7],
    secondaryOffset: [1.2, 0, 1.1],
    earthColor: '#465a4d',
    rockColor: '#6c675d',
    shrubColor: '#5c8c69',
    accentColor: '#8ff0b2',
    flowerColor: '#e6fff0',
    colliderRadius: 3,
  },
  {
    id: 'ridge-approach-swell',
    biome: 'ridge',
    position: [18.4, 0, 13.8],
    primaryScale: [6.4, 1.42, 4.2],
    secondaryScale: [4.2, 0.86, 2.6],
    secondaryOffset: [-1.2, 0, 1.2],
    earthColor: '#657d8f',
    rockColor: '#8290a0',
    shrubColor: '#7e9cb4',
    accentColor: '#b0d6ff',
    flowerColor: '#f0f8ff',
    colliderRadius: 3.1,
  },
  {
    id: 'cloudmill-overlook-hill',
    biome: 'ridge',
    position: [33.4, 0, 30.6],
    primaryScale: [8.2, 2, 5.8],
    secondaryScale: [5.6, 1.24, 3.8],
    secondaryOffset: [-1.4, 0, -1.8],
    earthColor: '#6f879a',
    rockColor: '#8a98a8',
    shrubColor: '#86a5bf',
    accentColor: '#d7f1ff',
    flowerColor: '#f6fbff',
    colliderRadius: 4.2,
  },
] as const;
