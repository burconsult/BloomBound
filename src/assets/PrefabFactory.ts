import {
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three';
import type { ModelSpec } from './AssetCatalog';

const SCALE = new Vector3();

export type PaletteBindings = Partial<Record<'accent' | 'primary' | 'secondary' | 'glow', string>>;

export function applyPaletteSlots(root: Object3D, bindings: PaletteBindings): void {
  root.traverse((child) => {
    const mesh = child as Mesh;
    const childMaterials = mesh.material as Material | Material[] | undefined;
    if (!childMaterials) {
      return;
    }

    const materials = Array.isArray(childMaterials) ? childMaterials : [childMaterials];
    for (const material of materials) {
      if (!(material instanceof MeshStandardMaterial)) {
        continue;
      }

      const slot = getPaletteSlot(material);
      const color = slot ? bindings[slot] : undefined;
      if (!color) {
        continue;
      }

      material.color.set(color);
      if (slot === 'accent' || slot === 'glow') {
        material.emissive.set(color);
      }
    }
  });
}

export function applyShadowPolicy(root: Object3D): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }

    child.receiveShadow = true;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    const isMostlyTransparent = materials.some(
      (material) =>
        material instanceof MeshStandardMaterial &&
        material.transparent &&
        material.opacity < 0.82,
    );

    child.geometry.computeBoundingSphere();
    const radius = child.geometry.boundingSphere?.radius ?? 0;
    child.getWorldScale(SCALE);
    const scale = Math.max(SCALE.x, SCALE.y, SCALE.z);
    const forceShadow = child.userData.forceShadow === true;
    child.castShadow = forceShadow || (!isMostlyTransparent && radius * scale >= 0.18);
  });
}

export function applyModelSpec(root: Group, spec: ModelSpec, bindings?: PaletteBindings): void {
  root.scale.setScalar(spec.defaultScale);
  if (bindings) {
    applyPaletteSlots(root, bindings);
  }

  root.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }
    child.castShadow = spec.castShadow;
    child.receiveShadow = spec.receiveShadow;
  });
}

function getPaletteSlot(material: MeshStandardMaterial): keyof PaletteBindings | null {
  const slot =
    (material.userData.paletteSlot as string | undefined) ??
    material.name.match(/^slot:(accent|primary|secondary|glow)$/)?.[1];

  if (
    slot === 'accent' ||
    slot === 'primary' ||
    slot === 'secondary' ||
    slot === 'glow'
  ) {
    return slot;
  }

  return null;
}
