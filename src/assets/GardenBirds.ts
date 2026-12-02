import { Color, Group, MathUtils, type Mesh, type MeshStandardMaterial } from 'three';
import { FaunaSculpt, coatMaterial } from './FaunaSculpt';
import type { Point } from './GroveFigureSculpt';

export type HummingbirdColor = 'jade' | 'rose' | 'gold';
const plumage = {
  jade: { back: '#357563', throat: '#30aa8e', light: '#aad5ac', crown: '#4d9d86' },
  rose: { back: '#596e75', throat: '#cb6595', light: '#f1acbd', crown: '#8a8299' },
  gold: { back: '#6c835b', throat: '#dc9446', light: '#f5d38a', crown: '#a4a467' },
};

function birdEye(g: FaunaSculpt, x: number, y: number, z: number, sign: number) {
  g.oval([sign * x, y, z], [0.006, 0.014, 0.016], '#292c35');
  g.oval([sign * (x + 0.005), y + 0.005, z + 0.006], [0.002, 0.004, 0.004], '#fff1d2');
}

function hummingbirdWing(sign: number, material: MeshStandardMaterial) {
  const g = new FaunaSculpt();
  // Each vane meets its neighbor across the inner wing. Only the last few millimetres of the primaries separate.
  const root: Point = [0, 0, 0.005];
  let previous: Point = [sign * 0.072, 0.019, -0.114];
  const tips: Point[] = [
    [0.118, 0.03, -0.149],
    [0.163, 0.044, -0.167],
    [0.207, 0.055, -0.178],
    [0.247, 0.062, -0.179],
    [0.285, 0.07, -0.17],
    [0.314, 0.075, -0.153],
    [0.338, 0.081, -0.132],
    [0.35, 0.086, -0.111],
  ];
  for (const [i, point] of tips.entries()) {
    const tip: Point = [sign * point[0], point[1], point[2]];
    const base: Point = [sign * (0.026 + 0.005 * i), 0.017 + 0.002 * i, -0.014 + i * 0.006];
    const mid: Point = [(tip[0] + previous[0]) * 0.28, 0.05 + i * 0.006, (tip[2] + previous[2]) * 0.23];
    const far: Point = [
      MathUtils.lerp(previous[0], tip[0], 0.22),
      MathUtils.lerp(previous[1], tip[1], 0.22),
      MathUtils.lerp(previous[2], tip[2], 0.22) + 0.003,
    ];
    g.fabric(
      [
        [root, base],
        [mid, [mid[0] + sign * 0.011, mid[1] + 0.003, mid[2] + 0.005]],
        [previous, tip],
      ],
      i % 2 ? '#648282' : '#7f9893',
    );
    g.taper([base, mid, far], [0.002, 0.0015, 0.0005], '#a4b1a6');
    previous = tip;
  }
  g.fabric(
    [
      [
        [0, 0.005, 0.038],
        [0, 0.016, -0.041],
      ],
      [
        [sign * 0.115, 0.074, 0.012],
        [sign * 0.127, 0.053, -0.092],
      ],
      [
        [sign * 0.228, 0.105, -0.034],
        [sign * 0.207, 0.072, -0.139],
      ],
      [
        [sign * 0.35, 0.086, -0.111],
        [sign * 0.297, 0.075, -0.14],
      ],
    ],
    '#7f9c98',
  );
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    g.feather(
      [sign * (0.012 + t * 0.07), 0.016 + t * 0.055, 0.022],
      [sign * (0.066 + t * 0.11), 0.06 + t * 0.031, -0.04],
      [sign * (0.095 + t * 0.15), 0.053 + t * 0.027, -0.08 - t * 0.034],
      0.015,
      i % 2 ? '#78999a' : '#90a9a0',
    );
  }
  const wing = g.finish('Hummingbird flight feathers', material);
  wing.position.set(sign * 0.053, 0.161, 0.039);
  return wing;
}

export function createHummingbird(color: HummingbirdColor, height: number) {
  const group = new Group(),
    g = new FaunaSculpt(),
    pigment = plumage[color];
  group.name = color + ' hummingbird';
  group.userData.soundSite = 'birds';
  const material = coatMaterial();
  material.roughness = 0.65;
  material.metalness = 0.09;
  const gorge = new Color(pigment.throat),
    crown = new Color(pigment.crown);
  g.coat(
    [
      [-0.153, 0.072, 0.004, 0.007],
      [-0.108, 0.085, 0.032, 0.032],
      [-0.068, 0.103, 0.054, 0.055],
      [-0.019, 0.125, 0.066, 0.07],
      [0.024, 0.143, 0.073, 0.08],
      [0.053, 0.166, 0.072, 0.085],
      [0.078, 0.191, 0.068, 0.081],
      [0.104, 0.21, 0.069, 0.074],
      [0.126, 0.218, 0.066, 0.064],
      [0.148, 0.224, 0.053, 0.049],
      [0.168, 0.227, 0.032, 0.029],
      [0.183, 0.228, 0.009, 0.012],
    ],
    pigment.back,
    pigment.crown,
    '#e9dfc7',
    28,
    (tint, z, top) => {
      const face = MathUtils.smoothstep(z, 0.052, 0.113);
      tint.lerp(crown, face);
      const throat = face * (1 - MathUtils.smoothstep(top, -0.32, 0.17));
      tint.lerp(gorge, throat);
    },
  );
  for (const sign of [-1, 1]) {
    birdEye(g, 0.059, 0.238, 0.133, sign);
    g.stroke(
      [
        [sign * 0.058, 0.222, 0.098],
        [sign * 0.066, 0.225, 0.114],
        [sign * 0.064, 0.226, 0.124],
      ],
      0.0026,
      '#b9cbb6',
    );
  }
  g.coat(
    [
      [0.147, 0.228, 0.017, 0.015],
      [0.2, 0.227, 0.011, 0.009],
      [0.314, 0.216, 0.004, 0.003],
      [0.332, 0.211, 0.001, 0.001],
    ],
    '#4c4a50',
    '#585259',
    '#987d72',
    12,
  );
  for (const sign of [-1, 1]) {
    // Tucked feet follow the belly during hovering.
    const x = sign * 0.027;
    g.taper(
      [
        [x, 0.086, 0.035],
        [x + 0.006, 0.066, 0.013],
        [x, 0.068, -0.008],
      ],
      [0.003, 0.004, 0.001],
      '#65515a',
    );
  }
  const tailFans = [-1, 1].map((side) => {
    const fan = new FaunaSculpt();
    for (let feather = 0; feather < 3; feather++) {
      const q = feather / 2;
      fan.feather(
        [side * (0.001 + q * 0.012), 0, 0],
        [side * (0.008 + q * 0.019), -0.024, -0.094],
        [side * (0.016 + q * 0.054), -0.042 + q * 0.012, -0.155 - q * 0.024],
        0.019,
        q < 0.5 ? '#385657' : pigment.back,
      );
      if (feather === 2)
        fan.feather(
          [side * 0.056, -0.03, -0.154],
          [side * 0.065, -0.029, -0.168],
          [side * 0.07, -0.029, -0.179],
          0.01,
          pigment.light,
        );
    }
    const mesh = fan.finish('Steering tail feathers', material);
    mesh.position.set(0, 0.078, -0.059);
    return mesh;
  });
  const left = hummingbirdWing(-1, material),
    right = hummingbirdWing(1, material);
  const breast = g.finish('Iridescent breast', material);
  const flight = new Group();
  group.add(flight);
  flight.add(breast, left, right, ...tailFans);
  let previous = 0,
    greeting = -9;
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float gorget = smoothstep(0.064,0.10,vGroom.z)*(1.0-smoothstep(0.12,0.208,vGroom.y));
      float velvet = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),1.9);
      outgoingLight += gorget * velvet * vec3(0.09,0.29,0.24);
      #include <opaque_fragment>`,
    );
  };
  group.scale.setScalar(height / 0.285);
  return {
    group,
    greet() {
      greeting = previous;
    },
    update(elapsed: number, reducedMotion = false) {
      previous = elapsed;
      const age = elapsed - greeting;
      const salute = Math.sin(Math.PI * MathUtils.clamp(age / 1.5, 0, 1)) ** 2;
      const calm = reducedMotion ? 0.25 : 1;
      flight.rotation.x = (0.052 * Math.sin(elapsed * 2.65) + salute * 0.44) * calm;
      flight.rotation.z = (0.045 * Math.sin(elapsed * 2.1) + salute * 0.12) * calm;
      for (const [i, fan] of tailFans.entries()) {
        fan.rotation.y = (i === 0 ? 1 : -1) * (0.06 + Math.sin(elapsed * 3.4) * 0.06 + salute * 0.51) * calm;
      }
      // Wings trace figure eights. A gentler arc keeps them readable in reduced motion.
      const phase = elapsed * (reducedMotion ? 11 : 46);
      const rise = 0.32 + Math.sin(phase) * (reducedMotion ? 0.15 : 0.79);
      left.rotation.z = -rise;
      right.rotation.z = rise;
      left.rotation.y = Math.cos(phase) * 0.43 * calm;
      right.rotation.y = -left.rotation.y;
    },
  };
}

export function createPerchedCrow(height: number) {
  const group = new Group(),
    body = new FaunaSculpt(),
    head = new FaunaSculpt();
  group.name = 'Perched crow';
  const material = coatMaterial();
  body.coat(
    [
      [-0.23, 0.115, 0.007, 0.016],
      [-0.148, 0.158, 0.064, 0.077],
      [-0.035, 0.182, 0.089, 0.105],
      [0.082, 0.204, 0.092, 0.111],
      [0.12, 0.236, 0.073, 0.09],
      [0.144, 0.285, 0.037, 0.034],
    ],
    '#434952',
    '#4c5361',
    '#586170',
  );
  const wings: Mesh[] = [];
  for (const sign of [-1, 1]) {
    const x = sign * 0.043;
    body.limb([x, 0.129, 0.037], [x, 0.027, 0.031], 0.009, 0.006, '#403c40');
    for (let toe = -1; toe <= 1; toe++) {
      body.stroke(
        [
          [x, 0.028, 0.028],
          [x + toe * 0.018, 0.015, 0.058],
          [x + toe * 0.029, 0.004, 0.079],
        ],
        0.005,
        '#3b393d',
      );
    }
    body.stroke(
      [
        [x, 0.025, 0.03],
        [x, 0.016, 0],
        [x - sign * 0.006, 0.007, -0.024],
      ],
      0.005,
      '#3b393d',
    );
    const wing = new FaunaSculpt();
    wing.oval([sign * 0.071, 0.19, -0.033], [0.034, 0.073, 0.153], '#3f4652', [-0.23, sign * 0.05, 0]);
    for (let i = 0; i < 6; i++) {
      const xx = sign * (0.095 - i * 0.009),
        z = -0.089 - i * 0.012;
      const start: Point = [xx, 0.217 + i * 0.002, 0.035];
      wing.feather(
        start,
        [xx, 0.182 - i * 0.005, z],
        [xx - sign * 0.025, 0.109 - i * 0.006, -0.211 - i * 0.008],
        0.017,
        i % 2 === 0 ? '#505a6a' : '#353c49',
      );
    }
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 4; i++) {
        const x = sign * (0.092 + row * 0.011),
          y = 0.249 - row * 0.027,
          z = 0.045 - i * 0.04;
        wing.taper(
          [
            [x * 0.88, y + 0.009, z + 0.024],
            [x, y, z],
            [x * 1.02, y - 0.017, z - 0.029],
          ],
          [0.002, 0.006, 0.001],
          row === 0 ? '#536474' : '#465866',
        );
      }
    }
    const mantle = wing.finish('Folded indigo primaries', material);
    mantle.geometry.translate(-sign * 0.065, -0.226, -0.044);
    mantle.position.set(sign * 0.065, 0.226, 0.044);
    wings.push(mantle);
  }
  for (let i = -2; i <= 2; i++) {
    body.feather(
      [i * 0.01, 0.153, -0.11],
      [i * 0.021, 0.112, -0.202],
      [i * 0.028, 0.058, -0.332 + Math.abs(i) * 0.015],
      0.021,
      i % 2 ? '#3e4754' : '#515b6a',
    );
  }
  head.coat(
    [
      [-0.088, -0.012, 0.007, 0.016],
      [-0.074, -0.002, 0.044, 0.055],
      [-0.028, 0.007, 0.075, 0.078],
      [0.018, 0.008, 0.08, 0.073],
      [0.055, 0.01, 0.063, 0.055],
      [0.085, 0.004, 0.037, 0.033],
      [0.1, -0.001, 0.02, 0.023],
    ],
    '#414e5c',
    '#44505c',
    '#525c63',
    24,
  );
  const lowerBill = new FaunaSculpt();
  lowerBill.coat(
    [
      [-0.007, 0.001, 0.025, 0.012],
      [0.037, 0.001, 0.028, 0.013],
      [0.09, -0.004, 0.017, 0.01],
      [0.143, -0.012, 0.002, 0.003],
    ],
    '#61525e',
    '#484851',
    '#43444b',
    16,
  );
  const beak = lowerBill.finish('Lower bill', material);
  beak.position.set(0, -0.015, 0.06);
  head.coat(
    [
      [0.057, -0.004, 0.039, 0.026],
      [0.104, -0.001, 0.032, 0.023],
      [0.17, -0.011, 0.016, 0.013],
      [0.209, -0.023, 0.002, 0.003],
    ],
    '#4c4b50',
    '#39393d',
    '#2d2d32',
    14,
  );
  for (const sign of [-1, 1]) {
    head.oval([sign * 0.069, 0.025, 0.035], [0.009, 0.016, 0.019], '#778a88');
    birdEye(head, 0.073, 0.024, 0.035, sign);
    for (let i = 0; i < 3; i++) {
      const y = -0.009 - i * 0.012;
      head.taper(
        [
          [sign * 0.069, y, 0.017],
          [sign * 0.074, y - 0.005, -0.026],
          [sign * 0.062, y - 0.012, -0.052],
        ],
        [0.002, 0.004, 0.001],
        i === 1 ? '#536472' : '#445461',
      );
    }
    head.stroke(
      [
        [sign * 0.036, 0.036, 0.069],
        [sign * 0.054, 0.042, 0.062],
        [sign * 0.063, 0.041, 0.04],
      ],
      0.005,
      '#576173',
    );
  }
  const brow = head.finish('Crow head and bill', material);
  brow.position.set(0, 0.315, 0.119);
  brow.add(beak);
  const perch = new Group();
  perch.add(body.finish('Crow mantle, toes and primaries', material), brow, ...wings);
  group.add(perch);
  let previous = 0,
    greeting = -9;
  const variation = Math.random() * 6;
  group.scale.setScalar(height / 0.4);
  return {
    group,
    greet() {
      greeting = previous;
    },
    update(elapsed: number, reducedMotion = false) {
      previous = elapsed;
      const calm = reducedMotion ? 0.26 : 1;
      const t = elapsed + variation,
        age = elapsed - greeting;
      const call =
        Math.sin(Math.PI * MathUtils.clamp(age / 0.62, 0, 1)) ** 2 +
        0.67 * Math.sin(Math.PI * MathUtils.clamp((age - 0.78) / 0.52, 0, 1)) ** 2;
      const settle = Math.max(0, 1 - ((t + 0.8) % 7.8) / 1.3);
      const hop = Math.sin(Math.PI * MathUtils.clamp((age - 1.4) / 0.39, 0, 1)) ** 2 * calm;
      perch.position.y = 0.08 * hop;
      brow.rotation.y = (0.285 * Math.tanh(2.65 * Math.sin(t * 0.68)) + 0.06 * Math.sin(t * 2.07)) * calm;
      brow.rotation.z = (0.13 * Math.sin(t * 1.12) + call * 0.11) * calm;
      brow.rotation.x = (0.08 * Math.sin(t * 0.78) - call * 0.29) * calm;
      beak.rotation.x = call * 0.47 * calm;
      for (const [i, wing] of wings.entries()) {
        const sign = i === 0 ? -1 : 1;
        wing.rotation.z =
          sign * calm * (0.035 + settle * (0.16 + 0.073 * Math.sin(t * 18)) + call * 0.18 + hop * 0.48);
        wing.rotation.y = sign * (call * 0.14 + hop * 0.2) * calm;
      }
    },
  };
}
