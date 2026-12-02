import {
  AnimationClip,
  AnimationAction,
  AnimationMixer,
  Group,
  LoopOnce,
  LoopRepeat,
  MathUtils,
} from 'three';
import { applyImportedShadowPolicy } from './PrefabFactory';
import { getImportedGLTFLoader } from './createImportedGLTFLoader';
import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
  ImportedMeshTweak,
} from './ImportedCharacterThemes';
import {
  countRenderableMeshes,
  getNormalizedImportedFootprint,
  normalizeImportedFigure,
} from './ImportedFigureUtils';
import {
  findImportedAction,
  findImportedClip,
} from './ImportedAnimationUtils';
import { styleImportedMaterials } from './ImportedMaterialStyling';
import { registerLoadedCameraObstacle } from '../player/CameraObstacles';
import { createGroundingShadow } from './GroundingShadow';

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
  meshRoles?: Record<string, ImportedMaterialRole>;
  stripTextures?: boolean;
  allowGlow?: boolean;
  preserveBaseColorMap?: boolean;
  contactShadow?: boolean;
  meshTweaks?: ImportedMeshTweak[];
  minimumRenderableMeshes?: number;
  ambientClipMatchers?: string[];
  interactionClipMatchers?: string[];
  motionMode?: 'none' | 'hover' | 'glide';
  disableFrustumCulling?: boolean;
  orbitRadius?: [number, number];
  orbitSpeed?: number;
  orbitDrift?: number;
  fallback?: Group;
}

export interface ImportedReviewFigure {
  group: Group;
  update(elapsed: number): void;
  setLoop(matchers?: string[]): void;
  triggerInteraction(matchers?: string[]): void;
}

const assetPromises = new Map<
  string,
  Promise<{ scene: Group; clips: AnimationClip[]; hasSkinnedMeshes: boolean }>
>();
let skeletonClonePromise: Promise<
  typeof import('three/addons/utils/SkeletonUtils.js')['clone']
> | null = null;

export function createImportedReviewFigure(
  options: ImportedReviewFigureOptions,
): ImportedReviewFigure {
  const group = new Group();
  if (options.fallback) {
    group.add(options.fallback);
  }

  let importedRoot: Group | null = null;
  let mixer: AnimationMixer | null = null;
  let clips: AnimationClip[] = [];
  let actions = new Map<string, AnimationAction>();
  let activeAction: AnimationAction | null = null;
  let idleAction: AnimationAction | null = null;
  let lastElapsed = 0;
  let basePositionX = 0;
  let basePositionY = 0;
  let basePositionZ = 0;
  let queuedGesture = false;
  let queuedGestureMatchers: string[] | null = null;
  let queuedLoopMatchers: string[] | null = null;
  let currentLoopAction: AnimationAction | null = null;
  let gestureEndsAt = 0;
  let nextAmbientAt = 4 + Math.random() * 3.5;
  let hasDynamicMotion = false;

  void loadImportedAsset(options.url)
    .then(({ scene, clips: loadedClips, hasSkinnedMeshes }) => {
      importedRoot = scene;
      importedRoot.visible = false;
      importedRoot.name = `review-figure:${options.url}`;
      applyMeshTweaks(importedRoot, options.meshTweaks ?? []);
      const bobAmplitude = options.bobAmplitude ?? 0;
      const usesProceduralMotion =
        bobAmplitude > 0 ||
        options.motionMode === 'hover' ||
        options.motionMode === 'glide' ||
        !!options.orbitRadius;
      normalizeImportedFigure(
        importedRoot,
        options.targetHeight,
        options.hiddenNodeNames,
        options.disableFrustumCulling ??
          (hasSkinnedMeshes || usesProceduralMotion || loadedClips.length > 0),
      );
      styleImportedMaterials(
        importedRoot,
        options.materialRoles ?? {},
        options.theme,
        {
          meshRoles: options.meshRoles,
          stripTextures: options.stripTextures,
          allowGlow: options.allowGlow,
          preserveBaseColorMap: options.preserveBaseColorMap,
        },
      );
      const minimumRenderableMeshes = options.minimumRenderableMeshes ?? 1;
      if (countRenderableMeshes(importedRoot) < minimumRenderableMeshes) {
        throw new Error(`Imported review figure ${options.url} did not expose enough meshes.`);
      }
      applyImportedShadowPolicy(importedRoot);
      if (options.rootOffset) {
        importedRoot.position.x += options.rootOffset[0];
        importedRoot.position.y += options.rootOffset[1];
        importedRoot.position.z += options.rootOffset[2];
      }
      basePositionX = importedRoot.position.x;
      basePositionY = importedRoot.position.y;
      basePositionZ = importedRoot.position.z;
      group.add(importedRoot);
      const rootScale = options.rootScale ?? [1, 1, 1];
      const shouldAddContactShadow =
        options.contactShadow !== false &&
        options.motionMode !== 'hover' &&
        options.motionMode !== 'glide' &&
        !options.orbitRadius &&
        options.targetHeight >= 0.24 &&
        options.targetHeight <= 2.6;
      if (shouldAddContactShadow) {
        const [width, depth] = getNormalizedImportedFootprint(importedRoot);
        group.add(
          createGroundingShadow(
            width * Math.abs(rootScale[0]),
            depth * Math.abs(rootScale[2]),
            options.targetHeight > 5 ? 0.16 : 0.22,
          ),
        );
      }

      clips = loadedClips;
      const idleClip = findIdleClip(clips, options.idleClipMatchers ?? []);
      if (
        clips.length > 0 &&
        (idleClip ||
          (options.ambientClipMatchers && options.ambientClipMatchers.length > 0) ||
          (options.interactionClipMatchers &&
            options.interactionClipMatchers.length > 0))
      ) {
        mixer = new AnimationMixer(importedRoot);
        actions = new Map(
          clips.map((clip) => {
            const action = mixer!.clipAction(clip as never);
            return [clip.name.toLowerCase(), action] as const;
          }),
        );
        idleAction = idleClip ? actions.get(idleClip.name.toLowerCase()) ?? null : null;
        if (idleAction) {
          activateLoopAction(idleAction, 0);
        }
      }
      hasDynamicMotion = !!mixer || usesProceduralMotion;

      importedRoot.visible = true;
      if (options.fallback) {
        options.fallback.visible = false;
      }
      if (!hasDynamicMotion) {
        applyResolvedTransform(0);
        importedRoot.updateMatrix();
        importedRoot.matrixAutoUpdate = false;
        if (options.targetHeight >= 0.8 && !hasSkinnedMeshes) registerLoadedCameraObstacle(importedRoot);
      }
    })
    .catch((error) => {
      console.warn('Review figure failed to load.', error);
    });

  return {
    group,
    setLoop(matchers) {
      queuedLoopMatchers = matchers ?? null;
    },
    triggerInteraction(matchers) {
      queuedGesture = true;
      queuedGestureMatchers = matchers ?? null;
    },
    update(elapsed) {
      if (!importedRoot) {
        return;
      }

      if (mixer) {
        if (queuedLoopMatchers) {
          activateLoopByMatchers(queuedLoopMatchers, 0.2);
          queuedLoopMatchers = null;
          gestureEndsAt = 0;
        }

        if (queuedGesture) {
          queuedGesture = false;
          playGesture(
            queuedGestureMatchers ??
              options.interactionClipMatchers ??
              ['interact', 'wave', 'clapping'],
            elapsed,
          );
          queuedGestureMatchers = null;
          nextAmbientAt = elapsed + 6.5 + Math.random() * 3.5;
        } else if (
          gestureEndsAt > 0 &&
          elapsed >= gestureEndsAt &&
          currentLoopAction &&
          activeAction !== currentLoopAction
        ) {
          activateLoopAction(currentLoopAction, 0.2);
          gestureEndsAt = 0;
        } else if (
          gestureEndsAt === 0 &&
          options.ambientClipMatchers &&
          options.ambientClipMatchers.length > 0 &&
          elapsed >= nextAmbientAt
        ) {
          playGesture(options.ambientClipMatchers, elapsed);
          nextAmbientAt = elapsed + 6 + Math.random() * 5.5;
        }

        const delta =
          lastElapsed > 0
            ? Math.min(Math.max(elapsed - lastElapsed, 0), 1 / 20)
            : 0;
        mixer.update(delta);
        lastElapsed = elapsed;
      }
      if (hasDynamicMotion) {
        applyResolvedTransform(elapsed);
      }
    },
  };

  function applyResolvedTransform(elapsed: number): void {
    if (!importedRoot) {
      return;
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
    importedRoot.position.x = basePositionX;
    importedRoot.position.z = basePositionZ;
    importedRoot.position.y =
      basePositionY +
      Math.sin(elapsed * (options.bobSpeed ?? 1.5)) *
        (options.bobAmplitude ?? 0);
    if (options.motionMode === 'hover') {
      importedRoot.position.y += Math.sin(elapsed * 6.2) * 0.06;
      importedRoot.rotation.z = Math.sin(elapsed * 4.2) * 0.16;
      importedRoot.rotation.x = Math.sin(elapsed * 3.6) * 0.06;
      if (options.orbitRadius) {
        const drift = options.orbitDrift ?? 0.18;
        const orbitSpeed = options.orbitSpeed ?? 0.8;
        const radiusX =
          options.orbitRadius[0] + Math.sin(elapsed * 0.7) * drift;
        const radiusZ =
          options.orbitRadius[1] + Math.cos(elapsed * 0.9) * drift * 0.8;
        importedRoot.position.x += Math.cos(elapsed * orbitSpeed) * radiusX;
        importedRoot.position.z += Math.sin(elapsed * orbitSpeed) * radiusZ;
      }
    } else if (options.motionMode === 'glide') {
      importedRoot.position.y += Math.sin(elapsed * 2.4) * 0.03;
      importedRoot.rotation.z = Math.sin(elapsed * 1.8) * 0.06;
      importedRoot.rotation.x = Math.sin(elapsed * 1.2) * 0.03;
    } else {
      importedRoot.rotation.z = 0;
      importedRoot.rotation.x = 0;
    }
  }

  function playGesture(matchers: string[], elapsed: number): void {
    if (!mixer || clips.length === 0) {
      return;
    }

    const next = findImportedAction(actions, clips, matchers);
    if (!next) {
      return;
    }

    next.reset();
    next.enabled = true;
    next.clampWhenFinished = true;
    next.setLoop(LoopOnce, 1);
    next.fadeIn(0.16);
    next.play();
    if (activeAction && activeAction !== next) {
      activeAction.fadeOut(0.14);
    }
    activeAction = next;
    gestureEndsAt = elapsed + next.getClip().duration;
  }

  function activateLoopByMatchers(matchers: string[], fadeDuration: number): boolean {
    if (!mixer || clips.length === 0) {
      return false;
    }

    const next = findImportedAction(actions, clips, matchers);
    if (!next) {
      return false;
    }

    activateLoopAction(next, fadeDuration);
    return true;
  }

  function activateLoopAction(action: AnimationAction, fadeDuration: number): void {
    if (activeAction === action && currentLoopAction === action) {
      return;
    }
    action.reset();
    action.enabled = true;
    action.clampWhenFinished = false;
    action.setLoop(LoopRepeat, Infinity);
    action.fadeIn(fadeDuration);
    action.play();
    if (activeAction && activeAction !== action) {
      activeAction.fadeOut(fadeDuration);
    }
    activeAction = action;
    currentLoopAction = action;
  }
}

async function loadImportedAsset(
  url: string,
): Promise<{ scene: Group; clips: AnimationClip[]; hasSkinnedMeshes: boolean }> {
  if (!assetPromises.has(url)) {
    const promise = getImportedGLTFLoader().then((loader) =>
      loader.loadAsync(url).then((gltf) => {
        let hasSkinnedMeshes = false;
        gltf.scene.traverse((child) => {
          if (child instanceof Group) {
            return;
          }
          if ('isSkinnedMesh' in child && child.isSkinnedMesh) {
            hasSkinnedMeshes = true;
          }
        });
        return {
          scene: gltf.scene,
          clips: gltf.animations,
          hasSkinnedMeshes,
        };
      }),
    );
    promise.catch(() => {
      assetPromises.delete(url);
    });
    assetPromises.set(url, promise);
  }

  const loaded = await assetPromises.get(url)!;
  return {
    scene: await cloneLoadedScene(loaded),
    clips: loaded.clips,
    hasSkinnedMeshes: loaded.hasSkinnedMeshes,
  };
}

async function cloneLoadedScene(loaded: {
  scene: Group;
  clips: AnimationClip[];
  hasSkinnedMeshes: boolean;
}): Promise<Group> {
  if (!loaded.hasSkinnedMeshes && loaded.clips.length === 0) {
    return loaded.scene.clone(true);
  }

  if (!skeletonClonePromise) {
    skeletonClonePromise = import('three/addons/utils/SkeletonUtils.js').then(
      ({ clone }) => clone,
    );
  }

  const clone = await skeletonClonePromise;
  return clone(loaded.scene) as Group;
}

function findIdleClip(
  clips: AnimationClip[],
  extraMatchers: string[],
): AnimationClip | null {
  return (
    findImportedClip(clips, extraMatchers) ??
    findImportedClip(clips, ['idle_neutral']) ??
    findImportedClip(clips, ['|idle']) ??
    findImportedClip(clips, ['idle']) ??
    findImportedClip(clips, ['stand', 'breath', 'look', 'talk', 'interact']) ??
    clips.find((clip) => !/walk|run|gallop|jump|fly|swim/i.test(clip.name)) ??
    null
  );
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
