import {
  BoxGeometry,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';
import {
  assertLiveImportedAsset,
  getImportedAssetModelSpec,
  type ImportedAssetRenderSpec,
} from './ImportedAssetCatalog';
import {
  REVIEW_FOX_ROLES,
  createImportedTheme,
} from './ImportedCharacterThemes';
import { createImportedReviewFigure } from './ImportedReviewFigure';
import { FOX_RECIPE } from './AnimalRecipes';
import { applyShadowPolicy } from './PrefabFactory';

export interface AnimalVisualRig {
  object: Group;
  update(elapsed: number): void;
  setMoving(moving: boolean, sprinting: boolean): void;
  triggerIdleGesture?(): void;
}

export type AmbientAnimalAssetId =
  | 'review-animal-fox'
  | 'review-animal-wolf'
  | 'review-animal-shiba'
  | 'review-animal-deer'
  | 'review-animal-stag';

export function createFoxVisual(accent = '#ffc57b'): AnimalVisualRig {
  const fallback = createProceduralFoxFallback(accent);
  const imported = createImportedReviewFigure({
    ...getImportedAssetModelSpec('review-animal-fox', {
      targetHeight: 0.84,
    }),
    yaw: 0,
    bobAmplitude: 0,
    bobSpeed: 0,
    fallback,
    materialRoles: REVIEW_FOX_ROLES,
    theme: createImportedTheme({
      skin: '#f2ead8',
      primary: '#d68b53',
      secondary: '#f5d7b8',
      accent,
      metal: '#c9c2b5',
      trim: '#fff2dd',
      hair: '#6c4634',
      boots: '#3f2f2b',
      neutral: '#80675f',
      eyes: '#23211f',
    }),
    allowGlow: false,
    ambientClipMatchers: ['idle_2_headlow', 'idle_2', 'idle', 'eating'],
    interactionClipMatchers: ['walk', 'gallop'],
  });

  return {
    object: imported.group,
    update(elapsed) {
      imported.update(elapsed);
    },
    setMoving(moving, sprinting) {
      if (moving) {
        imported.setLoop([sprinting ? 'gallop' : 'walk', 'walk']);
        return;
      }
      imported.setLoop(['idle_2_headlow', 'idle_2', 'idle']);
    },
    triggerIdleGesture() {
      imported.triggerInteraction(['eating', 'idle_2_headlow', 'idle_2', 'idle']);
    },
  };
}

export function createImportedAnimalVisual(
  assetId: AmbientAnimalAssetId,
  overrides: Partial<ImportedAssetRenderSpec> = {},
): AnimalVisualRig {
  assertLiveImportedAsset(assetId);
  const imported = createImportedReviewFigure({
    ...getImportedAssetModelSpec(assetId, overrides),
    bobAmplitude: 0,
    bobSpeed: 0,
    yaw: overrides.yaw ?? 0,
  });

  return {
    object: imported.group,
    update(elapsed) {
      imported.update(elapsed);
    },
    setMoving(moving, sprinting) {
      if (moving) {
        imported.setLoop([sprinting ? 'gallop' : 'walk', 'walk']);
        return;
      }
      imported.setLoop(['idle_headlow', 'idle_2_headlow', 'idle_2', 'idle']);
    },
    triggerIdleGesture() {
      imported.triggerInteraction(['eating', 'idle_headlow', 'idle_2_headlow', 'idle_2', 'idle']);
    },
  };
}

function createProceduralFoxFallback(accent = '#ffc57b'): Group {
  const group = new Group();

  const furMaterial = new MeshStandardMaterial({
    color: FOX_RECIPE.furColor,
    roughness: 0.34,
  });
  const creamMaterial = new MeshStandardMaterial({
    color: FOX_RECIPE.creamColor,
    roughness: 0.4,
  });
  const accentMaterial = new MeshStandardMaterial({
    color: accent,
    emissive: new Color(accent),
    emissiveIntensity: 0.16,
    roughness: 0.24,
  });
  const eyeMaterial = new MeshStandardMaterial({
    color: FOX_RECIPE.eyeColor,
    roughness: 0.72,
  });

  const body = new Group();
  body.name = 'fox-body';
  body.position.y = 0.22;

  const rump = new Mesh(new SphereGeometry(0.18, 10, 10), furMaterial);
  rump.scale.set(1.35, 0.92, 1.12);
  rump.position.set(0, 0.02, -0.08);
  const shoulders = new Mesh(new SphereGeometry(0.16, 10, 10), furMaterial);
  shoulders.scale.set(1.2, 0.86, 1.1);
  shoulders.position.set(0, 0.04, 0.16);
  const chest = new Mesh(new SphereGeometry(0.12, 10, 10), creamMaterial);
  chest.scale.set(1.08, 0.82, 0.92);
  chest.position.set(0, -0.02, 0.22);
  body.add(rump, shoulders, chest);

  const head = new Group();
  head.name = 'fox-head';
  head.position.set(0, 0.36, 0.34);
  const skull = new Mesh(new SphereGeometry(0.16, 10, 10), furMaterial);
  skull.scale.set(1.08, 0.92, 0.98);
  const muzzle = new Mesh(new ConeGeometry(0.1, 0.22, 4), creamMaterial);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.02, 0.14);
  muzzle.scale.set(0.92, 1, 1.2);
  const cheekLeft = new Mesh(new SphereGeometry(0.06, 8, 8), creamMaterial);
  cheekLeft.position.set(-0.08, -0.02, 0.1);
  cheekLeft.scale.set(1.12, 0.78, 0.9);
  const cheekRight = cheekLeft.clone();
  cheekRight.position.x = 0.08;
  const eyeLeft = new Mesh(new SphereGeometry(0.025, 8, 8), eyeMaterial);
  eyeLeft.position.set(-0.07, 0.03, 0.12);
  const eyeRight = eyeLeft.clone();
  eyeRight.position.x = 0.07;
  head.add(skull, muzzle, cheekLeft, cheekRight, eyeLeft, eyeRight);

  const earLeft = new Group();
  earLeft.name = 'fox-ear-left';
  earLeft.position.set(-0.11, 0.12, -0.01);
  earLeft.rotation.z = 0.12;
  const earLeftMesh = new Mesh(new ConeGeometry(0.055, 0.18, 4), furMaterial);
  earLeftMesh.rotation.z = -0.12;
  earLeft.add(earLeftMesh);

  const earRight = new Group();
  earRight.name = 'fox-ear-right';
  earRight.position.set(0.11, 0.12, -0.01);
  earRight.rotation.z = -0.12;
  const earRightMesh = new Mesh(new ConeGeometry(0.055, 0.18, 4), furMaterial);
  earRightMesh.rotation.z = 0.12;
  earRight.add(earRightMesh);
  head.add(earLeft, earRight);

  const tailRoot = new Group();
  tailRoot.name = 'fox-tail-root';
  tailRoot.position.set(0, 0.24, -0.28);
  tailRoot.rotation.x = -0.22;
  const tail = new Mesh(new SphereGeometry(0.11, 10, 10), furMaterial);
  tail.scale.set(0.82, 0.74, 2.2);
  tail.position.set(0, 0.12, -0.2);
  const tailTip = new Mesh(new SphereGeometry(0.06, 8, 8), creamMaterial);
  tailTip.position.set(0, 0.18, -0.42);
  tailTip.scale.set(1.1, 0.9, 1.28);
  const tailBand = new Mesh(new BoxGeometry(0.08, 0.08, 0.16), accentMaterial);
  tailBand.position.set(0, 0.08, -0.08);
  tailBand.rotation.x = 0.3;
  tailRoot.add(tail, tailTip, tailBand);

  for (const [x, z] of [
    [-0.1, -0.1],
    [0.1, -0.1],
    [-0.1, 0.18],
    [0.1, 0.18],
  ]) {
    const paw = new Mesh(new BoxGeometry(0.08, 0.18, 0.08), furMaterial.clone());
    paw.position.set(x, 0.06, z);
    paw.rotation.z = x < 0 ? 0.04 : -0.04;
    body.add(paw);
  }

  const collar = new Mesh(new SphereGeometry(0.045, 8, 8), accentMaterial);
  collar.scale.set(2, 0.45, 1.2);
  collar.position.set(0, 0.18, 0.24);
  body.add(collar);

  const nose = new Mesh(
    new BoxGeometry(0.04, 0.04, 0.04),
    new MeshStandardMaterial({
      color: '#382a29',
      roughness: 0.48,
    }),
  );
  nose.position.set(0, -0.03, 0.23);
  head.add(nose);

  group.add(body, head, tailRoot);
  applyShadowPolicy(group);

  return group;
}
