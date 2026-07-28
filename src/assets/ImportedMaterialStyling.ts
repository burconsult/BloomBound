import {
  Color,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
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
      const resolvedRole = resolveImportedMaterialRole(
        materialRoles,
        material.name,
        child.name,
        options.meshRoles,
      );
      const role = preserveDarkImportedSurfaceRole(
        resolvedRole,
        material.name,
        child.name,
      );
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

      if (next.map) {
        next.map.colorSpace = SRGBColorSpace;
        next.map.needsUpdate = true;
      }
      if (next.emissiveMap) {
        next.emissiveMap.colorSpace = SRGBColorSpace;
        next.emissiveMap.needsUpdate = true;
      }
      if (!next.alphaMap && next.opacity >= 0.995 && next.alphaTest <= 0) {
        next.transparent = false;
      }
      next.dithering = true;
      next.needsUpdate = true;
      next.userData._styledClone = true;
      next.userData.importedRole = role;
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

function resolveImportedMaterialRole(
  materialRoles: Record<string, ImportedMaterialRole>,
  materialName: string,
  meshName: string,
  meshRoles?: Record<string, ImportedMaterialRole>,
): ImportedMaterialRole {
  const exactRole = meshRoles?.[meshName] ?? materialRoles[materialName];
  if (exactRole) {
    return exactRole;
  }

  const normalizedMaterial = normalizeImportedRoleName(materialName);
  const normalizedMesh = normalizeImportedRoleName(meshName);
  const meshRole = findImportedRoleByNormalizedName(meshRoles, normalizedMesh);
  if (meshRole) {
    return meshRole;
  }

  const materialRole = findImportedRoleByNormalizedName(materialRoles, normalizedMaterial);
  if (materialRole) {
    return materialRole;
  }

  const combined = `${normalizedMaterial} ${normalizedMesh}`;
  if (hasImportedRoleToken(combined, [
    'metal',
    'iron',
    'steel',
    'band',
    'bands',
    'hinge',
    'hinges',
    'rim',
    'rims',
  ])) {
    return 'metal';
  }
  if (hasImportedRoleToken(combined, [
    'rope',
    'cord',
    'cloth',
    'canvas',
    'flag',
    'ribbon',
    'strap',
    'straps',
  ])) {
    return 'secondary';
  }
  if (hasImportedRoleToken(combined, [
    'wood',
    'wooden',
    'barrel',
    'barrels',
    'crate',
    'crates',
    'box',
    'boxes',
    'chest',
    'chests',
    'log',
    'logs',
    'plank',
    'planks',
    'cart',
    'wheel',
    'wheels',
    'door',
    'doors',
  ])) {
    return 'primary';
  }

  return 'neutral';
}

function normalizeImportedRoleName(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findImportedRoleByNormalizedName(
  roles: Record<string, ImportedMaterialRole> | undefined,
  normalizedName: string,
): ImportedMaterialRole | null {
  if (!roles || !normalizedName) {
    return null;
  }

  let bestRole: ImportedMaterialRole | null = null;
  let bestLength = 0;
  for (const [key, role] of Object.entries(roles)) {
    const normalizedKey = normalizeImportedRoleName(key);
    if (
      normalizedKey &&
      normalizedKey.length > bestLength &&
      (normalizedName === normalizedKey || normalizedName.includes(normalizedKey))
    ) {
      bestRole = role;
      bestLength = normalizedKey.length;
    }
  }

  return bestRole;
}

function hasImportedRoleToken(value: string, tokens: string[]): boolean {
  if (!value) {
    return false;
  }

  const parts = new Set(value.split(/\s+/).filter(Boolean));
  return tokens.some((token) => parts.has(token));
}

function preserveDarkImportedSurfaceRole(
  role: ImportedMaterialRole,
  materialName: string,
  meshName: string,
): ImportedMaterialRole {
  if (role !== 'trim' && role !== 'accent') {
    return role;
  }

  const combined = `${normalizeImportedRoleName(materialName)} ${normalizeImportedRoleName(meshName)}`;
  if (
    hasImportedRoleToken(combined, [
      'black',
      'darkgreen',
      'dark_green',
      'ground',
      'mound',
      'base',
      'underside',
      'shadow',
    ]) ||
    /\bdark\s+green\b/.test(combined)
  ) {
    return role === 'trim' ? 'secondary' : 'primary';
  }

  return role;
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
