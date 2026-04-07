import {
  Color,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
} from 'three';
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
      const next = createImportedShadingMaterial(material);
      if (!(next instanceof MeshLambertMaterial)) {
        return next as Material;
      }

      const materialName = next.name.toLowerCase();
      const meshName = child.name.toLowerCase();
      const isFoliageLike =
        /leaf|leaves|flower|flowers|grass|bush|plant|pine|petal|foliage|twig/.test(materialName) ||
        /leaf|leaves|flower|flowers|grass|bush|plant|pine|petal|foliage|twig/.test(meshName);
      const needsAlphaCutout =
        (next.transparent && !!next.map) ||
        (!!next.alphaMap && next.alphaTest > 0);

      if (theme) {
        const themedColor = getSanitizedImportedColor(theme.palette[role], role);
        next.color.copy(themedColor);
        next.flatShading = false;
        next.reflectivity = role === 'metal' ? 0.04 : 0;
        next.envMapIntensity = 0;
        if (options.allowGlow === false) {
          next.emissive.set('#000000');
          next.emissiveIntensity = 0;
        } else if (role === 'accent' || role === 'trim') {
          next.emissive.copy(getSanitizedImportedColor(theme.palette.accent, 'accent'));
          next.emissiveIntensity = role === 'accent' ? 0.16 : 0.08;
        } else {
          next.emissive.copy(themedColor);
          next.emissiveIntensity = 0;
        }

        // Imported GLBs often carry baked texture, emissive, and material state
        // that does not respond consistently to our dimmer presets. Normalize
        // themed imports so the palette and live lighting own the look.
        next.vertexColors = false;
        next.lightMap = null;
        next.emissiveMap = null;
        next.aoMap = null;
        next.normalMap = null;
        next.bumpMap = null;
        next.displacementMap = null;
        next.envMap = null;
        next.envMapIntensity = 0;

        if (!needsAlphaCutout) {
          next.map = null;
          next.alphaMap = null;
        }
      } else {
        next.flatShading = false;
        next.reflectivity = 0;
        next.envMapIntensity = 0;
      }

      if (options.allowGlow === false) {
        next.emissive.set('#000000');
        next.emissiveIntensity = 0;
        next.flatShading = false;
        next.reflectivity = 0;
        next.envMapIntensity = 0;
      }

      const isCutoutFoliage = needsAlphaCutout || isFoliageLike;

      if (options.stripTextures) {
        next.map = null;
        next.alphaMap = null;
        next.aoMap = null;
        next.emissiveMap = null;
        next.lightMap = null;
        next.normalMap = null;
        next.bumpMap = null;
        next.displacementMap = null;
        next.vertexColors = false;
        next.envMap = null;
      }

      if (isCutoutFoliage) {
        next.alphaTest = needsAlphaCutout ? Math.max(next.alphaTest, 0.48) : 0;
        next.transparent = false;
        next.side = DoubleSide;
        next.reflectivity = 0;
        next.envMapIntensity = 0;
        next.emissive.set('#000000');
        next.emissiveIntensity = 0;
      }

      if (options.stripTextures) {
        next.transparent = false;
        next.alphaTest = 0;
        next.side = DoubleSide;
        next.envMapIntensity = 0;
      }

      next.needsUpdate = true;
      return next;
    });

    child.material = Array.isArray(child.material) ? styled : styled[0];
  });
}

function createImportedShadingMaterial(material: Material): Material {
  if (!(material instanceof MeshStandardMaterial)) {
    return material.clone();
  }

  const next = new MeshLambertMaterial();
  next.name = material.name;
  next.color.copy(material.color);
  next.emissive.copy(material.emissive);
  next.emissiveIntensity = material.emissiveIntensity;
  next.map = material.map;
  next.alphaMap = material.alphaMap;
  next.alphaTest = material.alphaTest;
  next.transparent = material.transparent;
  next.opacity = material.opacity;
  next.side = material.side;
  next.depthTest = material.depthTest;
  next.depthWrite = material.depthWrite;
  next.colorWrite = material.colorWrite;
  next.fog = material.fog;
  next.flatShading = false;
  next.lightMap = material.lightMap;
  next.emissiveMap = material.emissiveMap;
  next.aoMap = material.aoMap;
  next.normalMap = material.normalMap;
  next.bumpMap = material.bumpMap;
  next.displacementMap = material.displacementMap;
  next.envMap = material.envMap;
  next.envMapIntensity = 0;
  next.reflectivity = 0;
  next.vertexColors = material.vertexColors;
  next.toneMapped = material.toneMapped;
  return next;
}

function getSanitizedImportedColor(
  value: string,
  role: ImportedMaterialRole,
): Color {
  const color = new Color(value);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);

  if (role === 'trim') {
    hsl.l = Math.min(hsl.l, 0.82);
  } else if (role === 'skin') {
    hsl.l = Math.min(Math.max(hsl.l, 0.5), 0.82);
  } else {
    hsl.l = Math.min(hsl.l, 0.78);
  }

  if (role === 'primary' || role === 'secondary' || role === 'hair' || role === 'boots' || role === 'eyes') {
    hsl.l = Math.max(hsl.l, 0.16);
  } else {
    hsl.l = Math.max(hsl.l, 0.2);
  }

  color.setHSL(hsl.h, hsl.s, hsl.l);
  return color;
}
