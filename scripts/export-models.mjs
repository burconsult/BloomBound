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

function makeStandardMaterial(options) {
  return new THREE.MeshStandardMaterial({
    roughness: 0.52,
    metalness: 0.08,
    ...options,
  });
}

function buildBloomLantern() {
  const lantern = new THREE.Group();
  lantern.name = 'BloomLantern';

  const stemMaterial = makeStandardMaterial({
    color: '#7d6556',
    roughness: 0.82,
  });
  const metalMaterial = makeStandardMaterial({
    color: '#d1bf95',
    emissive: new THREE.Color('#f5dba2'),
    emissiveIntensity: 0.08,
    roughness: 0.28,
    metalness: 0.45,
  });
  const glassMaterial = makeStandardMaterial({
    color: '#f0fbff',
    emissive: new THREE.Color('#9de8ff'),
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.78,
    roughness: 0.12,
  });
  const petalMaterial = makeStandardMaterial({
    color: '#fff2d3',
    emissive: new THREE.Color('#ffd89e'),
    emissiveIntensity: 0.24,
    roughness: 0.22,
  });
  const crystalMaterial = makeStandardMaterial({
    color: '#fff8df',
    emissive: new THREE.Color('#ffd684'),
    emissiveIntensity: 1.2,
    roughness: 0.12,
  });
  const leafMaterial = makeStandardMaterial({
    color: '#7e9460',
    emissive: new THREE.Color('#d8f1a8'),
    emissiveIntensity: 0.1,
    roughness: 0.7,
  });

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.6, 0.26, 10),
    stemMaterial,
  );
  base.position.y = 0.14;
  lantern.add(base);

  const rootRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.06, 10, 24),
    metalMaterial,
  );
  rootRing.rotation.x = Math.PI / 2;
  rootRing.position.y = 0.28;
  lantern.add(rootRing);

  for (const [x, z, rotation] of [
    [-0.2, -0.18, -0.8],
    [0.2, -0.18, 0.8],
    [-0.18, 0.2, -2.2],
    [0.18, 0.2, 2.2],
  ]) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 14, 14),
      leafMaterial,
    );
    leaf.scale.set(1.6, 0.36, 0.82);
    leaf.position.set(x, 0.22, z);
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
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 1.78, 10),
      metalMaterial,
    );
    rail.position.set(Math.cos(angle) * 0.26, 1.1, Math.sin(angle) * 0.26);
    rail.rotation.z = Math.sin(angle) * 0.18;
    rail.rotation.x = Math.cos(angle) * 0.18;
    lantern.add(rail);
  }

  const waistRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.05, 10, 24),
    metalMaterial,
  );
  waistRing.rotation.x = Math.PI / 2;
  waistRing.position.y = 0.98;
  lantern.add(waistRing);

  const lanternBody = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 1),
    glassMaterial,
  );
  lanternBody.position.y = 1.08;
  lanternBody.scale.set(1.08, 1.32, 1.08);
  lantern.add(lanternBody);

  const bloomCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 1),
    crystalMaterial,
  );
  bloomCore.position.y = 1.1;
  bloomCore.scale.set(0.9, 1.45, 0.9);
  lantern.add(bloomCore);

  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      petalMaterial,
    );
    petal.scale.set(1.4, 0.42, 0.82);
    petal.position.set(
      Math.cos(angle) * 0.28,
      1.55,
      Math.sin(angle) * 0.28,
    );
    petal.rotation.y = angle;
    petal.rotation.z = 0.3;
    lantern.add(petal);
  }

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 0.38, 6),
    metalMaterial,
  );
  crown.position.y = 1.78;
  lantern.add(crown);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.035, 8, 20),
    metalMaterial,
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.98;
  lantern.add(halo);

  const loop = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.02, 8, 16),
    metalMaterial,
  );
  loop.rotation.x = Math.PI / 2;
  loop.position.y = 2.18;
  lantern.add(loop);

  for (const x of [-0.18, 0, 0.18]) {
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.38, 6),
      metalMaterial,
    );
    cord.position.set(x, 0.46, 0);
    lantern.add(cord);

    const seed = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      crystalMaterial,
    );
    seed.scale.y = 1.4;
    seed.position.set(x, 0.22, 0);
    lantern.add(seed);
  }

  return lantern;
}

async function main() {
  const sourcePath = resolve(
    process.cwd(),
    '.generated/models/bloom-lantern.raw.glb',
  );
  const scene = new THREE.Scene();
  scene.add(buildBloomLantern());

  const exporter = new GLTFExporter();
  const result = await exporter.parseAsync(scene, {
    binary: true,
    onlyVisible: true,
    trs: false,
    maxTextureSize: 1024,
  });

  if (!(result instanceof ArrayBuffer)) {
    throw new Error('Expected GLB binary output from GLTFExporter.');
  }

  await mkdir(dirname(sourcePath), { recursive: true });
  await writeFile(sourcePath, Buffer.from(result));
  console.log(`Exported ${sourcePath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
