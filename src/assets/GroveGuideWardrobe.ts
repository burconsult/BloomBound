import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';
import { bloom, GUIDE_PALETTES, type GroveGuideId } from './GroveGuidePortraits';

import { isPocketGuide } from './PocketGuideHeadwear';
import { sculptPocketClothes, sculptPocketEquipment } from './PocketGuideWardrobe';

export function sculptWardrobe(id: GroveGuideId, feet: GroveFigureSculpt, body: GroveFigureSculpt): void {
  const palette = GUIDE_PALETTES[id];
  const wearsSkirt = id === 'juniper' || id === 'mira' || id === 'ember' || id === 'lumen';
  for (const side of [-1, 1]) {
    const legX = side * 0.086;
    const bootOrigin: Point = [legX, 0, side * 0.014];
    feet.limb([legX, 0.13, side * 0.014], [side * 0.082, 0.84, -0.008], 0.048, 0.085, wearsSkirt ? '#695956' : '#535750');
    feet.shell([
      [0.032, 0.059, 0.111, 0.031],
      [0.048, 0.065, 0.117, 0.03],
      [0.08, 0.064, 0.115, 0.031],
      [0.11, 0.057, 0.099, 0.022],
      [0.15, 0.052, 0.068],
      [0.23, 0.057, 0.061],
      [0.255, 0.057, 0.062],
    ], '#694e3f', bootOrigin);
    feet.shell([
      [0.038, 0.064, 0.115, 0.032],
      [0.05, 0.067, 0.12, 0.03],
      [0.059, 0.066, 0.118, 0.03],
    ], '#473d36', bootOrigin);
    if (id === 'ferrin') {
      feet.shell([[0.237,0.059,0.063],[0.315,0.066,0.071],[0.443,0.072,0.071],[0.452,0.072,0.07]], '#635a48', bootOrigin);
      feet.shell([[0.42,0.073,0.073],[0.449,0.074,0.073]], '#91825d', bootOrigin);
    }
    feet.shell([[0.226, 0.059, 0.064], [0.246, 0.06, 0.065]], palette.trim, bootOrigin);
  }

  if (wearsSkirt) {
    const hemHeight = id === 'mira' ? 0.32 : 0.44;
    const hemHalfWidth = id === 'mira' ? 0.268 : 0.242;
    body.shell([
      [hemHeight, hemHalfWidth, 0.178],
      [hemHeight + 0.039, hemHalfWidth * 0.99, 0.178],
      [0.62, hemHalfWidth * 0.88, 0.16],
      [0.824, 0.171, 0.128],
      [0.928, 0.14, 0.104],
    ], palette.cloth, [0, 0, 0], 0.045, 32);
    body.shell([
      [hemHeight + 0.024, hemHalfWidth * 1.004, 0.181],
      [hemHeight + 0.041, hemHalfWidth, 0.18],
    ], palette.trim, [0, 0, 0], 0.045, 32);
  } else {
    const hem = id === 'sable' ? 0.39 : 0.69;
    body.shell([
      [hem, id === 'sable' ? 0.209 : 0.187, 0.145],
      [hem + 0.04, 0.201, 0.144],
      [0.825, 0.177, 0.131],
      [1.04, 0.151, 0.115],
    ], palette.cloth, [0, 0, 0], 0.025);
    body.shell([
      [hem + 0.014, id === 'sable' ? 0.211 : 0.193, 0.147],
      [hem + 0.03, id === 'sable' ? 0.21 : 0.197, 0.147],
    ], palette.trim, [0, 0, 0], 0.025);
  }
  body.shell([
    [0.885, 0.15, 0.112],
    [0.93, 0.15, 0.114],
    [1.054, 0.148, 0.115],
    [1.173, 0.185, 0.135, 0.003],
    [1.237, 0.199, 0.127],
    [1.286, 0.146, 0.096],
    [1.303, 0.099, 0.084],
  ], palette.secondary);
  body.limb([0, 1.253, 0], [0, 1.432, 0.004], 0.069, 0.071, palette.skin);

  if (isPocketGuide(id)) {
    sculptPocketClothes[id](body);
  } else if (id === 'juniper') {
    // The stitched apron hangs free of the skirt at its lower edge.
    body.panel([
      [0.5, 0.135, 0.185, 0.151, 0.022],
      [0.518, 0.15, 0.186, 0.144, 0.02],
      [0.624, 0.15, 0.175, 0.131, 0.009],
      [0.796, 0.132, 0.153, 0.113],
      [0.92, 0.105, 0.139, 0.09],
      [1.036, 0.09, 0.135, 0.097],
      [1.155, 0.092, 0.153, 0.113],
    ], palette.pale);
    body.panel([[0.527, 0.145, 0.188, 0.147, 0.017], [0.535, 0.147, 0.188, 0.148, 0.017]], palette.trim);

    for (const side of [-1, 1]) {
      body.stroke([
        [side * 0.09, 1.13, 0.124],
        [side * 0.112, 1.213, 0.108],
        [side * 0.11, 1.278, 0.056],
        [side * 0.111, 1.282, -0.035],
        [side * 0.085, 1.05, -0.107],
      ], 0.012, palette.pale);
    }
    body.panel([
      [0.716, 0.033, 0.17, 0.159, 0.009],
      [0.733, 0.047, 0.168, 0.157],
      [0.8, 0.049, 0.16, 0.148],
    ], '#c59277', [0.052, 0, 0]);
    bloom(body, [0.053, 0.763, 0.167], 0.019, '#f3d8a0');
  } else if (id === 'rowan' || id === 'sable') {
    body.shell([
      [1.108, id === 'sable' ? 0.232 : 0.218, 0.155],
      [1.124, 0.227, 0.155],
      [1.229, 0.206, 0.141],
      [1.282, 0.156, 0.106],
      [1.316, 0.088, 0.081],
    ], id === 'sable' ? palette.secondary : palette.cloth, [0, 0, 0], 0.04);
    body.shell([
      [1.109, id === 'sable' ? 0.234 : 0.22, 0.157],
      [1.123, 0.23, 0.157],
    ], palette.trim, [0, 0, 0], 0.04);
    if (id === 'rowan') {
      body.shell([[1.249, 0.139, 0.112], [1.274, 0.135, 0.112], [1.307, 0.101, 0.086]], palette.pale);
      body.panel([
        [1.038, 0.008, 0.116, 0.114],
        [1.096, 0.033, 0.134, 0.13, 0.012],
        [1.139, 0.033, 0.151, 0.145],
        [1.205, 0.025, 0.149, 0.146],
        [1.27, 0.029, 0.11, 0.105],
      ], palette.pale, [0.098, 0, 0]);
      // The shoulder strap crosses the scarf and finishes at the compass satchel.
      body.stroke([
        [-0.131, 1.255, 0.074],
        [-0.074, 1.149, 0.153],
        [0.026, 1.039, 0.124],
        [0.148, 0.892, 0.079],
      ], 0.015, '#785741');
      body.oval([0.157, 0.848, 0.087], [0.084, 0.088, 0.044], '#81583d', [0, 0.36, -0.1]);
      body.oval([0.159, 0.868, 0.121], [0.077, 0.046, 0.017], '#ad8050', [0, 0.36, -0.1]);
      body.oval([0.151, 0.857, 0.143], [0.025, 0.026, 0.009], palette.pale, [0, 0.36, 0]);
      body.stroke([[0.139, 0.848, 0.152], [0.16, 0.871, 0.149]], 0.004, palette.cloth);
    } else {
      body.panel([
        [1.093, 0.026, 0.158, 0.153, 0.01],
        [1.139, 0.074, 0.166, 0.154, 0.014],
        [1.207, 0.111, 0.151, 0.13],
        [1.276, 0.086, 0.114, 0.088],
      ], '#496669');
      body.stroke([
        [-0.079, 1.246, 0.137],
        [-0.044, 1.198, 0.16],
        [0, 1.17, 0.172],
        [0.048, 1.204, 0.157],
        [0.08, 1.249, 0.136],
      ], 0.006, palette.trim);
      for (const side of [-1, 1]) {
        body.stroke([
          [side * 0.07, 1.25, 0.108],
          [side * 0.058, 1.145, 0.153],
          [side * 0.045, 1.013, 0.117],
          [side * 0.048, 0.797, 0.139],
          [side * 0.061, 0.42, 0.145],
        ], 0.008, palette.trim);
      }
      for (let button = 0; button < 3; button++) {
        const center: Point = [0, 1.175 - button * 0.06, 0.153 - button * 0.012];
        body.oval(center, [0.013, 0.012, 0.008], palette.trim);
      }
    }
  } else {
    body.shell([
      [1.208, 0.199, 0.141],
      [1.247, 0.201, 0.132],
      [1.3, 0.107, 0.092],
    ], palette.pale, [0, 0, 0], 0.052);
    body.panel([
      [0.923, 0.086, 0.137, 0.109],
      [1.013, 0.11, 0.135, 0.084],
      [1.116, 0.137, 0.15, 0.071],
      [1.217, 0.133, 0.15, 0.093, 0.012],
    ], '#807094');
    for (const side of [-1, 1]) {
      body.stroke([
        [side * 0.08, 0.94, 0.118],
        [side * 0.106, 1.036, 0.11],
        [side * 0.12, 1.12, 0.107],
        [side * 0.121, 1.205, 0.113],
      ], 0.006, palette.trim);
    }
    body.stroke([
      [-0.081, 1.217, 0.139],
      [-0.034, 1.131, 0.159],
      [0.08, 1.035, 0.12],
      [0.111, 0.916, 0.095],
    ], 0.012, '#c1939e');

    body.stroke([
      [0.113, 0.896, 0.09],
      [0.114, 0.748, 0.147],
      [0.085, 0.578, 0.173],
      [0.108, 0.459, 0.175],
    ], 0.014, '#c1939e');
  }
  body.shell([
    [0.905, 0.158, 0.138],
    [0.925, 0.157, 0.139],
    [0.945, 0.157, 0.136],
  ], id === 'mira' ? '#9f8198' : '#7b5845');
}

export function sculptArm(
  id: GroveGuideId, side: number, upper: GroveFigureSculpt, forearm: GroveFigureSculpt,
): void {
  const palette = GUIDE_PALETTES[id];
  const elbow: Point = [side * 0.056, -0.198, -0.006];
  const wrist: Point = [side * 0.072, -0.353, 0.098];
  const cuff = id === 'juniper' ? palette.pale : palette.secondary;
  upper.limb([0, 0, 0], elbow, 0.078, 0.061, palette.secondary);
  upper.oval([side * 0.011, -0.029, 0], [0.069, 0.07, 0.072], palette.secondary, [0, 0, side * 0.21]);
  upper.limb([side * 0.046, -0.157, -0.004], elbow, 0.062, 0.062, cuff);
  forearm.oval(elbow, [0.058, 0.056, 0.053], cuff);
  forearm.limb(elbow, wrist, 0.059, 0.041, cuff);
  forearm.limb([side * 0.068, -0.319, 0.074], wrist, 0.048, 0.043, palette.pale);
  forearm.limb([side * 0.069, -0.33, 0.083], [side * 0.07, -0.336, 0.087], 0.048, 0.046, palette.trim);
  // Fingers curve across the palm and the thumb overlaps the handle of each guide’s tool.
  forearm.oval([side * 0.073, -0.379, 0.105], [0.039, 0.038, 0.026], palette.skin, [-0.22, 0, side * 0.12]);
  for (let i = 0; i < 4; i++) {
    const x = side * (0.047 + i * 0.016), end = -0.41 - Math.sin(i * Math.PI / 3) * 0.009;
    forearm.oval([x, end + 0.008, 0.111 + (i % 2) * 0.003], [0.0098, 0.021, 0.012], palette.skin, [-0.35, 0, side * 0.1]);
  }
  forearm.oval([side * 0.045, -0.384, 0.127], [0.014, 0.024, 0.013], palette.skin, [-0.7, 0, -side * 0.36]);
}

export function sculptEquipment(id: GroveGuideId, side: number, arm: GroveFigureSculpt): number | undefined {
  const palette = GUIDE_PALETTES[id];
  if (isPocketGuide(id)) {
    if (side === -1) sculptPocketEquipment(id, arm);
  } else if (id === 'juniper' && side === -1) {
    const basketX = -0.115;
    const basketZ = 0.121;
    arm.shell([
      [-0.652, 0.063, 0.051],
      [-0.638, 0.092, 0.064],
      [-0.558, 0.119, 0.079],
      [-0.542, 0.121, 0.082],
    ], '#ba8752', [basketX, 0, basketZ]);
    for (let band = 0; band < 3; band++) {
      const bandHeight = -0.627 + band * 0.025;
      const bandHalfWidth = 0.096 + band * 0.008;
      arm.shell([
        [bandHeight, bandHalfWidth, 0.067 + band * 0.004],
        [bandHeight + 0.008, bandHalfWidth + 0.002, 0.069 + band * 0.004],
      ], '#d9a76b', [basketX, 0, basketZ]);
    }
    arm.stroke([
      [basketX - 0.102, -0.55, basketZ],
      [basketX - 0.09, -0.463, basketZ],
      [basketX - 0.04, -0.407, basketZ],
      [basketX + 0.02, -0.397, basketZ],
      [basketX + 0.083, -0.461, basketZ],
      [basketX + 0.107, -0.549, basketZ],
    ], 0.009, '#8c643f');
    for (let flower = 0; flower < 4; flower++) {
      const stemX = basketX - 0.068 + flower * 0.043;
      const stemY = -0.527 + 0.016 * Math.sin(flower * 2);
      const flowerDepth = basketZ + 0.035 - (flower % 2) * 0.035;
      const petalColor = flower % 2 ? '#ebbd86' : '#e59b94';
      arm.oval([stemX, stemY, basketZ + 0.005], [0.016, 0.035, 0.012], '#69835e', [0, 0, 0.6 - flower * 0.34]);
      bloom(arm, [stemX, stemY + 0.012, flowerDepth], 0.032, petalColor);
    }
  } else if (id === 'juniper' && side === 1) {
    arm.stroke([[0.096,-0.368,0.093],[0.073,-0.39,0.122],[0.048,-0.414,0.141],
      [0.017,-0.439,0.172],[-0.002,-0.462,0.194]],0.0048,'#698357');
    arm.oval([0.039,-0.422,0.16],[0.011,0.024,0.007],'#8ba46b',[0.4,0,-0.68]);
    // The flower hangs face-down at rest and opens toward the gardener as she lifts her wrist.
    for (let i=0; i<6; i++) {
      const a = i * Math.PI / 3;
      arm.oval([-0.002 + Math.sin(a)*0.018,-0.464,0.194 + Math.cos(a)*0.018],[0.014,0.009,0.024],
        i % 2 ? '#e58c82' : '#f1a896',[0,a,0]);
    }
    arm.oval([-0.002,-0.473,0.194],[0.014,0.008,0.014],'#e9bc61');
  } else if (id === 'rowan' && side === -1) {
    // A pocket survey of the valley, creased twice to fit the compass satchel.
    const corners: Point[][] = [
      [[-0.22, -0.395, 0.192], [-0.12, -0.399, 0.204], [-0.012, -0.397, 0.19]],
      [[-0.224, -0.33, 0.158], [-0.121, -0.336, 0.169], [-0.011, -0.33, 0.153]],
      [[-0.225, -0.264, 0.116], [-0.122, -0.267, 0.127], [-0.011, -0.261, 0.11]],
    ];
    arm.fabric(corners, '#dfc394');
    arm.stroke([[-0.211,-0.382,0.187],[-0.17,-0.351,0.178],[-0.133,-0.343,0.181],[-0.1,-0.314,0.161],[-0.063,-0.3,0.146]],0.0038,'#517e7d');
    arm.stroke([[-0.169,-0.3,0.149],[-0.141,-0.312,0.157],[-0.121,-0.34,0.172],[-0.092,-0.351,0.177],[-0.068,-0.357,0.172]],0.0025,'#93644e');
  } else if (id === 'mira' && side === -1) {
    arm.stroke([
      [-0.044, -0.466, 0.091],
      [-0.09, -0.351, 0.12],
      [-0.145, -0.196, 0.141],
    ], 0.012, palette.trim);
    arm.oval([-0.148, -0.184, 0.141], [0.022, 0.021, 0.021], palette.pale);
    const ribbonsStart = arm.vertexCount;
    for (let ribbon = 0; ribbon < 2; ribbon++) {
      const rows: Point[][] = [];
      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        const x = -0.149 - t * (0.13 + ribbon * 0.04) - Math.sin(t * 6) * 0.03;
        const y = -0.187 - t * (0.32 - ribbon * 0.073);
        const z = 0.141 + Math.sin(t * 7 + ribbon) * 0.019;
        const width = 0.012 + Math.sin(t * Math.PI) * 0.006;
        const twist = t * 3 + ribbon;
        rows.push([[x - Math.cos(twist)*width,y,z - Math.sin(twist)*width], [x,y,z + 0.0025],
          [x + Math.cos(twist)*width,y + (i===9 ? 0.01 : 0),z + Math.sin(twist)*width]]);
      }
      arm.fabric(rows, ribbon ? '#ecca9b' : '#d594a7');
    }
    return ribbonsStart;
  } else if (id === 'mira') {
    arm.shell([
      [-0.44, 0.048, 0.043],
      [-0.432, 0.05, 0.044],
      [-0.426, 0.034, 0.033],
      [-0.376, 0.034, 0.034],
      [-0.371, 0.048, 0.044],
      [-0.36, 0.047, 0.043],
    ], palette.trim, [0.077, 0, 0.132]);
    arm.shell([[-0.425, 0.036, 0.035], [-0.378, 0.036, 0.035]], '#bc8f9d', [0.077, 0, 0.132]);
  } else if (id === 'sable' && side === -1) {
    const staveX = -0.079;
    const staveZ = 0.122;
    arm.limb([staveX, -1.22, staveZ], [staveX, 0.14, staveZ], 0.017, 0.021, '#886440');
    arm.limb([staveX, 0.073, staveZ], [staveX, 0.155, staveZ], 0.023, 0.023, palette.trim);
    arm.stroke([
      [staveX, 0.14, staveZ],
      [staveX - 0.046, 0.183, staveZ],
      [staveX - 0.039, 0.236, staveZ],
      [staveX, 0.266, staveZ],
      [staveX + 0.039, 0.236, staveZ],
      [staveX + 0.046, 0.183, staveZ],
      [staveX, 0.14, staveZ],
    ], 0.012, '#cba665');
    arm.oval([staveX, 0.195, staveZ], [0.016, 0.029, 0.012], '#9ec5aa');
    arm.stroke([
      [staveX, 0.112, staveZ],
      [staveX - 0.047, 0.112, staveZ],
      [staveX - 0.05, 0.086, staveZ],
    ], 0.01, palette.trim);
  }
}
