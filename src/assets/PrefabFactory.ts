import {
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three';

const SCALE = new Vector3();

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

export function applyImportedShadowPolicy(root: Object3D): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }

    const materials = Array.isArray(child.material) ? child.material : [child.material];
    const isMostlyTransparent = materials.some(
      (material) =>
        material instanceof MeshStandardMaterial &&
        material.transparent &&
        material.opacity < 0.82,
    );
    const hasAlphaCutout = materials.some(
      (material) =>
        material instanceof MeshStandardMaterial &&
        (material.alphaTest > 0 || !!material.alphaMap),
    );

    child.receiveShadow = !isMostlyTransparent || hasAlphaCutout;

    child.geometry.computeBoundingSphere();
    const radius = child.geometry.boundingSphere?.radius ?? 0;
    child.getWorldScale(SCALE);
    const scale = Math.max(SCALE.x, SCALE.y, SCALE.z);
    const forceShadow = child.userData.forceShadow === true;
    child.castShadow = forceShadow || (!isMostlyTransparent && radius * scale >= 0.22);
  });
}

export function collectEmissiveMaterials(root: Object3D): MeshStandardMaterial[] {
  const materials = new Set<MeshStandardMaterial>();

  root.traverse((child) => {
    const mesh = child as Mesh;
    const childMaterials = mesh.material as Material | Material[] | undefined;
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
