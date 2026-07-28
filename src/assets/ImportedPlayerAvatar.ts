import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Group,
  LoopRepeat,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { applyImportedShadowPolicy } from './PrefabFactory';
import { createPlayerFallbackAvatar } from './PlayerFallbackAvatar';
import type { GardenerCharacterVisual } from './CharacterVisual';
import { getImportedGLTFLoader } from './createImportedGLTFLoader';
import {
  QUATERNIUS_ANIMATED_HUMAN_ROLES,
  createPlayerImportedTheme,
} from './ImportedCharacterThemes';
import { PLAYER_ADVENTURER_MODEL_URL } from './ImportedAssetUrls';
import {
  countRenderableMeshes,
  getNormalizedImportedFootprint,
  normalizeImportedFigure,
} from './ImportedFigureUtils';
import {
  findImportedAction,
} from './ImportedAnimationUtils';
import { styleImportedMaterials } from './ImportedMaterialStyling';
import {
  createGroundingShadow,
  type GroundingShadow,
} from './GroundingShadow';
import type { RegionStage } from '../world/types';

const PLAYER_MODEL_URL = PLAYER_ADVENTURER_MODEL_URL;
const TARGET_HEIGHT = 1.62;
const MODEL_FORWARD_ROTATION = 0;
const PLAYER_VISUAL_BASE_Y = -1.08;

let playerAssetPromise: Promise<{ scene: Group; clips: AnimationClip[] }> | null = null;

export function createImportedPlayerAvatar(
  accent: string,
): GardenerCharacterVisual {
  const group = new Group();
  const fallback = createPlayerFallbackAvatar(accent);
  group.add(fallback.group);

  const accentMaterials: MeshStandardMaterial[] = [];
  const accentOrnaments = createAccentOrnaments(accent, accentMaterials);
  group.add(accentOrnaments);

  let currentStage: RegionStage = 'blighted';
  let mixer: AnimationMixer | null = null;
  let clips: AnimationClip[] = [];
  let clipActions = new Map<string, AnimationAction>();
  let activeAction: AnimationAction | null = null;
  let importedRoot: Group | null = null;
  let lastElapsed = 0;
  let importedReady = false;
  let groundingShadow: GroundingShadow | null = null;

  void loadPlayerAsset()
    .then(({ scene, clips: loadedClips }) => {
      importedRoot = scene;
      importedRoot.visible = false;
      importedRoot.name = 'poly-pizza-player';
      normalizeImportedFigure(importedRoot, TARGET_HEIGHT, ['Rogue001'], true);
      if (countRenderableMeshes(importedRoot) < 4) {
        throw new Error('Imported player avatar did not expose enough renderable meshes.');
      }
      styleImportedMaterials(
        importedRoot,
        QUATERNIUS_ANIMATED_HUMAN_ROLES,
        createPlayerImportedTheme(accent),
      );
      applyImportedShadowPolicy(importedRoot);
      group.add(importedRoot);
      const [footprintWidth, footprintDepth] =
        getNormalizedImportedFootprint(importedRoot);
      groundingShadow = createGroundingShadow(
        footprintWidth,
        footprintDepth,
        0.25,
      );
      group.add(groundingShadow);

      mixer = new AnimationMixer(importedRoot);
      clips = loadedClips.map((clip) => clip.clone());
      clipActions = new Map(
        clips
          .map((clip) => {
            const action = mixer!.clipAction(clip as never);
            action.enabled = true;
            action.loop = LoopRepeat;
            return [clip.name.toLowerCase(), action] as const;
          }),
      );

      importedReady = true;
      importedRoot.visible = true;
      fallback.group.visible = false;
      applyStage(currentStage);
      activateAction(resolveMovementClip('idle'), 0);
    })
    .catch((error) => {
      console.warn('Poly Pizza player avatar failed to load.', error);
    });

  return {
    group,
    setAccent,
    applyStage,
    setSpeaking() {
      // Player visuals do not use dialogue speaking cues.
    },
    updateMotion(elapsed, movementRatio, grounded, sprinting) {
      fallback.updateMotion(elapsed, movementRatio, grounded, sprinting);
      updateAccentMotion(elapsed, movementRatio);
      group.position.y = PLAYER_VISUAL_BASE_Y;
      if (groundingShadow) {
        groundingShadow.visible = grounded;
        groundingShadow.material.opacity =
          0.25 - Math.min(movementRatio, 1) * 0.06;
      }

      if (!importedReady || !importedRoot || !mixer) {
        return;
      }

      const delta = lastElapsed > 0 ? Math.min(Math.max(elapsed - lastElapsed, 0), 1 / 20) : 0;
      lastElapsed = elapsed;

      const targetClip = resolveMovementClip(
        !grounded ? 'idle' : movementRatio > 0.82 ? 'run' : movementRatio > 0.08 ? 'walk' : 'idle',
      );
      activateAction(targetClip, 0.22);
      const movementAction = findImportedAction(clipActions, clips, [targetClip]);
      if (movementAction) {
        movementAction.setEffectiveTimeScale(1);
        movementAction.setEffectiveWeight(1);
      }
      mixer.update(delta);

      importedRoot.position.y =
        !grounded
          ? 0.05 + Math.sin(elapsed * 7.4) * 0.012
          : movementRatio > 0.06
            ? 0
            : Math.sin(elapsed * 4.4) * 0.01;
      importedRoot.rotation.y = MODEL_FORWARD_ROTATION;
      const baseScale = importedRoot.userData.baseScale as number | undefined;
      importedRoot.scale.setScalar((baseScale ?? 1) * (!grounded ? 1.006 : 1));
    },
  };

  function setAccent(color: string): void {
    fallback.setAccent(color);
    for (const material of accentMaterials) {
      material.color.set(color);
      material.emissive.set(color);
    }
    if (importedRoot) {
      styleImportedMaterials(
        importedRoot,
        QUATERNIUS_ANIMATED_HUMAN_ROLES,
        createPlayerImportedTheme(color),
      );
      applyStage(currentStage);
    }
  }

  function applyStage(stage: RegionStage): void {
    currentStage = stage;
    fallback.applyStage(stage);
    const glow =
      stage === 'blighted' ? 0.72 : stage === 'awakening' ? 1.02 : 1.34;
    for (const material of accentMaterials) {
      material.emissiveIntensity = glow;
      material.opacity = stage === 'blighted' ? 0.68 : 0.82;
    }

    if (!importedRoot) {
      return;
    }

    importedRoot.traverse((child) => {
      if (!(child instanceof Mesh)) {
        return;
      }
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        if (material instanceof MeshStandardMaterial) {
          const role = material.userData.importedRole;
          const isAccent = role === 'accent' || role === 'trim';
          material.emissiveIntensity = isAccent
            ? stage === 'thriving'
              ? 0.12
              : stage === 'awakening'
                ? 0.07
                : 0.035
            : 0;
        }
      }
    });
  }

  function activateAction(name: string, fadeDuration: number): void {
    const next = findImportedAction(clipActions, clips, [name]);
    if (!next || activeAction === next) {
      return;
    }

    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(
      /run/i.test(name) ? 1.08 : /walk/i.test(name) ? 0.96 : 1,
    );
    next.fadeIn(fadeDuration);
    next.play();

    if (activeAction) {
      activeAction.fadeOut(fadeDuration);
    }

    activeAction = next;
  }

  function updateAccentMotion(elapsed: number, movementRatio: number): void {
    const halo = accentOrnaments.getObjectByName('player-imported-halo');
    if (halo) {
      halo.rotation.y = elapsed * 0.7;
      halo.scale.setScalar(1 + Math.sin(elapsed * 5.4) * 0.05 + movementRatio * 0.04);
    }

    accentOrnaments.children
      .filter((child) => child.name === 'player-imported-mote')
      .forEach((child, index) => {
        child.position.y = 1.18 + Math.sin(elapsed * (2.6 + index * 0.4) + index) * (0.1 + index * 0.02);
        child.position.x = Math.sin(elapsed * (1.8 + index * 0.22) + index) * (0.16 + index * 0.06);
      });
  }
}

async function loadPlayerAsset(): Promise<{
  scene: Group;
  clips: AnimationClip[];
}> {
  if (!playerAssetPromise) {
    playerAssetPromise = getImportedGLTFLoader().then((loader) =>
      loader.loadAsync(PLAYER_MODEL_URL).then((gltf) => ({
        scene: gltf.scene,
        clips: gltf.animations,
      })),
    );
    playerAssetPromise.catch(() => {
      playerAssetPromise = null;
    });
  }

  const loaded = await playerAssetPromise;
  return {
    scene: loaded.scene,
    clips: loaded.clips,
  };
}

function resolveMovementClip(kind: 'idle' | 'walk' | 'run'): string {
  switch (kind) {
    case 'walk':
      return 'walk';
    case 'run':
      return 'run';
    default:
      return 'idle_neutral';
  }
}

function createAccentOrnaments(
  accent: string,
  materials: MeshStandardMaterial[],
): Group {
  const group = new Group();

  const haloMaterial = new MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.88,
    roughness: 0.26,
    transparent: true,
    opacity: 0.82,
  });
  materials.push(haloMaterial);

  const halo = new Mesh(new TorusGeometry(0.18, 0.016, 8, 20), haloMaterial);
  halo.name = 'player-imported-halo';
  halo.position.set(0, 1.94, 0);
  halo.rotation.x = Math.PI / 2;
  group.add(halo);

  for (const [x, y, z, scale] of [
    [-0.12, 1.14, 0.22, 0.82],
    [0.2, 1.3, 0.16, 0.66],
    [0.04, 1.48, 0.28, 0.52],
  ]) {
    const moteMaterial = haloMaterial.clone();
    materials.push(moteMaterial);
    const mote = new Mesh(new SphereGeometry(0.05, 8, 8), moteMaterial);
    mote.name = 'player-imported-mote';
    mote.position.set(x, y, z);
    mote.scale.setScalar(scale);
    group.add(mote);
  }

  return group;
}
