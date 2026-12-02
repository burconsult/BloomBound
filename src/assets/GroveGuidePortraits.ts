import { Float32BufferAttribute, type Mesh } from 'three';
import { sculptGuideLocks } from './GuideHair';
import { faceShapes, sculptBrow, sculptFaceSkin, type FaceShape } from './GuideFaces';
import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';

import { isPocketGuide, POCKET_PALETTES, sculptPocketHead } from './PocketGuideHeadwear';

export const GUIDE_PALETTES = {
  ...POCKET_PALETTES,
  juniper: {
    cloth: '#ad514d', secondary: '#ebb0a0', pale: '#efcfaa', trim: '#c99861',
    skin: '#dc9e78', blush: '#cb8569', hair: '#703f30', strand: '#985737',
    iris: '#486052', scale: 0.99,
  },
  rowan: {
    cloth: '#3b665b', secondary: '#73806b', pale: '#e4c58c', trim: '#b98851',
    skin: '#ae7654', blush: '#986045', hair: '#393331', strand: '#55433a',
    iris: '#483827', scale: 1.035,
  },
  mira: {
    cloth: '#65527a', secondary: '#968aaa', pale: '#ead2bb', trim: '#ba8d69',
    skin: '#be876f', blush: '#aa6f5f', hair: '#342d3c', strand: '#53445b',
    iris: '#4d4249', scale: 0.97,
  },
  sable: {
    cloth: '#344e52', secondary: '#567477', pale: '#beb8a2', trim: '#bc9259',
    skin: '#ad785c', blush: '#9b674f', hair: '#676767', strand: '#b3a999',
    iris: '#414e46', scale: 1.065,
  },
};
export type GroveGuideId = keyof typeof GUIDE_PALETTES;

export function bloom(sculpt: GroveFigureSculpt, at: Point, size: number, pigment: string): void {
  for (let petal = 0; petal < 5; petal++) {
    const angle = petal * 2 * Math.PI / 5;
    const center: Point = [
      at[0] + Math.sin(angle) * size * 0.49,
      at[1] + Math.cos(angle) * size * 0.49,
      at[2],
    ];
    sculpt.oval(center, [size * 0.33, size * 0.56, size * 0.15], pigment, [0, 0, -angle]);
  }
  sculpt.oval([at[0], at[1], at[2] + size * 0.14], [size * 0.27, size * 0.25, size * 0.17], '#efbe71');
}

interface FaceParts {
  brows: number[][];
  irises: number[][];
}

export function sculptFace(
  head: GroveFigureSculpt, features: GroveFigureSculpt,
  palette: Pick<typeof GUIDE_PALETTES.rowan, 'skin' | 'blush' | 'hair' | 'strand' | 'iris'>,
  elder = false, freckles = false, shape: FaceShape = elder ? faceShapes.sable : faceShapes.mira,
): FaceParts {
  const parts: FaceParts = { brows: [], irises: [] };
  sculptFaceSkin(head, palette.skin, shape);
  // The narrow bridge widens at the tip of the nose.
  head.shell([
    [0.124, 0.014, 0.011, 0.155],
    [0.132, 0.026 * shape.nose, 0.023, 0.157],
    [0.147, 0.026 * shape.nose, 0.03, 0.155],
    [0.165, 0.018, 0.023, 0.15],
    [0.2, 0.014, 0.012, 0.144],
    [0.217, 0.012, 0.007, 0.14],
  ], palette.skin);
  const lipDepth = elder ? 0.024 : 0;
  features.stroke([
    [-0.036, -0.115, 0.127 + lipDepth],
    [-0.016, -0.123, 0.135 + lipDepth],
    [0.007, -0.123, 0.137 + lipDepth],
    [0.034, -0.115, 0.128 + lipDepth],
  ], 0.0035, elder ? '#694c43' : '#8b584d');
  features.oval([0, -0.124, 0.137 + lipDepth], [0.027, 0.004, 0.0025], '#805046');
  features.oval([0, -0.13, 0.138 + lipDepth], [0.023, 0.0042, 0.004], palette.blush);
  features.stroke([[-0.023,-0.121,0.137 + lipDepth],[-0.009,-0.119,0.14 + lipDepth],
    [0,-0.121,0.141 + lipDepth],[0.01,-0.118,0.14 + lipDepth],[0.025,-0.12,0.135 + lipDepth]],0.0029,palette.blush);
  for (const side of [-1, 1]) {
    head.oval([side * 0.154, 0.159, 0], [0.026, 0.046, 0.023], palette.skin, [0, 0, -side * 0.15]);
    head.oval([side * 0.169, 0.159, 0.014], [0.009, 0.024, 0.011], palette.blush);
    if (freckles) {
      for (let freckle = 0; freckle < 3; freckle++) {
        const cheekOffset = 0.081 + freckle * 0.009;
        const freckleCenter: Point = [
          side * cheekOffset,
          0.149 + 0.003 * Math.sin(freckle * 2),
          0.131 - freckle * 0.006,
        ];
        head.oval(freckleCenter, [0.0028, 0.0024, 0.002], palette.blush);
      }
    }
    const browStart = features.vertexCount;
    sculptBrow(features, side, 0.237 + shape.brow, elder ? palette.strand : palette.hair, elder);
    parts.brows.push([browStart, features.vertexCount]);
    head.oval([side * 0.017 * shape.nose, 0.133, 0.174], [0.008, 0.003, 0.004], palette.blush);
    // Both eyes share an origin on the lid line so a blink closes them in place.
    const eyeCenter: Point = [side * 0.066, 0, 0.138];
    const eyeTilt: Point = [0, side * 0.42, 0];
    features.oval(eyeCenter, [0.037, 0.018 * shape.eye, 0.01], '#eee0c4', eyeTilt);
    const irisStart = features.vertexCount;
    features.oval([side * 0.064, 0.001, 0.146], [0.016, 0.017 * shape.eye, 0.007], palette.iris, eyeTilt);
    features.oval([side * 0.063, 0.001, 0.153], [0.008, 0.012 * shape.eye, 0.0035], '#322c2c', eyeTilt);
    features.oval([side * 0.063 - 0.003, 0.007, 0.156], [0.0035, 0.0035, 0.002], '#fff0cc');
    parts.irises.push([irisStart, features.vertexCount]);
    features.stroke([
      [side * 0.032, 0.002, 0.148],
      [side * 0.058, 0.014, 0.148],
      [side * 0.083, 0.012, 0.135],
      [side * 0.098, 0.005, 0.123],
    ], 0.0038, palette.hair);
  }
  return parts;
}

export function sculptPortrait(id: GroveGuideId, head: GroveFigureSculpt, features: GroveFigureSculpt): FaceParts {
  const palette = GUIDE_PALETTES[id];
  const elder = id === 'sable';
  const parts = sculptFace(head, features, palette, elder, id === 'juniper' || id === 'tavi' || id === 'ember', faceShapes[id]);
  head.hairCap(palette.hair, elder ? 1.04 : 1.45, id === 'rowan' ? 1.3 : -0.5);
  if (isPocketGuide(id)) {
    sculptPocketHead[id](head);
  } else if (id === 'juniper') {
    head.oval([0.004, 0.288, -0.14], [0.113, 0.117, 0.1], palette.hair);
    head.oval([0.012, 0.3, -0.185], [0.096, 0.092, 0.069], palette.strand);
    for (let strand = 0; strand < 4; strand++) {
      const strandX = (strand - 1.5) * 0.03;
      head.stroke([
        [strandX - 0.065, 0.315, 0.115],
        [strandX - 0.045, 0.389, 0.06],
        [strandX + 0.02, 0.41, -0.027],
        [strandX + 0.055, 0.36, -0.104],
      ], 0.007, palette.strand);
    }
    head.oval([-0.132, 0.205, 0.072], [0.029, 0.089, 0.029], palette.hair, [0.3, 0.1, -0.23]);
    head.shell([
      [0.303, 0.256, 0.217],
      [0.312, 0.27, 0.225],
      [0.32, 0.254, 0.213],
      [0.33, 0.187, 0.186],
      [0.379, 0.166, 0.171],
      [0.419, 0.126, 0.13],
      [0.441, 0.073, 0.086],
    ], '#c29867', [0, 0, -0.015], 0.017, 40);
    head.shell([[0.328, 0.19, 0.191], [0.351, 0.183, 0.181]], '#a66b56', [0, 0, -0.015]);
    head.stroke([[0.107, 0.256, 0.102], [0.141, 0.281, 0.069], [0.169, 0.314, 0.026]], 0.006, '#78956f');
    bloom(head, [0.16, 0.35, 0.089], 0.037, '#e9aa9e');
    bloom(head, [0.177, 0.364, 0.053], 0.026, '#f1cf9a');
  } else if (id === 'rowan') {
    head.shell([
      [0.291, 0.183, 0.18],
      [0.311, 0.19, 0.188],
      [0.377, 0.172, 0.169, -0.015],
      [0.426, 0.112, 0.125, -0.038],
      [0.441, 0.028, 0.038, -0.055],
    ], palette.secondary);
    head.shell([[0.286, 0.185, 0.181], [0.3, 0.187, 0.184], [0.316, 0.187, 0.184]], palette.cloth);
    head.oval([0, 0.284, 0.123], [0.157, 0.014, 0.097], palette.cloth, [-0.1, 0, 0]);
    head.stroke([
      [0.128, 0.297, 0.109],
      [0.159, 0.373, 0.075],
      [0.166, 0.408, 0.043],
    ], 0.0065, palette.trim);
    head.oval([0.157, 0.37, 0.068], [0.015, 0.043, 0.006], palette.pale, [0.42, 0, -0.23]);
    head.oval([-0.12, 0.177, 0.069], [0.026, 0.073, 0.018], palette.hair, [0.22, 0, -0.26]);
  } else if (id === 'mira') {
    head.oval([0.025, 0.198, -0.12], [0.149, 0.202, 0.088], palette.hair);
    for (let plait = 0; plait < 5; plait++) {
      const taper = plait / 5;
      const braidX = 0.117 + 0.026 * Math.sin(plait * 1.6);
      const center: Point = [braidX, 0.154 - taper * 0.27, -0.038 + taper * 0.17];
      const radii: Point = [0.045 - taper * 0.017, 0.059 - taper * 0.019, 0.043 - taper * 0.016];
      const strandColor = plait % 2 ? palette.hair : palette.strand;
      head.oval(center, radii, strandColor, [0.42, 0.13, -0.16]);
    }
    head.oval([0.123, -0.077, 0.108], [0.029, 0.012, 0.026], '#ce999d');
    head.stroke([
      [-0.135, 0.238, 0.101],
      [-0.158, 0.312, 0.085],
      [-0.097, 0.391, 0.065],
      [0, 0.424, 0.058],
      [0.099, 0.392, 0.074],
      [0.139, 0.313, 0.091],
    ], 0.011, '#a68ba8');
    head.oval([0.043, 0.321, 0.143], [0.104, 0.037, 0.023], palette.hair, [0, 0.29, -0.28]);
    head.stroke([
      [-0.033, 0.342, 0.145],
      [0.039, 0.332, 0.159],
      [0.103, 0.303, 0.133],
      [0.134, 0.281, 0.102],
    ], 0.0048, palette.strand);
    head.oval([-0.109, 0.292, 0.114], [0.044, 0.079, 0.017], palette.hair, [0, -0.62, -0.57]);
    head.stroke([
      [-0.097, 0.302, 0.133],
      [-0.121, 0.27, 0.115],
      [-0.141, 0.235, 0.081],
    ], 0.0045, palette.strand);
  } else {
    // Build Sable’s beard out from the jaw, then comb the lighter strands into it.
    head.oval([0, 0.072, 0.071], [0.13, 0.092, 0.087], palette.hair);
    head.oval([0, 0.036, 0.098], [0.077, 0.064, 0.054], palette.hair, [0.18, 0, 0]);
    for (const side of [-1, 1]) {
      head.oval([side * 0.126, 0.137, 0.057], [0.034, 0.077, 0.044], palette.hair, [0.15, 0, -side * 0.23]);
      head.oval([side * 0.032, 0.099, 0.15], [0.041, 0.016, 0.019], palette.strand, [0, side * 0.27, side * 0.18]);
      head.stroke([
        [side * 0.104, 0.1, 0.107],
        [side * 0.078, 0.059, 0.138],
        [side * 0.05, 0.029, 0.142],
      ], 0.005, palette.strand);
      head.stroke([
        [side * 0.086, 0.357, 0.103],
        [side * 0.124, 0.316, 0.101],
        [side * 0.15, 0.25, 0.062],
      ], 0.01, palette.strand);
    }
    head.oval([-0.054, 0.342, 0.105], [0.087, 0.039, 0.033], palette.hair, [0, -0.43, -0.21]);
  }
  sculptGuideLocks(id, head, palette.hair, palette.strand);
  return parts;
}

/** Blink and articulate the lips independently on one small facial-detail mesh. */
export function addFacialExpressions(features: Mesh, parts?: FaceParts): number[] {
  const geometry = features.geometry;
  const position = geometry.getAttribute('position');
  const blink = new Float32Array(position.count * 3);
  const speech = new Float32Array(blink.length);
  const smile = new Float32Array(blink.length);
  const brow = new Float32Array(blink.length);
  const gaze = new Float32Array(blink.length);
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i), x = position.getX(i), index = i * 3;
    if (parts?.irises.some(([start, end]) => i >= start && i < end)) {
      gaze[index] = 0.006;
      gaze[index + 2] = -Math.sign(x) * 0.002;
    }
    if (parts ? parts.brows.some(([start, end]) => i >= start && i < end) : height > 0.022) {
      brow[index + 1] = 0.011 * (1 - Math.min(0.8, Math.abs(x - 0.055) * 3));
    } else if (height > -0.07) {
      blink[index + 1] = -height * 0.94;
    } else {
      speech[index + 1] = Math.min(0, height + 0.119) * 1.65;
      smile[index] = x * 0.16;
      smile[index + 1] = Math.pow(Math.abs(x) / 0.036, 1.6) * 0.01;
    }
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [blink, speech, smile, brow, gaze].map(values => new Float32BufferAttribute(values, 3));
  features.updateMorphTargets();
  return features.morphTargetInfluences!;
}
