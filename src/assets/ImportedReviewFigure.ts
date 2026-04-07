import {
  AnimationClip,
  AnimationAction,
  AnimationMixer,
  Group,
  LoopOnce,
  LoopRepeat,
  MathUtils,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { applyImportedShadowPolicy } from './PrefabFactory';
import type {
  ImportedCharacterTheme,
  ImportedMaterialRole,
  ImportedMeshTweak,
} from './ImportedCharacterThemes';
import {
  countRenderableMeshes,
  normalizeImportedFigure,
} from './ImportedFigureUtils';
import {
  findImportedAction,
  findImportedClip,
} from './ImportedAnimationUtils';
import { styleImportedMaterials } from './ImportedMaterialStyling';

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
  meshTweaks?: ImportedMeshTweak[];
  minimumRenderableMeshes?: number;
  ambientClipMatchers?: string[];
  interactionClipMatchers?: string[];
  motionMode?: 'none' | 'hover' | 'glide';
  orbitRadius?: [number, number];
  orbitSpeed?: number;
  orbitDrift?: number;
  fallback?: Group;
}

export interface ImportedReviewFigure {
  group: Group;
  update(elapsed: number): void;
  triggerInteraction(matchers?: string[]): void;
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
  let gestureEndsAt = 0;
  let nextAmbientAt = 4 + Math.random() * 3.5;

  void loadImportedAsset(options.url)
    .then(({ scene, clips: loadedClips }) => {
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
        {
          meshRoles: options.meshRoles,
          stripTextures: options.stripTextures,
          allowGlow: options.allowGlow,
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

      clips = loadedClips;
      const idleClip = findIdleClip(clips, options.idleClipMatchers ?? []);
      if (idleClip && clips.length > 0) {
        mixer = new AnimationMixer(importedRoot);
        actions = new Map(
          clips.map((clip) => {
            const action = mixer!.clipAction(clip as never);
            return [clip.name.toLowerCase(), action] as const;
          }),
        );
        idleAction = actions.get(idleClip.name.toLowerCase()) ?? null;
        if (idleAction) {
          activateLoopAction(idleAction, 0);
        }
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
    triggerInteraction(matchers) {
      queuedGesture = true;
      queuedGestureMatchers = matchers ?? null;
    },
    update(elapsed) {
      if (!importedRoot) {
        return;
      }

      if (mixer) {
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
          idleAction &&
          activeAction !== idleAction
        ) {
          activateLoopAction(idleAction, 0.2);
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
          (options.bobAmplitude ?? 0.018);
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
    },
  };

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

  function activateLoopAction(action: AnimationAction, fadeDuration: number): void {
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
  }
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
  return (
    findImportedClip(clips, extraMatchers) ??
    findImportedClip(clips, ['idle_neutral']) ??
    findImportedClip(clips, ['|idle']) ??
    findImportedClip(clips, ['idle']) ??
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
