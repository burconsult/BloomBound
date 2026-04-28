import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  getCharacterRecipe,
  type CharacterVariant,
} from './CharacterRecipes';
import type { GardenerCharacterVisual } from './CharacterVisual';
import { applyShadowPolicy } from './PrefabFactory';
import {
  createImportedReviewFigure,
  type ImportedReviewFigure,
} from './ImportedReviewFigure';
import { getLiveCharacterImportModel } from './LiveCharacterImports';
import type { ImportedAssetRenderSpec } from './ImportedAssetCatalog';
import type { RegionStage } from '../world/types';

interface CharacterOptions {
  accent: string;
  variant: CharacterVariant;
}

interface CharacterMaterialBundle {
  bodyMaterials: MeshStandardMaterial[];
  accentMaterials: MeshStandardMaterial[];
  glowMaterials: MeshStandardMaterial[];
}

interface CharacterFallback extends CharacterMaterialBundle {
  group: Group;
}

interface FairyMotionNode {
  node: Object3D;
  position: Vector3;
  rotation: {
    x: number;
    y: number;
    z: number;
  };
  scale: Vector3;
}

interface FairyMotionRig {
  head: FairyMotionNode | null;
  faceRoot: FairyMotionNode | null;
  eyes: FairyMotionNode[];
  wingLeft: FairyMotionNode | null;
  wingRight: FairyMotionNode | null;
  skirt: FairyMotionNode | null;
  glow: FairyMotionNode | null;
}

interface NpcMotionRig {
  bodyRoot: FairyMotionNode | null;
  head: FairyMotionNode | null;
  faceRoot: FairyMotionNode | null;
  eyes: FairyMotionNode[];
  accessoryRoot: FairyMotionNode | null;
  accessoryNodes: FairyMotionNode[];
  speakerRoot: FairyMotionNode | null;
  speakerRing: FairyMotionNode | null;
}

export function createGardenerCharacter({
  accent,
  variant,
}: CharacterOptions): GardenerCharacterVisual {
  const isPlayer = variant === 'player';
  const group = new Group();
  const fallback = isPlayer ? createFallbackFairyBody() : createFallbackBody(variant);
  fallback.group.name = isPlayer ? 'player-body-root' : 'npc-body-root';
  const importedModel =
    !isPlayer
      ? getLiveCharacterImportModel(variant as Exclude<CharacterVariant, 'player'>)
      : null;
  const accentMaterials = [...fallback.accentMaterials];
  const bodyMaterials = [...fallback.bodyMaterials];
  const glowMaterials = [...fallback.glowMaterials];
  const blinkOffset = isPlayer ? 0.82 : variant.length * 0.57;
  let fairyRig = isPlayer ? resolveFairyRig(fallback.group) : null;
  let importedFigure: ImportedReviewFigure | null = null;
  let speaking = false;

  if (importedModel) {
    importedFigure = createImportedReviewFigure({
      ...withStationaryNpcAnimation(importedModel),
      bobAmplitude: 0,
      bobSpeed: 0,
      fallback: fallback.group,
    });
    group.add(importedFigure.group);
  } else {
    group.add(fallback.group);
  }

  if (!importedModel) {
    const accessory = createAccessoryVariant(variant, accent);
    accessory.group.name = isPlayer ? 'player-accent-root' : 'npc-accessory-root';
    group.add(accessory.group);
    accentMaterials.push(...accessory.accentMaterials);
    glowMaterials.push(...accessory.glowMaterials);
  }

  const speakerMarker = !isPlayer ? createSpeakerMarker(accent) : null;
  if (speakerMarker) {
    speakerMarker.group.visible = false;
    group.add(speakerMarker.group);
    accentMaterials.push(...speakerMarker.accentMaterials);
    glowMaterials.push(...speakerMarker.glowMaterials);
  }

  applyShadowPolicy(group);
  let npcRig = !isPlayer ? resolveNpcRig(group) : null;

  setAccent(accent);
  applyStage('blighted');
  setSpeaking(false);

  return {
    group,
    setAccent,
    applyStage,
    setSpeaking,
    updateMotion,
  };

  function setAccent(color: string): void {
    for (const material of accentMaterials) {
      material.color.set(color);
      material.emissive.set(color);
    }
    for (const material of glowMaterials) {
      material.color.set(color);
      material.emissive.set(color);
    }
  }

  function applyStage(stage: RegionStage): void {
    const tone =
      stage === 'blighted'
        ? { body: '#d9c9a9', glow: 0.78 }
        : stage === 'awakening'
          ? { body: '#f1e3bf', glow: 1.12 }
          : { body: '#fff1ce', glow: 1.52 };

    for (const material of bodyMaterials) {
      material.color.set(tone.body);
    }
    for (const material of glowMaterials) {
      material.emissiveIntensity = tone.glow;
    }
  }

  function setSpeaking(active: boolean): void {
    const wasSpeaking = speaking;
    speaking = active;
    if (speakerMarker) {
      speakerMarker.group.visible = active;
    }
    if (importedFigure && active && !wasSpeaking) {
      importedFigure.triggerInteraction();
    }
  }

  function updateMotion(
    elapsed: number,
    movementRatio: number,
    grounded: boolean,
    sprinting: boolean,
  ): void {
    if (!isPlayer) {
      group.position.y = 0;
      importedFigure?.update(elapsed);
      if (!npcRig) {
        npcRig = resolveNpcRig(group);
      }
      if (!npcRig) {
        return;
      }

      const profile = getNpcMotionProfile(variant);
      const swayPhase = elapsed * profile.swaySpeed;

      if (npcRig.bodyRoot) {
        npcRig.bodyRoot.node.position.y = npcRig.bodyRoot.position.y;
        npcRig.bodyRoot.node.rotation.z =
          npcRig.bodyRoot.rotation.z + Math.sin(swayPhase * 0.7) * profile.bodyTilt;
        npcRig.bodyRoot.node.rotation.y =
          npcRig.bodyRoot.rotation.y + Math.sin(swayPhase * 0.45) * profile.turnAmount;
      }
      if (npcRig.head) {
        npcRig.head.node.rotation.x =
          npcRig.head.rotation.x +
          Math.sin(elapsed * (speaking ? profile.talkSpeed * 1.1 : profile.swaySpeed * 0.9)) *
            (speaking ? 0.12 : 0.05);
        npcRig.head.node.rotation.y =
          npcRig.head.rotation.y + Math.sin(swayPhase * 0.8) * (speaking ? 0.12 : 0.06);
        npcRig.head.node.position.y = npcRig.head.position.y;
      }
      if (npcRig.faceRoot) {
        npcRig.faceRoot.node.position.x =
          npcRig.faceRoot.position.x + Math.sin(elapsed * 0.8 + blinkOffset) * 0.008;
        npcRig.faceRoot.node.position.y = npcRig.faceRoot.position.y;
      }
      applyBlinkToEyes(
        npcRig.eyes,
        computeBlinkOpen(elapsed, blinkOffset, speaking ? 0.28 : 0.1),
      );
      if (npcRig.accessoryRoot) {
        npcRig.accessoryRoot.node.rotation.z =
          npcRig.accessoryRoot.rotation.z + Math.sin(swayPhase * 1.1) * profile.accessoryTilt;
        npcRig.accessoryRoot.node.position.y = npcRig.accessoryRoot.position.y;
      }
      npcRig.accessoryNodes.forEach((node, index) => {
        node.node.rotation.z =
          node.rotation.z +
          Math.sin(elapsed * (profile.swaySpeed * 1.2 + index * 0.14)) *
            (profile.accessoryTilt * 0.8 + (speaking ? 0.04 : 0));
        node.node.position.y =
          node.position.y;
      });
      if (npcRig.speakerRoot) {
        npcRig.speakerRoot.node.position.y =
          npcRig.speakerRoot.position.y + 0.08 + Math.sin(elapsed * 4.8) * 0.04;
        npcRig.speakerRoot.node.scale.copy(npcRig.speakerRoot.scale).multiplyScalar(
          speaking ? 1 + Math.sin(elapsed * 5.6) * 0.08 : 0.001,
        );
      }
      if (npcRig.speakerRing) {
        npcRig.speakerRing.node.rotation.z =
          npcRig.speakerRing.rotation.z + elapsed * 0.85;
      }
      return;
    }

    const hover = grounded
      ? Math.sin(elapsed * (movementRatio > 0.05 ? 8.2 : 4.8)) *
        (0.014 + movementRatio * 0.028)
      : 0.07 + Math.sin(elapsed * 7.4) * 0.024;
    group.position.y = hover;

    if (!fairyRig) {
      return;
    }

    const flapSpeed = grounded
      ? sprinting
        ? 18
        : movementRatio > 0.05
          ? 13
          : 8
      : 20;
    const flapPhase = elapsed * flapSpeed;
    const flap = grounded
      ? 0.22 + movementRatio * 0.22 + Math.sin(flapPhase) * (0.12 + movementRatio * 0.16)
      : 0.44 + Math.sin(flapPhase) * 0.2;
    const bodySway = Math.sin(elapsed * (movementRatio > 0.05 ? 10 : 3.6)) *
      (0.02 + movementRatio * 0.025);

    if (fairyRig.wingLeft) {
      fairyRig.wingLeft.node.rotation.y =
        fairyRig.wingLeft.rotation.y - flap;
      fairyRig.wingLeft.node.rotation.z =
        fairyRig.wingLeft.rotation.z - 0.06 - movementRatio * 0.04;
    }
    if (fairyRig.wingRight) {
      fairyRig.wingRight.node.rotation.y =
        fairyRig.wingRight.rotation.y + flap;
      fairyRig.wingRight.node.rotation.z =
        fairyRig.wingRight.rotation.z + 0.06 + movementRatio * 0.04;
    }
    if (fairyRig.head) {
      fairyRig.head.node.rotation.x =
        fairyRig.head.rotation.x + 0.03 + Math.sin(elapsed * 2.8) * 0.03;
      fairyRig.head.node.rotation.y =
        fairyRig.head.rotation.y + bodySway * 1.2;
      fairyRig.head.node.rotation.z =
        fairyRig.head.rotation.z + Math.sin(elapsed * 4.2) * 0.018;
    }
    if (fairyRig.faceRoot) {
      fairyRig.faceRoot.node.position.x =
        fairyRig.faceRoot.position.x + Math.sin(elapsed * 0.9 + blinkOffset) * 0.01;
      fairyRig.faceRoot.node.position.y =
        fairyRig.faceRoot.position.y + Math.sin(elapsed * 1.8 + blinkOffset) * 0.004;
    }
    applyBlinkToEyes(
      fairyRig.eyes,
      computeBlinkOpen(elapsed, blinkOffset, movementRatio * 0.1),
    );
    if (fairyRig.skirt) {
      fairyRig.skirt.node.rotation.x =
        fairyRig.skirt.rotation.x + Math.sin(elapsed * 7 + movementRatio * 2) * 0.04;
      fairyRig.skirt.node.rotation.z =
        fairyRig.skirt.rotation.z + bodySway;
      fairyRig.skirt.node.scale.set(
        fairyRig.skirt.scale.x * (1 + movementRatio * 0.03),
        fairyRig.skirt.scale.y * (1 - movementRatio * 0.04),
        fairyRig.skirt.scale.z * (1 + movementRatio * 0.02),
      );
    }
    if (fairyRig.glow) {
      const glowPulse = 1 + Math.sin(elapsed * 5.2) * 0.08 + movementRatio * 0.06;
      fairyRig.glow.node.scale.copy(fairyRig.glow.scale).multiplyScalar(glowPulse);
      fairyRig.glow.node.rotation.y =
        fairyRig.glow.rotation.y + elapsed * 0.6;
    }
  }
}

function createFallbackBody(variant: Exclude<CharacterVariant, 'player'>): CharacterFallback {
  const group = new Group();
  const bodyMaterials: MeshStandardMaterial[] = [];
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];
  const recipe = getCharacterRecipe(variant);
  const profile = getNpcStyleProfile(variant);

  const coatMaterial = makeBodyMaterial(profile.coatColor);
  const headMaterial = makeBodyMaterial(profile.skinColor);
  const bootMaterial = makeBodyMaterial(profile.bootColor);
  const accentMaterial = makeAccentMaterial(profile.defaultAccent, 0.64);
  const glowMaterial = makeAccentMaterial(profile.defaultAccent, 1.2);

  const torso = new Mesh(new CylinderGeometry(0.34, 0.44, 1.02, 12), coatMaterial);
  torso.name = 'npc-torso';
  torso.position.y = 0.96;
  torso.scale.set(1, profile.bodyScaleY, 0.88);

  const coatHem = new Mesh(new CylinderGeometry(0.45, 0.56, 0.46, 12), coatMaterial.clone());
  coatHem.position.y = 0.48;
  coatHem.scale.set(1.04, profile.hemScaleY, 0.82);

  const head = new Mesh(new SphereGeometry(0.28, 18, 18), headMaterial);
  head.name = 'npc-head';
  head.position.y = 1.62;
  head.scale.set(1.02, profile.headScaleY, 0.96);

  const armLeft = new Mesh(new CylinderGeometry(0.08, 0.09, 0.72, 10), coatMaterial.clone());
  armLeft.position.set(-0.38, 0.98, 0.02);
  armLeft.rotation.z = profile.armSpread;
  const armRight = armLeft.clone();
  armRight.position.x = 0.38;
  armRight.rotation.z = -profile.armSpread;

  const legLeft = new Mesh(new CylinderGeometry(0.11, 0.12, 0.68, 10), bootMaterial);
  legLeft.position.set(-0.14, 0.16, 0.02);
  const legRight = legLeft.clone();
  legRight.position.x = 0.14;

  const scarf = new Mesh(new TorusGeometry(0.28, 0.06, 12, 24), accentMaterial);
  scarf.position.y = 1.2;
  scarf.rotation.x = Math.PI / 2;
  scarf.name = 'npc-necklace';

  const aura = new Mesh(new SphereGeometry(0.14, 12, 12), glowMaterial);
  aura.position.set(0, 1.02, 0.34);
  aura.scale.set(1.1, 0.72, 1.1);
  aura.name = 'npc-aura';

  const faceFeatures = createFaceFeatures(recipe.eyeShape, recipe.blushColor);
  faceFeatures.name = 'npc-face';
  faceFeatures.position.set(0, 1.58, 0.24);

  group.add(
    torso,
    coatHem,
    head,
    armLeft,
    armRight,
    legLeft,
    legRight,
    scarf,
    aura,
    faceFeatures,
  );
  bodyMaterials.push(
    coatMaterial,
    coatHem.material as MeshStandardMaterial,
    headMaterial,
    armLeft.material as MeshStandardMaterial,
    bootMaterial,
  );
  accentMaterials.push(accentMaterial);
  glowMaterials.push(glowMaterial);

  return {
    group,
    bodyMaterials,
    accentMaterials,
    glowMaterials,
  };
}

const STATIONARY_GESTURE_FALLBACKS = [
  'interact',
  'wave',
  'clapping',
  'female_clapping',
  'man_clapping',
  'idle_neutral',
  'female_standing',
  'man_standing',
  'idle',
];

function withStationaryNpcAnimation(
  spec: ImportedAssetRenderSpec,
): ImportedAssetRenderSpec {
  const ambientClipMatchers = filterStationaryClipMatchers(
    spec.ambientClipMatchers,
  );
  const interactionClipMatchers = filterStationaryClipMatchers(
    spec.interactionClipMatchers,
  );

  return {
    ...spec,
    ambientClipMatchers:
      ambientClipMatchers.length > 0
        ? ambientClipMatchers
        : STATIONARY_GESTURE_FALLBACKS,
    interactionClipMatchers:
      interactionClipMatchers.length > 0
        ? interactionClipMatchers
        : STATIONARY_GESTURE_FALLBACKS,
  };
}

function filterStationaryClipMatchers(matchers?: string[]): string[] {
  return (matchers ?? [])
    .filter((matcher) => {
      const normalized = matcher.toLowerCase();
      return !(
        normalized.includes('walk') ||
        normalized.includes('run') ||
        normalized.includes('gallop')
      );
    })
    .sort((a, b) => stationaryGesturePriority(a) - stationaryGesturePriority(b));
}

function stationaryGesturePriority(matcher: string): number {
  const normalized = matcher.toLowerCase();
  if (
    normalized.includes('interact') ||
    normalized.includes('wave') ||
    normalized.includes('clapping')
  ) {
    return 0;
  }
  if (normalized.includes('standing') || normalized.includes('idle')) {
    return 1;
  }
  return 2;
}

function createFallbackFairyBody(): CharacterFallback {
  const group = new Group();
  const bodyMaterials: MeshStandardMaterial[] = [];
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];
  const recipe = getCharacterRecipe('player');

  const dressMaterial = makeBodyMaterial(recipe.palette.body ?? '#f7ecff');
  const skinMaterial = makeBodyMaterial(recipe.palette.skin ?? '#f8dfc6');
  const hairMaterial = makeBodyMaterial(recipe.palette.hair ?? '#f2bedb');
  const bootMaterial = makeBodyMaterial(recipe.palette.boot ?? '#877894');
  const accentMaterial = makeAccentMaterial(recipe.palette.accent ?? '#8de3d0', 0.56);
  const glowMaterial = makeAccentMaterial(recipe.palette.glow ?? '#8de3d0', 1.28);

  const torso = new Mesh(new CylinderGeometry(0.28, 0.34, 0.76, 10), dressMaterial);
  torso.position.y = 1;
  torso.scale.z = 0.82;
  group.add(torso);

  const waist = new Mesh(new TorusGeometry(0.24, 0.03, 8, 18), accentMaterial);
  waist.position.y = 0.72;
  waist.rotation.x = Math.PI / 2;
  group.add(waist);

  const skirt = new Group();
  skirt.name = 'fairy-skirt';
  skirt.position.y = 0.58;
  const skirtCone = new Mesh(new ConeGeometry(0.46, 0.72, 6), dressMaterial.clone());
  skirtCone.scale.set(1, 0.92, 0.84);
  const petalFront = new Mesh(new SphereGeometry(0.12, 10, 10), accentMaterial.clone());
  petalFront.scale.set(0.8, 0.28, 1.52);
  petalFront.position.set(0, -0.16, 0.28);
  const petalLeft = petalFront.clone();
  petalLeft.position.set(-0.2, -0.14, 0.1);
  petalLeft.rotation.y = -0.8;
  const petalRight = petalFront.clone();
  petalRight.position.set(0.2, -0.14, 0.1);
  petalRight.rotation.y = 0.8;
  skirt.add(skirtCone, petalFront, petalLeft, petalRight);
  group.add(skirt);
  bodyMaterials.push(
    dressMaterial,
    skirtCone.material as MeshStandardMaterial,
  );
  accentMaterials.push(
    waist.material as MeshStandardMaterial,
    petalFront.material as MeshStandardMaterial,
  );

  for (const x of [-0.24, 0.24]) {
    const arm = new Mesh(new CylinderGeometry(0.055, 0.06, 0.56, 8), skinMaterial.clone());
    arm.position.set(x, 0.92, 0.05);
    arm.rotation.z = x < 0 ? 0.34 : -0.34;
    group.add(arm);

    const sleeve = new Mesh(new SphereGeometry(0.08, 10, 10), accentMaterial.clone());
    sleeve.position.set(x * 0.9, 1.08, 0.02);
    sleeve.scale.set(1.2, 0.7, 1);
    group.add(sleeve);
    accentMaterials.push(sleeve.material as MeshStandardMaterial);
  }

  for (const x of [-0.11, 0.11]) {
    const leg = new Mesh(new CylinderGeometry(0.075, 0.08, 0.54, 8), skinMaterial.clone());
    leg.position.set(x, 0.2, 0.05);
    group.add(leg);

    const boot = new Mesh(new BoxGeometry(0.14, 0.12, 0.24), bootMaterial.clone());
    boot.position.set(x, -0.02, 0.15);
    boot.rotation.x = -0.12;
    group.add(boot);
    bodyMaterials.push(boot.material as MeshStandardMaterial);
  }

  const head = new Group();
  head.name = 'fairy-head';
  head.position.set(0, 1.56, 0.04);
  const face = new Mesh(new SphereGeometry(0.28, 12, 12), skinMaterial);
  face.scale.set(1.02, 1.08, 0.96);
  const fringe = new Mesh(new SphereGeometry(0.23, 10, 10), hairMaterial);
  fringe.position.set(0, 0.14, 0.04);
  fringe.scale.set(1.16, 0.6, 1.04);
  const bunLeft = new Mesh(new SphereGeometry(0.07, 8, 8), hairMaterial.clone());
  bunLeft.position.set(-0.18, 0.08, -0.12);
  const bunRight = bunLeft.clone();
  bunRight.position.x = 0.18;
  const crown = new Mesh(new TorusGeometry(0.16, 0.02, 8, 18), accentMaterial.clone());
  crown.position.set(0, 0.28, 0);
  crown.rotation.x = Math.PI / 2;
  const crownGem = new Mesh(new SphereGeometry(0.05, 8, 8), glowMaterial.clone());
  crownGem.position.set(0, 0.28, 0.16);
  crownGem.scale.set(0.9, 1.4, 0.9);
  head.add(face, fringe, bunLeft, bunRight, crown, crownGem);
  group.add(head);
  bodyMaterials.push(
    face.material as MeshStandardMaterial,
    fringe.material as MeshStandardMaterial,
  );
  accentMaterials.push(crown.material as MeshStandardMaterial);
  glowMaterials.push(crownGem.material as MeshStandardMaterial);

  const wingLeft = new Group();
  wingLeft.name = 'fairy-wing-left';
  wingLeft.position.set(-0.22, 1.08, -0.16);
  wingLeft.rotation.y = -0.2;
  const wingLeftMesh = new Mesh(new BoxGeometry(0.02, 0.5, 0.34), glowMaterial.clone());
  wingLeftMesh.position.set(0, 0.06, -0.02);
  wingLeftMesh.rotation.set(0.24, 0, 0.24);
  const wingLeftTop = new Mesh(new BoxGeometry(0.02, 0.34, 0.22), glowMaterial.clone());
  wingLeftTop.position.set(0.02, 0.26, 0.02);
  wingLeftTop.rotation.set(0.36, 0, 0.34);
  wingLeft.add(wingLeftMesh, wingLeftTop);

  const wingRight = new Group();
  wingRight.name = 'fairy-wing-right';
  wingRight.position.set(0.22, 1.08, -0.16);
  wingRight.rotation.y = 0.2;
  const wingRightMesh = wingLeftMesh.clone();
  wingRightMesh.rotation.z = -0.24;
  const wingRightTop = wingLeftTop.clone();
  wingRightTop.position.x = -0.02;
  wingRightTop.rotation.z = -0.34;
  wingRight.add(wingRightMesh, wingRightTop);
  group.add(wingLeft, wingRight);
  glowMaterials.push(
    wingLeftMesh.material as MeshStandardMaterial,
    wingLeftTop.material as MeshStandardMaterial,
    wingRightMesh.material as MeshStandardMaterial,
    wingRightTop.material as MeshStandardMaterial,
  );

  const glow = new Group();
  glow.name = 'fairy-glow';
  glow.position.set(0, 1.14, 0.28);
  const glowOrb = new Mesh(new SphereGeometry(0.08, 8, 8), glowMaterial.clone());
  const glowRing = new Mesh(new TorusGeometry(0.14, 0.018, 8, 18), accentMaterial.clone());
  glowRing.rotation.x = Math.PI / 2;
  glow.add(glowOrb, glowRing);
  group.add(glow);
  glowMaterials.push(glowOrb.material as MeshStandardMaterial);
  accentMaterials.push(glowRing.material as MeshStandardMaterial);

  const faceFeatures = createFaceFeatures(recipe.eyeShape, recipe.blushColor, true);
  faceFeatures.name = 'fairy-face';
  faceFeatures.position.set(0, 1.56, 0.26);
  group.add(faceFeatures);

  applyShadowPolicy(group);

  return {
    group,
    bodyMaterials,
    accentMaterials,
    glowMaterials,
  };
}

function createAccessoryVariant(
  variant: CharacterVariant,
  accent: string,
): {
  group: Group;
  accentMaterials: MeshStandardMaterial[];
  glowMaterials: MeshStandardMaterial[];
} {
  const group = new Group();
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];
  const style = variant === 'player' ? null : getNpcStyleProfile(variant);
  const hairMaterial = new MeshStandardMaterial({
    color: style?.hairColor ?? '#7d654f',
    roughness: 0.72,
  });
  const accentMaterial = makeAccentMaterial(accent, 0.52);
  const glowMaterial = makeAccentMaterial(accent, 1.1);
  accentMaterials.push(accentMaterial);
  glowMaterials.push(glowMaterial);

  if (variant === 'player') {
    for (const [x, y, z, scale] of [
      [-0.26, 1.46, 0.16, 0.9],
      [0.22, 1.32, 0.22, 0.74],
      [0.08, 1.68, 0.08, 0.6],
    ]) {
      const mote = new Mesh(new SphereGeometry(0.05, 8, 8), glowMaterial.clone());
      mote.position.set(x, y, z);
      mote.scale.setScalar(scale);
      mote.name = 'player-accent';
      group.add(mote);
      glowMaterials.push(mote.material as MeshStandardMaterial);
    }

    const halo = new Mesh(new TorusGeometry(0.18, 0.016, 8, 18), accentMaterial.clone());
    halo.position.set(0, 1.92, 0);
    halo.rotation.x = Math.PI / 2;
    halo.name = 'player-accent';
    group.add(halo);
    accentMaterials.push(halo.material as MeshStandardMaterial);

    return {
      group,
      accentMaterials,
      glowMaterials,
    };
  }

  const crown = new Mesh(new SphereGeometry(0.23, 14, 14), hairMaterial);
  crown.position.set(0, 1.78, -0.02);
  crown.scale.set(1.04, style?.hairVolume ?? 0.72, 1.08);
  group.add(crown);

  if (style) {
    const fringe = new Mesh(new SphereGeometry(0.16, 10, 10), hairMaterial.clone());
    fringe.position.set(0, 1.68, 0.12);
    fringe.scale.set(1.15, 0.42, 0.84);
    group.add(fringe);

    const mantle = new Mesh(
      new TorusGeometry(0.28, 0.05, 10, 20),
      accentMaterial.clone(),
    );
    mantle.position.set(0, 1.16, 0.02);
    mantle.rotation.x = Math.PI / 2;
    mantle.scale.y = style.mantleScaleY;
    group.add(mantle);
    accentMaterials.push(mantle.material as MeshStandardMaterial);

    const crest = new Mesh(
      new SphereGeometry(0.08, 8, 8),
      glowMaterial.clone(),
    );
    crest.position.set(style.crestOffset.x, style.crestOffset.y, style.crestOffset.z);
    crest.scale.set(1.25, 0.46, 1);
    group.add(crest);
    glowMaterials.push(crest.material as MeshStandardMaterial);
  }

  switch (variant) {
    case 'ferrin':
      addFerrinProps(group, accentMaterial, glowMaterial, hairMaterial);
      break;
    case 'ember':
      addEmberProps(group, accentMaterial, glowMaterial);
      break;
    case 'lumen':
      addLumenProps(group, accentMaterial, glowMaterial, hairMaterial);
      break;
    case 'tavi':
      addTaviProps(group, accentMaterial, glowMaterial);
      break;
    case 'juniper':
      addJuniperProps(group, accentMaterial, glowMaterial);
      break;
    case 'rowan':
      addRowanProps(group, accentMaterial, glowMaterial, hairMaterial);
      break;
    case 'mira':
      addMiraProps(group, accentMaterial, glowMaterial);
      break;
    case 'sable':
      addSableProps(group, accentMaterial, glowMaterial);
      break;
  }

  const seen = new Set<MeshStandardMaterial>([...accentMaterials, ...glowMaterials]);
  group.traverse((child) => {
    const mesh = child as Mesh;
    const childMaterials = mesh.material;
    if (!childMaterials) {
      return;
    }

    const materials = Array.isArray(childMaterials) ? childMaterials : [childMaterials];
    for (const material of materials) {
      if (!(material instanceof MeshStandardMaterial) || seen.has(material)) {
        continue;
      }
      seen.add(material);
      if (material.emissiveIntensity >= 0.9) {
        glowMaterials.push(material);
      } else if (material.emissiveIntensity > 0) {
        accentMaterials.push(material);
      }
    }
  });

  return {
    group,
    accentMaterials,
    glowMaterials,
  };
}

function addFerrinProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
  hairMaterial: MeshStandardMaterial,
): void {
  const reedHat = new Mesh(new ConeGeometry(0.28, 0.18, 8), hairMaterial.clone());
  reedHat.position.set(0, 1.92, 0);
  reedHat.scale.y = 0.34;
  group.add(reedHat);

  const brim = new Mesh(new TorusGeometry(0.26, 0.03, 6, 18), accentMaterial.clone());
  brim.position.set(0, 1.82, 0);
  brim.rotation.x = Math.PI / 2;
  group.add(brim);

  const staff = new Mesh(new CylinderGeometry(0.03, 0.035, 0.92, 6), accentMaterial.clone());
  staff.position.set(-0.42, 0.74, 0.18);
  staff.rotation.z = 0.14;
  group.add(staff);

  const crest = new Mesh(new SphereGeometry(0.07, 8, 8), glowMaterial.clone());
  crest.position.set(-0.46, 1.18, 0.24);
  crest.scale.set(1.1, 0.5, 1.2);
  group.add(crest);

  const apron = new Mesh(new CylinderGeometry(0.22, 0.34, 0.62, 8), accentMaterial.clone());
  apron.position.set(0, 0.7, 0.24);
  apron.scale.set(1.1, 1, 0.46);
  group.add(apron);

  for (const [x, z] of [
    [-0.28, 1.98],
    [0.3, 1.94],
  ]) {
    const reed = new Mesh(new BoxGeometry(0.06, 0.42, 0.08), hairMaterial.clone());
    reed.position.set(x, 1.62, z * 0.1);
    reed.rotation.z = x < 0 ? 0.26 : -0.22;
    group.add(reed);
  }
}

function addEmberProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
): void {
  const scarf = new Mesh(new TorusGeometry(0.24, 0.045, 8, 18), accentMaterial.clone());
  scarf.position.set(0, 1.16, 0.02);
  scarf.rotation.x = Math.PI / 2;
  group.add(scarf);

  for (const [x, y, z] of [
    [-0.28, 1.2, 0.08],
    [0.24, 1.1, 0.14],
    [0.12, 0.92, 0.2],
  ]) {
    const ribbon = new Mesh(new BoxGeometry(0.04, 0.28, 0.12), accentMaterial.clone());
    ribbon.position.set(x, y, z);
    ribbon.rotation.z = x < 0 ? 0.22 : -0.18;
    group.add(ribbon);
  }

  const bell = new Mesh(new SphereGeometry(0.07, 8, 8), glowMaterial.clone());
  bell.position.set(0.24, 0.88, 0.18);
  bell.scale.set(0.9, 1.2, 0.9);
  group.add(bell);

  const shawl = new Mesh(new ConeGeometry(0.38, 0.68, 5), accentMaterial.clone());
  shawl.position.set(0, 1.16, -0.1);
  shawl.scale.set(1, 0.88, 0.5);
  group.add(shawl);

  for (const [x, y, z] of [
    [-0.34, 0.94, -0.08],
    [0.34, 1.02, -0.06],
  ]) {
    const flamePetal = new Mesh(new SphereGeometry(0.12, 8, 8), glowMaterial.clone());
    flamePetal.position.set(x, y, z);
    flamePetal.scale.set(0.7, 1.6, 0.6);
    group.add(flamePetal);
  }
}

function addLumenProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
  hairMaterial: MeshStandardMaterial,
): void {
  const hood = new Mesh(new SphereGeometry(0.24, 12, 12), hairMaterial.clone());
  hood.position.set(0, 1.8, 0.04);
  hood.scale.set(1.2, 0.76, 1.08);
  group.add(hood);

  for (const [x, y, z] of [
    [-0.26, 1.2, 0.14],
    [0.28, 1.28, 0.08],
    [0.04, 1.44, 0.2],
  ]) {
    const spore = new Mesh(new SphereGeometry(0.06, 8, 8), glowMaterial.clone());
    spore.position.set(x, y, z);
    group.add(spore);
  }

  const lantern = new Mesh(new SphereGeometry(0.08, 8, 8), accentMaterial.clone());
  lantern.position.set(-0.3, 0.94, 0.18);
  lantern.scale.set(0.92, 1.24, 0.92);
  group.add(lantern);

  const mantle = new Mesh(new SphereGeometry(0.32, 12, 12), accentMaterial.clone());
  mantle.position.set(0, 1.1, -0.12);
  mantle.scale.set(1.12, 0.74, 0.52);
  group.add(mantle);

  for (const [x, y, z] of [
    [-0.22, 1.02, -0.2],
    [0.2, 1.08, -0.18],
    [0.02, 0.88, -0.24],
  ]) {
    const mooncap = new Mesh(new SphereGeometry(0.09, 8, 8), hairMaterial.clone());
    mooncap.position.set(x, y, z);
    mooncap.scale.set(1.2, 0.42, 1);
    group.add(mooncap);
  }
}

function addTaviProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
): void {
  const cap = new Mesh(new ConeGeometry(0.24, 0.24, 10), accentMaterial.clone());
  cap.position.y = 1.93;
  cap.scale.y = 0.6;
  group.add(cap);

  const pennant = new Mesh(new BoxGeometry(0.05, 0.34, 0.24), accentMaterial.clone());
  pennant.position.set(0.32, 1.1, -0.1);
  pennant.rotation.z = -0.22;
  group.add(pennant);

  const glider = new Mesh(new TorusGeometry(0.18, 0.02, 6, 18), glowMaterial.clone());
  glider.position.set(0, 1.36, -0.16);
  glider.rotation.x = Math.PI / 2;
  group.add(glider);

  const sail = new Mesh(new BoxGeometry(0.06, 0.72, 0.44), accentMaterial.clone());
  sail.position.set(-0.38, 1.2, -0.14);
  sail.rotation.z = 0.3;
  group.add(sail);

  const tail = new Mesh(new BoxGeometry(0.05, 0.64, 0.24), accentMaterial.clone());
  tail.position.set(0.3, 0.86, -0.12);
  tail.rotation.z = -0.24;
  group.add(tail);
}

function addJuniperProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
): void {
  const flower = new Mesh(new SphereGeometry(0.1, 10, 10), glowMaterial.clone());
  flower.position.set(0.18, 1.82, 0.12);
  flower.scale.set(1.4, 0.45, 1.1);
  group.add(flower);

  const basket = new Mesh(new CylinderGeometry(0.12, 0.14, 0.18, 8), accentMaterial.clone());
  basket.position.set(-0.3, 0.76, 0.18);
  basket.scale.set(1, 0.72, 1);
  group.add(basket);

  const petal = new Mesh(new SphereGeometry(0.07, 8, 8), glowMaterial.clone());
  petal.position.set(-0.26, 0.96, 0.22);
  petal.scale.set(1.5, 0.4, 1);
  group.add(petal);

  const overskirt = new Mesh(new ConeGeometry(0.34, 0.56, 6), accentMaterial.clone());
  overskirt.position.set(0, 0.58, 0.06);
  overskirt.scale.set(1, 0.84, 0.82);
  group.add(overskirt);

  for (const [x, y, z] of [
    [-0.18, 1.9, 0.08],
    [0.16, 1.88, 0.1],
  ]) {
    const bloom = new Mesh(new SphereGeometry(0.08, 8, 8), glowMaterial.clone());
    bloom.position.set(x, y, z);
    bloom.scale.set(1.3, 0.4, 1);
    group.add(bloom);
  }
}

function addRowanProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
  hairMaterial: MeshStandardMaterial,
): void {
  const braid = new Mesh(new CylinderGeometry(0.04, 0.06, 0.34, 8), hairMaterial.clone());
  braid.position.set(-0.16, 1.52, -0.18);
  braid.rotation.z = 0.3;
  group.add(braid);

  const satchel = new Mesh(new BoxGeometry(0.2, 0.22, 0.12), accentMaterial.clone());
  satchel.position.set(0.28, 0.8, -0.14);
  satchel.rotation.z = -0.16;
  group.add(satchel);

  const compass = new Mesh(new TorusGeometry(0.08, 0.016, 6, 16), glowMaterial.clone());
  compass.position.set(0.2, 1.04, 0.24);
  compass.rotation.x = Math.PI / 2;
  group.add(compass);

  const mapCape = new Mesh(new BoxGeometry(0.48, 0.62, 0.06), accentMaterial.clone());
  mapCape.position.set(-0.04, 1.06, -0.18);
  mapCape.rotation.x = 0.16;
  mapCape.rotation.z = -0.08;
  group.add(mapCape);

  const tuft = new Mesh(new SphereGeometry(0.07, 8, 8), hairMaterial.clone());
  tuft.position.set(0.18, 1.66, -0.14);
  tuft.scale.set(0.8, 1.4, 0.8);
  group.add(tuft);
}

function addMiraProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
): void {
  const ribbonFlower = new Mesh(new SphereGeometry(0.1, 10, 10), glowMaterial.clone());
  ribbonFlower.position.set(0.18, 1.82, 0.12);
  ribbonFlower.scale.set(1.4, 0.45, 1.1);
  group.add(ribbonFlower);

  for (const [x, y, z] of [
    [-0.24, 1.32, 0.2],
    [0.26, 1.22, 0.22],
    [0.06, 1.52, 0.12],
  ]) {
    const ribbon = new Mesh(new TorusGeometry(0.08, 0.016, 6, 14), accentMaterial.clone());
    ribbon.position.set(x, y, z);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.rotation.z = x < 0 ? 0.24 : -0.22;
    group.add(ribbon);
  }

  const ribbonCape = new Mesh(new TorusGeometry(0.34, 0.05, 10, 20), accentMaterial.clone());
  ribbonCape.position.set(0, 1.02, -0.06);
  ribbonCape.rotation.x = Math.PI / 2;
  ribbonCape.scale.set(1.08, 1, 0.64);
  group.add(ribbonCape);

  const spool = new Mesh(new CylinderGeometry(0.06, 0.06, 0.26, 8), glowMaterial.clone());
  spool.position.set(-0.34, 0.88, 0.16);
  spool.rotation.z = 0.22;
  group.add(spool);
}

function addSableProps(
  group: Group,
  accentMaterial: MeshStandardMaterial,
  glowMaterial: MeshStandardMaterial,
): void {
  const lantern = new Mesh(new SphereGeometry(0.08, 10, 10), glowMaterial.clone());
  lantern.position.set(-0.24, 1.24, 0.16);
  group.add(lantern);

  const stave = new Mesh(new CylinderGeometry(0.028, 0.032, 0.92, 6), accentMaterial.clone());
  stave.position.set(0.38, 0.78, 0.12);
  stave.rotation.z = -0.12;
  group.add(stave);

  const keyRing = new Mesh(new TorusGeometry(0.09, 0.014, 6, 16), glowMaterial.clone());
  keyRing.position.set(0.42, 1.18, 0.16);
  keyRing.rotation.x = Math.PI / 2;
  group.add(keyRing);

  const mantle = new Mesh(new SphereGeometry(0.34, 12, 12), accentMaterial.clone());
  mantle.position.set(0, 1.14, -0.12);
  mantle.scale.set(1, 0.7, 0.48);
  group.add(mantle);

  const archHalo = new Mesh(new TorusGeometry(0.24, 0.022, 8, 18), glowMaterial.clone());
  archHalo.position.set(0, 1.96, -0.04);
  archHalo.rotation.x = Math.PI / 2;
  group.add(archHalo);
}

function resolveFairyRig(root: Object3D): FairyMotionRig | null {
  const head = resolveFairyNode(root, 'fairy-head');
  const faceRoot = resolveFairyNode(root, 'fairy-face');
  const eyes = resolveFaceEyes(root);
  const wingLeft = resolveFairyNode(root, 'fairy-wing-left');
  const wingRight = resolveFairyNode(root, 'fairy-wing-right');
  const skirt = resolveFairyNode(root, 'fairy-skirt');
  const glow = resolveFairyNode(root, 'fairy-glow');

  if (!head && !faceRoot && eyes.length === 0 && !wingLeft && !wingRight && !skirt && !glow) {
    return null;
  }

  return {
    head,
    faceRoot,
    eyes,
    wingLeft,
    wingRight,
    skirt,
    glow,
  };
}

function resolveFairyNode(root: Object3D, name: string): FairyMotionNode | null {
  const node = root.getObjectByName(name);
  if (!node) {
    return null;
  }

  return {
    node,
    position: node.position.clone(),
    rotation: {
      x: node.rotation.x,
      y: node.rotation.y,
      z: node.rotation.z,
    },
    scale: node.scale.clone(),
  };
}

function resolveNpcRig(root: Group): NpcMotionRig | null {
  const bodyRoot = resolveFairyNode(root, 'npc-body-root');
  const head = resolveFairyNode(root, 'npc-head');
  const faceRoot = resolveFairyNode(root, 'npc-face');
  const eyes = resolveFaceEyes(root);
  const accessoryRoot = resolveFairyNode(root, 'npc-accessory-root');
  const speakerRoot = resolveFairyNode(root, 'npc-speaker-marker');
  const speakerRing = resolveFairyNode(root, 'npc-speaker-ring');
  const accessoryNodes = accessoryRoot
    ? accessoryRoot.node.children.map((child) => ({
        node: child,
        position: child.position.clone(),
        rotation: {
          x: child.rotation.x,
          y: child.rotation.y,
          z: child.rotation.z,
        },
        scale: child.scale.clone(),
      }))
    : [];

  if (!bodyRoot && !accessoryRoot && !speakerRoot) {
    return null;
  }

  return {
    bodyRoot,
    head,
    faceRoot,
    eyes,
    accessoryRoot,
    accessoryNodes,
    speakerRoot,
    speakerRing,
  };
}

function resolveFaceEyes(root: Object3D): FairyMotionNode[] {
  return ['face-eye-left', 'face-eye-right']
    .map((name) => resolveFairyNode(root, name))
    .filter((node): node is FairyMotionNode => Boolean(node));
}

function getNpcMotionProfile(
  variant: Exclude<CharacterVariant, 'player'>,
): {
  swaySpeed: number;
  bodyLift: number;
  bodyTilt: number;
  accessoryTilt: number;
  turnAmount: number;
  talkSpeed: number;
  talkLift: number;
} {
  return getCharacterRecipe(variant).motion;
}

function getNpcStyleProfile(
  variant: Exclude<CharacterVariant, 'player'>,
): {
  coatColor: string;
  skinColor: string;
  bootColor: string;
  hairColor: string;
  defaultAccent: string;
  bodyScaleY: number;
  hemScaleY: number;
  headScaleY: number;
  armSpread: number;
  hairVolume: number;
  mantleScaleY: number;
  crestOffset: Vector3;
} {
  return getCharacterRecipe(variant).build;
}

function createFaceFeatures(
  eyeShape: 'round' | 'soft' | 'wide' | 'bright',
  blushColor: string,
  youthful = false,
): Group {
  const group = new Group();
  const eyeMaterial = new MeshStandardMaterial({
    color: youthful ? '#47365f' : '#4d3e3b',
    roughness: 0.4,
  });
  const blushMaterial = new MeshStandardMaterial({
    color: blushColor,
    roughness: 0.5,
    transparent: true,
    opacity: 0.84,
  });

  const eyeScale = eyeShape === 'wide'
    ? [0.05, 0.07]
    : eyeShape === 'bright'
      ? [0.042, 0.062]
      : eyeShape === 'soft'
        ? [0.036, 0.052]
        : [0.04, 0.058];

  for (const x of [-0.08, 0.08]) {
    const eye = new Mesh(new SphereGeometry(0.03, 10, 10), eyeMaterial);
    eye.name = x < 0 ? 'face-eye-left' : 'face-eye-right';
    eye.position.set(x, youthful ? 0.02 : 0.01, 0);
    eye.scale.set(eyeScale[0], eyeScale[1], 0.02);
    group.add(eye);

    const highlight = new Mesh(
      new SphereGeometry(0.012, 8, 8),
      new MeshStandardMaterial({
        color: '#fff8ef',
        emissive: new Color('#fff8ef'),
        emissiveIntensity: 0.08,
        roughness: 0.24,
      }),
    );
    highlight.position.set(x + (x < 0 ? -0.008 : 0.008), 0.036, 0.014);
    highlight.scale.set(1, 1.2, 0.6);
    group.add(highlight);
  }

  for (const x of [-0.12, 0.12]) {
    const blush = new Mesh(new SphereGeometry(0.026, 8, 8), blushMaterial.clone());
    blush.position.set(x, -0.05, -0.01);
    blush.scale.set(1.4, 0.5, 0.4);
    group.add(blush);
  }

  return group;
}

function computeBlinkOpen(
  elapsed: number,
  offset: number,
  extraLift: number,
): number {
  const phase = (elapsed * 0.42 + offset) % 3.6;
  const blink =
    phase > 2.96 && phase < 3.06
      ? 0.12
      : phase > 3.06 && phase < 3.14
        ? 0.4
        : phase > 3.16 && phase < 3.22
          ? 0.18
          : 1;
  return Math.min(1.08, blink + extraLift);
}

function applyBlinkToEyes(eyes: FairyMotionNode[], openness: number): void {
  for (const eye of eyes) {
    eye.node.scale.x = eye.scale.x;
    eye.node.scale.y = eye.scale.y * openness;
    eye.node.scale.z = eye.scale.z;
  }
}

function createSpeakerMarker(accent: string): {
  group: Group;
  accentMaterials: MeshStandardMaterial[];
  glowMaterials: MeshStandardMaterial[];
} {
  const group = new Group();
  group.name = 'npc-speaker-marker';
  group.position.set(0, 2.18, 0.04);
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];

  const ringMaterial = makeAccentMaterial(accent, 0.2);
  const pearlMaterial = makeAccentMaterial('#fff3cf', 1.2);
  const moteMaterial = makeAccentMaterial(accent, 0.9);
  accentMaterials.push(ringMaterial);
  glowMaterials.push(pearlMaterial, moteMaterial);

  const ring = new Mesh(
    new TorusGeometry(0.18, 0.018, 8, 18),
    ringMaterial,
  );
  ring.name = 'npc-speaker-ring';
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const pearl = new Mesh(
    new SphereGeometry(0.05, 8, 8),
    pearlMaterial,
  );
  pearl.position.set(0, 0.06, 0);
  pearl.scale.set(1, 1.3, 1);
  group.add(pearl);

  for (const [x, y, z] of [
    [-0.12, 0.02, 0],
    [0.12, 0.02, 0.02],
    [0, 0.14, 0.02],
  ]) {
    const mote = new Mesh(
      new SphereGeometry(0.028, 8, 8),
      moteMaterial.clone(),
    );
    mote.position.set(x, y, z);
    group.add(mote);
    glowMaterials.push(mote.material as MeshStandardMaterial);
  }

  return {
    group,
    accentMaterials,
    glowMaterials,
  };
}

function makeBodyMaterial(color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color,
    roughness: 0.7,
  });
}

function makeAccentMaterial(color: string, intensity: number): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color,
    emissive: new Color(color),
    emissiveIntensity: intensity,
    roughness: 0.28,
  });
}
