import {
  Color,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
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
  preserveBaseColorMap?: boolean;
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

    const oldMaterials = Array.isArray(child.material)
      ? child.material
      : [child.material];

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
        const luminance = getImportedColorLuminance(themedColor);
        next.color.copy(themedColor);
        next.roughness =
          role === 'metal' || role === 'accent'
            ? 0.34
            : role === 'skin'
              ? 0.62
              : 0.74;
        next.metalness =
          role === 'metal' ? 0.22 : role === 'accent' ? 0.08 : 0.02;
        if (luminance < 0.16) {
          next.roughness = Math.max(next.roughness, 0.94);
          next.metalness = 0;
        } else if (luminance > 0.84) {
          next.roughness = Math.max(next.roughness, 0.9);
          next.metalness = Math.min(next.metalness, 0.01);
        }
        next.flatShading = false;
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
        next.metalnessMap = null;
        next.roughnessMap = null;
        next.bumpMap = null;
        next.displacementMap = null;
        next.envMap = null;
        next.envMapIntensity = 0;

        if (!needsAlphaCutout && !options.preserveBaseColorMap) {
          next.map = null;
          next.alphaMap = null;
        }
      } else {
        next.roughness = Math.max(next.roughness, 0.74);
        next.metalness = Math.min(next.metalness, 0.06);
      }

      if (options.allowGlow === false) {
        next.emissive.set('#000000');
        next.emissiveIntensity = 0;
        next.flatShading = false;
        next.roughness = Math.max(
          next.roughness,
          role === 'metal' ? 0.88 : role === 'accent' || role === 'trim' ? 0.92 : 0.96,
        );
        next.metalness = Math.min(next.metalness, role === 'metal' ? 0.02 : 0);
        next.envMapIntensity = 0;
      }

      const isCutoutFoliage = needsAlphaCutout || isFoliageLike;
      next.side = FrontSide;
      next.shadowSide = FrontSide;

      if (options.stripTextures) {
        next.map = null;
        next.alphaMap = null;
        next.aoMap = null;
        next.emissiveMap = null;
        next.lightMap = null;
        next.normalMap = null;
        next.metalnessMap = null;
        next.roughnessMap = null;
        next.bumpMap = null;
        next.displacementMap = null;
        next.vertexColors = false;
        next.envMap = null;
      }

      if (isCutoutFoliage) {
        next.alphaTest = needsAlphaCutout ? Math.max(next.alphaTest, 0.48) : 0;
        next.transparent = false;
        next.alphaToCoverage = needsAlphaCutout;
        next.side = DoubleSide;
        next.shadowSide = DoubleSide;
        next.depthWrite = true;
        next.roughness = Math.max(next.roughness, 0.9);
        next.metalness = 0;
        next.envMapIntensity = 0;
        next.emissive.set('#000000');
        next.emissiveIntensity = 0;
      } else {
        next.alphaToCoverage = false;
      }

      if (options.stripTextures) {
        next.transparent = false;
        next.alphaTest = 0;
        next.alphaToCoverage = false;
        next.side = isCutoutFoliage ? DoubleSide : FrontSide;
        next.shadowSide = FrontSide;
        next.envMapIntensity = 0;
      }

      next.needsUpdate = true;
      next.userData._styledClone = true;
      return next;
    });

    child.material = Array.isArray(child.material) ? styled : styled[0];

    for (const old of oldMaterials) {
      if (old.userData?._styledClone && !styled.includes(old)) {
        old.dispose();
      }
    }
  });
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

function getImportedColorLuminance(color: Color): number {
  return color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
}
