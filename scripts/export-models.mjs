import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

class NodeFileReader {
  constructor() {
    this.result = null;
    this.error = null;
    this.onloadend = null;
    this.onerror = null;
  }

  readAsArrayBuffer(blob) {
    blob
      .arrayBuffer()
      .then((buffer) => {
        this.result = buffer;
        this.onloadend?.({ target: this });
      })
      .catch((error) => {
        this.error = error;
        this.onerror?.(error);
      });
  }

  readAsDataURL(blob) {
    blob
      .arrayBuffer()
      .then((buffer) => {
        const mimeType = blob.type || 'application/octet-stream';
        const base64 = Buffer.from(buffer).toString('base64');
        this.result = `data:${mimeType};base64,${base64}`;
        this.onloadend?.({ target: this });
      })
      .catch((error) => {
        this.error = error;
        this.onerror?.(error);
      });
  }
}

globalThis.FileReader = NodeFileReader;

const exporter = new GLTFExporter();

const MODEL_BUILDERS = {
  'bloom-lantern': buildBloomLantern,
  'gardener-base': buildGardenerBase,
  'player-fairy': buildPlayerFairy,
  'ferrin-guide': () => buildGuideHero('ferrin'),
  'ember-guide': () => buildGuideHero('ember'),
  'lumen-guide': () => buildGuideHero('lumen'),
  'tavi-guide': () => buildGuideHero('tavi'),
  'juniper-hero': () => buildGuideHero('juniper'),
  'rowan-hero': () => buildGuideHero('rowan'),
  'mira-hero': () => buildGuideHero('mira'),
  'sable-hero': () => buildGuideHero('sable'),
  'meadow-fox': buildMeadowFox,
  'meadow-cage': buildMeadowCage,
  'path-beacon': buildPathBeacon,
  'bloom-charm': buildBloomCharm,
};

const GUIDE_HERO_PROFILES = {
  ferrin: {
    name: 'FerrinGuide',
    coatColor: '#d8d6b7',
    trimColor: '#f6d09d',
    skinColor: '#f1ddb9',
    bootColor: '#675848',
    hairColor: '#6e5f4f',
    accentColor: '#ffd18f',
    glowColor: '#eafdfd',
    bodyScaleY: 1.06,
    hemScaleY: 0.88,
    headScaleY: 1.02,
    armSpread: 0.14,
    badgeLabel: 'waterkeeper',
    badgeColor: '#8de3d0',
  },
  ember: {
    name: 'EmberGuide',
    coatColor: '#f2d2af',
    trimColor: '#ffd0a0',
    skinColor: '#f6dfbf',
    bootColor: '#7a5342',
    hairColor: '#7a4f43',
    accentColor: '#ffb56c',
    glowColor: '#fff1d3',
    bodyScaleY: 0.98,
    hemScaleY: 1.06,
    headScaleY: 1.04,
    armSpread: 0.2,
    badgeLabel: 'songtender',
    badgeColor: '#ffb56c',
  },
  lumen: {
    name: 'LumenGuide',
    coatColor: '#d4ebdd',
    trimColor: '#bdf0cf',
    skinColor: '#f1e6cf',
    bootColor: '#536457',
    hairColor: '#4d5b4c',
    accentColor: '#8ff0b2',
    glowColor: '#e6fff6',
    bodyScaleY: 1,
    hemScaleY: 1.02,
    headScaleY: 1.1,
    armSpread: 0.12,
    badgeLabel: 'glowkeeper',
    badgeColor: '#8ff0b2',
  },
  tavi: {
    name: 'TaviGuide',
    coatColor: '#d7deee',
    trimColor: '#c6dbff',
    skinColor: '#f3dfc0',
    bootColor: '#5f6679',
    hairColor: '#5b6274',
    accentColor: '#b0d6ff',
    glowColor: '#edf8ff',
    bodyScaleY: 0.96,
    hemScaleY: 0.84,
    headScaleY: 0.98,
    armSpread: 0.22,
    badgeLabel: 'skyroute',
    badgeColor: '#b0d6ff',
  },
  juniper: {
    name: 'JuniperGuide',
    coatColor: '#f3e0c6',
    trimColor: '#ffe6cb',
    skinColor: '#f7e2cf',
    bootColor: '#86715d',
    hairColor: '#8b6c52',
    accentColor: '#ffb5c6',
    glowColor: '#fff6eb',
    bodyScaleY: 1.01,
    hemScaleY: 1.1,
    headScaleY: 1.06,
    armSpread: 0.16,
    badgeLabel: 'festival',
    badgeColor: '#ffb5c6',
  },
  rowan: {
    name: 'RowanGuide',
    coatColor: '#dff4df',
    trimColor: '#bfe8d6',
    skinColor: '#f2e4c7',
    bootColor: '#6d6d59',
    hairColor: '#54655f',
    accentColor: '#a1f1c4',
    glowColor: '#eefdf6',
    bodyScaleY: 1.03,
    hemScaleY: 0.94,
    headScaleY: 1.04,
    armSpread: 0.11,
    badgeLabel: 'wayfinder',
    badgeColor: '#a1f1c4',
  },
  mira: {
    name: 'MiraGuide',
    coatColor: '#e8d7fb',
    trimColor: '#f3e7ff',
    skinColor: '#f4decb',
    bootColor: '#7e6d8d',
    hairColor: '#9d6f98',
    accentColor: '#94ddff',
    glowColor: '#f8f2ff',
    bodyScaleY: 0.97,
    hemScaleY: 1.08,
    headScaleY: 1.01,
    armSpread: 0.18,
    badgeLabel: 'archive',
    badgeColor: '#94ddff',
  },
  sable: {
    name: 'SableGuide',
    coatColor: '#e9dbc0',
    trimColor: '#fff0c8',
    skinColor: '#efdabb',
    bootColor: '#6c5a46',
    hairColor: '#615045',
    accentColor: '#ffe38d',
    glowColor: '#fff9e4',
    bodyScaleY: 1.02,
    hemScaleY: 0.9,
    headScaleY: 1.03,
    armSpread: 0.14,
    badgeLabel: 'warden',
    badgeColor: '#ffe38d',
  },
};

function makeStandardMaterial(name, options) {
  return new THREE.MeshStandardMaterial({
    name,
    roughness: 0.52,
    metalness: 0.08,
    ...options,
  });
}

function makeSlotMaterial(slot, options) {
  return makeStandardMaterial(`slot:${slot}`, options);
}

function makeMesh(geometry, material, position, rotation) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) {
    mesh.position.set(...position);
  }
  if (rotation) {
    mesh.rotation.set(...rotation);
  }
  return mesh;
}

function buildBloomLantern() {
  const lantern = new THREE.Group();
  lantern.name = 'BloomLantern';

  const stemMaterial = makeStandardMaterial('stem', {
    color: '#7d6556',
    roughness: 0.82,
  });
  const metalMaterial = makeStandardMaterial('metal', {
    color: '#d1bf95',
    emissive: new THREE.Color('#f5dba2'),
    emissiveIntensity: 0.08,
    roughness: 0.28,
    metalness: 0.45,
  });
  const glassMaterial = makeSlotMaterial('glow', {
    color: '#f0fbff',
    emissive: new THREE.Color('#9de8ff'),
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.78,
    roughness: 0.12,
  });
  const petalMaterial = makeStandardMaterial('petal', {
    color: '#fff2d3',
    emissive: new THREE.Color('#ffd89e'),
    emissiveIntensity: 0.24,
    roughness: 0.22,
  });
  const crystalMaterial = makeSlotMaterial('glow', {
    color: '#fff8df',
    emissive: new THREE.Color('#ffd684'),
    emissiveIntensity: 1.2,
    roughness: 0.12,
  });
  const leafMaterial = makeStandardMaterial('leaf', {
    color: '#7e9460',
    emissive: new THREE.Color('#d8f1a8'),
    emissiveIntensity: 0.1,
    roughness: 0.7,
  });

  const base = makeMesh(
    new THREE.CylinderGeometry(0.46, 0.6, 0.26, 10),
    stemMaterial,
    [0, 0.14, 0],
  );
  lantern.add(base);

  const rootRing = makeMesh(
    new THREE.TorusGeometry(0.44, 0.06, 10, 24),
    metalMaterial,
    [0, 0.28, 0],
    [Math.PI / 2, 0, 0],
  );
  lantern.add(rootRing);

  for (const [x, z, rotation] of [
    [-0.2, -0.18, -0.8],
    [0.2, -0.18, 0.8],
    [-0.18, 0.2, -2.2],
    [0.18, 0.2, 2.2],
  ]) {
    const leaf = makeMesh(new THREE.SphereGeometry(0.2, 14, 14), leafMaterial, [x, 0.22, z]);
    leaf.scale.set(1.6, 0.36, 0.82);
    leaf.rotation.y = rotation;
    leaf.rotation.z = x < 0 ? -0.48 : 0.48;
    lantern.add(leaf);
  }

  for (const angle of [
    Math.PI / 4,
    (Math.PI * 3) / 4,
    (Math.PI * 5) / 4,
    (Math.PI * 7) / 4,
  ]) {
    const rail = makeMesh(
      new THREE.CylinderGeometry(0.045, 0.055, 1.78, 10),
      metalMaterial,
      [Math.cos(angle) * 0.26, 1.1, Math.sin(angle) * 0.26],
    );
    rail.rotation.z = Math.sin(angle) * 0.18;
    rail.rotation.x = Math.cos(angle) * 0.18;
    lantern.add(rail);
  }

  const waistRing = makeMesh(
    new THREE.TorusGeometry(0.38, 0.05, 10, 24),
    metalMaterial,
    [0, 0.98, 0],
    [Math.PI / 2, 0, 0],
  );
  lantern.add(waistRing);

  const lanternBody = makeMesh(
    new THREE.OctahedronGeometry(0.36, 1),
    glassMaterial,
    [0, 1.08, 0],
  );
  lanternBody.scale.set(1.08, 1.32, 1.08);
  lantern.add(lanternBody);

  const bloomCore = makeMesh(
    new THREE.OctahedronGeometry(0.18, 1),
    crystalMaterial,
    [0, 1.1, 0],
  );
  bloomCore.scale.set(0.9, 1.45, 0.9);
  lantern.add(bloomCore);

  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const petal = makeMesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      petalMaterial,
      [Math.cos(angle) * 0.28, 1.55, Math.sin(angle) * 0.28],
    );
    petal.scale.set(1.4, 0.42, 0.82);
    petal.rotation.y = angle;
    petal.rotation.z = 0.3;
    lantern.add(petal);
  }

  const crown = makeMesh(new THREE.ConeGeometry(0.3, 0.38, 6), metalMaterial, [0, 1.78, 0]);
  lantern.add(crown);

  const halo = makeMesh(
    new THREE.TorusGeometry(0.22, 0.035, 8, 20),
    metalMaterial,
    [0, 1.98, 0],
    [Math.PI / 2, 0, 0],
  );
  lantern.add(halo);

  const loop = makeMesh(
    new THREE.TorusGeometry(0.08, 0.02, 8, 16),
    metalMaterial,
    [0, 2.18, 0],
    [Math.PI / 2, 0, 0],
  );
  lantern.add(loop);

  for (const x of [-0.18, 0, 0.18]) {
    const cord = makeMesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.38, 6),
      metalMaterial,
      [x, 0.46, 0],
    );
    lantern.add(cord);

    const seed = makeMesh(new THREE.SphereGeometry(0.05, 10, 10), crystalMaterial, [x, 0.22, 0]);
    seed.scale.y = 1.4;
    lantern.add(seed);
  }

  return lantern;
}

function buildGardenerBase() {
  const group = new THREE.Group();
  group.name = 'GardenerBase';

  const coatMaterial = makeStandardMaterial('coat', {
    color: '#f0dec0',
    roughness: 0.72,
  });
  const trimMaterial = makeStandardMaterial('trim', {
    color: '#f8eccc',
    roughness: 0.42,
  });
  const skinMaterial = makeStandardMaterial('skin', {
    color: '#f4d7b2',
    roughness: 0.62,
  });
  const bootMaterial = makeStandardMaterial('boots', {
    color: '#655249',
    roughness: 0.82,
  });
  const hairMaterial = makeStandardMaterial('hair', {
    color: '#7e6653',
    roughness: 0.88,
  });
  const accentMaterial = makeSlotMaterial('accent', {
    color: '#8de3d0',
    emissive: new THREE.Color('#8de3d0'),
    emissiveIntensity: 0.3,
    roughness: 0.26,
  });

  const torso = makeMesh(new THREE.CylinderGeometry(0.34, 0.46, 1.02, 12), coatMaterial, [0, 0.96, 0]);
  torso.scale.z = 0.82;
  group.add(torso);

  const hem = makeMesh(new THREE.CylinderGeometry(0.47, 0.58, 0.52, 12), trimMaterial, [0, 0.42, 0]);
  hem.scale.z = 0.8;
  group.add(hem);

  const neckScarf = makeMesh(
    new THREE.TorusGeometry(0.27, 0.055, 10, 22),
    accentMaterial,
    [0, 1.22, 0.02],
    [Math.PI / 2, 0, 0],
  );
  group.add(neckScarf);

  const head = makeMesh(new THREE.SphereGeometry(0.28, 18, 18), skinMaterial, [0, 1.62, 0.02]);
  head.scale.y = 1.06;
  group.add(head);

  const fringe = makeMesh(new THREE.SphereGeometry(0.24, 14, 14), hairMaterial, [0, 1.77, -0.03]);
  fringe.scale.set(1.04, 0.58, 1.08);
  group.add(fringe);

  const bun = makeMesh(new THREE.SphereGeometry(0.11, 10, 10), hairMaterial, [0, 1.84, -0.2]);
  group.add(bun);

  for (const x of [-0.38, 0.38]) {
    const shoulder = makeMesh(new THREE.SphereGeometry(0.1, 12, 12), coatMaterial, [x, 1.22, 0]);
    shoulder.scale.set(1.2, 0.8, 1);
    group.add(shoulder);

    const arm = makeMesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.74, 10),
      coatMaterial.clone(),
      [x, 0.95, 0.02],
    );
    arm.rotation.z = x < 0 ? 0.2 : -0.2;
    group.add(arm);

    const hand = makeMesh(new THREE.SphereGeometry(0.075, 10, 10), skinMaterial, [x + (x < 0 ? -0.12 : 0.12), 0.62, 0.06]);
    hand.scale.set(0.9, 1.15, 0.8);
    group.add(hand);
  }

  for (const x of [-0.14, 0.14]) {
    const leg = makeMesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.7, 10),
      bootMaterial,
      [x, 0.18, 0.04],
    );
    group.add(leg);

    const boot = makeMesh(new THREE.BoxGeometry(0.18, 0.14, 0.32), bootMaterial, [x, 0.02, 0.12]);
    boot.rotation.x = -0.08;
    group.add(boot);
  }

  const satchel = makeMesh(new THREE.BoxGeometry(0.22, 0.24, 0.14), accentMaterial.clone(), [-0.3, 0.86, -0.18]);
  satchel.rotation.z = 0.14;
  group.add(satchel);

  const pendant = makeMesh(new THREE.OctahedronGeometry(0.08, 0), accentMaterial.clone(), [0, 0.92, 0.34]);
  pendant.scale.y = 1.25;
  group.add(pendant);

  return group;
}

function buildGuideHero(guideId) {
  const profile = GUIDE_HERO_PROFILES[guideId] ?? GUIDE_HERO_PROFILES.ember;
  const group = new THREE.Group();
  group.name = profile.name;

  const coatMaterial = makeStandardMaterial('coat', {
    color: profile.coatColor,
    roughness: 0.72,
  });
  const trimMaterial = makeStandardMaterial('trim', {
    color: profile.trimColor,
    roughness: 0.42,
  });
  const skinMaterial = makeStandardMaterial('skin', {
    color: profile.skinColor,
    roughness: 0.62,
  });
  const bootMaterial = makeStandardMaterial('boots', {
    color: profile.bootColor,
    roughness: 0.82,
  });
  const hairMaterial = makeStandardMaterial('hair', {
    color: profile.hairColor,
    roughness: 0.58,
  });
  const accentMaterial = makeSlotMaterial('accent', {
    color: profile.accentColor,
    emissive: new THREE.Color(profile.accentColor),
    emissiveIntensity: 0.32,
    roughness: 0.26,
  });
  const glowMaterial = makeSlotMaterial('glow', {
    color: profile.glowColor,
    emissive: new THREE.Color(profile.badgeColor),
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.86,
    roughness: 0.12,
  });

  const torso = makeMesh(
    new THREE.CylinderGeometry(0.34, 0.46, 1.02, 12),
    coatMaterial,
    [0, 0.96, 0],
  );
  torso.scale.set(1, profile.bodyScaleY, 0.82);
  group.add(torso);

  const hem = makeMesh(
    new THREE.CylinderGeometry(0.47, 0.58, 0.52, 12),
    trimMaterial,
    [0, 0.42, 0],
  );
  hem.scale.set(1, profile.hemScaleY, 0.8);
  group.add(hem);

  const neckScarf = makeMesh(
    new THREE.TorusGeometry(0.27, 0.055, 10, 22),
    accentMaterial,
    [0, 1.22, 0.02],
    [Math.PI / 2, 0, 0],
  );
  group.add(neckScarf);

  const head = makeMesh(
    new THREE.SphereGeometry(0.28, 18, 18),
    skinMaterial,
    [0, 1.62, 0.02],
  );
  head.scale.set(1.02, profile.headScaleY, 0.98);
  group.add(head);

  const fringe = makeMesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    hairMaterial,
    [0, 1.77, -0.03],
  );
  fringe.scale.set(1.04, 0.58, 1.08);
  group.add(fringe);

  const bun = makeMesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    hairMaterial,
    [0, 1.84, -0.2],
  );
  group.add(bun);

  for (const x of [-0.38, 0.38]) {
    const shoulder = makeMesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      coatMaterial,
      [x, 1.22, 0],
    );
    shoulder.scale.set(1.2, 0.8, 1);
    group.add(shoulder);

    const arm = makeMesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.74, 10),
      coatMaterial.clone(),
      [x, 0.95, 0.02],
    );
    arm.rotation.z = x < 0 ? profile.armSpread : -profile.armSpread;
    group.add(arm);

    const hand = makeMesh(
      new THREE.SphereGeometry(0.075, 10, 10),
      skinMaterial,
      [x + (x < 0 ? -0.12 : 0.12), 0.62, 0.06],
    );
    hand.scale.set(0.9, 1.15, 0.8);
    group.add(hand);
  }

  for (const x of [-0.14, 0.14]) {
    const leg = makeMesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.7, 10),
      bootMaterial,
      [x, 0.18, 0.04],
    );
    group.add(leg);

    const boot = makeMesh(
      new THREE.BoxGeometry(0.18, 0.14, 0.32),
      bootMaterial,
      [x, 0.02, 0.12],
    );
    boot.rotation.x = -0.08;
    group.add(boot);
  }

  const satchel = makeMesh(
    new THREE.BoxGeometry(0.22, 0.24, 0.14),
    accentMaterial.clone(),
    [-0.3, 0.86, -0.18],
  );
  satchel.rotation.z = 0.14;
  group.add(satchel);

  const pendant = makeMesh(
    new THREE.OctahedronGeometry(0.08, 0),
    accentMaterial.clone(),
    [0, 0.92, 0.34],
  );
  pendant.scale.y = 1.25;
  group.add(pendant);

  addGuideBadge(group, guideId, profile.badgeLabel, profile.badgeColor, glowMaterial, accentMaterial);
  addGuideAccessory(group, guideId, accentMaterial, glowMaterial);

  return group;
}

function addGuideBadge(
  group,
  guideId,
  badgeLabel,
  badgeColor,
  glowMaterial,
  accentMaterial,
) {
  const badgeRoot = new THREE.Group();
  badgeRoot.name = `${guideId}-badge`;
  badgeRoot.position.set(0.32, 1.18, 0.18);

  const badgeRing = makeMesh(
    new THREE.TorusGeometry(0.1, 0.018, 8, 18),
    accentMaterial.clone(),
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
  );
  const badgeGem = makeMesh(
    new THREE.OctahedronGeometry(0.04, 0),
    glowMaterial.clone(),
    [0, 0, 0.04],
  );
  badgeGem.scale.y = 1.4;
  badgeRoot.add(badgeRing, badgeGem);

  const badgeTag = makeMesh(
    new THREE.BoxGeometry(0.08, 0.24, 0.04),
    makeSlotMaterial('accent', {
      color: badgeColor,
      emissive: new THREE.Color(badgeColor),
      emissiveIntensity: 0.34,
      roughness: 0.22,
    }),
    [0.13, -0.06, 0],
  );
  badgeRoot.add(badgeTag);

  const charm = makeMesh(
    new THREE.SphereGeometry(0.03, 8, 8),
    glowMaterial.clone(),
    [0, 0.14, 0.06],
  );
  badgeRoot.add(charm);

  group.add(badgeRoot);
  void badgeLabel;
}

function addGuideAccessory(
  group,
  guideId,
  accentMaterial,
  glowMaterial,
) {
  const toneAccent = accentMaterial.clone();
  const toneGlow = glowMaterial.clone();

  switch (guideId) {
    case 'ferrin': {
      const reedStaff = makeMesh(
        new THREE.CylinderGeometry(0.03, 0.045, 1.04, 6),
        toneAccent,
        [-0.42, 0.74, 0.18],
      );
      reedStaff.rotation.z = 0.14;
      group.add(reedStaff);
      const waterOrb = makeMesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        toneGlow,
        [-0.46, 1.16, 0.26],
      );
      waterOrb.scale.set(1.1, 0.52, 1.2);
      group.add(waterOrb);
      break;
    }
    case 'ember': {
      const sash = makeMesh(
        new THREE.TorusGeometry(0.28, 0.045, 8, 18),
        toneAccent,
        [0, 1.16, 0.02],
        [Math.PI / 2, 0, 0],
      );
      group.add(sash);
      const flare = makeMesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        toneGlow,
        [0.34, 1.02, 0.18],
      );
      flare.scale.set(0.72, 1.5, 0.72);
      group.add(flare);
      break;
    }
    case 'lumen': {
      const lantern = makeMesh(
        new THREE.OctahedronGeometry(0.08, 0),
        toneGlow,
        [-0.3, 0.96, 0.18],
      );
      lantern.scale.set(1, 1.4, 1);
      group.add(lantern);
      const mantle = makeMesh(
        new THREE.SphereGeometry(0.28, 12, 12),
        toneAccent,
        [0, 1.14, -0.12],
      );
      mantle.scale.set(1.12, 0.72, 0.52);
      group.add(mantle);
      break;
    }
    case 'tavi': {
      const kite = makeMesh(
        new THREE.BoxGeometry(0.08, 0.74, 0.42),
        toneAccent,
        [-0.38, 1.24, -0.1],
      );
      kite.rotation.z = 0.28;
      group.add(kite);
      const pennant = makeMesh(
        new THREE.BoxGeometry(0.05, 0.62, 0.18),
        toneGlow,
        [0.34, 0.9, -0.1],
      );
      pennant.rotation.z = -0.24;
      group.add(pennant);
      break;
    }
    case 'juniper': {
      const basket = makeMesh(
        new THREE.CylinderGeometry(0.17, 0.22, 0.3, 8),
        toneAccent,
        [0.36, 0.82, -0.12],
      );
      basket.rotation.z = -0.18;
      group.add(basket);
      const blossom = makeMesh(
        new THREE.SphereGeometry(0.1, 8, 8),
        toneGlow,
        [0.36, 1.1, 0.18],
      );
      blossom.scale.set(1.15, 0.86, 1.15);
      group.add(blossom);
      break;
    }
    case 'rowan': {
      const compass = makeMesh(
        new THREE.TorusGeometry(0.14, 0.03, 8, 18),
        toneAccent,
        [-0.34, 1.0, 0.2],
        [Math.PI / 2, 0, 0],
      );
      group.add(compass);
      const mapRoll = makeMesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.62, 6),
        toneGlow,
        [0.36, 0.88, 0.18],
      );
      mapRoll.rotation.z = 0.28;
      group.add(mapRoll);
      break;
    }
    case 'mira': {
      const ribbonLoop = makeMesh(
        new THREE.TorusGeometry(0.16, 0.024, 8, 18),
        toneAccent,
        [0.34, 1.0, -0.08],
        [Math.PI / 2, 0, 0],
      );
      group.add(ribbonLoop);
      const spool = makeMesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.56, 8),
        toneGlow,
        [-0.34, 0.88, 0.12],
      );
      spool.rotation.z = -0.2;
      group.add(spool);
      break;
    }
    case 'sable': {
      const archKey = makeMesh(
        new THREE.TorusGeometry(0.12, 0.03, 8, 18, Math.PI * 1.2),
        toneAccent,
        [0.34, 1.02, 0.08],
        [Math.PI / 2, 0, 0],
      );
      group.add(archKey);
      const thresholdCharm = makeMesh(
        new THREE.OctahedronGeometry(0.06, 0),
        toneGlow,
        [-0.34, 0.88, 0.18],
      );
      thresholdCharm.scale.y = 1.35;
      group.add(thresholdCharm);
      break;
    }
  }
}

function buildPlayerFairy() {
  const group = new THREE.Group();
  group.name = 'PlayerFairy';

  const dressMaterial = makeStandardMaterial('dress', {
    color: '#f7ebff',
    roughness: 0.58,
  });
  const skinMaterial = makeStandardMaterial('skin', {
    color: '#f8dfc6',
    roughness: 0.62,
  });
  const hairMaterial = makeStandardMaterial('hair', {
    color: '#f2b9d9',
    roughness: 0.66,
  });
  const bootMaterial = makeStandardMaterial('boots', {
    color: '#8b7b98',
    roughness: 0.8,
  });
  const accentMaterial = makeSlotMaterial('accent', {
    color: '#8de3d0',
    emissive: new THREE.Color('#8de3d0'),
    emissiveIntensity: 0.26,
    roughness: 0.26,
  });
  const glowMaterial = makeSlotMaterial('glow', {
    color: '#f5fdff',
    emissive: new THREE.Color('#8de3d0'),
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.86,
    roughness: 0.12,
  });

  const torso = makeMesh(new THREE.CylinderGeometry(0.28, 0.34, 0.76, 8), dressMaterial, [0, 1, 0]);
  torso.scale.z = 0.82;
  group.add(torso);

  const waist = makeMesh(new THREE.TorusGeometry(0.24, 0.03, 8, 18), accentMaterial, [0, 0.72, 0], [Math.PI / 2, 0, 0]);
  group.add(waist);

  const skirt = new THREE.Group();
  skirt.name = 'fairy-skirt';
  skirt.position.set(0, 0.58, 0);
  const skirtCone = makeMesh(new THREE.ConeGeometry(0.46, 0.72, 6), dressMaterial.clone(), [0, 0, 0]);
  skirtCone.scale.set(1, 0.92, 0.84);
  const petalFront = makeMesh(new THREE.SphereGeometry(0.12, 8, 8), accentMaterial.clone(), [0, -0.14, 0.28]);
  petalFront.scale.set(0.8, 0.26, 1.5);
  const petalLeft = petalFront.clone();
  petalLeft.position.set(-0.2, -0.12, 0.1);
  petalLeft.rotation.y = -0.8;
  const petalRight = petalFront.clone();
  petalRight.position.set(0.2, -0.12, 0.1);
  petalRight.rotation.y = 0.8;
  skirt.add(skirtCone, petalFront, petalLeft, petalRight);
  group.add(skirt);

  const shoulderLeft = makeMesh(new THREE.SphereGeometry(0.08, 8, 8), dressMaterial.clone(), [-0.24, 1.12, 0]);
  shoulderLeft.scale.set(1.2, 0.75, 1);
  const shoulderRight = shoulderLeft.clone();
  shoulderRight.position.x = 0.24;
  group.add(shoulderLeft, shoulderRight);

  for (const x of [-0.28, 0.28]) {
    const arm = makeMesh(new THREE.CylinderGeometry(0.055, 0.06, 0.56, 8), skinMaterial, [x, 0.92, 0.05]);
    arm.rotation.z = x < 0 ? 0.34 : -0.34;
    group.add(arm);

    const sleeve = makeMesh(new THREE.SphereGeometry(0.08, 8, 8), accentMaterial.clone(), [x * 0.9, 1.08, 0.02]);
    sleeve.scale.set(1.2, 0.7, 1);
    group.add(sleeve);

    const hand = makeMesh(new THREE.SphereGeometry(0.06, 8, 8), skinMaterial.clone(), [x + (x < 0 ? -0.1 : 0.1), 0.65, 0.1]);
    hand.scale.set(0.9, 1.1, 0.82);
    group.add(hand);
  }

  for (const x of [-0.11, 0.11]) {
    const leg = makeMesh(new THREE.CylinderGeometry(0.075, 0.08, 0.54, 8), skinMaterial.clone(), [x, 0.2, 0.05]);
    group.add(leg);

    const boot = makeMesh(new THREE.BoxGeometry(0.14, 0.12, 0.24), bootMaterial, [x, -0.02, 0.15]);
    boot.rotation.x = -0.12;
    group.add(boot);
  }

  const head = new THREE.Group();
  head.name = 'fairy-head';
  head.position.set(0, 1.56, 0.04);
  const face = makeMesh(new THREE.SphereGeometry(0.28, 10, 10), skinMaterial, [0, 0, 0]);
  face.scale.set(1.02, 1.08, 0.96);
  const fringe = makeMesh(new THREE.SphereGeometry(0.23, 8, 8), hairMaterial, [0, 0.14, 0.04]);
  fringe.scale.set(1.16, 0.6, 1.04);
  const bunLeft = makeMesh(new THREE.SphereGeometry(0.07, 8, 8), hairMaterial.clone(), [-0.18, 0.08, -0.12]);
  const bunRight = bunLeft.clone();
  bunRight.position.x = 0.18;
  const crown = makeMesh(new THREE.TorusGeometry(0.16, 0.02, 8, 18), accentMaterial.clone(), [0, 0.28, 0], [Math.PI / 2, 0, 0]);
  const crownGem = makeMesh(new THREE.OctahedronGeometry(0.05, 0), glowMaterial.clone(), [0, 0.28, 0.16]);
  crownGem.scale.y = 1.4;
  head.add(face, fringe, bunLeft, bunRight, crown, crownGem);
  group.add(head);

  const wingLeft = new THREE.Group();
  wingLeft.name = 'fairy-wing-left';
  wingLeft.position.set(-0.22, 1.08, -0.16);
  wingLeft.rotation.y = -0.2;
  const wingLeftMesh = makeMesh(new THREE.BoxGeometry(0.02, 0.5, 0.34), glowMaterial, [0, 0.06, -0.02], [0.24, 0, 0.24]);
  wingLeftMesh.scale.set(1, 1, 1.08);
  const wingLeftTop = makeMesh(new THREE.BoxGeometry(0.02, 0.34, 0.22), glowMaterial.clone(), [0.02, 0.26, 0.02], [0.36, 0, 0.34]);
  wingLeft.add(wingLeftMesh, wingLeftTop);

  const wingRight = new THREE.Group();
  wingRight.name = 'fairy-wing-right';
  wingRight.position.set(0.22, 1.08, -0.16);
  wingRight.rotation.y = 0.2;
  const wingRightMesh = makeMesh(new THREE.BoxGeometry(0.02, 0.5, 0.34), glowMaterial.clone(), [0, 0.06, -0.02], [0.24, 0, -0.24]);
  wingRightMesh.scale.set(1, 1, 1.08);
  const wingRightTop = makeMesh(new THREE.BoxGeometry(0.02, 0.34, 0.22), glowMaterial.clone(), [-0.02, 0.26, 0.02], [0.36, 0, -0.34]);
  wingRight.add(wingRightMesh, wingRightTop);
  group.add(wingLeft, wingRight);

  const glow = new THREE.Group();
  glow.name = 'fairy-glow';
  glow.position.set(0, 1.14, 0.28);
  const glowOrb = makeMesh(new THREE.SphereGeometry(0.08, 8, 8), glowMaterial.clone(), [0, 0, 0]);
  const glowRing = makeMesh(new THREE.TorusGeometry(0.14, 0.018, 8, 18), accentMaterial.clone(), [0, 0, 0], [Math.PI / 2, 0, 0]);
  glow.add(glowOrb, glowRing);
  group.add(glow);

  for (const [x, y, z] of [
    [-0.18, 1.24, 0.28],
    [0.2, 1.08, 0.22],
    [0.12, 1.36, 0.12],
  ]) {
    const mote = makeMesh(new THREE.SphereGeometry(0.03, 6, 6), glowMaterial.clone(), [x, y, z]);
    group.add(mote);
  }

  return group;
}

function buildMeadowFox() {
  const group = new THREE.Group();
  group.name = 'MeadowFox';

  const furMaterial = makeStandardMaterial('fur', {
    color: '#f3a15d',
    roughness: 0.4,
  });
  const creamMaterial = makeStandardMaterial('cream', {
    color: '#fff2d8',
    roughness: 0.56,
  });
  const accentMaterial = makeSlotMaterial('accent', {
    color: '#ffc57b',
    emissive: new THREE.Color('#ffc57b'),
    emissiveIntensity: 0.22,
    roughness: 0.28,
  });
  const eyeMaterial = makeStandardMaterial('eyes', {
    color: '#473834',
    roughness: 0.72,
  });

  const body = new THREE.Group();
  body.name = 'fox-body';
  body.position.y = 0.24;

  const rump = makeMesh(new THREE.SphereGeometry(0.2, 8, 8), furMaterial, [0, 0.02, -0.1]);
  rump.scale.set(1.28, 0.88, 1.12);
  const shoulders = makeMesh(new THREE.SphereGeometry(0.18, 8, 8), furMaterial, [0, 0.04, 0.16]);
  shoulders.scale.set(1.16, 0.84, 1.12);
  const backStripe = makeMesh(new THREE.BoxGeometry(0.12, 0.08, 0.34), accentMaterial, [0, 0.15, 0.02]);
  backStripe.scale.x = 0.85;
  const chest = makeMesh(new THREE.SphereGeometry(0.13, 8, 8), creamMaterial, [0, -0.02, 0.22]);
  chest.scale.set(1.12, 0.8, 0.9);
  body.add(rump, shoulders, backStripe, chest);

  for (const [x, z] of [
    [-0.1, -0.12],
    [0.1, -0.12],
    [-0.1, 0.18],
    [0.1, 0.18],
  ]) {
    const leg = makeMesh(
      new THREE.BoxGeometry(0.09, 0.2, 0.09),
      furMaterial.clone(),
      [x, 0.06, z],
    );
    leg.rotation.z = x < 0 ? 0.04 : -0.04;
    body.add(leg);

    const paw = makeMesh(
      new THREE.BoxGeometry(0.095, 0.055, 0.12),
      creamMaterial,
      [x, -0.02, z + 0.01],
    );
    body.add(paw);
  }

  const collar = makeMesh(new THREE.TorusGeometry(0.12, 0.028, 8, 18), accentMaterial, [0, 0.16, 0.24], [Math.PI / 2, 0, 0]);
  body.add(collar);
  group.add(body);

  const head = new THREE.Group();
  head.name = 'fox-head';
  head.position.set(0, 0.38, 0.36);
  const skull = makeMesh(new THREE.SphereGeometry(0.18, 8, 8), furMaterial, [0, 0, 0]);
  skull.scale.set(1.08, 0.9, 0.96);
  const brow = makeMesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), furMaterial.clone(), [0, 0.06, 0.06]);
  brow.scale.z = 0.85;
  const muzzle = makeMesh(new THREE.ConeGeometry(0.1, 0.24, 4), creamMaterial, [0, -0.02, 0.16], [Math.PI / 2, 0, Math.PI / 4]);
  muzzle.scale.set(1, 1, 1.18);
  const cheekLeft = makeMesh(new THREE.SphereGeometry(0.06, 8, 8), creamMaterial, [-0.08, -0.03, 0.1]);
  cheekLeft.scale.set(1.18, 0.78, 0.92);
  const cheekRight = cheekLeft.clone();
  cheekRight.position.x = 0.08;
  const nose = makeMesh(new THREE.BoxGeometry(0.05, 0.04, 0.04), eyeMaterial, [0, -0.03, 0.26]);
  nose.rotation.x = -0.12;
  const eyeLeft = makeMesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMaterial, [-0.07, 0.025, 0.13]);
  const eyeRight = eyeLeft.clone();
  eyeRight.position.x = 0.07;
  const eyeSparkLeft = makeMesh(new THREE.SphereGeometry(0.01, 6, 6), creamMaterial, [-0.06, 0.035, 0.15]);
  const eyeSparkRight = eyeSparkLeft.clone();
  eyeSparkRight.position.x = 0.06;
  head.add(
    skull,
    brow,
    muzzle,
    cheekLeft,
    cheekRight,
    nose,
    eyeLeft,
    eyeRight,
    eyeSparkLeft,
    eyeSparkRight,
  );

  const earLeft = new THREE.Group();
  earLeft.name = 'fox-ear-left';
  earLeft.position.set(-0.12, 0.13, -0.01);
  earLeft.rotation.z = 0.14;
  const earLeftOuter = makeMesh(new THREE.ConeGeometry(0.06, 0.2, 4), furMaterial, [0, 0.06, 0], [0, 0, -0.08]);
  const earLeftInner = makeMesh(new THREE.ConeGeometry(0.03, 0.11, 4), creamMaterial, [0, 0.03, 0.02], [0, 0, -0.08]);
  earLeft.add(earLeftOuter, earLeftInner);

  const earRight = new THREE.Group();
  earRight.name = 'fox-ear-right';
  earRight.position.set(0.12, 0.13, -0.01);
  earRight.rotation.z = -0.14;
  const earRightOuter = makeMesh(new THREE.ConeGeometry(0.06, 0.2, 4), furMaterial, [0, 0.06, 0], [0, 0, 0.08]);
  const earRightInner = makeMesh(new THREE.ConeGeometry(0.03, 0.11, 4), creamMaterial, [0, 0.03, 0.02], [0, 0, 0.08]);
  earRight.add(earRightOuter, earRightInner);
  head.add(earLeft, earRight);
  group.add(head);

  const tailRoot = new THREE.Group();
  tailRoot.name = 'fox-tail-root';
  tailRoot.position.set(0, 0.26, -0.3);
  tailRoot.rotation.x = -0.28;
  const tailBase = makeMesh(new THREE.SphereGeometry(0.1, 8, 8), furMaterial, [0, 0.08, -0.08]);
  tailBase.scale.set(0.9, 0.7, 1.24);
  const tailPlume = makeMesh(new THREE.SphereGeometry(0.12, 8, 8), furMaterial, [0, 0.16, -0.24]);
  tailPlume.scale.set(0.9, 0.74, 1.94);
  const tailTip = makeMesh(new THREE.SphereGeometry(0.07, 8, 8), creamMaterial, [0, 0.22, -0.42]);
  tailTip.scale.set(1.08, 0.86, 1.32);
  const tailRibbon = makeMesh(new THREE.BoxGeometry(0.08, 0.07, 0.16), accentMaterial, [0, 0.09, -0.08]);
  tailRibbon.rotation.x = 0.28;
  tailRoot.add(tailBase, tailPlume, tailTip, tailRibbon);
  group.add(tailRoot);

  return group;
}

function buildMeadowCage() {
  const group = new THREE.Group();
  group.name = 'MeadowCage';

  const frameMaterial = makeStandardMaterial('frame', {
    color: '#876950',
    roughness: 0.82,
  });
  const metalMaterial = makeStandardMaterial('metal', {
    color: '#cdb184',
    emissive: new THREE.Color('#ffc57b'),
    emissiveIntensity: 0.12,
    roughness: 0.28,
    metalness: 0.3,
  });
  const accentMaterial = makeSlotMaterial('accent', {
    color: '#ffc57b',
    emissive: new THREE.Color('#ffc57b'),
    emissiveIntensity: 0.34,
    roughness: 0.24,
  });
  const roofMaterial = makeStandardMaterial('roof', {
    color: '#5c433d',
    roughness: 0.92,
  });

  const floor = makeMesh(new THREE.BoxGeometry(2.32, 0.14, 1.76), frameMaterial, [0, 0.07, 0]);
  group.add(floor);

  const skidLeft = makeMesh(new THREE.BoxGeometry(2.38, 0.12, 0.16), roofMaterial, [0, 0.02, -0.72]);
  const skidRight = skidLeft.clone();
  skidRight.position.z = 0.72;
  group.add(skidLeft, skidRight);

  for (const [x, z] of [
    [-1.08, -0.78],
    [1.08, -0.78],
    [-1.08, 0.78],
    [1.08, 0.78],
  ]) {
    const post = makeMesh(new THREE.CylinderGeometry(0.06, 0.075, 1.46, 8), frameMaterial, [x, 0.8, z]);
    group.add(post);
  }

  const roof = makeMesh(new THREE.BoxGeometry(2.34, 0.14, 1.82), roofMaterial, [0, 1.52, 0]);
  group.add(roof);

  for (const [x, rotationZ] of [
    [-0.94, -0.16],
    [0.94, 0.16],
  ]) {
    const brace = makeMesh(new THREE.BoxGeometry(0.12, 1.34, 0.12), frameMaterial, [x, 0.8, 0]);
    brace.rotation.z = rotationZ;
    group.add(brace);
  }

  for (const x of [-0.56, 0, 0.56]) {
    const rib = makeMesh(new THREE.CylinderGeometry(0.03, 0.03, 1.34, 6), metalMaterial, [x, 0.78, 0.86]);
    rib.rotation.x = Math.PI / 2;
    group.add(rib);

    const backRib = rib.clone();
    backRib.position.z = -0.86;
    group.add(backRib);
  }

  for (const z of [-0.54, -0.18, 0.18, 0.54]) {
    const sideBarLeft = makeMesh(new THREE.CylinderGeometry(0.028, 0.028, 1.24, 6), metalMaterial, [-1.02, 0.78, z]);
    sideBarLeft.rotation.z = Math.PI / 2;
    const sideBarRight = sideBarLeft.clone();
    sideBarRight.position.x = 1.02;
    group.add(sideBarLeft, sideBarRight);
  }

  const doorHinge = new THREE.Group();
  doorHinge.name = 'cage-door-hinge';
  doorHinge.position.set(1.08, 0.12, 0);

  const doorFrame = makeMesh(new THREE.BoxGeometry(0.08, 1.34, 1.52), metalMaterial, [0, 0.67, 0]);
  const doorSeal = makeMesh(new THREE.TorusGeometry(0.22, 0.035, 8, 18), accentMaterial, [-0.06, 0.82, 0], [Math.PI / 2, Math.PI / 2, 0]);
  const latch = makeMesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), accentMaterial.clone(), [-0.08, 0.55, 0]);
  doorHinge.add(doorFrame, doorSeal, latch);
  group.add(doorHinge);

  const crest = makeMesh(new THREE.TorusGeometry(0.28, 0.05, 8, 24), accentMaterial, [0, 1.28, 0], [Math.PI / 2, 0, 0]);
  const crestCore = makeMesh(new THREE.OctahedronGeometry(0.12, 0), accentMaterial.clone(), [0, 1.28, 0]);
  crestCore.scale.y = 1.4;
  group.add(crest, crestCore);

  for (const [x, z] of [
    [-0.68, 0.88],
    [-0.14, 0.92],
    [0.42, 0.88],
  ]) {
    const sprout = makeMesh(new THREE.SphereGeometry(0.08, 10, 10), accentMaterial.clone(), [x, 1.54, z]);
    sprout.scale.set(1.6, 0.36, 1);
    sprout.rotation.z = 0.48;
    group.add(sprout);
  }

  return group;
}

function buildPathBeacon() {
  const group = new THREE.Group();
  group.name = 'PathBeacon';

  const stoneMaterial = makeStandardMaterial('stone', {
    color: '#7e6b73',
    roughness: 0.88,
  });
  const woodMaterial = makeStandardMaterial('wood', {
    color: '#7d6557',
    roughness: 0.78,
  });
  const accentMaterial = makeSlotMaterial('accent', {
    color: '#8de3d0',
    emissive: new THREE.Color('#8de3d0'),
    emissiveIntensity: 0.18,
    roughness: 0.28,
  });
  const glowMaterial = makeSlotMaterial('glow', {
    color: '#e6fcff',
    emissive: new THREE.Color('#8de3d0'),
    emissiveIntensity: 0.82,
    transparent: true,
    opacity: 0.86,
    roughness: 0.12,
  });

  const base = makeMesh(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8), stoneMaterial, [0, 0.12, 0]);
  const plinth = makeMesh(new THREE.CylinderGeometry(0.22, 0.28, 0.2, 8), stoneMaterial.clone(), [0, 0.34, 0]);
  group.add(base, plinth);

  const post = makeMesh(new THREE.CylinderGeometry(0.08, 0.09, 1.22, 10), woodMaterial, [0, 0.92, 0]);
  group.add(post);

  const arm = makeMesh(new THREE.BoxGeometry(0.14, 0.08, 0.72), woodMaterial.clone(), [0.22, 1.38, 0]);
  arm.rotation.z = -0.18;
  group.add(arm);

  const crystal = makeMesh(new THREE.OctahedronGeometry(0.18, 0), glowMaterial, [0.4, 1.2, 0]);
  crystal.scale.y = 1.42;
  group.add(crystal);

  const halo = makeMesh(new THREE.TorusGeometry(0.22, 0.028, 8, 20), accentMaterial, [0.4, 1.2, 0], [Math.PI / 2, 0, 0]);
  group.add(halo);

  const banner = makeMesh(new THREE.BoxGeometry(0.04, 0.3, 0.38), accentMaterial.clone(), [-0.04, 1.08, 0.18]);
  banner.rotation.z = 0.12;
  group.add(banner);

  for (const z of [-0.12, 0.12]) {
    const leaf = makeMesh(new THREE.SphereGeometry(0.08, 10, 10), accentMaterial.clone(), [0, 0.42, z]);
    leaf.scale.set(1.8, 0.38, 0.92);
    leaf.rotation.x = z < 0 ? -0.4 : 0.4;
    group.add(leaf);
  }

  return group;
}

function buildBloomCharm() {
  const group = new THREE.Group();
  group.name = 'BloomCharm';

  const ringMaterial = makeSlotMaterial('accent', {
    color: '#ffd89d',
    emissive: new THREE.Color('#ffd89d'),
    emissiveIntensity: 0.32,
    roughness: 0.22,
    metalness: 0.36,
  });
  const glowMaterial = makeSlotMaterial('glow', {
    color: '#f7fffe',
    emissive: new THREE.Color('#8de3d0'),
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.88,
    roughness: 0.1,
  });
  const petalMaterial = makeStandardMaterial('petal', {
    color: '#fff3db',
    emissive: new THREE.Color('#ffd9a8'),
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });

  const outerRing = makeMesh(new THREE.TorusGeometry(0.22, 0.04, 10, 28), ringMaterial, [0, 0.34, 0], [Math.PI / 2, 0, 0]);
  const innerRing = makeMesh(new THREE.TorusGeometry(0.12, 0.024, 8, 18), ringMaterial.clone(), [0, 0.34, 0], [Math.PI / 2, Math.PI / 2, 0]);
  const crystal = makeMesh(new THREE.OctahedronGeometry(0.16, 1), glowMaterial, [0, 0.34, 0]);
  crystal.scale.y = 1.5;
  group.add(outerRing, innerRing, crystal);

  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const petal = makeMesh(
      new THREE.SphereGeometry(0.09, 10, 10),
      petalMaterial,
      [Math.cos(angle) * 0.22, 0.18, Math.sin(angle) * 0.22],
    );
    petal.scale.set(1.55, 0.35, 0.82);
    petal.rotation.y = angle;
    petal.rotation.z = 0.26;
    group.add(petal);
  }

  const stem = makeMesh(new THREE.CylinderGeometry(0.02, 0.03, 0.18, 6), ringMaterial.clone(), [0, 0.1, 0]);
  group.add(stem);

  return group;
}

async function exportModel(modelName, buildModel) {
  const sourcePath = resolve(
    process.cwd(),
    `.generated/models/${modelName}.raw.glb`,
  );
  const scene = new THREE.Scene();
  scene.add(buildModel());

  const result = await exporter.parseAsync(scene, {
    binary: true,
    onlyVisible: true,
    trs: false,
    maxTextureSize: 1024,
  });

  if (!(result instanceof ArrayBuffer)) {
    throw new Error(`Expected GLB binary output from GLTFExporter for ${modelName}.`);
  }

  await mkdir(dirname(sourcePath), { recursive: true });
  await writeFile(sourcePath, Buffer.from(result));
  console.log(`Exported ${sourcePath}`);
}

async function main() {
  for (const [modelName, buildModel] of Object.entries(MODEL_BUILDERS)) {
    await exportModel(modelName, buildModel);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
