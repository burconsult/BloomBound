import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Group,
  LoopRepeat,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyShadowPolicy } from './PrefabFactory';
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
  let activeAction: AnimationAction | null = null;
  let lastElapsed = 0;

  void loadImportedAsset(options.url)
    .then(({ scene, clips }) => {
      importedRoot = scene;
      importedRoot.visible = false;
      importedRoot.name = `review-figure:${options.url}`;
      normalizeImportedFigure(
        importedRoot,
        options.targetHeight,
        options.hiddenNodeNames,
      );
      if (countRenderableMeshes(importedRoot) < 2) {
        throw new Error(`Imported review figure ${options.url} did not expose enough meshes.`);
      }
      applyShadowPolicy(importedRoot);
      group.add(importedRoot);

      const idleClip = findIdleClip(clips, options.idleClipMatchers ?? []);
      if (idleClip) {
        mixer = new AnimationMixer(importedRoot);
        activeAction = mixer.clipAction(idleClip as never);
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
      importedRoot.scale.setScalar(baseScale ?? 1);
      importedRoot.rotation.y = options.yaw ?? 0;
      importedRoot.position.y =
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
    scene: loaded.scene,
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
