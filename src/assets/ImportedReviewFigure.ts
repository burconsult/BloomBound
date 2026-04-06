import {
  AnimationClip,
  AnimationMixer,
  DoubleSide,
  Group,
  LoopRepeat,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { applyShadowPolicy } from './PrefabFactory';
import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
  ImportedMeshTweak,
} from './ImportedCharacterThemes';
import {
  countRenderableMeshes,
  normalizeImportedFigure,
} from './ImportedFigureUtils';

interface ImportedReviewFigureOptions {
  url: string;
  targetHeight: number;
  yaw?: number;
  bobAmplitude?: number;
  bobSpeed?: number;
  idleClipMatchers?: string[];
  hiddenNodeNames?: string[];
  rootScale?: [number, number, number];
  rootOffset?: [number, number, number];
  materialRoles?: Record<string, ImportedMaterialRole>;
  theme?: ImportedCharacterTheme;
  meshTweaks?: ImportedMeshTweak[];
  minimumRenderableMeshes?: number;
  fallback?: Group;
}

export interface ImportedReviewFigure {
  group: Group;
  update(elapsed: number): void;
}

const loader = new GLTFLoader();
const assetPromises = new Map<
  string,
  Promise<{ scene: Group; clips: AnimationClip[] }>
>();

export function createImportedReviewFigure(
  options: ImportedReviewFigureOptions,
): ImportedReviewFigure {
  const group = new Group();
  if (options.fallback) {
    group.add(options.fallback);
  }

  let importedRoot: Group | null = null;
  let mixer: AnimationMixer | null = null;
  let lastElapsed = 0;
  let basePositionY = 0;

  void loadImportedAsset(options.url)
    .then(({ scene, clips }) => {
      importedRoot = scene;
      importedRoot.visible = false;
      importedRoot.name = `review-figure:${options.url}`;
      applyMeshTweaks(importedRoot, options.meshTweaks ?? []);
      normalizeImportedFigure(
        importedRoot,
        options.targetHeight,
        options.hiddenNodeNames,
      );
      styleImportedMaterials(
        importedRoot,
        options.materialRoles ?? {},
        options.theme,
      );
      const minimumRenderableMeshes = options.minimumRenderableMeshes ?? 1;
      if (countRenderableMeshes(importedRoot) < minimumRenderableMeshes) {
        throw new Error(`Imported review figure ${options.url} did not expose enough meshes.`);
      }
      applyShadowPolicy(importedRoot);
      if (options.rootOffset) {
        importedRoot.position.x += options.rootOffset[0];
        importedRoot.position.y += options.rootOffset[1];
        importedRoot.position.z += options.rootOffset[2];
      }
      basePositionY = importedRoot.position.y;
      group.add(importedRoot);

      const idleClip = findIdleClip(clips, options.idleClipMatchers ?? []);
      if (idleClip) {
        mixer = new AnimationMixer(importedRoot);
        const activeAction = mixer.clipAction(idleClip as never);
        activeAction.enabled = true;
        activeAction.loop = LoopRepeat;
        activeAction.play();
      }

      importedRoot.visible = true;
      if (options.fallback) {
        options.fallback.visible = false;
      }
    })
    .catch((error) => {
      console.warn('Review figure failed to load.', error);
    });

  return {
    group,
    update(elapsed) {
      if (!importedRoot) {
        return;
      }

      if (mixer) {
        const delta =
          lastElapsed > 0
            ? Math.min(Math.max(elapsed - lastElapsed, 0), 1 / 20)
            : 0;
        mixer.update(delta);
        lastElapsed = elapsed;
      }

      const baseScale = importedRoot.userData.baseScale as number | undefined;
      const rootScale = options.rootScale ?? [1, 1, 1];
      const resolvedBaseScale = baseScale ?? 1;
      importedRoot.scale.set(
        resolvedBaseScale * rootScale[0],
        resolvedBaseScale * rootScale[1],
        resolvedBaseScale * rootScale[2],
      );
      importedRoot.rotation.y = options.yaw ?? 0;
      importedRoot.position.y =
        basePositionY +
        Math.sin(elapsed * (options.bobSpeed ?? 1.5)) *
          (options.bobAmplitude ?? 0.018);
    },
  };
}

async function loadImportedAsset(
  url: string,
): Promise<{ scene: Group; clips: AnimationClip[] }> {
  if (!assetPromises.has(url)) {
    assetPromises.set(
      url,
      loader.loadAsync(url).then((gltf) => ({
        scene: gltf.scene,
        clips: gltf.animations,
      })),
    );
  }

  const loaded = await assetPromises.get(url)!;
  return {
    scene: clone(loaded.scene) as Group,
    clips: loaded.clips,
  };
}

function findIdleClip(
  clips: AnimationClip[],
  extraMatchers: string[],
): AnimationClip | null {
  const loweredMatchers = extraMatchers.map((matcher) => matcher.toLowerCase());

  for (const clip of clips) {
    const name = clip.name.toLowerCase();
    if (loweredMatchers.some((matcher) => name.includes(matcher))) {
      return clip;
    }
  }

  return (
    clips.find((clip) => clip.name.toLowerCase().includes('idle_neutral')) ??
    clips.find((clip) => clip.name.toLowerCase().endsWith('|idle')) ??
    clips.find((clip) => clip.name.toLowerCase().includes('idle')) ??
    null
  );
}

function styleImportedMaterials(
  root: Group,
  materialRoles: Record<string, ImportedMaterialRole>,
  theme?: ImportedCharacterTheme,
): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh || child instanceof SkinnedMesh)) {
      return;
    }

    const materials = Array.isArray(child.material) ? child.material : [child.material];
    const styled = materials.map((material) => {
      const role = materialRoles[material.name] ?? 'neutral';
      const next = material.clone();
      if (next instanceof MeshStandardMaterial) {
        if (theme) {
          next.color.set(theme.palette[role]);
          next.roughness =
            role === 'metal' || role === 'accent'
              ? 0.34
              : role === 'skin'
                ? 0.62
                : 0.74;
          next.metalness = role === 'metal' ? 0.22 : role === 'accent' ? 0.08 : 0.02;
          next.flatShading = true;
          if (role === 'accent' || role === 'trim') {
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
        if (isCutoutFoliage) {
          next.alphaTest = Math.max(next.alphaTest, 0.48);
          next.transparent = false;
          next.side = DoubleSide;
          next.roughness = Math.max(next.roughness, 0.82);
          next.emissiveIntensity = 0;
        }
        next.needsUpdate = true;
      }
      return next;
    });
    child.material = Array.isArray(child.material) ? styled : styled[0];
  });
}

function applyMeshTweaks(root: Group, tweaks: ImportedMeshTweak[]): void {
  if (tweaks.length === 0) {
    return;
  }

  root.traverse((child) => {
    const tweak = tweaks.find((entry) => child.name === entry.match);
    if (!tweak) {
      return;
    }

    if (typeof tweak.visible === 'boolean') {
      child.visible = tweak.visible;
    }
    if (tweak.scale) {
      child.scale.set(
        child.scale.x * tweak.scale[0],
        child.scale.y * tweak.scale[1],
        child.scale.z * tweak.scale[2],
      );
    }
    if (tweak.position) {
      child.position.set(
        child.position.x + tweak.position[0],
        child.position.y + tweak.position[1],
        child.position.z + tweak.position[2],
      );
    }
    if (tweak.rotation) {
      child.rotation.set(
        child.rotation.x + MathUtils.degToRad(tweak.rotation[0]),
        child.rotation.y + MathUtils.degToRad(tweak.rotation[1]),
        child.rotation.z + MathUtils.degToRad(tweak.rotation[2]),
      );
    }
  });
}
