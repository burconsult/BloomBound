import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  TorusGeometry,
  Vector2,
} from 'three';
import { GardenPieces as Pieces } from './GardenPieces';
import { gardenGeometry } from './BotanicalGeometry';
import { beddedStone, limestoneSurface } from './Limestone';
import { gardenRandom } from './ValleySky';
import { lotusCorolla, openingCorolla } from './SunkenBotany';

const tau = Math.PI * 2;

function archBlock(
  pieces: Pieces,
  cx: number,
  cy: number,
  a: number,
  b: number,
  r: number,
  width: number,
  color: string,
) {
  const profile = new Shape();
  profile.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  profile.absarc(cx, cy, r, a, b, false);
  profile.lineTo(cx + Math.cos(b) * (r + width), cy + Math.sin(b) * (r + width));
  profile.absarc(cx, cy, r + width, b, a, true);
  profile.closePath();
  pieces.add(
    new ExtrudeGeometry(profile, {
      depth: 0.72,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 1,
      curveSegments: 20,
    }),
    color,
    [0, 0, -0.36],
  );
}

function waterfall(
  x: number,
  top: number,
  z: number,
  width: number,
  time: { value: number },
  restored: { value: number },
) {
  const mesh = new Mesh(
    new PlaneGeometry(width, top - 0.055, 12, 2),
    new ShaderMaterial({
      uniforms: { clock: time, restored },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){vUv=uv; vec3 p=position; p.z+=0.22*sin((1.-uv.y)*1.45);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
      fragmentShader: `varying vec2 vUv; uniform float clock,restored;
      void main(){float strand=vUv.x*33.0+sin(vUv.y*.9+clock*.4)*.23;
        float grain=fract(sin(floor(strand)*72.17)*4375.13);
        float edge=0.023*sin(vUv.y*13.0+clock*2.0)+.021*sin(vUv.y*21.+clock*1.3);
        float width=mix(0.21,0.43,restored)*(0.71+0.29*vUv.y); float curtain=1.-smoothstep(width-0.04+edge,width+edge,abs(vUv.x-.5));
        float streak=smoothstep(0.42,0.98,sin(vUv.y*22.0+clock*4.0+grain*9.2))*grain;
        vec3 water=mix(vec3(0.23,0.65,0.63),vec3(0.86,0.94,0.81),clamp(0.14+grain*.43+streak*.43,0.,1.));
        gl_FragColor=vec4(water,curtain*mix(.39,.69,restored)*(0.31+0.69*grain));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.position.set(x, 0.055 + (top - 0.055) * 0.5, z);
  mesh.renderOrder = 3;
  mesh.userData.soundSite = 'water';
  return mesh;
}

const aqueductX = -16.1,
  aqueductZ = 3.28,
  aqueductYaw = 1.02,
  archSpan = 2.55;
export const aqueductPiers = Array.from({ length: 4 }, (_, pier) => {
  const along = (pier - 1.5) * archSpan;
  return { x: aqueductX + along * Math.cos(aqueductYaw), z: aqueductZ - along * Math.sin(aqueductYaw) };
});

// Footprints in garden coordinates; the rock ledges sit beyond the upstream pier.
export const springFootprints = [[5.9,-0.1,1.79],[6.94,-1.1,1.48],[6.45,1.05,1.23],[7.96,-0.08,1.6]].map(([x,z,radius]) => ({
  x: aqueductX + x * Math.cos(aqueductYaw) + z * Math.sin(aqueductYaw),
  z: aqueductZ - x * Math.sin(aqueductYaw) + z * Math.cos(aqueductYaw), radius,
}));

export function createGardenAqueduct(clock: { value: number }, restored: { value: number }) {
  const group = new Group();
  group.name = 'Limestone aqueduct';
  group.position.set(aqueductX, 0, aqueductZ);
  group.rotation.y = aqueductYaw;
  const masonry = new Pieces(),
    random = gardenRandom(9153);
  const stone = ['#b7ad8b', '#cabd9e', '#b3b09a', '#c9bc9b', '#a6a58c', '#beafa0'];
  const bright = ['#e1d1ad', '#cabb9d', '#d7caaa'];
  const pick = (colors: string[]) => colors[Math.floor(random() * colors.length)];
  const span = archSpan,
    spring = 1.9;
  for (let pier = 0; pier < 4; pier++) {
    const x = (pier - 1.5) * span;
    for (let course = 0; course < 5; course++) {
      const width = course === 0 ? 0.82 : course === 4 ? 0.86 : 0.63;
      masonry.stone(
        x,
        ((course + 0.5) * spring) / 5,
        0,
        width,
        spring / 5 - 0.018,
        course === 0 ? 0.97 : 0.86,
        pick(stone),
      );
    }
    if (pier === 3) continue;
    const cx = x + span / 2,
      radius = 0.953;
    for (let j = 0; j < 11; j++)
      archBlock(
        masonry,
        cx,
        spring,
        (j / 11) * Math.PI + 0.008,
        ((j + 1) / 11) * Math.PI - 0.008,
        radius,
        j === 5 ? 0.32 : 0.28,
        pick(bright),
      );
    const fill = new Shape();
    fill.moveTo(cx - span * 0.5, spring);
    fill.lineTo(cx - radius, spring);
    fill.absarc(cx, spring, radius, Math.PI, 0, true);
    fill.lineTo(cx + span * 0.5, spring);
    fill.lineTo(cx + span * 0.5, 3.12);
    fill.lineTo(cx - span * 0.5, 3.12);
    fill.closePath();
    masonry.add(
      new ExtrudeGeometry(fill, { depth: 0.57, bevelEnabled: false, curveSegments: 18 }),
      pick(stone),
      [0, 0, -0.285],
    );
  }
  for (let j = 0; j < 13; j++) {
    const x = (j - 6) * 0.65;
    masonry.stone(x, 3.22, 0, 0.641, 0.21, 0.98, pick(bright));
    if (j !== 7) masonry.stone(x, 3.4, 0.34, 0.642, 0.16, 0.2, pick(stone));
    masonry.stone(x, 3.4, -0.34, 0.642, 0.16, 0.2, pick(stone));
  }
  // Break the formal courses with water-smoothed patches of moss and a few trailing vines.
  for (const sx of [-3.52, -1.0, 2.8]) {
    for (let j = 0; j < 22; j++) {
      const t = j / 21,
        x = sx + Math.sin(t * 4) * 0.22 + Math.cos(t * 12) * 0.08,
        y = 3.48 - t * (0.82 + Math.cos(sx) * 0.28);
      masonry.bead([x, y, 0.48], [0.096, 0.052, 0.036], j % 3 ? '#7b9468' : '#a7ab6f', [0, 0, t]);
    }
  }
  // A hillside spring feeds the headrace at the upstream pier. The side notch is the overflow.
  const cliff = gardenGeometry();
  for (const [x,z,rx,rz,h] of [[5.85,-0.25,2.0,1.8,3.53],[6.9,-1.08,1.94,1.46,3.78],
    [5.58,-1.57,1.47,1.28,2.58],[6.33,1.27,1.46,1.14,2.04],[7.78,0.53,1.71,1.48,2.68],
    [8.59,-1.05,1.83,1.17,1.62],[4.98,1.04,1.14,0.93,0.95]]) {
    beddedStone(cliff,x,z,rx,rz,h,0.12, pick(stone),random);
  }
  group.add(limestoneSurface(cliff, 'Travertine spring head'));
  masonry.stone(-4.0, 3.41, 0, 0.22, 0.21, 0.88, '#c9ba99');
  group.add(masonry.model('Weathered arcades', true));
  const headrace = new Mesh(new PlaneGeometry(8.67,0.49),new MeshStandardMaterial({
    color:'#6faaa1',roughness:0.29,metalness:0.11,
  }));
  headrace.rotation.x = -Math.PI/2;
  headrace.position.set(0.39,3.347,0);
  group.add(headrace);
  group.add(waterfall(0.65, 3.32, 0.49, 1.1, clock, restored));
  return group;
}

export function createSluice() {
  const group = new Group(),
    masonry = new Pieces(),
    shutter = new Pieces(),
    wheel = new Pieces();
  for (const x of [-1.07, 1.07]) {
    for (let i = 0; i < 5; i++)
      masonry.stone(
        x,
        0.23 + i * 0.41,
        0,
        i === 0 ? 0.65 : 0.51,
        0.394,
        i === 0 ? 0.9 : 0.71,
        i % 2 ? '#b4ad90' : '#c1b398',
      );
    masonry.stone(x, 2.12, 0, 0.68, 0.13, 0.84, '#dcc9a6');
    masonry.stone(x, 1.0, 0.42, 0.09, 1.63, 0.09, '#688a7c');
  }
  masonry.stone(0, 2.29, 0, 2.56, 0.22, 0.62, '#aeaa8b');
  masonry.stone(0, 2.46, 0, 2.78, 0.12, 0.77, '#d4c39e');
  for (let j = 0; j < 6; j++)
    shutter.block(0, 0.15 + j * 0.197, 0, 1.7, 0.182, 0.16, j % 2 ? '#8c7055' : '#9b7e60');
  for (const side of [-1, 1]) {
    shutter.block(side * 0.65, 0.64, 0.117, 0.095, 1.2, 0.076, '#749087');
    for (let i = 0; i < 4; i++)
      shutter.bead([side * 0.65, 0.24 + i * 0.25, 0.158], [0.041, 0.041, 0.021], '#c7ae7b');
  }
  const door = shutter.model('Lifting sluice boards');
  door.position.set(0, 0.04, 0.18);
  wheel.add(new TorusGeometry(0.41, 0.039, 8, 36), '#bd9963');
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6;
    wheel.spar([0, 0, 0], [Math.cos(a) * 0.39, Math.sin(a) * 0.39, 0], 0.028, '#8b7757');
  }
  wheel.bead([0, 0, 0.015], [0.1, 0.1, 0.065], '#c4ad80');
  const valve = wheel.model('Iris valve');
  valve.position.set(0, 1.83, 0.43);
  group.add(masonry.model('Carved sluice head', true), door, valve);
  return {
    group,
    restore(waterLevel: number) {
      valve.rotation.z = MathUtils.smoothstep(waterLevel, 0, 0.19) * 2.05;
      door.position.y = 0.04 + MathUtils.smoothstep(waterLevel, 0.018, 0.25) * 0.93;
    },
  };
}

export function createLotusFont() {
  const group = new Group(),
    stone = new Pieces();
  const profile = [
    [0, 0],
    [0.8, 0],
    [0.93, 0.08],
    [0.96, 0.16],
    [0.75, 0.2],
    [0.7, 0.27],
    [0.78, 0.34],
    [1, 0.49],
    [1.06, 0.53],
    [1.06, 0.61],
    [0.93, 0.64],
    [0.9, 0.55],
    [0, 0.54],
  ];
  stone.add(
    new LatheGeometry(
      profile.map(([x, y]) => new Vector2(x, y)),
      48,
    ),
    '#c7b799',
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    stone.bead([Math.sin(a) * 0.79, 0.3, Math.cos(a) * 0.79], [0.049, 0.134, 0.072], '#90a28a', [0, a, 0]);
  }
  stone.add(new CylinderGeometry(0.91, 0.91, 0.022, 40), '#6ab6ab', [0, 0.562, 0]);
  const bloom = new Mesh(
    openingCorolla(lotusCorolla),
    new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.74 }),
  );
  bloom.position.y = 0.6;
  const buds = new Pieces();
  for (const [x, z] of [
    [0.44, 0.15],
    [-0.4, -0.21],
    [-0.22, 0.4],
  ]) {
    buds.bead([x, 0.61, z], [0.26, 0.024, 0.21], '#83a687', [0, x, 0]);
    buds.bead([x, 0.7, z], [0.044, 0.089, 0.044], '#e6b7b6', [0.25, 0, x]);
  }
  group.add(stone.model('Lotus propagation font', true), buds.model('Nursery buds'), bloom);
  return {
    group,
    plant(waterLevel: number) {
      const open = MathUtils.smoothstep(waterLevel, 0.026, 0.34);
      bloom.morphTargetInfluences![0] = open;
      bloom.scale.setScalar(1.26 + 0.76 * open);
    },
  };
}

export function createPollinatorHall() {
  const group = new Group(),
    iron = new Pieces(),
    door = new Pieces();
  iron.block(0, 0.14, 0, 2.31, 0.28, 1.92, '#bdad93');
  iron.block(0, 0.31, 0, 2.2, 0.09, 1.86, '#dbcaab');
  const verdigris = '#739b90',
    bronze = '#b79d70';
  for (const x of [-0.95, 0.95]) {
    for (const z of [-0.78, 0.78]) {
      iron.spar([x, 0.33, z], [x, 2.02, z], 0.054, verdigris);
      iron.bead([x, 2.03, z], [0.095, 0.077, 0.095], bronze);
    }
    iron.spar([x, 1.95, -0.78], [x, 1.95, 0.78], 0.054, verdigris);
  }
  for (const z of [-0.78, 0, 0.78]) {
    const arch = new TorusGeometry(0.95, 0.042, 7, 30, Math.PI);
    iron.add(arch, verdigris, [0, 1.94, z], [0, 0, 0], [1, 0.78, 1]);
  }
  for (const x of [-0.62, 0, 0.62]) {
    const y = 1.94 + 0.74 * Math.sqrt(1 - (x / 0.95) ** 2);
    iron.spar([x, y, -0.81], [x, y, 0.81], 0.028, bronze);
  }
  for (const z of [-0.78, 0.78]) {
    iron.spar([-0.95, 1.93, z], [0.95, 1.93, z], 0.047, verdigris);
    if (z < 0)
      for (let i = 1; i < 6; i++) {
        const x = -0.95 + i * 0.32;
        iron.spar([x, 0.35, z], [x, 1.96, z], 0.018, verdigris);
      }
  }
  // The slender front grille hinges outward when the pollinators are released.
  for (let j = 0; j < 7; j++)
    door.spar([j * 0.28, 0, 0], [j * 0.28, 1.52, 0], j === 0 || j === 6 ? 0.031 : 0.019, verdigris);
  for (const y of [0, 0.66, 1.52]) door.spar([0, y, 0], [1.68, y, 0], 0.032, bronze);
  const grille = door.model('Aviary door');
  grille.position.set(-0.84, 0.36, 0.8);
  const glass = new Mesh(
    new CylinderGeometry(0.95, 0.95, 1.53, 36, 1, true, Math.PI / 2, Math.PI),
    new MeshStandardMaterial({
      color: '#b3dfcc',
      roughness: 0.18,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  glass.rotation.x = Math.PI / 2;
  glass.scale.z = 0.78;
  glass.position.y = 1.94;
  const paneGeometry = new PlaneGeometry(1.47, 1.48);
  for (const side of [-1, 1]) {
    const pane = new Mesh(paneGeometry, glass.material);
    pane.rotation.y = Math.PI * 0.5;
    pane.position.set(side * 0.94, 1.14, 0);
    group.add(pane);
    iron.spar([side * 0.95, 1.22, -0.78], [side * 0.95, 1.22, 0.78], 0.021, verdigris);
  }
  group.add(iron.model('Verdigris pollinator hall'), grille, glass);
  const bees = new Group(),
    body = new Pieces();
  body.bead([0, 0, 0], [0.08, 0.05, 0.05], '#eab24f');
  body.bead([0.054, 0, 0.011], [0.039, 0.043, 0.038], '#594f3d');
  for (const side of [-1, 1])
    body.bead([-0.015, 0.045, side * 0.053], [0.042, 0.012, 0.052], '#e7e9d1', [side * 0.45, 0, 0]);
  const bee = body.model('Amber pollinator');
  bee.userData.soundSite = 'bees';
  for (let i = 0; i < 7; i++) bees.add(i ? bee.clone() : bee);
  group.add(bees);
  return {
    group,
    release(waterLevel: number) {
      grille.rotation.y = -1.34 * MathUtils.smoothstep(waterLevel, 0, 0.16);
      bees.visible = waterLevel > 0.012;
      const flight = MathUtils.smoothstep(waterLevel, 0.012, 0.3);
      bees.scale.set(0.25 + flight * 0.75, 1, 0.24 + flight * 0.76);
    },
    tick(elapsed: number) {
      if (!bees.visible) return;
      bees.children.forEach((item, i) => {
        const angle = elapsed * 1.25 + i * 2.4;
        item.position.set(
          Math.cos(angle) * (1 + i * 0.14),
          1.18 + Math.sin(angle * 1.9) * 0.29,
          1.0 + Math.sin(angle) * 0.7,
        );
        item.rotation.y = -angle - 1.57;
      });
    },
  };
}
