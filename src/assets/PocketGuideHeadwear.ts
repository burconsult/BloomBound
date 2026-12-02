import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';

export const POCKET_PALETTES = {
  ferrin: {
    cloth: '#275b65', secondary: '#83aaa1', pale: '#f2d8a7', trim: '#bd985f',
    skin: '#b98563', blush: '#a06e56', hair: '#49403a', strand: '#716353',
    iris: '#476865', scale: 1.045,
  },
  ember: {
    cloth: '#435362', secondary: '#b54139', pale: '#f1b579', trim: '#d99c4e',
    skin: '#a77153', blush: '#85513f', hair: '#452e29', strand: '#774936',
    iris: '#755237', scale: 0.995,
  },
  lumen: {
    cloth: '#38594e', secondary: '#544b67', pale: '#c4cfa5', trim: '#a6ba88',
    skin: '#b39278', blush: '#906f62', hair: '#594a52', strand: '#897775',
    iris: '#4c6555', scale: 1.03,
  },
  tavi: {
    cloth: '#365d77', secondary: '#bb683e', pale: '#f1cf92', trim: '#c79858',
    skin: '#976047', blush: '#764632', hair: '#393131', strand: '#664a3e',
    iris: '#473e34', scale: 0.98,
  },
};

export type PocketGuideId = keyof typeof POCKET_PALETTES;
export function isPocketGuide(id: string): id is PocketGuideId { return Object.hasOwn(POCKET_PALETTES, id); }

function ferrinHat(head: GroveFigureSculpt) {
  const straw = '#ceac70', underside = '#aa8455', band = '#54786b';
  const rows: Point[][] = [];
  // The dipped sun brim flares further over the nape than over the eyes.
  for (const [radius, height] of [[0.17, 0.32], [0.23, 0.31], [0.31, 0.291]]) {
    const row: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * 2 * Math.PI;
      const ripple = (Math.cos(a * 3 + 0.54) * 0.009 + Math.sin(a) * 0.016) * radius / 0.31;
      row.push([Math.sin(a) * radius, height + ripple + Math.cos(a) * 0.014, Math.cos(a) * radius * 0.88 - 0.015]);
    }
    rows.push(row);
  }
  head.fabric(rows, straw);
  head.stroke(rows[2], 0.006, underside);
  head.shell([[0.302, 0.179, 0.163], [0.322, 0.18, 0.169], [0.402, 0.164, 0.153],
  [0.442, 0.141, 0.132], [0.455, 0.089, 0.086]], straw, [0, 0, -0.015], 0.013, 36);
  head.shell([[0.317, 0.185, 0.173], [0.345, 0.179, 0.169]], band, [0, 0, -0.015]);
  for (const y of [0.362, 0.377, 0.39]) {
    const radius = 0.175 - (y - 0.362) * 0.24;
    head.shell([[y, radius, radius * 0.945], [y + 0.003, radius, radius * 0.945]], '#b68f5b', [0, 0, -0.015]);
  }
  head.oval([-0.158, 0.338, 0.066], [0.013, 0.054, 0.011], '#a7b885', [0.2, 0, -0.57]);
  head.oval([-0.154, 0.344, 0.074], [0.015, 0.03, 0.01], '#7d779d', [0.42, 0.1, -0.3]);
  head.oval([0, 0.188, -0.125], [0.136, 0.075, 0.094], '#4b443d');
  for (const s of [-1, 1]) {
    head.oval([s * 0.151, 0.195, 0.048], [0.027, 0.065, 0.037], '#554a42', [0.28, 0, s * 0.2]);
    head.stroke([[s * 0.102, 0.184, 0.119], [s * 0.111, 0.181, 0.112], [s * 0.121, 0.181, 0.105]], 0.0022, '#a27660');
  }
}

function emberBraids(head: GroveFigureSculpt) {
  const { hair, strand } = POCKET_PALETTES.ember;
  head.oval([-0.027, 0.27, -0.151], [0.12, 0.125, 0.108], hair);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 2 * Math.PI;
    head.oval([-0.03 + Math.sin(a) * 0.065, 0.278 + Math.cos(a) * 0.057, -0.19], [0.055, 0.08, 0.056], i % 2 ? hair : strand, [0, 0, -a]);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6, x = side * (0.056 + 0.096 * t);
      const y = 0.36 - t * 0.192, z = 0.132 - t * 0.097;
      head.oval([x, y, z], [0.037, 0.042, 0.028], i % 2 ? hair : strand, [0.35, side * 0.35, -side * 0.51]);
    }
    head.oval([side * 0.165, 0.125, 0.012], [0.01, 0.016, 0.009], '#dfb36f');
  }
  head.stroke([[-0.159, 0.252, 0.069], [-0.126, 0.333, 0.099], [-0.067, 0.386, 0.084],
  [0.002, 0.405, 0.068], [0.081, 0.377, 0.087], [0.14, 0.319, 0.084], [0.157, 0.255, 0.068]], 0.012, '#c66646');
  head.oval([0.133, 0.334, 0.084], [0.047, 0.014, 0.014], '#e0ae73', [0.4, 0, 0.47]);
}

function lumenHood(head: GroveFigureSculpt) {
  const rows: Point[][] = [];
  // Model the complete opening, crown and tapering nape around the actual face.
  for (const [w, h, cy, z] of [[0.178, 0.212, 0.181, 0.091], [0.193, 0.223, 0.18, 0.027],
  [0.188, 0.236, 0.19, -0.105], [0.146, 0.182, 0.22, -0.18], [0.035, 0.066, 0.276, -0.254], [0.01, 0.014, 0.235, -0.286]]) {
    const row: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * 2 * Math.PI, top = Math.cos(a);
      row.push([Math.sin(a) * w * (1 - Math.max(top, 0) * 0.12), cy + h * top, z + top * 0.026]);
    }
    rows.push(row);
  }
  head.fabric(rows, POCKET_PALETTES.lumen.secondary);
  head.stroke(rows[0], 0.008, '#a49ab0');
  for (const side of [-1, 1]) {
    head.stroke([[side * 0.12, 0.341, 0.103], [side * 0.137, 0.298, 0.09], [side * 0.145, 0.235, 0.082]], 0.011, '#8d7a77');
  }
}

function taviGoggles(head: GroveFigureSculpt) {
  const leather = '#694339', binding = '#9f7654';
  head.shell([[0.278, 0.176, 0.165], [0.308, 0.184, 0.179], [0.385, 0.167, 0.155],
  [0.426, 0.118, 0.121], [0.442, 0.048, 0.052]], leather, [0, 0, -0.007], 0.018, 32);
  head.shell([[0.306, 0.187, 0.18], [0.332, 0.184, 0.18]], '#443735', [0, 0, -0.005]);
  for (const side of [-1, 1]) {
    head.oval([side * 0.158, 0.242, -0.014], [0.037, 0.077, 0.062], leather, [0.08, 0, side * 0.08]);
    head.stroke([[side * 0.142, 0.189, 0.015], [side * 0.16, 0.218, 0.02], [side * 0.172, 0.274, 0.028]], 0.007, binding);
    head.oval([side * 0.067, 0.312, 0.161], [0.063, 0.052, 0.028], '#b88d55', [0, side * 0.28, -side * 0.06]);
    head.oval([side * 0.066, 0.314, 0.185], [0.049, 0.038, 0.012], '#568897', [0, side * 0.28, -side * 0.06]);
    head.oval([side * 0.066 - 0.009, 0.328, 0.193], [0.025, 0.006, 0.007], '#b5d7c6', [0, side * 0.28, -0.45]);
  }
  head.stroke([[-0.022, 0.313, 0.178], [0, 0.326, 0.183], [0.022, 0.313, 0.178]], 0.009, binding);
  head.oval([0.055, 0.269, 0.131], [0.083, 0.026, 0.022], '#45352e', [0.22, 0.15, -0.17]);
}

export const sculptPocketHead = { ferrin: ferrinHat, ember: emberBraids, lumen: lumenHood, tavi: taviGoggles };
