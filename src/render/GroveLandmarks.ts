import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ExtrudeGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { beam, batchTimber } from './RidgeJoinery';
import { groveFlowerGeometry } from './GroveWildflowers';
import { gardenRandom } from './ValleySky';
import { masonry } from './GroveMasonry';
import type { RegionStage } from '../world/types';

function pigment(color: string) {
  return new MeshStandardMaterial({ color, roughness: 0.9 });
}

function block(
  group: Group,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function profile(
  group: Group,
  material: MeshStandardMaterial,
  points: number[][],
  x: number,
  y: number,
  z: number,
) {
  const mesh = new Mesh(
    new LatheGeometry(
      points.map(([r, h]) => new Vector2(r, h)),
      24,
    ),
    material,
  );
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

/** Shingles overlap from the eave up, and their staggered edges carry the silhouette. */
function shingleRoof(
  group: Group,
  ridge: number,
  halfSpan: number,
  pitch: number,
  depth: number,
  finishes: MeshStandardMaterial[],
  rows: number,
  cols: number,
) {
  const random = gardenRandom(219);
  const run = halfSpan / rows,
    breadth = depth / cols;
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      for (let tile = 0; tile <= cols; tile++) {
        const low = Math.max(0, tile - 0.5 * (row % 2));
        const high = Math.min(cols, tile + 1 - 0.5 * (row % 2));
        if (high <= low) continue;
        const x = (row + 0.5) * run,
          z = (low + high) * 0.5 * breadth - depth / 2;
        const shingle = block(
          group,
          finishes[Math.floor(random() * finishes.length)],
          side * x,
          ridge - x * pitch - row * 0.006 + random() * 0.007,
          z,
          run * Math.hypot(1, pitch) + 0.047,
          0.064,
          (high - low) * breadth - 0.005,
        );
        shingle.rotation.z = -side * Math.atan(pitch);
      }
    }
  }
}

export function createKeeperCottage() {
  const g = new Group();
  g.name = 'Garden keeper’s cottage';
  const plaster = pigment('#e7cfac'),
    oak = pigment('#796047'),
    timber = pigment('#594c41');
  // Broad limewash mottling and a finer tool mark break up the sunlit plaster.
  plaster.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vPlaster;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPlaster = position;');
    shader.fragmentShader = 'varying vec3 vPlaster;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p = vPlaster * 6.0;
      float wash = sin(p.x + 0.84 * sin(p.z + p.y)) * sin(p.y * 1.7 + sin(p.x * 2.3));
      float tooth = sin(p.x * 23.5 + p.z * 27.0 + sin(p.y * 14.4)) * sin(p.y * 23.4);
      diffuseColor.rgb *= 0.96 + 0.035 * wash + 0.022 * tooth / (1.0 + fwidth(p.y * 23.4));
    `);
  };
  const clay = ['#9c6e60', '#af7e67', '#bb8c73', '#b18276', '#996e68'].map(pigment);
  const terracotta = pigment('#b67d5c'),
    door = pigment('#628579'),
    trim = pigment('#c9bd9c');
  const window = new MeshStandardMaterial({
    color: '#c8aa76',
    emissive: '#eeb36e',
    emissiveIntensity: 0.26,
    roughness: 0.43,
  });
  const sill = masonry(711);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      sill.slab(-0.95 + i * 0.633, side * 1.028, 0.628, 0.19, -0.022, 0.246);
      sill.slab(side * 1.202, -0.72 + i * 0.48, 0.18, 0.475, -0.022, 0.241);
    }
  }
  block(g, plaster, 0, 0.96, 0, 2.47, 1.56, 2.14);
  const gable = new Shape();
  gable.moveTo(-1.24, 1.68);
  gable.lineTo(0, 2.49);
  gable.lineTo(1.24, 1.68);
  gable.closePath();
  const end = new Mesh(new ExtrudeGeometry(gable, { depth: 2.14, bevelEnabled: false }), plaster);
  end.position.z = -1.07;
  g.add(end);
  for (const z of [-1.082, 1.082]) {
    for (const x of [-1.195, -0.34, 1.195]) block(g, oak, x, 0.96, z, 0.09, 1.57, 0.079);
    block(g, timber, 0, 1.69, z, 2.49, 0.11, 0.09);
    beam(g, new Vector3(-1.18, 0.4, z), new Vector3(-0.43, 1.58, z), 0.073, 0.065, oak);
    block(g, oak, 0, 2.04, z, 0.085, 0.68, 0.075);
    for (const x of [-0.56, 0.56]) block(g, oak, x, 1.88, z, 0.056, 0.32, 0.065);
  }
  for (const x of [-1.25, 1.25])
    for (const z of [-0.81, 0.01, 0.81]) block(g, oak, x, 0.96, z, 0.06, 1.57, 0.07);
  block(g, door, -0.74, 0.853, 1.105, 0.72, 1.52, 0.102);
  block(g, timber, -0.74, 1.614, 1.135, 0.82, 0.086, 0.16);
  for (let i = 0; i < 5; i++) block(g, oak, -1.01 + i * 0.136, 0.853, 1.16, 0.009, 1.45, 0.01);
  const latch = pigment('#5b6258');
  for (const y of [0.48, 1.34]) {
    block(g, latch, -0.96, y, 1.17, 0.266, 0.028, 0.018);
    block(g, latch, -1.09, y, 1.17, 0.047, 0.08, 0.032);
  }
  const handle = new Mesh(new TorusGeometry(0.039, 0.008, 6, 14), latch);
  handle.position.set(-0.512, 0.79, 1.18);
  g.add(handle);
  const pane = (x: number, z: number, side: boolean) => {
    const surround = new Group();
    block(surround, timber, 0, 1.03, 0, 0.77, 0.73, 0.056);
    block(surround, window, 0, 1.04, 0.043, 0.64, 0.6, 0.04);
    block(surround, oak, 0, 1.04, 0.07, 0.043, 0.59, 0.025);
    block(surround, oak, 0, 1.04, 0.07, 0.65, 0.035, 0.027);
    block(surround, trim, 0, 0.65, 0.08, 0.89, 0.072, 0.18);
    block(surround, oak, 0, 1.405, 0.039, 0.835, 0.043, 0.145);
    // Open board-and-batten shutters flank the glazing on the garden side.
    if (!side) for (const sign of [-1, 1]) {
      for (let board = 0; board < 3; board++) {
        block(surround, door, sign * (0.412 + 0.064 * board), 1.032, 0.021, 0.060, 0.657, 0.044);
      }
      for (const y of [0.82, 1.237]) block(surround, oak, sign * 0.47, y, 0.052, 0.209, 0.035, 0.025);
    }
    surround.position.set(x, 0, z);
    surround.rotation.y = side ? Math.PI / 2 : 0;
    g.add(surround);
    g.updateMatrixWorld(true);
    for (const child of [...surround.children]) g.attach(child);
    g.remove(surround);
  };
  pane(0.49, 1.087, false);
  pane(1.25, -0.3, true);
  shingleRoof(g, 2.64, 1.46, 0.69, 2.63, clay, 6, 12);
  block(g, terracotta, 0, 2.67, 0, 0.105, 0.095, 2.67);
  for (let row = 0; row < 7; row++)
    block(g, clay[row % clay.length], 0.8, 2.06 + row * 0.102, -0.54, 0.32, 0.096, 0.37);
  block(g, oak, 0.8, 2.75, -0.54, 0.42, 0.084, 0.46);
  sill.slab(-0.74, 1.24, 0.86, 0.37, -0.009, 0.124);
  sill.slab(-0.76, 1.62, 0.93, 0.38, -0.018, 0.077, -0.029);
  block(g, terracotta, 0.48, 0.67, 1.24, 0.84, 0.16, 0.23);
  const bed = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.83 });
  const daisy = groveFlowerGeometry('daisy'), poppy = groveFlowerGeometry('poppy');
  const planter = new Group();
  for (let i = 0; i < 8; i++) {
    const blossom = new Mesh((i % 3 === 1 ? poppy : daisy).clone(), bed);
    blossom.position.set(0.13 + i * 0.10, 0.704, 1.22 + (i % 2) * 0.041);
    blossom.rotation.y = i * 2.399;
    blossom.scale.setScalar(0.39 + (i % 3) * 0.079);
    planter.add(blossom);
  }
  daisy.dispose();
  poppy.dispose();
  batchTimber(planter);
  // A downpipe takes water from the eaves to an open, oak-staved rain butt.
  const copper = pigment('#65796c'), hoop = pigment('#515c55');
  const barrelX = 1.53, barrelZ = 0.38;
  beam(g, new Vector3(1.44, 1.64, -1.20), new Vector3(1.44, 1.603, barrelZ), 0.055, 0.069, copper);
  beam(g, new Vector3(1.44, 1.603, barrelZ), new Vector3(1.44, 0.78, barrelZ), 0.046, 0.046, copper);
  beam(g, new Vector3(1.44, 0.78, barrelZ), new Vector3(barrelX, 0.717, barrelZ), 0.046, 0.046, copper);
  const staves = ['#88694b', '#977955', '#82694f'].map(pigment);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const wall = block(g, staves[i % 3], barrelX + 0.238 * Math.sin(a), 0.318, barrelZ + 0.238 * Math.cos(a), 0.096, 0.605, 0.025);
    wall.rotation.y = a;
  }
  for (const y of [0.096, 0.506, 0.603]) {
    const band = new Mesh(new TorusGeometry(0.25, y > 0.6 ? 0.01 : 0.016, 6, 24), hoop);
    band.rotation.x = Math.PI / 2; band.position.set(barrelX,y,barrelZ); g.add(band);
  }
  const rain = new Mesh(new CylinderGeometry(0.227,0.227,0.014,24), new MeshStandardMaterial({color:'#526f68',roughness:0.25}));
  rain.position.set(barrelX,0.517,barrelZ); g.add(rain);
  batchTimber(g);
  g.add(sill.finish('Limestone footings and doorstep'), planter);
  return g;
}

export function createGardenWell() {
  const g = new Group();
  g.name = 'Limestone draw-well';
  const lining = masonry(184);
  const oak = pigment('#795e48'),
    strap = pigment('#595e55'),
    rope = pigment('#baa076'),
    water = pigment('#4e8f87');
  const canopy = ['#7b9990', '#8ca99a', '#8ba093', '#6e8d83'].map(pigment);
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 11; i++) {
      const angle = (i + (row % 2) / 2) * Math.PI * 2 / 11;
      const cap = row === 3;
      const angles = [angle, angle + 0.267, angle + 0.544];
      const offset = (a: number, r: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
      const outline = [
        ...angles.map(a => offset(a, cap ? 0.735 : 0.683)),
        ...angles.reverse().map(a => offset(a, cap ? 0.46 : 0.478)),
      ];
      lining.stone(outline, row * 0.151 - 0.008, cap ? 0.177 : 0.15, cap ? 0.023 : 0.012);
    }
  }
  profile(
    g,
    water,
    [
      [0.48, 0],
      [0, 0],
    ],
    0,
    0.21,
    0,
  );
  for (const x of [-0.56, 0.56]) {
    block(g, oak, x, 0.833, 0, 0.093, 1.298, 0.12);
    beam(g, new Vector3(x, 1.32, 0), new Vector3(0.53 * x, 1.50, 0), 0.055, 0.065, oak);
    beam(g, new Vector3(x * 1.47, 1.388, 0), new Vector3(0, 1.835, 0), 0.068, 0.075, oak);
  }
  block(g, oak, 0, 1.478, 0, 1.55, 0.085, 0.085);
  block(g, canopy[2], 0, 1.90, 0, 0.072, 0.055, 0.96);
  const drum = new Mesh(new CylinderGeometry(0.099, 0.099, 1.34, 12), oak);
  drum.rotation.z = Math.PI / 2;
  drum.position.y = 1.21;
  g.add(drum);
  beam(g, new Vector3(0.68, 1.21, 0), new Vector3(0.68, 1.085, 0.11), 0.031, 0.031, strap);
  beam(g, new Vector3(0.68, 1.085, 0.11), new Vector3(0.83, 1.085, 0.11), 0.043, 0.043, oak);
  for (let i = 0; i < 6; i++) {
    const wrap = new Mesh(new TorusGeometry(0.099, 0.012, 6, 16), rope);
    wrap.rotation.y = Math.PI / 2;
    wrap.position.set(-0.08 + i * 0.026, 1.21, 0);
    g.add(wrap);
  }
  beam(g, new Vector3(0.07, 1.21, 0.098), new Vector3(0.07, 0.75, 0.098), 0.017, 0.017, rope);
  profile(
    g,
    strap,
    [
      [0.075, 0],
      [0.12, 0.19],
      [0.125, 0.21],
      [0.114, 0.22],
      [0.077, 0.045],
    ],
    0.07,
    0.57,
    0.098,
  );
  shingleRoof(g, 1.89, 0.85, 0.56, 0.92, canopy, 4, 5);
  batchTimber(g);
  g.add(lining.finish('Dressed well curb'));
  return g;
}

export function createHearth() {
  const g = new Group();
  g.name = 'Fieldstone fire ring';
  const stones = ['#73797a', '#9a9789', '#868d88', '#a69989'].map(pigment);
  const bark = pigment('#685144'),
    end = pigment('#b48b65'),
    ash = pigment('#584e49');
  const random = gardenRandom(387);
  const base = new Mesh(new CylinderGeometry(0.34, 0.43, 0.055, 17), ash);
  base.position.y = 0.04;
  g.add(base);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      s = 0.126 + random() * 0.047;
    const stone = new Mesh(new IcosahedronGeometry(1, 0), stones[i % 4]);
    stone.position.set(Math.cos(a) * 0.4, 0.081, Math.sin(a) * 0.4);
    stone.scale.set(s * 0.9, s * 0.79, s * 1.17);
    stone.rotation.set(random() * 0.4, -a, random() * 0.3);
    g.add(stone);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39,
      length = 0.41 + random() * 0.14;
    const low = new Vector3(Math.sin(a) * 0.26, 0.073, Math.cos(a) * 0.26);
    const high = new Vector3(-Math.sin(a) * 0.096, 0.12 + i * 0.035, -Math.cos(a) * 0.096);
    const axis = high.clone().sub(low).normalize();
    const log = new Mesh(new CylinderGeometry(0.058, 0.08, length, 9), bark);
    log.position.copy(low).lerp(high, 0.5);
    log.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis);
    g.add(log);
    const cut = new Mesh(new CylinderGeometry(0.069, 0.07, 0.011, 9), end);
    cut.position.copy(log.position).addScaledVector(axis, -length / 2);
    cut.quaternion.copy(log.quaternion);
    g.add(cut);
  }
  batchTimber(g);
  return g;
}

/** The glass in each portal lantern takes its color from the garden beyond. */
export function createGateLantern(accent: string) {
  const group = new Group();
  group.name = 'Garden way lantern';
  const stone = masonry(124);
  stone.slab(0, 0, 0.50, 0.48, -0.026, 0.13);
  stone.slab(0, 0, 0.38, 0.36, 0.096, 0.32);
  stone.slab(0, 0, 0.45, 0.43, 0.402, 0.10);
  const bronze = pigment('#58655c'), edge = pigment('#a28c65');
  const glass = new MeshStandardMaterial({color: '#b3ad88', emissive: accent, emissiveIntensity: 0.13, roughness: 0.35});
  const lamp = new Mesh(new CylinderGeometry(0.165, 0.128, 0.34, 6), glass);
  lamp.position.y = 0.745;
  group.add(lamp);
  profile(group, bronze, [[0,0],[0.17,0],[0.19,0.042],[0.14,0.064],[0.135,0.104]],0,0.478,0);
  profile(group, bronze, [[0.208,0],[0.215,0.023],[0.164,0.043],[0.095,0.135],[0.034,0.15],[0.017,0.242],[0,0.249]],0,0.91,0);
  for (let i=0; i<6; i++) {
    const a = i * Math.PI / 3, b = a + Math.PI / 3;
    const at = (angle: number, y: number, r: number) => new Vector3(Math.sin(angle)*r,y,Math.cos(angle)*r);
    beam(group,at(a,0.567,0.133),at(a,0.916,0.17),0.016,0.016,bronze);
    const lead = at((a+b)/2,0.707,0.137);
    beam(group,at(a,0.84,0.167),lead,0.009,0.009,edge);
    beam(group,at(b,0.84,0.167),lead,0.009,0.009,edge);
  }
  batchTimber(group);
  group.add(stone.finish('Gate lantern plinth'));
  let previous: RegionStage | undefined;
  return {
    group,
    setStage(stage: RegionStage) {
      if (previous === stage) return;
      previous = stage;
      glass.color.set(stage === 'thriving' ? '#fff1bc' : stage === 'awakening' ? '#dad0a0' : '#a69e80');
      glass.emissiveIntensity = stage === 'thriving' ? 1.5 : stage === 'awakening' ? 0.67 : 0.12;
    },
  };
}
