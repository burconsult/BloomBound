import { BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three';
import type { TraversalCollider } from '../player/TraversalCollisionSystem';
import { gardenRandom } from './ValleySky';

const tau = Math.PI * 2;
type Random = () => number;

// One indexed mesh per tree keeps the trees independently culled and lets the
// camera pass through the openings between their crowns.
class WoodlandGeometry {
  private positions: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private uvs: number[] = [];

  vertex(point: Vector3, color: Color, u = 0.014, v = 0.014) {
    this.positions.push(point.x, point.y, point.z);
    this.uvs.push(u, v);
    this.colors.push(color.r, color.g, color.b);
    return this.positions.length / 3 - 1;
  }

  face(a: number, b: number, c: number) { this.indices.push(a, b, c); }

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}

const bark = new Color('#604c3c');
const barkSun = new Color('#a18a59');
const shade = new Color('#50715a');
const leaf = new Color('#71865d');
const leafSun = new Color('#a7aa69');
const fernShade = new Color('#617c4c');
const fernSun = new Color('#b9b96b');
const vertical = new Vector3(0, 1, 0);
const forward = new Vector3(0, 0, 1);

// A cutout painted from short sprays gives every fork its own porous edge.
// The lower-left swatch is opaque for the trunk and the bracken in the same draw.
function paintFoliage() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const random = gardenRandom(1537);
  const palette = ['#b5c5af', '#d6dcc0', '#c8d4b6', '#eef1ce', '#e2e6c6', '#c1d0ba'];
  for (let tier = 0; tier < 2; tier++) {
    const branchCount = tier ? 13 : 10;
    for (let b = 0; b < branchCount; b++) {
      const angle = (b + random() * 0.6) / branchCount * tau;
      const length = (tier ? 85 : 76) + random() * 22;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const curve = (random() - 0.5) * 20;
      const pos = (t: number, w: number) => [
        128 + dx * length * t - dy * (w + curve * t * t),
        127 + dy * length * t + dx * (w + curve * t * t),
      ];
      for (let i = 0; i < 9; i++) {
        const t = (i + random() * 0.35) / 9;
        for (const side of [-1, 1]) {
          const [x, y] = pos(t, side * (random() * 2.7));
          const tilt = angle + side * (0.30 + random() * 0.90);
          const reach = (12 + 8 * Math.sin(t * Math.PI) + random() * 4) * (tier ? 0.87 : 1);
          const width = 4.1 + random() * 1.9;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tilt);
          ctx.fillStyle = palette[Math.floor(random() * palette.length)];
          ctx.beginPath();
          ctx.moveTo(-1, 0);
          ctx.quadraticCurveTo(reach * 0.43, -width, reach, 0);
          ctx.quadraticCurveTo(reach * 0.48, width, -1, 0);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 248, 8, 8);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function stem(mesh: WoodlandGeometry, points: Vector3[], radii: number[], sides: number, phase: number) {
  const direction = new Vector3(), across = new Vector3(), up = new Vector3();
  const point = new Vector3(), tint = new Color();
  let previous: number[] = [];
  for (let row = 0; row < points.length; row++) {
    direction.subVectors(points[Math.min(row + 1, points.length - 1)], points[Math.max(0, row - 1)]).normalize();
    across.crossVectors(direction, Math.abs(direction.y) > 0.8 ? forward : vertical).normalize();
    up.crossVectors(direction, across).normalize();
    const ring: number[] = [];
    for (let i = 0; i < sides; i++) {
      const angle = tau * i / sides;
      const ridge = radii[row] * (1 + 0.09 * Math.sin(i * 4.6 + phase));
      point.copy(points[row]).addScaledVector(across, Math.cos(angle) * ridge).addScaledVector(up, Math.sin(angle) * ridge);
      tint.copy(bark).lerp(barkSun, 0.1 + 0.25 * (0.5 + 0.5 * Math.sin(angle + phase)));
      ring.push(mesh.vertex(point, tint));
    }
    for (let i = 0; row > 0 && i < sides; i++) {
      const j = (i + 1) % sides;
      mesh.face(previous[i], previous[j], ring[i]);
      mesh.face(previous[j], ring[j], ring[i]);
    }
    previous = ring;
  }
}

// Each leafy bough is a flattish scalloped spray. Fragments of sky between
// neighboring sprays carry the silhouette of the individual forked branches.
function spray(mesh: WoodlandGeometry, center: Vector3, breadth: number, angle: number, light: number, random: Random) {
  const depth = breadth * (0.48 + random() * 0.27);
  const height = breadth * (0.22 + random() * 0.12);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const at = (x: number, y: number, z: number) =>
    new Vector3(center.x + x * cos - z * sin, center.y + y, center.z + x * sin + z * cos);
  const tint = new Color().copy(leaf).lerp(leafSun, light * 0.64);
  const vertex = (x: number, y: number, z: number, color: Color) =>
    mesh.vertex(at(x, y, z), color, 0.5 + x / (2.33 * breadth), 0.5 + z / (2.33 * depth));
  const crown = vertex(-breadth * 0.19, height, 0, tint);
  const base = vertex(-breadth * 0.22, -height * 0.46, 0, shade);
  const outline: number[] = [], shoulder: number[] = [];
  const n = 15, phase = random() * tau;
  for (let i = 0; i < n; i++) {
    const a = i / n * tau;
    const reach = (0.87 + random() * 0.23) * (i % 3 === 0 ? 0.80 : 1.04);
    const x = Math.cos(a) * breadth * reach, z = Math.sin(a) * depth * reach;
    const lip = height * (0.14 * Math.cos(a * 4 + phase) - random() * 0.2);
    const outerColor = new Color().copy(shade).lerp(leaf, 0.28 + random() * 0.43 + light * 0.2);
    outline.push(vertex(x, lip, z, outerColor));
    shoulder.push(vertex(x * 0.63, height * (0.57 + 0.2 * random()), z * 0.64, tint.clone().multiplyScalar(0.87 + random() * 0.24)));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    mesh.face(crown, shoulder[j], shoulder[i]);
    mesh.face(shoulder[i], shoulder[j], outline[i]);
    mesh.face(shoulder[j], outline[j], outline[i]);
    mesh.face(base, outline[i], outline[j]);
  }
}

function makeTree(height: number, spread: number, random: Random) {
  const mesh = new WoodlandGeometry();
  const lean = (0.11 + 0.10 * random()) * spread;
  const spine = (t: number) => new Vector3(
    height * lean * (0.9 * t * t + 0.20 * Math.sin(t * 8)),
    height * t,
    height * 0.038 * Math.sin(t * 5),
  );
  const trunkRadius = height * 0.049;
  const levels = [0, 0.075, 0.26, 0.47, 0.69, 0.86, 0.97];
  stem(mesh, levels.map(spine), [1.32, 0.95, 0.81, 0.65, 0.44, 0.24, 0.02].map(n => n * trunkRadius), 8, random() * tau);

  const phase = random() * tau;
  for (let i = 0; i < 5; i++) {
    const angle = phase + i * tau / 5 + random() * 0.30;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const along = (radial: number, y: number, bend: number) => new Vector3(
      (dx * radial - dz * bend) * trunkRadius, y * trunkRadius, (dz * radial + dx * bend) * trunkRadius,
    );
    stem(mesh, [along(0.53, 2.22, 0), along(0.86, 0.63, 0.08), along(1.55, 0.17, 0.21), along(2.24, -0.03, 0.05)],
      [0.32, 0.41, 0.21, 0.01].map(r => r * trunkRadius), 6, phase);
  }
  for (let i = 0; i < 11; i++) {
    const t = 0.43 + (i + random() * 0.38) * 0.046;
    const angle = phase + i * 2.39996 + random() * 0.30;
    const length = height * (0.6 - t * 0.4) * spread * (0.79 + random() * 0.34);
    const start = spine(t);
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const reach = (distance: number, lift: number, sideways: number) => new Vector3(
      start.x + length * (dx * distance - dz * sideways),
      start.y + lift * height,
      start.z + length * (dz * distance + dx * sideways),
    );
    const elbow = reach(0.38, 0.018, 0.09);
    const fork = reach(0.7, 0.070, 0.035);
    const end = reach(1.03, 0.105, 0.025);
    const radius = trunkRadius * (0.63 - t * 0.32);
    stem(mesh, [start, elbow, fork, end], [radius, radius * 0.70, radius * 0.36, 0.012], 6, phase);
    const lit = Math.min(1, t * 0.71 + 0.24 * random());
    const width = height * (0.23 - 0.075 * t) * spread;
    spray(mesh, end, width * (0.78 + random() * 0.3), angle + 0.38, lit, random);
    for (const side of [-1, 1]) {
      const twig = reach(0.78 + random() * 0.07, 0.095 + random() * 0.04, side * (0.17 + random() * 0.19));
      stem(mesh, [elbow, fork, twig], [radius * 0.43, radius * 0.27, 0.009], 5, phase);
      spray(mesh, twig, width * (0.69 + random() * 0.33), angle + side * 0.77, lit + random() * 0.09, random);
    }
  }
  spray(mesh, spine(0.975), height * 0.18 * spread, phase + 0.4, 1, random);
  return mesh.geometry();
}

// Seven feathered fronds open from one crown. Each pair of pinnae shares a
// ridge down its rachis, catching a thin highlight when lit from the side.
function addFern(mesh: WoodlandGeometry, x: number, z: number, size: number, random: Random) {
  const phase = random() * tau;
  for (let frond = 0; frond < 7; frond++) {
    const angle = phase + frond / 7 * tau + random() * 0.3;
    const length = size * (0.64 + random() * 0.36);
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const at = (t: number, width: number, lift = 0) => new Vector3(
      x + length * (dx * t - dz * width), 0.012 + length * (1.37 * t - 0.98 * t * t + lift),
      z + length * (dz * t + dx * width),
    );
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      const a = mesh.vertex(at(t, -0.009), fernShade), b = mesh.vertex(at(t, 0.009), fernSun);
      const c = mesh.vertex(at(t + 0.125, -0.006), fernShade), d = mesh.vertex(at(t + 0.125, 0.006), fernSun);
      mesh.face(a,b,c); mesh.face(b,d,c);
      if (i === 0) continue;
      const width = (1 - t) * 0.23 + 0.032;
      for (const side of [-1, 1]) {
        const root = mesh.vertex(at(t, 0), fernShade);
        const shoulder = mesh.vertex(at(t + 0.028, side * width * 0.54, 0.021), fernSun);
        const outer = mesh.vertex(at(t + 0.110, side * width, 0.021), fernSun);
        const heel = mesh.vertex(at(t + 0.105, side * width * 0.36), fernShade);
        mesh.face(root, shoulder, outer); mesh.face(root, outer, heel);
      }
    }
  }
}

// Authored stands leave the portal and guide vistas open, including the long
// view over the player's shoulders from both spawn positions.
export const groveWoodlandStands: [x: number, z: number, height: number, spread: number, yaw: number][] = [
  [-20, -9.7, 5.1, 1.23, 0.46], [-18.8, -13.3, 3.7, 0.69, 0.29],
  [-11.2, -18, 5.5, 0.94, 0.55], [-9.5, -19.5, 3.9, 0.58, -0.2],
  [3.6, -20.2, 5.1, 0.58, -0.3], [5, -19.4, 4.2, 0.62, 0.42],
  [16.9, -15.5, 6.6, 1.18, -0.36], [19, -12.5, 4.1, 0.67, 0.32],
  [19.1, 7.7, 5.9, 1.19, -0.60], [19.6, 10.5, 3.6, 0.76, 0.12],
  [12.5, 18.5, 4.2, 0.79, -0.18], [-10.2, 19, 5.5, 1.04, 0.46],
  [-12.1, 20, 3.9, 0.62, -0.17], [-20.6, 10.6, 5.3, 1.08, -0.2],
  [-19.43, 17.58, 4.8, 0.87, -0.68],
  [-3.85, 22.2, 5.28, 0.86, -0.95], [4.1, 22.9, 4.87, 0.91, 1.26],
  [3.35, 16.32, 4.35, 0.76, 0.6], [-4.7, 17.8, 3.86, 0.66, -0.82],
];

export function createGroveWoodland(colliders: TraversalCollider[]) {
  const group = new Group();
  group.name = 'Grove woodland';
  const random = gardenRandom(4829);
  const foliage = paintFoliage();
  const material = new MeshStandardMaterial({
    map: foliage, alphaTest: 0.35, vertexColors: true, roughness: 0.94, side: DoubleSide,
  });
  material.addEventListener('dispose', () => foliage.dispose());
  const ferns = new WoodlandGeometry();
  for (const [x, z, height, spread, yaw] of groveWoodlandStands) {
    const tree = new Mesh(makeTree(height, spread, random), material);
    tree.name = 'Windswept grove tree';
    tree.position.set(x, 0, z);
    tree.rotation.y = yaw;
    tree.castShadow = tree.receiveShadow = true;
    group.add(tree);
    colliders.push({ kind: 'circle', x, z, radius: height * 0.07 });
    for (let i = 0; i < 3; i++) {
      const angle = random() * tau, offset = 0.45 + random() * 1.8;
      addFern(ferns, x + Math.cos(angle) * offset, z + Math.sin(angle) * offset, 0.63 + random() * 0.47, random);
    }
  }
  const understory = new Mesh(ferns.geometry(), material);
  understory.name = 'Woodland bracken';
  understory.receiveShadow = true;
  group.add(understory);
  return group;
}
