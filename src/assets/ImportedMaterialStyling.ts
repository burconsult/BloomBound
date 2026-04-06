import { DoubleSide, Group, Mesh, MeshStandardMaterial, SkinnedMesh } from 'three';
import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
} from './ImportedCharacterThemes';

interface ImportedMaterialStylingOptions {
  meshRoles?: Record<string, ImportedMaterialRole>;
  stripTextures?: boolean;
  allowGlow?: boolean;
}

export function styleImportedMaterials(
  root: Group,
  materialRoles: Record<string, ImportedMaterialRole>,
  theme?: ImportedCharacterTheme,
  options: ImportedMaterialStylingOptions = {},
): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh || child instanceof SkinnedMesh)) {
      return;
    }

    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];
    const styled = materials.map((material) => {
      const role =
        options.meshRoles?.[child.name] ??
        materialRoles[material.name] ??
        'neutral';
      const next = material.clone();
      if (!(next instanceof MeshStandardMaterial)) {
        return next;
      }

      if (theme) {
        next.color.set(theme.palette[role]);
        next.roughness =
          role === 'metal' || role === 'accent'
            ? 0.34
            : role === 'skin'
              ? 0.62
              : 0.74;
        next.metalness =
          role === 'metal' ? 0.22 : role === 'accent' ? 0.08 : 0.02;
        next.flatShading = true;
        if (options.allowGlow === false) {
          next.emissive.set(theme.palette[role]);
          next.emissiveIntensity = 0;
        } else if (role === 'accent' || role === 'trim') {
          next.emissive.set(theme.palette.accent);
          next.emissiveIntensity = role === 'accent' ? 0.16 : 0.08;
        } else {
          next.emissive.set(theme.palette[role]);
          next.emissiveIntensity = 0;
        }
      } else {
        next.roughness = Math.max(next.roughness, 0.74);
        next.metalness = Math.min(next.metalness, 0.06);
      }

      const materialName = next.name.toLowerCase();
      const isCutoutFoliage =
        (next.transparent && !!next.map) ||
        /leaf|leaves|flower|flowers|grass|bush|plant|pine/.test(materialName);

      if (options.stripTextures) {
        next.map = null;
        next.alphaMap = null;
        next.aoMap = null;
        next.emissiveMap = null;
        next.normalMap = null;
        next.metalnessMap = null;
        next.roughnessMap = null;
      }

      if (isCutoutFoliage) {
        next.alphaTest = Math.max(next.alphaTest, 0.48);
        next.transparent = false;
        next.side = DoubleSide;
        next.roughness = Math.max(next.roughness, 0.82);
        next.emissiveIntensity = 0;
      }

      if (options.stripTextures) {
        next.transparent = false;
        next.alphaTest = 0;
        next.side = DoubleSide;
      }

      next.needsUpdate = true;
      return next;
    });

    child.material = Array.isArray(child.material) ? styled : styled[0];
  });
}
