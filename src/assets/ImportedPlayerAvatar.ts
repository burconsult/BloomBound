import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Box3,
  Group,
  LoopRepeat,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SkinnedMesh,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyShadowPolicy } from './PrefabFactory';
import {
  createGardenerCharacter,
  type GardenerCharacterVisual,
} from './CharacterFactory';
import type { RegionStage } from '../world/types';

const PLAYER_MODEL_URL = '/models/poly-pizza-player.glb';
const TARGET_HEIGHT = 1.62;
const BOX = new Box3();
const SIZE = new Vector3();
const CENTER = new Vector3();
const TEMP_BOX = new Box3();
const MODEL_FORWARD_ROTATION = Math.PI;

const loader = new GLTFLoader();
let playerAssetPromise: Promise<{ scene: Group; clips: AnimationClip[] }> | null = null;

export function createImportedPlayerAvatar(
  accent: string,
): GardenerCharacterVisual {
  const group = new Group();
  const fallback = createGardenerCharacter({
    accent,
    variant: 'player',
  });
  group.add(fallback.group);

  const accentMaterials: MeshStandardMaterial[] = [];
  const accentOrnaments = createAccentOrnaments(accent, accentMaterials);
  group.add(accentOrnaments);

  let currentStage: RegionStage = 'blighted';
  let mixer: AnimationMixer | null = null;
  let clipActions = new Map<string, AnimationAction>();
  let activeAction: AnimationAction | null = null;
  let importedRoot: Group | null = null;
  let lastElapsed = 0;
  let importedReady = false;

  void loadPlayerAsset()
    .then(({ scene, clips }) => {
      importedRoot = scene;
      importedRoot.visible = false;
      importedRoot.name = 'poly-pizza-player';
      normalizePlayerModel(importedRoot);
      if (countRenderableMeshes(importedRoot) < 4) {
        throw new Error('Imported player avatar did not expose enough renderable meshes.');
      }
      applyShadowPolicy(importedRoot);
      group.add(importedRoot);

      mixer = new AnimationMixer(importedRoot);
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
      setAccent(accent);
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

      if (!importedReady || !importedRoot || !mixer) {
        return;
      }

      const delta = lastElapsed > 0 ? Math.min(Math.max(elapsed - lastElapsed, 0), 1 / 20) : 0;
      lastElapsed = elapsed;

      const targetClip = resolveMovementClip(
        !grounded ? (sprinting ? 'run' : 'walk') : movementRatio > 0.82 ? 'run' : movementRatio > 0.08 ? 'walk' : 'idle',
      );
      activateAction(targetClip, 0.22);
      mixer.update(delta);

      importedRoot.position.y = grounded
        ? Math.sin(elapsed * (movementRatio > 0.06 ? 9.2 : 4.6)) * 0.018
        : 0.06 + Math.sin(elapsed * 7.4) * 0.02;
      importedRoot.rotation.y = MODEL_FORWARD_ROTATION;
      const baseScale = importedRoot.userData.baseScale as number | undefined;
      importedRoot.scale.setScalar(
        (baseScale ?? 1) * (grounded ? 1 : 1.01 + Math.sin(elapsed * 8.1) * 0.008),
      );
    },
  };

  function setAccent(color: string): void {
    fallback.setAccent(color);
    for (const material of accentMaterials) {
      material.color.set(color);
      material.emissive.set(color);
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
          material.emissiveIntensity = stage === 'thriving' ? 0.08 : stage === 'awakening' ? 0.04 : 0.02;
        }
      }
    });
  }

  function activateAction(name: string, fadeDuration: number): void {
    const next = clipActions.get(name);
    if (!next || activeAction === next) {
      return;
    }

    next.reset();
    next.enabled = true;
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
    playerAssetPromise = loader.loadAsync(PLAYER_MODEL_URL).then((gltf) => ({
      scene: gltf.scene,
      clips: gltf.animations,
    }));
  }

  const loaded = await playerAssetPromise;
  return {
    // This scene is only mounted once for the live player avatar. Keeping the
    // original loaded rig intact is more reliable than cloning a skinned mesh
    // hierarchy for this particular asset.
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
      return 'idle';
  }
}

function normalizePlayerModel(root: Group): void {
  const nodesToRemove: Object3D[] = [];
  root.traverse((child) => {
    if (child.name.startsWith('NurbsPath') || child.name === 'Rogue001') {
      nodesToRemove.push(child);
    }
    if (child instanceof Mesh) {
      child.frustumCulled = false;
    }
  });
  nodesToRemove.forEach((child) => child.removeFromParent());

  root.updateMatrixWorld(true);
  getCharacterBounds(root, BOX);
  BOX.getSize(SIZE);
  BOX.getCenter(CENTER);
  const scale = TARGET_HEIGHT / Math.max(SIZE.y, 0.001);
  root.scale.setScalar(scale);
  root.userData.baseScale = scale;

  root.updateMatrixWorld(true);
  getCharacterBounds(root, BOX);
  BOX.getCenter(CENTER);
  root.position.x -= CENTER.x;
  root.position.z -= CENTER.z;
  root.position.y -= BOX.min.y;
  root.updateMatrixWorld(true);
}

function getCharacterBounds(root: Group, target: Box3): Box3 {
  target.makeEmpty();
  root.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) {
      return;
    }

    TEMP_BOX.setFromObject(child);
    if (!TEMP_BOX.isEmpty()) {
      target.union(TEMP_BOX);
    }
  });

  if (target.isEmpty()) {
    target.setFromObject(root);
  }

  return target;
}

function countRenderableMeshes(root: Group): number {
  let count = 0;
  root.traverse((child) => {
    if (child instanceof SkinnedMesh || child instanceof Mesh) {
      count += 1;
    }
  });
  return count;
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
