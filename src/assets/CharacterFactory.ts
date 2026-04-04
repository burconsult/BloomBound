import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { ModelLibrary } from './ModelLibrary';
import { applyShadowPolicy } from './PrefabFactory';
import type { RegionStage } from '../world/types';

export interface GardenerCharacterVisual {
  group: Group;
  setAccent(color: string): void;
  applyStage(stage: RegionStage): void;
}

interface CharacterOptions {
  accent: string;
  models: ModelLibrary;
  variant:
    | 'player'
    | 'ferrin'
    | 'ember'
    | 'lumen'
    | 'tavi'
    | 'juniper'
    | 'rowan'
    | 'mira'
    | 'sable';
}

export function createGardenerCharacter({
  accent,
  models,
  variant,
}: CharacterOptions): GardenerCharacterVisual {
  const group = new Group();
  const modelHolder = new Group();
  const fallback = createFallbackBody();
  const accentMaterials = fallback.accentMaterials;
  const bodyMaterials = fallback.bodyMaterials;
  const glowMaterials = fallback.glowMaterials;

  modelHolder.add(fallback.group);
  group.add(modelHolder);

  const accessory = createAccessoryVariant(variant, accent);
  group.add(accessory.group);
  accentMaterials.push(...accessory.accentMaterials);
  glowMaterials.push(...accessory.glowMaterials);

  applyShadowPolicy(group);
  setAccent(accent);
  applyStage('blighted');

  models.swapIn('gardenerBase', modelHolder, (instance) => {
    instance.scale.setScalar(0.98);
  }, { accent });

  return {
    group,
    setAccent,
    applyStage,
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
}

function createFallbackBody(): {
  group: Group;
  bodyMaterials: MeshStandardMaterial[];
  accentMaterials: MeshStandardMaterial[];
  glowMaterials: MeshStandardMaterial[];
} {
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

function createAccessoryVariant(
  variant: CharacterOptions['variant'],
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

  const crown = new Mesh(new SphereGeometry(0.23, 14, 14), hairMaterial);
  crown.position.set(0, 1.78, -0.02);
  crown.scale.set(1.04, 0.72, 1.08);
  group.add(crown);

  if (variant === 'player' || variant === 'juniper' || variant === 'mira') {
    const flower = new Mesh(new SphereGeometry(0.1, 10, 10), glowMaterial);
    flower.position.set(0.18, 1.82, 0.12);
    flower.scale.set(1.4, 0.45, 1.1);
    flower.name = 'player-accent';
    group.add(flower);
  }

  if (variant === 'ember' || variant === 'tavi') {
    const cap = new Mesh(new ConeGeometry(0.24, 0.24, 10), accentMaterial);
    cap.position.y = 1.93;
    cap.scale.y = 0.6;
    cap.name = 'player-accent';
    group.add(cap);
  }

  if (variant === 'lumen' || variant === 'sable') {
    const lantern = new Mesh(new SphereGeometry(0.08, 10, 10), glowMaterial.clone());
    lantern.position.set(-0.24, 1.24, 0.16);
    lantern.name = 'player-accent';
    group.add(lantern);
    glowMaterials.push(lantern.material as MeshStandardMaterial);
  }

  if (variant === 'ferrin' || variant === 'rowan') {
    const braid = new Mesh(new CylinderGeometry(0.04, 0.06, 0.34, 8), hairMaterial.clone());
    braid.position.set(-0.16, 1.52, -0.18);
    braid.rotation.z = 0.3;
    group.add(braid);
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
