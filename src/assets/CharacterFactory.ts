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
import type { ModelLibrary } from './ModelLibrary';
import { applyShadowPolicy } from './PrefabFactory';
import type { RegionStage } from '../world/types';

type CharacterVariant =
  | 'player'
  | 'ferrin'
  | 'ember'
  | 'lumen'
  | 'tavi'
  | 'juniper'
  | 'rowan'
  | 'mira'
  | 'sable';

interface CharacterOptions {
  accent: string;
  models: ModelLibrary;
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
  rotation: {
    x: number;
    y: number;
    z: number;
  };
  scale: Vector3;
}

interface FairyMotionRig {
  head: FairyMotionNode | null;
  wingLeft: FairyMotionNode | null;
  wingRight: FairyMotionNode | null;
  skirt: FairyMotionNode | null;
  glow: FairyMotionNode | null;
}

export interface GardenerCharacterVisual {
  group: Group;
  setAccent(color: string): void;
  applyStage(stage: RegionStage): void;
  updateMotion(
    elapsed: number,
    movementRatio: number,
    grounded: boolean,
    sprinting: boolean,
  ): void;
}

export function createGardenerCharacter({
  accent,
  models,
  variant,
}: CharacterOptions): GardenerCharacterVisual {
  const isPlayer = variant === 'player';
  const group = new Group();
  const modelHolder = new Group();
  const fallback = isPlayer ? createFallbackFairyBody() : createFallbackBody();
  const accentMaterials = [...fallback.accentMaterials];
  const bodyMaterials = [...fallback.bodyMaterials];
  const glowMaterials = [...fallback.glowMaterials];
  let runtimeAccentMaterials: MeshStandardMaterial[] = [];
  let runtimeBodyMaterials: MeshStandardMaterial[] = [];
  let runtimeGlowMaterials: MeshStandardMaterial[] = [];
  let fairyRig = isPlayer ? resolveFairyRig(fallback.group) : null;
  let currentAccent = accent;
  let currentStage: RegionStage = 'blighted';

  modelHolder.add(fallback.group);
  group.add(modelHolder);

  const accessory = createAccessoryVariant(variant, accent);
  group.add(accessory.group);
  accentMaterials.push(...accessory.accentMaterials);
  glowMaterials.push(...accessory.glowMaterials);

  applyShadowPolicy(group);

  const modelId = isPlayer ? 'playerFairy' : 'gardenerBase';
  const paletteBindings = isPlayer
    ? { accent, glow: accent }
    : { accent };

  models.swapIn(
    modelId,
    modelHolder,
    (instance) => {
      instance.scale.setScalar(isPlayer ? 1.02 : 0.98);
      const collected = collectCharacterMaterials(instance);
      runtimeBodyMaterials = collected.bodyMaterials;
      runtimeAccentMaterials = collected.accentMaterials;
      runtimeGlowMaterials = collected.glowMaterials;
      fairyRig = isPlayer ? resolveFairyRig(instance) : null;
      setAccent(currentAccent);
      applyStage(currentStage);
    },
    paletteBindings,
  );

  setAccent(accent);
  applyStage('blighted');

  return {
    group,
    setAccent,
    applyStage,
    updateMotion,
  };

  function setAccent(color: string): void {
    currentAccent = color;
    for (const material of [
      ...accentMaterials,
      ...runtimeAccentMaterials,
    ]) {
      material.color.set(color);
      material.emissive.set(color);
    }
    for (const material of [
      ...glowMaterials,
      ...runtimeGlowMaterials,
    ]) {
      material.color.set(color);
      material.emissive.set(color);
    }
  }

  function applyStage(stage: RegionStage): void {
    currentStage = stage;
    const tone =
      stage === 'blighted'
        ? { body: '#d9c9a9', glow: 0.78 }
        : stage === 'awakening'
          ? { body: '#f1e3bf', glow: 1.12 }
          : { body: '#fff1ce', glow: 1.52 };

    for (const material of [...bodyMaterials, ...runtimeBodyMaterials]) {
      material.color.set(tone.body);
    }
    for (const material of [...glowMaterials, ...runtimeGlowMaterials]) {
      material.emissiveIntensity = tone.glow;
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

function createFallbackBody(): CharacterFallback {
  const group = new Group();
  const bodyMaterials: MeshStandardMaterial[] = [];
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];

  const coatMaterial = makeBodyMaterial('#f1e3bf');
  const headMaterial = makeBodyMaterial('#f6ddb3');
  const bootMaterial = makeBodyMaterial('#625245');
  const accentMaterial = makeAccentMaterial('#8de3d0', 0.64);
  const glowMaterial = makeAccentMaterial('#8de3d0', 1.2);

  const torso = new Mesh(new CylinderGeometry(0.34, 0.44, 1.02, 12), coatMaterial);
  torso.position.y = 0.96;
  torso.scale.z = 0.88;

  const coatHem = new Mesh(new CylinderGeometry(0.45, 0.56, 0.46, 12), coatMaterial.clone());
  coatHem.position.y = 0.48;
  coatHem.scale.z = 0.82;

  const head = new Mesh(new SphereGeometry(0.28, 18, 18), headMaterial);
  head.position.y = 1.62;

  const armLeft = new Mesh(new CylinderGeometry(0.08, 0.09, 0.72, 10), coatMaterial.clone());
  armLeft.position.set(-0.38, 0.98, 0);
  armLeft.rotation.z = 0.16;
  const armRight = armLeft.clone();
  armRight.position.x = 0.38;
  armRight.rotation.z = -0.16;

  const legLeft = new Mesh(new CylinderGeometry(0.11, 0.12, 0.68, 10), bootMaterial);
  legLeft.position.set(-0.14, 0.16, 0.02);
  const legRight = legLeft.clone();
  legRight.position.x = 0.14;

  const scarf = new Mesh(new TorusGeometry(0.28, 0.06, 12, 24), accentMaterial);
  scarf.position.y = 1.2;
  scarf.rotation.x = Math.PI / 2;
  scarf.name = 'player-accent';

  const aura = new Mesh(new SphereGeometry(0.14, 12, 12), glowMaterial);
  aura.position.set(0, 1.02, 0.34);
  aura.name = 'player-accent';

  group.add(torso, coatHem, head, armLeft, armRight, legLeft, legRight, scarf, aura);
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

function createFallbackFairyBody(): CharacterFallback {
  const group = new Group();
  const bodyMaterials: MeshStandardMaterial[] = [];
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];

  const dressMaterial = makeBodyMaterial('#f7ecff');
  const skinMaterial = makeBodyMaterial('#f8dfc6');
  const hairMaterial = makeBodyMaterial('#f2bedb');
  const bootMaterial = makeBodyMaterial('#877894');
  const accentMaterial = makeAccentMaterial('#8de3d0', 0.56);
  const glowMaterial = makeAccentMaterial('#8de3d0', 1.28);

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
  const hairMaterial = new MeshStandardMaterial({
    color: '#7d654f',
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
  crown.scale.set(1.04, 0.72, 1.08);
  group.add(crown);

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
}

function collectCharacterMaterials(root: Object3D): CharacterMaterialBundle {
  const bodyMaterials: MeshStandardMaterial[] = [];
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];
  const seen = new Set<MeshStandardMaterial>();

  root.traverse((child) => {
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

      if (material.name === 'slot:glow') {
        glowMaterials.push(material);
        continue;
      }
      if (material.name === 'slot:accent') {
        accentMaterials.push(material);
        continue;
      }
      bodyMaterials.push(material);
    }
  });

  return {
    bodyMaterials,
    accentMaterials,
    glowMaterials,
  };
}

function resolveFairyRig(root: Object3D): FairyMotionRig | null {
  const head = resolveFairyNode(root, 'fairy-head');
  const wingLeft = resolveFairyNode(root, 'fairy-wing-left');
  const wingRight = resolveFairyNode(root, 'fairy-wing-right');
  const skirt = resolveFairyNode(root, 'fairy-skirt');
  const glow = resolveFairyNode(root, 'fairy-glow');

  if (!head && !wingLeft && !wingRight && !skirt && !glow) {
    return null;
  }

  return {
    head,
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
    rotation: {
      x: node.rotation.x,
      y: node.rotation.y,
      z: node.rotation.z,
    },
    scale: node.scale.clone(),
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
