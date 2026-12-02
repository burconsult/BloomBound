import { BufferGeometry, Color, Float32BufferAttribute, MathUtils } from 'three';
import type { GroveFigureSculpt, Point } from './GroveFigureSculpt';

/** Proportions of the lower face relative to the shared eye and hair attachment points. */
export interface FaceShape {
  jaw: number;
  cheeks: number;
  nose: number;
  eye: number;
  brow: number;
}

export const faceShapes = {
  juniper: { jaw: 0.94, cheeks: 1.09, nose: 0.88, eye: 1.10, brow: 0.004 },
  rowan:   { jaw: 1.06, cheeks: 0.96, nose: 1.16, eye: 0.96, brow: -0.004 },
  mira:    { jaw: 0.89, cheeks: 0.98, nose: 0.93, eye: 1.14, brow: 0.006 },
  sable:   { jaw: 1.18, cheeks: 1.03, nose: 1.28, eye: 0.93, brow: -0.009 },
  ferrin:  { jaw: 1.15, cheeks: 1.06, nose: 1.18, eye: 0.98, brow: -0.003 },
  ember:   { jaw: 0.92, cheeks: 1.10, nose: 0.98, eye: 1.06, brow: 0.005 },
  lumen:   { jaw: 0.96, cheeks: 0.99, nose: 1.06, eye: 1.10, brow: -0.001 },
  tavi:    { jaw: 0.89, cheeks: 1.04, nose: 0.88, eye: 1.14, brow: 0.006 },
} satisfies Record<string, FaceShape>;

const headSections: [number, number, number, number][] = [
  [0, 0.045, 0.056, 0.022], [0.026, 0.074, 0.085, 0.022], [0.065, 0.105, 0.112, 0.015],
  [0.1, 0.125, 0.126, 0.013], [0.14, 0.141, 0.14, 0.005], [0.183, 0.153, 0.148, 0],
  [0.22, 0.156, 0.147, 0], [0.245, 0.155, 0.147, 0], [0.31, 0.143, 0.128, 0],
  [0.357, 0.111, 0.098, 0], [0.39, 0.051, 0.049, 0], [0.395, 0.003, 0.003, 0],
];

/** A single closed surface with modeled eye sockets, cheekbones, jaw planes and warm painted skin. */
export function sculptFaceSkin(head: GroveFigureSculpt, skin: string, shape: FaceShape) {
  const geometry = new BufferGeometry();
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const base = new Color(skin), tint = new Color();
  const width = 40, steps = (headSections.length - 1) * 3;
  for (let row = 0; row <= steps; row++) {
    const a = headSections[Math.floor(row / 3)], b = headSections[Math.min(headSections.length - 1, Math.floor(row / 3) + 1)];
    const t = row % 3 / 3;
    const [y, radius, depth, center] = a.map((v, i) => MathUtils.lerp(v, b[i], t));
    const jaw = (shape.jaw - 1) * Math.exp(-((y - 0.062) ** 2) / 0.004);
    const cheekWidth = (shape.cheeks - 1) * Math.exp(-((y - 0.15) ** 2) / 0.002);
    for (let col = 0; col < width; col++) {
      const angle = 2 * Math.PI * col / width, front = Math.max(0, Math.cos(angle));
      const x = Math.sin(angle) * radius * (1 + jaw + cheekWidth);
      const feature = (cx: number, cy: number, rx: number, ry: number) =>
        Math.exp(-(((Math.abs(x) - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)) * front;
      const cheek = feature(0.094, 0.154, 0.042, 0.037);
      const socket = feature(0.068, 0.202, 0.042, 0.018);
      const arch = feature(0.067, 0.231, 0.048, 0.022);
      const chin = feature(0, 0.053, 0.057, 0.026);
      const z = center + depth * Math.cos(angle) + 0.013 * cheek - 0.007 * socket + 0.006 * arch + 0.006 * chin;
      positions.push(x, y, z);
      const warm = cheek * 0.25 + feature(0.07, 0.19, 0.04, 0.017) * 0.05;
      const shade = 0.93 + front * 0.065 + 0.04 * chin - 0.16 * socket;
      tint.copy(base).multiplyScalar(shade);
      colors.push(tint.r * (1 + warm * 0.42), tint.g * (1 - warm * 0.7), tint.b * (1 - warm * 0.34));
      if (row < steps) {
        const i = row * width + col, j = row * width + (col + 1) % width;
        indices.push(i, j, i + width, j, j + width, i + width);
      }
    }
  }
  for (let i = 1; i < width - 1; i++) indices.push(0, i + 1, i, steps * width, steps * width + i, steps * width + i + 1);
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  head.append(geometry, '#ffffff');
}

/** A tapered, two-tone eyebrow follows the shell of the forehead. */
export function sculptBrow(features: GroveFigureSculpt, side: number, height: number, color: string, elder: boolean) {
  const lift = height - 0.204, thickness = elder ? 0.013 : 0.009;
  const curve: Point[] = [[0.028, lift, 0.149], [0.043, lift + 0.006, 0.149], [0.069, lift + 0.012, 0.14],
    [0.092, lift + 0.009, 0.125], [0.109, lift + 0.003, 0.112]];
  const taper = [0.32, 1, 0.8, 0.62, 0.14];
  features.fabric(curve.map(([x, y, z], i): Point[] => [
    [side * x, y - thickness * taper[i], z], [side * x, y, z + 0.0025],
    [side * x, y + thickness * taper[i] * 0.45, z],
  ]), color);
}
