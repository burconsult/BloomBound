import {
  BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, LatheGeometry,
  MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial,
  TubeGeometry, Vector2, Vector3,
} from 'three';
import { createLunaMoth } from '../assets/LunaMoth';
import { gardenGeometry } from './BotanicalGeometry';
import { makeMooncaps } from './MosslightPlanting';
import { createLitterShadow, createWhisperAlder } from './MosslightWood';
import { gardenRandom } from './ValleySky';

type Point = [number, number, number];
const tau = Math.PI * 2;

function vine(points: Point[], radius: number, material: MeshStandardMaterial) {
  const geometry = new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), 18, radius, 6, false);
  return new Mesh(geometry, material);
}

function addLeafShadow(group: Group, width: number) {
  const shadow = new Mesh(new PlaneGeometry(width, width), createLitterShadow());
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.028;
  group.add(shadow);
}

function silkPodGeometry() {
  const curve = [[0, 0], [0.09, 0.08], [0.15, 0.22], [0.14, 0.33], [0.05, 0.48], [0, 0.53]];
  return new LatheGeometry(curve.map(([x, y]) => new Vector2(x, y)), 14);
}

export function createMooncapShrine() {
  const group = new Group(); group.name = 'Mooncap colony'; addLeafShadow(group, 3.7);
  group.userData.soundSite = 'hollow';
  const jadeCaps = makeMooncaps(), lilacCaps = makeMooncaps(true);
  const specimens = [
    [-0.36, 0.04, 2.35, 0.9], [0.38, 0.15, 1.83, 2.3], [0.01, -0.49, 3.08, 5.4],
    [-0.47, -0.32, 1.18, 0.4], [0.22, 0.59, 1.26, 5.7], [0.75, -0.31, 1.19, 1.8],
  ];
  const lanterns = specimens.map(([x, z, height, yaw], i) => {
    const lilac = i % 3 === 1;
    const material = new MeshStandardMaterial({
      vertexColors: true, roughness: 0.70, side: DoubleSide,
      emissive: lilac ? '#bf9ee6' : '#71f2ce', emissiveIntensity: 0.025,
    });
    const caps = new Mesh(lilac ? lilacCaps : jadeCaps, material);
    caps.position.set(x, 0.012, z);
    caps.scale.setScalar(height);
    caps.rotation.y = yaw;
    caps.castShadow = caps.receiveShadow = true;
    const fruiting = i >= 4;
    caps.visible = !fruiting;
    group.add(caps);
    return {caps, height, fruiting, delay: i * 0.27, brightness: lilac ? 0.37 : 0.48};
  });
  return {
    group,
    wake(age: number) {
      for (const {caps, height, fruiting, delay, brightness} of lanterns) {
        const open = MathUtils.smoothstep(age, delay, delay + 2.35);
        caps.material.emissiveIntensity = 0.025 + brightness * open + 0.65 * open * (1 - open);
        if (fruiting) {
          caps.visible = open > 0;
          caps.scale.setScalar(height * open);
        }
      }
    },
  };
}

export function createSpiritCocoon() {
  const group = new Group(); group.name = 'Woven spirit cocoon'; addLeafShadow(group, 3.55);
  const willow = new MeshStandardMaterial({ color: '#705d54', roughness: 0.91 });
  const reed = new MeshStandardMaterial({ color: '#a38d68', roughness: 0.82 });
  const lower = new Group();
  const ribs: Array<{hinge: Group; axis: Vector3; delay: number}> = [];
  for (let i = 0; i < 11; i++) {
    const a = i * tau / 11, turn = i % 2 === 0 ? 0.5 : -0.5;
    const at = (radius: number, y: number, t: number): Point => [Math.cos(a + t * turn) * radius, y, Math.sin(a + t * turn) * radius];
    lower.add(vine([at(0.29, 0, 0), at(.46, 0.23, 0.18), at(.66, 0.58, 0.42), at(.64, 0.75, 0.60)], 0.033, willow));
    const heel = at(0.64, 0.75, 0.60);
    const rib = vine([heel, at(0.70, 1.14, 0.96), at(0.52, 1.61, 1.38), at(0.14, 1.98, 1.60)], 0.023, i % 2 ? reed : willow);
    const hinge = new Group();
    hinge.position.set(...heel);
    rib.position.copy(hinge.position).negate();
    hinge.add(rib);
    group.add(hinge);
    const bearing = a + 0.60 * turn;
    ribs.push({hinge, axis: new Vector3(Math.sin(bearing), 0, -Math.cos(bearing)), delay: 0.65 + i * 0.09});
  }
  for (const [r, y] of [[0.36, .13], [.61, .52], [.64, .67]]) {
    const points: Point[] = [];
    for (let i = 0; i <= 20; i++) { const a = i * tau / 20; points.push([Math.cos(a) * r, y + 0.016 * Math.sin(a * 5), Math.sin(a) * r]); }
    lower.add(vine(points, 0.024, reed));
  }
  group.add(lower);
  const spirit = createLunaMoth();
  const moth = spirit.group;
  group.add(moth);
  return {
    group,
    animate(time: number, age: number, reducedMotion = false) {
      for (const {hinge, axis, delay} of ribs) {
        const open = MathUtils.smoothstep(age, delay, delay + 1.85);
        // Curl the upper wicker down to its anchored heel, leaving an open basket beneath the moth.
        hinge.quaternion.setFromAxisAngle(axis, open * 2.05);
        hinge.scale.setScalar(1 - open * 0.77);
      }
      const flight = MathUtils.smoothstep(age, 1.62, 4.95);
      const reach = MathUtils.lerp(0.035, 0.64, flight);
      const arc = 0.35 * Math.sin(Math.PI * flight);
      moth.position.set(Math.sin(time * 0.50) * reach,
        1.09 + flight * 0.75 + arc + Math.sin(time * 1.7) * 0.085, Math.cos(time * 0.50) * reach);
      moth.rotation.y = Math.sin(time * 0.50) * MathUtils.lerp(0.44, 1.36, flight) + 0.32;
      spirit.update(time, flight, reducedMotion);
      return flight;
    },
  };
}

/** A scalloped bracket fungus with concentric sage, umber and ivory growth rings. */
function turkeyTail() {
  const shape = gardenGeometry();
  const rings = [[0.01, '#69584b'], [0.21, '#ae9078'], [0.32, '#826e65'], [0.43, '#b5b69a'],
  [0.58, '#818782'], [0.68, '#b9ba9f'], [0.76, '#96b5a1'], [0.89, '#a5bda4'], [1, '#d5dec2']] as const;
  let previous: number[] = [];
  for (const [radius, tint] of rings) {
    const row: number[] = [];
    for (let i = 0; i <= 22; i++) {
      const a = (i / 22 - 0.5) * Math.PI * 1.06, relief = 1 + 0.09 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13);
      row.push(shape.vertex(Math.sin(a) * radius * relief, 0.11 * Math.sin(radius * Math.PI) + radius * 0.05 * Math.sin(a * 7),
        Math.cos(a) * radius * 0.7 * relief, tint));
    }
    for (let i = 0; previous.length && i < 22; i++) {
      shape.tri(previous[i], row[i], previous[i + 1]); shape.tri(previous[i + 1], row[i], row[i + 1]);
    }
    previous = row;
  }
  return shape.finish();
}

export function createListeningTree() {
  const group = createWhisperAlder();
  addLeafShadow(group, 4.3);
  const strand = new MeshStandardMaterial({ color: '#a39475', roughness: .85 });
  const silk = new MeshStandardMaterial({ color: '#d6d6a7', emissive: '#dab06b', emissiveIntensity: 0.18, roughness: 0.63 });
  silk.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 vSilk;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSilk = uv;');
    shader.fragmentShader = 'varying vec2 vSilk;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float rib = smoothstep(0.25, 0.91, cos((vSilk.x * 9.0 + vSilk.y * 0.64) * 6.283));
      float body = smoothstep(0.04, 0.49, vSilk.y) * (1.0 - smoothstep(0.78, 0.97, vSilk.y));
      diffuseColor.rgb *= 0.78 + 0.22 * rib;
      totalEmissiveRadiance *= 0.18 + body * (0.48 + 0.34 * rib);
    `);
  };
  const thread = new MeshStandardMaterial({ color: '#9bb497', emissive: '#a7ecc3', emissiveIntensity: 0.11, roughness: .83 });
  const bracket = turkeyTail();
  const shelfPigment = new MeshStandardMaterial({ vertexColors: true, roughness: .84, side: DoubleSide });
  const shelves = [[-.28, .39, .47, .45, -.53], [-.48, .54, .36, .32, -1.05], [-.44, .74, .24, .26, -1.33],
  [.60, .58, .23, .39, 1.12], [.68, .76, .14, .26, 1.33], [.77, .91, .04, .17, 1.52],
  [-.49, 1.59, -.35, .34, -2.20], [-.40, 1.76, -.49, .23, -2.35]];
  for (const [x, y, z, scale, yaw] of shelves) {
    const shelf = new Mesh(bracket, shelfPigment);
    shelf.position.set(x, y, z); shelf.rotation.y = yaw; shelf.scale.setScalar(scale); group.add(shelf);
  }
  const drop = silkPodGeometry();
  const random = gardenRandom(65829);
  // Answer the high–low–middle–low phrase across different boughs.
  const pendants = [
    [-0.83, 0.14, 3.8, 3.12], [1.1, 0.40, 4.1, 1.44], [0.74, 1.04, 5.0, 0.56],
    [-1.1, -0.31, 4.7, 0.81], [0.28, -1.29, 4.53, 2.25], [-0.61, 0.94, 4.24, 2.49],
  ];
  const voices = pendants.map(([x, z, y, delay]) => {
    const end = y - 0.42 - random() * .48;
    group.add(vine([[x * 0.68, y + 0.6, z * .68], [x, y, z], [x, end, z]], .016, strand));
    const material = silk.clone();
    material.onBeforeCompile = silk.onBeforeCompile;
    const pod = new Mesh(drop, material);
    pod.scale.set(0.78, 1, 0.78);
    pod.position.set(x, end - 0.49, z);
    group.add(pod);
    return {material, delay};
  });
  for (const side of [-1, 1]) group.add(vine([[side * .09, .28, .42], [side * .39, 1.10, .48],
  [side * .37, 1.83, .50], [side * .07, 2.28, .56]], .025, thread));
  const heart = new Mesh(drop, silk); heart.scale.set(1.15, 1.45, 1.05); heart.position.set(0, 1.02, .52); group.add(heart);
  return {
    group,
    listen(age: number) {
      const source = MathUtils.smoothstep(age, 0, 1.45);
      silk.emissiveIntensity = 0.12 + source * 1.11;
      thread.emissiveIntensity = 0.09 + source * 0.83;
      for (const {material, delay} of voices) {
        const note = MathUtils.smoothstep(age, delay, delay + 1.38);
        material.emissiveIntensity = 0.12 + 1.11 * note + 1.24 * note * (1 - note);
      }
    },
  };
}

export function createHollowMotes() {
  const positions: number[] = [], colors: number[] = [];
  const random = gardenRandom(10531), tint = new Color();
  for (let i = 0; i < 45; i++) {
    const angle = random() * tau, r = 1.8 + random() * 6.5;
    positions.push(Math.cos(angle) * r, 0.72 + random() * 2.1, Math.sin(angle) * r);
    tint.set(i % 4 === 0 ? '#f5dcad' : '#a2efcf'); colors.push(tint.r, tint.g, tint.b);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3)); geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const material = new PointsMaterial({ vertexColors: true, size: 0.042, transparent: true, opacity: 0.85, depthWrite: false });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float d = length(gl_PointCoord - vec2(0.5));
      diffuseColor.a *= 1.0 - smoothstep(0.15,0.5,d);
      #include <opaque_fragment>
    `);
  };
  const motes = new Points(geo, material); motes.name = 'Freed forest lights';
  return motes;
}
