import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';
import { POCKET_PALETTES, type PocketGuideId } from './PocketGuideHeadwear';

function ferrinApron(body: GroveFigureSculpt) {
  const { cloth, pale, trim } = POCKET_PALETTES.ferrin;
  body.panel([[0.53, 0.11, 0.157, 0.107, 0.009], [0.56, 0.14, 0.157, 0.091],
  [0.73, 0.153, 0.159, 0.097], [0.89, 0.127, 0.149, 0.099],
  [1.04, 0.104, 0.13, 0.096], [1.18, 0.098, 0.149, 0.098]], cloth);
  for (const side of [-1, 1]) {
    body.stroke([[side * 0.099, 1.158, 0.107], [side * 0.113, 1.237, 0.103],
    [side * 0.109, 1.283, 0.039], [side * 0.108, 1.274, -0.063], [side * 0.074, 1.061, -0.103]], 0.014, cloth);
    body.oval([side * 0.086, 1.158, 0.12], [0.008, 0.009, 0.005], trim);
  }
  body.panel([[0.77, 0.059, 0.164, 0.153, 0.016], [0.79, 0.077, 0.167, 0.15],
  [0.857, 0.074, 0.163, 0.151]], '#467879');
  body.stroke([[0.012, 0.854, 0.168], [0.017, 0.899, 0.149], [0.028, 0.917, 0.147]], 0.005, trim);
  body.oval([0.026, 0.911, 0.147], [0.012, 0.014, 0.005], pale);
  body.shell([[1.25, 0.129, 0.112], [1.286, 0.108, 0.095], [1.299, 0.087, 0.08]], '#e2c992');
  body.panel([[1.121, 0.008, 0.159, 0.154], [1.177, 0.035, 0.157, 0.153],
  [1.256, 0.029, 0.119, 0.111]], '#e4bf80', [0.055, 0, 0]);
}

function emberShawl(body: GroveFigureSculpt) {
  const red = POCKET_PALETTES.ember.secondary;
  const rows: Point[][] = [];
  for (let j = 0; j < 5; j++) {
    const t = j / 4, row: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * 2 * Math.PI, x = Math.sin(a), z = Math.cos(a);
      const drop = 0.29 + Math.pow(Math.max(0, Math.cos(a - 0.3)), 5) * 0.19 - x * 0.045;
      const w = t < 0.5 ? 0.083 + t * 0.309 : 0.237 - (t - 0.5) * 0.023;
      const d = t < 0.5 ? 0.082 + t * 0.18 : 0.172 - (t - 0.5) * 0.019;
      const fold = 1 + Math.cos(a * 11 + t * 2) * t * 0.027;
      row.push([x * w * fold, 1.337 - t * drop, z * d * fold]);
    }
    rows.push(row);
  }
  body.fabric(rows, red);
  body.shell([[1.248, 0.143, 0.115], [1.277, 0.144, 0.116], [1.305, 0.113, 0.098],
    [1.338, 0.086, 0.083]], '#963e37', [0, 0, 0], 0.035);
  for (let i = 1; i < rows[3].length - 1; i += 2) {
    const braid = [rows[3][i - 1], rows[3][i], rows[3][i + 1]].map(([x, y, z], j): Point => [
      x * 1.013, y + (j === 1 ? -0.02 : 0.004), z * 1.027,
    ]);
    body.stroke(braid, 0.0036, '#d58254');
  }
  for (const lift of [0.017, 0.047]) {
    const trim = rows[4].map(([x, y, z]): Point => [x * 1.01, y + lift, z * 1.018]);
    body.stroke(trim, 0.004, '#e7a164');
  }
  for (let i = 0; i < rows[4].length - 1; i += 2) {
    const [x, y, z] = rows[4][i];
    body.stroke([[x, y + 0.01, z], [x * 1.014, y - 0.008, z * 1.014], [x * 1.04, y - 0.032 - (i % 3) * 0.003, z * 1.04]], 0.004, '#cc8758');
  }
  // The meadow chimes repeat on Ember’s ribbon sash.
  for (let i = 0; i < 3; i++) {
    const x = 0.072 + i * 0.03, tip = 0.62 + (i % 2) * 0.054;
    body.fabric([[[x - 0.009, 0.925, 0.144], [x + 0.009, 0.925, 0.144]],
    [[x + 0.006, 0.762, 0.162], [x + 0.027, 0.762, 0.16]], [[x - 0.014, tip, 0.173], [x + 0.009, tip + 0.013, 0.173]]],
      ['#d79354', '#869a8d', '#c66e4c'][i]);
    bell(body, [x - 0.001, tip, 0.175], 0.019);
  }
}

function lumenMantle(body: GroveFigureSculpt) {
  const { cloth, trim } = POCKET_PALETTES.lumen;
  body.shell([[0.981, 0.23, 0.151, -0.009], [1.013, 0.224, 0.159, -0.005],
  [1.17, 0.217, 0.153], [1.256, 0.193, 0.128], [1.307, 0.102, 0.085]], cloth, [0, 0, 0], 0.055, 32);
  const leaves = ['#637763', '#74876e', '#596f60'];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const dx = Math.sin(a), dz = Math.cos(a);
    const end = 0.896 - (i % 2) * 0.06;
    const p = (r: number, y: number, spread: number): Point => [dx * r * 1.27 + dz * spread, y, dz * r - dx * spread];
    body.fabric([[p(0.099, 1.278, -0.02), p(0.101, 1.285, 0), p(0.099, 1.278, 0.02)],
    [p(0.155, 1.121, -0.046), p(0.174, 1.127, 0), p(0.155, 1.121, 0.046)],
    [p(0.175, 0.998, -0.032), p(0.185, 0.998, 0), p(0.175, 0.998, 0.032)],
    [p(0.183, end, -0.002), p(0.188, end - 0.002, 0), p(0.183, end, 0.002)]], leaves[i % leaves.length]);
  }
  for (const side of [-1, 1]) {
    body.stroke([[side * 0.083, 1.214, 0.143], [side * 0.05, 1.182, 0.164], [0, 1.155, 0.177]], 0.005, trim);
  }
  body.oval([0, 1.15, 0.18], [0.022, 0.031, 0.009], '#a3c6ac');
}

function taviHarness(body: GroveFigureSculpt) {
  const strap = '#70513d', buckle = '#c59b5c';
  for (const side of [-1, 1]) {
    body.stroke([[side * 0.116, 1.265, -0.084], [side * 0.129, 1.287, 0.028], [side * 0.126, 1.23, 0.113],
    [side * 0.084, 1.134, 0.148], [-side * 0.104, 0.916, 0.111]], 0.019, strap);
    body.oval([side * 0.078, 1.12, 0.147], [0.024, 0.018, 0.008], buckle, [0, side * 0.38, side * 0.75]);
    body.oval([side * 0.078, 1.12, 0.154], [0.012, 0.01, 0.004], strap);
    const bottom: Point = [side * 0.066, 0.702, -0.154], wing: Point = [side * 0.352, 1.44, -0.213];
    body.fabric([[bottom, [side * 0.077, 0.71, -0.169]], [[side * 0.144, 0.99, -0.183], [side * 0.022, 0.973, -0.209]],
    [wing, [side * 0.065, 1.159, -0.205]]], '#d6c098');
    body.fabric([[[side * 0.047, 0.77, -0.221], [side * 0.065, 0.773, -0.224]],
    [[side * 0.152, 1.142, -0.218], [side * 0.107, 1.013, -0.226]],
    [wing, [side * 0.19, 1.255, -0.229]]], '#5e8eaa');
    body.limb(bottom, wing, 0.011, 0.008, '#b68b61');
    body.stroke([[side * 0.04, 1.13, -0.204], [side * 0.174, 1.285, -0.227], wing], 0.005, '#eef0c8');
    body.fabric([[wing, [side * 0.317, 1.417, -0.204]],
      [[side * 0.341, 1.361, -0.201], [side * 0.303, 1.397, -0.199]],
      [[side * 0.368, 1.324, -0.184], [side * 0.331, 1.346, -0.182]]], '#699aaf');
  }
  body.shell([[1.248, 0.144, 0.111], [1.28, 0.127, 0.097], [1.312, 0.098, 0.087]], '#6d9cab');
  body.panel([[1.088, 0.009, 0.16, 0.151], [1.159, 0.029, 0.16, 0.157], [1.265, 0.025, 0.115, 0.107]], '#8bb0b5', [0.088, 0, 0]);
  body.oval([-0.13, 0.864, 0.082], [0.074, 0.086, 0.045], strap);
  for (let i = 0; i < 3; i++) body.limb([-0.157 + i * 0.021, 0.887, 0.124], [-0.173 + i * 0.028, 0.962 + i * 0.008, 0.125], 0.006, 0.009, buckle);
}

function bell(sculpt: GroveFigureSculpt, at: Point, radius: number) {
  const r = radius;
  sculpt.shell([[-r * 1.75, r * 1.03, r * 1.03], [-r * 1.62, r * 1.10, r * 1.10], [-r * 1.38, r * 0.78, r * 0.78],
  [-r * 0.51, r * 0.63, r * 0.63], [-r * 0.25, r * 0.36, r * 0.36], [-r * 0.18, r * 0.12, r * 0.12]], '#c89a51', at);
  sculpt.oval([at[0], at[1] - r * 1.83, at[2]], [r * 0.22, r * 0.31, r * 0.22], '#997547');
}

export const sculptPocketClothes = { ferrin: ferrinApron, ember: emberShawl, lumen: lumenMantle, tavi: taviHarness };

export function sculptPocketEquipment(id: PocketGuideId, arm: GroveFigureSculpt) {
  const x = -0.077, z = 0.125;
  if (id === 'ferrin') {
    arm.stroke([[x + 0.03, -1.215, z], [x + 0.01, -0.82, z], [x, -0.39, z], [x - 0.023, 0.144, z], [x - 0.047, 0.365, z]], 0.014, '#976e46');
    const iris = '#aaa0c5';
    arm.oval([x - 0.05, 0.239, z], [0.018, 0.115, 0.012], '#648363', [0.03, 0, 0.32]);
    arm.oval([x - 0.024, 0.269, z], [0.016, 0.077, 0.009], '#8d9c71', [0.14, 0, -0.33]);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      arm.oval([x - 0.047 + dx * 0.025, 0.371, z + dz * 0.027], [0.026, 0.039, 0.018], iris, [dz * 0.76, a, -dx * 0.76]);
      arm.oval([x - 0.047 + dx * 0.014, 0.401, z + dz * 0.012], [0.017, 0.041, 0.014], '#9188b5', [dz * 0.18, a, -dx * 0.18]);
    }
  } else if (id === 'ember') {
    arm.stroke([[x - 0.026, -0.516, z], [x - 0.038, -0.447, z], [x, -0.381, z], [x + 0.035, -0.446, z], [x + 0.019, -0.514, z]], 0.008, '#845a3b');
    bell(arm, [x, -0.494, z], 0.064);
  } else if (id === 'lumen') {
    const brass = '#98875a', moss = '#526454';
    arm.stroke([[x - 0.087, -0.564, z], [x - 0.073, -0.474, z], [x, -0.398, z], [x + 0.064, -0.473, z], [x + 0.086, -0.564, z]], 0.009, brass);
    arm.shell([[-0.822, 0.058, 0.057], [-0.797, 0.09, 0.087], [-0.777, 0.088, 0.085]], moss, [x, 0, z]);
    arm.shell([[-0.578, 0.088, 0.086], [-0.564, 0.096, 0.091], [-0.543, 0.074, 0.073], [-0.526, 0.032, 0.03]], brass, [x, 0, z], 0.015);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
      arm.stroke([[x + dx * 0.077, -0.788, z + dz * 0.074], [x + dx * 0.096, -0.69, z + dz * 0.092], [x + dx * 0.078, -0.565, z + dz * 0.074]], 0.0055, brass);
    }
    for (const [dx, dy, dz] of sporeCaps) {
      arm.limb([x + dx * 0.6, -0.786, z + dz * 0.6], [x + dx, dy, z + dz], 0.008, 0.006, '#cfcd9c');
    }
  }
}

const sporeCaps = [[-0.032, -0.658, -0.008, 0.038], [0.021, -0.709, 0.019, 0.035], [0.028, -0.671, -0.036, 0.03]];

export function sculptSporeLanternCaps() {
  const fungi = new GroveFigureSculpt();
  for (const [dx, dy, dz, radius] of sporeCaps) {
    fungi.shell([[0, radius, radius], [radius * 0.45, radius * 0.93, radius * 0.93],
    [radius * 0.73, radius * 0.47, radius * 0.47], [radius * 0.8, radius * 0.12, radius * 0.12]],
      '#c8ebce', [dx - 0.077, dy, dz + 0.125]);
  }
  return fungi;
}
