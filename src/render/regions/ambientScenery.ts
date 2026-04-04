import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { applyShadowPolicy } from '../../assets/PrefabFactory';
import {
  AMBIENT_SCENERY_SPECS,
  DISTANT_SET_DRESSING_SPECS,
  type AmbientScenerySpec,
  type DistantSetDressingSpec,
} from '../../content/layout/ambientScenery';

export interface AmbientSceneryRig {
  groups: Group[];
  accentMaterials: MeshStandardMaterial[];
  glowMaterials: MeshStandardMaterial[];
  tick(delta: number, elapsed: number, camera: PerspectiveCamera): void;
}

export function createAmbientScenery(
  scene: Scene,
): AmbientSceneryRig {
  const groups: Group[] = [];
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];

  for (const spec of AMBIENT_SCENERY_SPECS) {
    const group = createAmbientZone(spec);
    scene.add(group);
    groups.push(group);
    accentMaterials.push(...group.userData.accentMaterials);
    glowMaterials.push(...group.userData.glowMaterials);
  }

  for (const spec of DISTANT_SET_DRESSING_SPECS) {
    const group = createDistantSetDressing(spec);
    scene.add(group);
    groups.push(group);
    accentMaterials.push(...group.userData.accentMaterials);
    glowMaterials.push(...group.userData.glowMaterials);
  }

  return {
    groups,
    accentMaterials,
    glowMaterials,
    tick(_delta: number, elapsed: number, _camera: PerspectiveCamera) {
      for (const group of groups) {
        group.userData.tick?.(_delta, elapsed, _camera);
      }
    },
  };
}

function createAmbientZone(spec: AmbientScenerySpec): Group {
  const group = new Group();
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];
  const random = mulberry32(hashString(spec.id));

  for (let index = 0; index < spec.count; index += 1) {
    const child = createAmbientParticle(spec, random(), index);
    group.add(child);
    child.userData.baseHeight = child.position.y;
    if (child.userData.accentMaterial) {
      accentMaterials.push(child.userData.accentMaterial as MeshStandardMaterial);
    }
    if (child.userData.glowMaterial) {
      glowMaterials.push(child.userData.glowMaterial as MeshStandardMaterial);
    }
  }

  group.position.set(spec.center[0], spec.center[1], spec.center[2]);
  group.userData.accentMaterials = accentMaterials;
  group.userData.glowMaterials = glowMaterials;
  group.userData.tick = (_delta: number, elapsed: number) => {
    group.children.forEach((child, index) => {
      const node = child as Mesh;
      const phase = elapsed * (spec.speed[0] + index * 0.03) + index * 0.7;
      const radius = lerp(spec.radius[0], spec.radius[1], (index % 7) / 6);
      node.position.x = Math.cos(phase) * radius;
      node.position.z = Math.sin(phase * 0.94 + index * 0.16) * radius;
      node.position.y =
        (node.userData.baseHeight as number) + Math.sin(phase * 1.3) * 0.34;
      node.rotation.z = Math.sin(phase * 1.8) * 0.22;
    });
  };
  applyShadowPolicy(group);
  return group;
}

function createAmbientParticle(
  spec: AmbientScenerySpec,
  randomValue: number,
  index: number,
): Mesh {
  const baseColor = spec.kind === 'spirits' ? spec.glow : spec.accent;
  const glowMaterial = new MeshStandardMaterial({
    color: baseColor,
    emissive: new Color(spec.glow),
    emissiveIntensity: spec.kind === 'spirits' ? 0.8 : 0.32,
    roughness: 0.18,
    transparent: true,
    opacity: spec.opacity,
    side: DoubleSide,
  });
  const accentMaterial = new MeshStandardMaterial({
    color: spec.accent,
    emissive: new Color(spec.glow),
    emissiveIntensity: 0.2,
    roughness: 0.26,
    transparent: true,
    opacity: spec.opacity,
  });
  const size = lerp(spec.size[0], spec.size[1], randomValue);

  let mesh: Mesh;
  switch (spec.kind) {
    case 'birds':
      mesh = new Mesh(new ConeGeometry(size, size * 2.4, 5), accentMaterial);
      mesh.rotation.x = Math.PI / 2;
      mesh.userData.accentMaterial = accentMaterial;
      break;
    case 'butterflies':
      mesh = new Mesh(new PlaneGeometry(size * 1.4, size * 0.92), accentMaterial);
      mesh.userData.accentMaterial = accentMaterial;
      break;
    case 'fireflies':
      mesh = new Mesh(new SphereGeometry(size, 8, 8), glowMaterial);
      mesh.userData.glowMaterial = glowMaterial;
      break;
    case 'spirits':
      mesh = new Mesh(new SphereGeometry(size * 1.6, 10, 10), glowMaterial);
      mesh.scale.set(1.1, 1.6, 1);
      mesh.userData.glowMaterial = glowMaterial;
      break;
    case 'sails':
      mesh = new Mesh(new PlaneGeometry(size * 3.2, size * 5.4), accentMaterial);
      mesh.userData.accentMaterial = accentMaterial;
      break;
    case 'arches':
      mesh = new Mesh(new TorusGeometry(size * 2.3, size * 0.24, 10, 24), accentMaterial);
      mesh.rotation.x = Math.PI / 2;
      mesh.userData.accentMaterial = accentMaterial;
      break;
  }

  mesh.position.set(
    Math.cos(index * 0.8) * spec.radius[0] * 0.4,
    lerp(spec.height[0], spec.height[1], (index % 5) / 4),
    Math.sin(index * 0.72) * spec.radius[0] * 0.4,
  );
  return mesh;
}

function createDistantSetDressing(spec: DistantSetDressingSpec): Group {
  const group = new Group();
  const accentMaterials: MeshStandardMaterial[] = [];
  const glowMaterials: MeshStandardMaterial[] = [];

  switch (spec.kind) {
    case 'arch':
      addArchSilhouette(group, spec, accentMaterials);
      break;
    case 'sail':
      addRidgeSails(group, spec, accentMaterials);
      break;
    case 'spire':
      addDistantSpire(group, spec, accentMaterials);
      break;
    case 'treeLine':
      addTreeLine(group, spec, accentMaterials);
      break;
  }

  group.position.set(spec.position[0], spec.position[1], spec.position[2]);
  group.userData.accentMaterials = accentMaterials;
  group.userData.glowMaterials = glowMaterials;
  group.userData.tick = (_delta: number, elapsed: number) => {
    group.rotation.y = Math.sin(elapsed * 0.02) * 0.06;
    group.children.forEach((child, index) => {
      const node = child as Mesh;
      node.position.y =
        (node.userData.baseY as number) + Math.sin(elapsed * 0.5 + index) * 0.04;
    });
  };
  applyShadowPolicy(group);
  return group;
}

function addArchSilhouette(
  group: Group,
  spec: DistantSetDressingSpec,
  accentMaterials: MeshStandardMaterial[],
): void {
  const stone = new MeshStandardMaterial({
    color: spec.accent,
    emissive: new Color(spec.glow),
    emissiveIntensity: 0.06,
    transparent: true,
    opacity: spec.opacity,
    roughness: 0.96,
  });
  accentMaterials.push(stone);

  const base = new Mesh(new CylinderGeometry(1.8, 2.2, 0.28, 8), stone);
  base.position.y = 0.14;
  group.add(base);

  const arch = new Mesh(new TorusGeometry(1.9, 0.18, 8, 20, Math.PI), stone.clone());
  arch.position.y = 2.2;
  arch.rotation.z = Math.PI;
  group.add(arch);

  const crown = new Mesh(new SphereGeometry(0.36, 8, 8), stone.clone());
  crown.position.y = 4.2;
  group.add(crown);

  for (const x of [-1.2, -0.34, 0.34, 1.2]) {
    const pillar = new Mesh(
      new CylinderGeometry(0.16, 0.22, 4.4, 6),
      stone.clone(),
    );
    pillar.position.set(x, 2.2, 0);
    group.add(pillar);
  }
}

function addRidgeSails(
  group: Group,
  spec: DistantSetDressingSpec,
  accentMaterials: MeshStandardMaterial[],
): void {
  const postMaterial = new MeshStandardMaterial({
    color: spec.accent,
    emissive: new Color(spec.glow),
    emissiveIntensity: 0.08,
    transparent: true,
    opacity: spec.opacity,
    roughness: 0.84,
  });
  accentMaterials.push(postMaterial);

  for (const x of [-1.6, 0, 1.6]) {
    const post = new Mesh(new CylinderGeometry(0.1, 0.14, 5.8, 8), postMaterial.clone());
    post.position.set(x, 2.9, 0);
    group.add(post);

    const sail = new Mesh(new PlaneGeometry(1.28, 3.6), postMaterial.clone());
    sail.position.set(x + 0.36, 3.2, 0.08);
    sail.rotation.y = x < 0 ? 0.2 : -0.2;
    sail.rotation.z = x < 0 ? -0.08 : 0.08;
    group.add(sail);
  }

  const cap = new Mesh(new TorusGeometry(1.24, 0.08, 8, 20), postMaterial.clone());
  cap.position.y = 6.1;
  cap.rotation.x = Math.PI / 2;
  group.add(cap);
}

function addDistantSpire(
  group: Group,
  spec: DistantSetDressingSpec,
  accentMaterials: MeshStandardMaterial[],
): void {
  const material = new MeshStandardMaterial({
    color: spec.accent,
    emissive: new Color(spec.glow),
    emissiveIntensity: 0.08,
    transparent: true,
    opacity: spec.opacity,
    roughness: 0.92,
  });
  accentMaterials.push(material);

  const spire = new Mesh(new ConeGeometry(0.92, 6.2, 7), material);
  spire.position.y = 3.1;
  group.add(spire);

  const ring = new Mesh(new TorusGeometry(1.1, 0.06, 8, 20), material.clone());
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 5.2;
  group.add(ring);
}

function addTreeLine(
  group: Group,
  spec: DistantSetDressingSpec,
  accentMaterials: MeshStandardMaterial[],
): void {
  const trunkMaterial = new MeshStandardMaterial({
    color: spec.accent,
    roughness: 0.96,
    transparent: true,
    opacity: spec.opacity,
  });
  accentMaterials.push(trunkMaterial);

  for (const x of [-2.4, -1.4, -0.2, 1.2, 2.3]) {
    const trunk = new Mesh(new CylinderGeometry(0.12, 0.18, 3.6, 6), trunkMaterial.clone());
    trunk.position.set(x, 1.8, 0);
    group.add(trunk);

    const canopy = new Mesh(
      new SphereGeometry(0.72, 10, 10),
      trunkMaterial.clone(),
    );
    canopy.position.set(x, 3.4, 0.06);
    canopy.scale.set(1.1, 0.74, 0.9);
    group.add(canopy);
  }
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash *= 16777619;
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
