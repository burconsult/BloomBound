import type {
  ColliderProfile,
  ImportedAssetFamily,
  ImportedAssetRenderSpec,
} from '../../assets/ImportedAssetCatalog';

export type DecoratorLayer = 'boot' | 'global' | 'region' | 'ambient';
export type DecoratorDensity = 'sparse' | 'balanced' | 'lush';
export type RegionRepairVisualState = 'blighted' | 'healing' | 'restored';

export interface RepairStateVisualSpec {
  blighted?: {
    effect?: 'smoke' | 'bubbles' | 'sparkles' | 'bonfire';
    effectThreshold?: number;
  };
  healing?: {
    effect?: 'smoke' | 'bubbles' | 'sparkles' | 'bonfire';
    effectThreshold?: number;
  };
  restored?: {
    effect?: 'smoke' | 'bubbles' | 'sparkles' | 'bonfire';
    effectThreshold?: number;
  };
}

export interface DecoratorPlacement {
  assetId: string;
  position: [number, number, number];
  rotation?: number;
  collider?: ColliderProfile;
  zone?: string;
  modelOverride?: Partial<ImportedAssetRenderSpec>;
  repairVisual?: RepairStateVisualSpec;
}

export interface RouteDecoratorSpec {
  assetId: string;
  points: Array<[number, number]>;
  themeKey: string;
}

export interface BiomeKit {
  id: string;
  regionId: string;
  families: ImportedAssetFamily[];
  approvedAssetIds: string[];
  targetDensity: DecoratorDensity;
  placementZones: string[];
}

export interface RegionDecoratorSpec {
  regionId: string;
  layer: DecoratorLayer;
  biomeKit: BiomeKit;
  placements: DecoratorPlacement[];
  routePlacements?: RouteDecoratorSpec[];
  ambienceAssetIds?: string[];
}
