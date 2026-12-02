import { Group, MeshStandardMaterial } from 'three';
import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';
import { addFacialExpressions, sculptFace } from './GroveGuidePortraits';
import { createGardenerHair } from './GardenerHair';

const fieldCoat = '#86785b';
const linen = '#c4ad82';
const leather = '#81533f';
const darkLeather = '#533e37';
const brass = '#dbb674';
const skin = '#bc876a';
const hair = '#493426';

function makeHead(pigment: MeshStandardMaterial) {
  const skull = new GroveFigureSculpt();
  const features = new GroveFigureSculpt();
  const faceParts = sculptFace(
    skull,
    features,
    { skin, blush: '#a97159', hair, strand: '#6e5041', iris: '#485548' },
    false,
    true,
    { jaw: 0.98, cheeks: 1.045, nose: 0.94, eye: 1.07, brow: 0.0025 },
  );
  const coiffure = createGardenerHair(pigment);
  const face = skull.finish('Gardener portrait', pigment);
  face.scale.set(0.89, 0.92, 0.87);
  face.add(coiffure.hair);
  const eyes = features.finish('Gardener eyes and mouth', pigment);
  eyes.position.y = 0.204;
  face.add(eyes);
  const head = new Group();
  head.name = 'Head';
  head.add(face);

  return { head, expression: addFacialExpressions(eyes, faceParts), updateHair: coiffure.updateHair };
}

function makeChest(pigment: MeshStandardMaterial) {
  const jacket = new GroveFigureSculpt();
  jacket.shell(
    [
      [-0.165, 0.202, 0.148],
      [-0.134, 0.203, 0.15],
      [0.045, 0.163, 0.116],
      [0.22, 0.183, 0.13],
      [0.365, 0.211, 0.145],
      [0.448, 0.197, 0.127],
      [0.496, 0.104, 0.09],
    ],
    fieldCoat,
    [0, 0, 0],
    0.02,
  );
  // The divided canvas apron opens at the knees when walking.
  for (const side of [-1, 1]) {
    jacket.fabric(
      [
        [
          [side * 0.019, 0.16, 0.135],
          [side * 0.09, 0.16, 0.119],
          [side * 0.138, 0.15, 0.085],
        ],
        [
          [side * 0.016, 0.038, 0.135],
          [side * 0.092, 0.039, 0.131],
          [side * 0.158, 0.035, 0.087],
        ],
        [
          [side * 0.022, -0.168, 0.152],
          [side * 0.111, -0.174, 0.14],
          [side * 0.178, -0.137, 0.093],
        ],
      ],
      '#9d8663',
    );
    jacket.stroke(
      [
        [side * 0.022, -0.153, 0.154],
        [side * 0.108, -0.158, 0.144],
        [side * 0.176, -0.124, 0.099],
      ],
      0.0035,
      linen,
    );
  }
  jacket.shell(
    [
      [0.111, 0.168, 0.133],
      [0.161, 0.166, 0.13],
    ],
    darkLeather,
  );
  jacket.oval([0, 0.134, 0.13], [0.026, 0.022, 0.008], brass);
  jacket.shell(
    [
      [0.435, 0.073, 0.067],
      [0.557, 0.065, 0.067],
    ],
    skin,
  );
  jacket.shell(
    [
      [0.473, 0.097, 0.09],
      [0.505, 0.092, 0.085],
      [0.528, 0.084, 0.08],
    ],
    '#8e8163',
  );

  jacket.fabric([
    [[-0.015, 0.479, 0.087], [0.016, 0.478, 0.092]], [[-0.015, 0.405, 0.135], [0.016, 0.407, 0.138]],
    [[-0.014, 0.304, 0.145], [0.016, 0.303, 0.145]], [[-0.014, 0.179, 0.138], [0.015, 0.178, 0.138]],
  ], '#71634b');
  for (const [y, z] of [[0.355, 0.148], [0.27, 0.144], [0.188, 0.14]]) {
    jacket.oval([0.001, y, z], [0.007, 0.007, 0.003], '#b79b65');
  }
  // The front and rear halves of the cross-body sling disappear under the hood.
  for (const depth of [-1, 1]) {
    const points: Point[] = [
      [-0.151, 0.473, depth * 0.041], [-0.119, 0.418, depth * 0.099],
      [-0.061, 0.306, depth * 0.149], [0.055, 0.174, depth * 0.136],
      [0.149, 0.082, depth * 0.099], [0.184, 0.048, depth * 0.042],
    ];
    jacket.fabric(points.map(([x, y, z]) => [[x - 0.015, y - 0.009, z], [x + 0.015, y + 0.009, z]]), leather);
    jacket.stroke(points.map(([x, y, z]) => [x + 0.012, y + 0.009, z + depth * 0.002]), 0.002, '#aa805b');
  }
  return jacket.finish('Gardener field coat and sling', pigment);
}

function makeArm(side: number, pigment: MeshStandardMaterial) {
  const shoulder = new GroveFigureSculpt(),
    forearm = new GroveFigureSculpt();
  const cuff = side * 0.044;
  shoulder.limb([0, 0, 0], [cuff, -0.225, -0.009], 0.079, 0.059, fieldCoat);
  shoulder.oval([0.009 * side, -0.039, -0.002], [0.071, 0.078, 0.071], fieldCoat);
  forearm.limb([0, 0.016, 0], [side * 0.008, -0.089, 0], 0.061, 0.056, linen);
  forearm.shell(
    [
      [-0.098, 0.058, 0.053],
      [-0.068, 0.063, 0.057],
      [-0.056, 0.059, 0.056],
    ],
    '#c4ad84',
  );
  forearm.limb([side * 0.008, -0.091, 0], [side * 0.008, -0.185, 0.009], 0.044, 0.034, skin);
  forearm.oval([side * 0.007, -0.223, 0.016], [0.038, 0.058, 0.034], skin, [-0.1, 0, side * 0.07]);
  forearm.oval([-side * 0.018, -0.216, 0.04], [0.016, 0.033, 0.016], skin, [
    -0.27,
    0,
    -side * 0.21,
  ]);
  // A doubled elbow patch, sleeve gathers, and four curled fingers break up the long outline.
  shoulder.oval([side * 0.043, -0.177, -0.044], [0.042, 0.058, 0.027], '#71654d', [-0.12, side * 0.29, side * 0.19]);
  forearm.stroke([[-0.049, -0.063, 0.018], [-0.021, -0.065, 0.054], [0.03, -0.07, 0.048], [0.056, -0.077, 0.013]], 0.003, '#ad946d');
  for (let finger = 0; finger < 4; finger++) {
    const x = side * (-0.017 + finger * 0.014);
    forearm.oval([x, -0.249 + 0.003 * (finger - 1.1) ** 2, 0.023], [0.009, 0.028 - finger * 0.0015, 0.015], skin, [-0.23, 0, side * (finger - 1) * 0.03]);
  }
  const arm = shoulder.finish('Gardener upper arm', pigment);
  const elbow = forearm.finish('Gardener rolled sleeve', pigment);
  arm.position.set(side * 0.175, 0.425, 0.001);
  elbow.position.set(cuff, -0.221, -0.009);
  arm.add(elbow);
  return { arm, elbow };
}

function makeLeg(side: number, pigment: MeshStandardMaterial) {
  const trousers = new GroveFigureSculpt(),
    lower = new GroveFigureSculpt(),
    shoe = new GroveFigureSculpt();
  trousers.shell(
    [
      [-0.366, 0.054, 0.053], [-0.345, 0.063, 0.061],
      [-0.284, 0.073, 0.068], [-0.258, 0.066, 0.066], [-0.238, 0.073, 0.069],
      [-0.095, 0.089, 0.089],
      [0.016, 0.088, 0.1],
    ],
    '#6b6658',
    [0, 0, 0],
    0.018,
  );
  lower.shell(
    [
      [-0.202, 0.049, 0.051],
      [-0.153, 0.061, 0.058, -0.002],
      [-0.124, 0.072, 0.073], [-0.108, 0.065, 0.065], [-0.088, 0.069, 0.066],
      [0.018, 0.061, 0.056],
    ],
    '#655f51',
  );
  lower.shell(
    [
      [-0.338, 0.05, 0.059],
      [-0.232, 0.065, 0.067, -0.006],
      [-0.167, 0.068, 0.072],
    ],
    leather,
  );
  lower.shell(
    [
      [-0.183, 0.071, 0.073],
      [-0.159, 0.072, 0.075],
      [-0.147, 0.067, 0.069],
    ],
    '#b58760',
  );
  shoe.shell(
    [
      [-0.078, 0.064, 0.112, 0.034],
      [-0.063, 0.065, 0.115, 0.034],
      [-0.046, 0.066, 0.115, 0.034],
    ],
    darkLeather,
  );
  shoe.shell(
    [
      [-0.053, 0.064, 0.112, 0.034],
      [-0.027, 0.066, 0.108, 0.03],
      [0.002, 0.061, 0.093, 0.019],
      [0.04, 0.049, 0.061],
    ],
    leather,
  );
  // The crossing leather gaiter straps and toe seam remain readable in profile.
  for (const [y, width] of [[-0.208, 0.061], [-0.273, 0.054]]) {
    lower.stroke([[-width, y + 0.018, 0.013], [-width * 0.45, y + 0.008, 0.059], [0.018, y - 0.012, 0.06], [width, y - 0.021, 0.02]], 0.006, '#a17b55');
  }
  shoe.stroke([[-0.056, -0.031, 0.069], [-0.033, -0.022, 0.082], [0, -0.018, 0.091], [0.037, -0.024, 0.079], [0.056, -0.033, 0.065]], 0.003, '#a8805e');
  const thigh = trousers.finish('Gardener thigh', pigment);
  const knee = lower.finish('Gardener boot shaft', pigment);
  const ankle = shoe.finish('Gardener boot sole', pigment);
  thigh.position.set(side * 0.092, 0.77, 0);
  knee.position.set(0, -0.353, 0);
  ankle.position.set(0, -0.337, 0);
  thigh.add(knee);
  knee.add(ankle);
  return { thigh, knee, ankle };
}

export function createGardenerFigure() {
  const root = new Group();
  root.name = 'Travelling gardener';
  const pigment = new MeshStandardMaterial({ vertexColors: true, roughness: 0.87 });
  const chest = makeChest(pigment);
  chest.position.y = 0.79;
  const { head, expression, updateHair } = makeHead(pigment);
  head.position.set(0, 0.524, 0.004);
  chest.add(head);
  const limbs = [-1, 1].map((side) => {
    const { arm, elbow } = makeArm(side, pigment);
    const { thigh, knee, ankle } = makeLeg(side, pigment);
    chest.add(arm);
    root.add(thigh);
    return { side, arm, elbow, thigh, knee, ankle };
  });
  root.add(chest);
  return { root, chest, head, expression, limbs, updateHair };
}
