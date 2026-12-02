import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  MathUtils,
  TubeGeometry,
  Vector3,
} from 'three';
import { GardenPieces } from './GardenPieces';
import { ridgeBrook } from './RidgeBrook';

export const ridgeDeck = { centerX: -2.99, centerZ: 5.208, halfX: 2.29, halfZ: 0.575, top: 0.1725 };

function ropeSpan(x: number, z: number, sag: number) {
  return new TubeGeometry(
    new CatmullRomCurve3([
      new Vector3(x, 0.83, z),
      new Vector3(x + 1.11, 0.83 - sag, z),
      new Vector3(x + 2.22, 0.83, z),
    ]),
    12,
    0.024,
    6,
    false,
  );
}

export function createRidgeBridge(repaired: boolean) {
  const group = new Group();
  group.name = 'Ridge rope crossing';
  const time = { value: 0 };
  group.add(ridgeBrook(time));
  const masonry = new GardenPieces(), timbers = new GardenPieces();
  for (const x of [-0.12, 4.55]) {
    for (const z of [-.50, 0, .50]) masonry.stone(x, .048, z, .56, .14, .48, '#aaa89a');
    masonry.stone(x + (x < 0 ? -.32 : .32), .014, 0, .38, .092, 1.24, '#beb8a6');
  }
  for (const z of [-.44, .44]) {
    timbers.block(2.20, .067, z, 4.62, .128, .14, '#72614c');
    for (let i = 0; i < 13; i++) {
      if (i === 4 || i === 7 || i === 8) continue;
      timbers.bead([.12 + i * .35, .173, z], [.014, .005, .014], '#6d6556');
    }
  }
  group.add(masonry.model('Bridge abutments', true), timbers.model('Load-bearing larch stringers'));
  const pine = new MeshStandardMaterial({ color: '#a4815e', roughness: 0.94 });
  pine.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vBoard;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vBoard = position;',
      );
    shader.fragmentShader =
      'varying vec3 vBoard;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float grain = sin(vBoard.x * 195.0 + 2.7*sin(vBoard.z*4.1 + vBoard.x*9.0));
      diffuseColor.rgb *= 0.96 + 0.085 * grain/(1.0+fwidth(vBoard.x*195.0)) + 0.04 * sin(vBoard.x*311.0-vBoard.z*1.7)/(1.0+fwidth(vBoard.x*311.0));`,
      );
  };
  const endGrain = new MeshStandardMaterial({ color: '#755f4b', roughness: 0.97 });
  const hemp = new MeshStandardMaterial({ color: '#b9a783', roughness: 1 });
  const pin = new MeshStandardMaterial({
    color: new Color('#615e56'),
    metalness: 0.18,
    roughness: 0.73,
  });
  const wood: Mesh[] = [],
    lines: Mesh[] = [];
  const plankBase = new BoxGeometry(0.326, 0.059, 1.15);
  for (let i = 0; i < 13; i++) {
    const plank = new Mesh(plankBase, pine);
    plank.position.set(0.12 + i * 0.35, ridgeDeck.top - 0.0295, Math.sin(i * 5) * 0.018);
    plank.rotation.y = Math.sin(i * 2.8) * 0.025;
    plank.castShadow = plank.receiveShadow = true;
    group.add(plank);
    wood.push(plank);
  }
  const pole = new CylinderGeometry(0.057, 0.089, 0.98, 8);
  const binding = new CylinderGeometry(0.073, 0.074, 0.072, 8);
  const cap = new CylinderGeometry(0.063, 0.058, 0.04, 8);
  for (const side of [-1, 1]) {
    const z = side * 0.64;
    for (const x of [0, 2.22, 4.44]) {
      const post = new Mesh(pole, endGrain);
      post.position.set(x, 0.46, z);
      post.castShadow = true;
      const wrap = new Mesh(binding, hemp);
      wrap.position.set(x, 0.82, z);
      const peg = new Mesh(cap, pin);
      peg.position.set(x, 0.96, z);
      group.add(post, wrap, peg);
    }
    for (const x of [0, 2.22]) {
      const rope = ropeSpan(x, z, 0.37);
      const taut = ropeSpan(x, z, 0.085);
      rope.morphAttributes.position = [taut.getAttribute('position')];
      taut.dispose();
      const line = new Mesh(rope, hemp);
      line.castShadow = true;
      group.add(line);
      lines.push(line);
    }
  }

  function update(age: number, delta: number) {
    time.value += delta;
    for (const i of [4, 7, 8]) {
      const delay = (i - 4) * 0.43;
      const progress = MathUtils.smoothstep(age, delay, delay + 1.55);
      wood[i].rotation.z = (1 - progress) * (i % 2 ? -0.72 : 0.54);
      wood[i].position.y = ridgeDeck.top - 0.0295 + (1 - progress) * 0.12;
    }
    for (const [i, line] of lines.entries()) {
      const delay = (i % 2) * 0.72;
      line.morphTargetInfluences![0] = MathUtils.smoothstep(age, delay, delay + 2.9);
    }
  }
  update(repaired ? 5 : -1, 0);
  return { group, update };
}
