import {
  Mesh,
  MeshStandardMaterial,
  type Group,
  type Material,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import {
  getModelSpec,
  getRegionModelIds,
  getSharedModelIds,
  type ModelId,
} from './AssetCatalog';
import { applyModelSpec, type PaletteBindings } from './PrefabFactory';

export class ModelLibrary {
  private readonly loader = new GLTFLoader();
  private readonly cache = new Map<ModelId, Promise<Group>>();
  private readonly primedRegions = new Set<string>();
  private readonly deferredTargets = new Map<
    ModelId,
    Array<{
      target: Group;
      onReady?: (instance: Group) => void;
      bindings?: PaletteBindings;
    }>
  >();

  constructor() {
    this.loader.setMeshoptDecoder(MeshoptDecoder);
  }

  preloadShared(): void {
    for (const modelId of getSharedModelIds()) {
      void this.load(modelId).catch((error) => {
        console.error(`Failed to preload model "${modelId}"`, error);
      });
    }
  }

  primeRegion(regionId: string): void {
    if (this.primedRegions.has(regionId)) {
      return;
    }

    this.primedRegions.add(regionId);
    for (const modelId of getRegionModelIds(regionId)) {
      void this.load(modelId)
        .then(() => {
          this.flushDeferredTargets(modelId);
        })
        .catch((error) => {
          console.error(`Failed to prime region model "${modelId}"`, error);
        });
    }
  }

  async load(modelId: ModelId): Promise<Group> {
    const cached = this.cache.get(modelId);
    if (cached) {
      return cloneSceneGraph(await cached);
    }

    const request = new Promise<Group>((resolve, reject) => {
      this.loader.load(
        getModelSpec(modelId).path,
        (gltf) => {
          resolve(gltf.scene);
        },
        undefined,
        (error) => {
          reject(error);
        },
      );
    }).catch((error) => {
      this.cache.delete(modelId);
      throw error;
    });

    this.cache.set(modelId, request);
    return cloneSceneGraph(await request);
  }

  swapIn(
    modelId: ModelId,
    target: Group,
    onReadyOrBindings?: ((instance: Group) => void) | PaletteBindings,
    bindingsMaybe?: PaletteBindings,
  ): void {
    const [onReady, bindings] =
      typeof onReadyOrBindings === 'function' || onReadyOrBindings === undefined
        ? [onReadyOrBindings, bindingsMaybe]
        : [undefined, onReadyOrBindings];
    const spec = getModelSpec(modelId);
    if (spec.preload === 'region' && spec.regionId && !this.primedRegions.has(spec.regionId)) {
      const bucket = this.deferredTargets.get(modelId) ?? [];
      bucket.push({ target, onReady, bindings });
      this.deferredTargets.set(modelId, bucket);
      return;
    }

    void this.load(modelId)
      .then((instance) => {
        target.clear();
        applyModelSpec(instance, spec, bindings);
        target.add(instance);
        onReady?.(instance);
      })
      .catch((error) => {
        console.error(`Failed to load model "${modelId}"`, error);
      });
  }

  private flushDeferredTargets(modelId: ModelId): void {
    const bucket = this.deferredTargets.get(modelId);
    if (!bucket || bucket.length === 0) {
      return;
    }

    this.deferredTargets.delete(modelId);
    for (const pending of bucket) {
      this.swapIn(modelId, pending.target, pending.onReady);
    }
  }
}

function cloneSceneGraph(source: Group): Group {
  const instance = clone(source) as Group;
  instance.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }

    if (Array.isArray(child.material)) {
      child.material = child.material.map((material) => material.clone());
      return;
    }

    child.material = child.material.clone();
  });
  return instance;
}

export function collectEmissiveMaterials(root: Object3D): MeshStandardMaterial[] {
  const materials = new Set<MeshStandardMaterial>();

  root.traverse((child) => {
    const childMaterials = (child as { material?: Material | Material[] }).material;
    if (!childMaterials) {
      return;
    }

    const bucket = Array.isArray(childMaterials) ? childMaterials : [childMaterials];
    bucket.forEach((material) => {
      if (
        material instanceof MeshStandardMaterial &&
        material.emissiveIntensity > 0
      ) {
        materials.add(material);
      }
    });
  });

  return [...materials];
}
