import { MeshStandardMaterial, type Group, type Material, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const MODEL_MANIFEST = {
  bloomLantern: '/models/bloom-lantern.glb',
} as const;

export type ModelId = keyof typeof MODEL_MANIFEST;

export class ModelLibrary {
  private readonly loader = new GLTFLoader();
  private readonly cache = new Map<ModelId, Promise<Group>>();

  constructor() {
    this.loader.setMeshoptDecoder(MeshoptDecoder);
  }

  preloadAll(): void {
    for (const modelId of Object.keys(MODEL_MANIFEST) as ModelId[]) {
      void this.load(modelId).catch((error) => {
        console.error(`Failed to preload model "${modelId}"`, error);
      });
    }
  }

  async load(modelId: ModelId): Promise<Group> {
    const cached = this.cache.get(modelId);
    if (cached) {
      return clone(await cached) as Group;
    }

    const request = new Promise<Group>((resolve, reject) => {
      this.loader.load(
        MODEL_MANIFEST[modelId],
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
    return clone(await request) as Group;
  }

  swapIn(
    modelId: ModelId,
    target: Group,
    onReady?: (instance: Group) => void,
  ): void {
    void this.load(modelId)
      .then((instance) => {
        target.clear();
        target.add(instance);
        onReady?.(instance);
      })
      .catch((error) => {
        console.error(`Failed to load model "${modelId}"`, error);
      });
  }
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
