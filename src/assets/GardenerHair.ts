import {
  BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, MeshStandardMaterial, Vector3,
} from 'three';
import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';

const umber = '#3b2b26', chestnut = '#503426', glint = '#714a32';

/** Flat, tapering locks hold a brushstroke of reflected light along their ridge. */
class HairSculpt extends GroveFigureSculpt {
  lock(points: Point[], width: number, color: string, ribbon = 0.45) {
    const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)));
    const steps = 10, sides = 7;
    const frame = curve.computeFrenetFrames(steps, false);
    const positions: number[] = [], indices: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, origin = curve.getPointAt(t);
      const radius = width * (0.018 + 0.982 * Math.sin(Math.PI * (0.13 + 0.87 * t)) ** 0.74);
      for (let j = 0; j < sides; j++) {
        const angle = 2 * Math.PI * j / sides;
        const v = origin.clone()
          .addScaledVector(frame.normals[i], radius * Math.cos(angle))
          .addScaledVector(frame.binormals[i], radius * ribbon * Math.sin(angle));
        positions.push(v.x, v.y, v.z);
        if (i > 0) {
          const a = (i - 1) * sides + j, b = (i - 1) * sides + (j + 1) % sides;
          indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    this.append(geometry, color);
  }
}

export function createGardenerHair(material: MeshStandardMaterial) {
  const hair = new HairSculpt();
  hair.hairCap(umber, 1.43, -0.54);
  // Sweep overlapping locks from an off-centre part, past both temples, and into the knot.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const p = i / 4;
      hair.lock([
        [0.035 - 0.018 * p, 0.41 - p * 0.006, 0.050 - p * 0.124],
        [side * (0.088 + 0.034 * p), 0.38 - p * 0.02, 0.107 - p * 0.17],
        [side * (0.15 + 0.025 * p), 0.314 - p * 0.057, 0.08 - p * 0.17],
        [side * (0.164 - p * 0.045), 0.252 - p * 0.10, -0.013 - p * 0.155],
      ], 0.032, i % 3 === 1 ? '#59402e' : chestnut, 0.58);
    }
  }
  // At the back, locks draw up from the nape towards the knot. Their ridges follow
  // the scalp closely so the continuous hair mass reads in silhouette.
  for (let n = -4; n <= 4; n++) {
    const locks: Point[] = [];
    for (let j = 0; j < 8; j++) {
      const t = j / 7, polar = 2.48 - t * 1.79;
      const a = Math.PI + n * 0.228 * (1 - t * 0.59) + 0.25 * t * t;
      locks.push([Math.sin(a) * Math.sin(polar) * 0.18, 0.214 + Math.cos(polar) * 0.216, Math.cos(a) * Math.sin(polar) * 0.187]);
    }
    hair.lock(locks, 0.018 + (n % 2 === 0 ? 0.009 : 0), n % 3 ? '#4f372a' : '#60412d', 0.48);
  }
  // A few wisps cross the brow. The eyes and the near cheek stay open.
  hair.lock([[0.02, 0.397, 0.077], [-0.045, 0.348, 0.147], [-0.117, 0.301, 0.132], [-0.153, 0.228, 0.091], [-0.146, 0.183, 0.102]], 0.042, chestnut);
  hair.lock([[0.004, 0.387, 0.096], [-0.052, 0.331, 0.15], [-0.123, 0.281, 0.127], [-0.161, 0.223, 0.092]], 0.011, glint);
  hair.lock([[0.037, 0.394, 0.092], [0.103, 0.352, 0.124], [0.147, 0.299, 0.089], [0.155, 0.24, 0.064]], 0.031, chestnut);
  hair.lock([[0.128, 0.31, 0.094], [0.165, 0.235, 0.096], [0.146, 0.176, 0.1], [0.156, 0.137, 0.103]], 0.009, '#5c3c2a');
  // A twisted crown knot, wound in the same direction as the gathered hair.
  hair.oval([0.000, 0.408, -0.073], [0.087, 0.073, 0.089], umber, [-0.3, 0, -0.32]);
  for (let i = 0; i < 5; i++) {
    const wound: Point[] = [];
    for (let k = 0; k < 6; k++) {
      const a = i * 1.26 + k * 0.53, ring = 0.082 * Math.sin((k + 1) * Math.PI / 7);
      wound.push([Math.cos(a) * ring, 0.36 + k * 0.023, -0.08 + Math.sin(a) * ring]);
    }
    hair.lock(wound, 0.018, i % 2 ? chestnut : '#634332', 0.65);
  }
  hair.lock([[0.03, 0.448, -0.058], [0.013, 0.48, -0.037], [-0.016, 0.498, -0.047], [-0.039, 0.48, -0.062], [-0.02, 0.465, -0.081]], 0.014, glint);
  // The free ends on the leeward side animate as one tuft, rooted at the nape.
  const flyaways = new HairSculpt();
  for (let i = 0; i < 8; i++) {
    const t = i / 7, wave = Math.sin(i * 2.4);
    flyaways.lock([
      [0.093 - t * 0.14, 0.25 + wave * 0.035, -0.104 - t * 0.031],
      [0.05 - t * 0.17, 0.173 + t * 0.09, -0.148 - t * 0.023],
      [-0.055 - t * 0.125, 0.127 + t * 0.105, -0.158 - wave * 0.022],
      [-0.141 - t * 0.07, 0.143 + t * 0.07, -0.14 - wave * 0.023],
      [-0.156 - t * 0.088, 0.139 + t * 0.091 + wave * 0.022, -0.103 - wave * 0.032],
    ], 0.026 - (i % 3) * 0.004, i % 3 === 0 ? '#684632' : i % 2 ? chestnut : umber, 0.60);
  }
  const short = hair.finish('Chestnut crown knot', material);
  const ends = flyaways.finish('Windblown locks', material);
  short.add(ends);
  const geometry = ends.geometry, positions = geometry.getAttribute('position');
  const offsets = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const free = Math.max(0, -positions.getX(i) - 0.035) / 0.21;
    offsets.set([-0.042 * free * free, 0.044 * free * free, -0.054 * free], i * 3);
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [new Float32BufferAttribute(offsets, 3)];
  ends.updateMorphTargets();
  return {
    hair: short,
    updateHair(elapsed: number, movement: number, stride: number) {
      ends.morphTargetInfluences![0] = 0.24 * Math.sin(elapsed * 1.85) + 0.12 * Math.sin(elapsed * 3.7 + 0.5)
        + movement * (0.48 + 0.19 * stride);
    },
  };
}
