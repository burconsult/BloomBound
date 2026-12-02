import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import { GardenPieces } from './GardenPieces';
import { beam, batchTimber } from './RidgeJoinery';
import { gardenRandom } from './ValleySky';

function millSurface(roof: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const random = gardenRandom(roof ? 877 : 361);
  ctx.fillStyle = roof ? '#505465' : '#b2aca0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const palette = roof
    ? ['#686c83', '#737788', '#737789', '#808699', '#656b80']
    : ['#e3dcca', '#d6cdbb', '#d9d3c4', '#c9c4b6', '#ddd8cc', '#e5dfcd'];
  const rows = roof ? 11 : 18,
    cols = roof ? 20 : 15;
  const w = canvas.width / cols,
    h = canvas.height / rows;
  for (let row = 0; row < rows; row++) {
    let left = -(row % 2) * w * 0.5;
    const start = left;
    for (let col = 0; col < cols; col++) {
      const right =
        col === cols - 1
          ? start + canvas.width
          : (col + 1) * w + start + (random() - 0.5) * w * 0.4;
      const y = row * h,
        sag = random() * 3,
        skew = (random() - 0.5) * 7;
      ctx.fillStyle = palette[Math.floor(random() * palette.length)];
      for (const shift of [0, canvas.width]) {
        ctx.beginPath();
        ctx.moveTo(left + shift + 2, y + 1 + sag);
        ctx.lineTo(right + shift - 1, y + 1);
        ctx.lineTo(right + shift + skew - 2, y + h - 4);
        ctx.lineTo(right + shift - 6, y + h - 1);
        ctx.lineTo(left + shift + 3, y + h - 2);
        ctx.closePath();
        ctx.fill();
      }
      left = right;
    }
  }
  for (let i = 0; i < 15000; i++) {
    ctx.fillStyle = i % 3 ? '#453a3220' : '#fff6e429';
    ctx.fillRect(random() * 768, random() * 512, 1 + random() * 2.7, 1 + random() * 1.4);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 4;
  const material = new MeshStandardMaterial({ map: texture, roughness: 0.94 });
  material.addEventListener('dispose', () => texture.dispose());
  return material;
}

function canvasSail() {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  const dye = new Color();
  for (let row = 0; row <= 12; row++) {
    const t = row / 12,
      y = 0.62 + t * 2.23,
      width = 0.29 + 0.47 * t;
    for (let col = 0; col <= 4; col++) {
      const u = col / 4;
      positions.push(
        -0.06 + width * u,
        y - 0.15 * u * t,
        0.15 + 0.16 * Math.sin(Math.PI * u) * Math.sin(Math.PI * t),
      );
      dye.set(row === 2 || row === 10 ? '#c3b99e' : col === 0 || col === 4 ? '#d4c6a8' : '#f6e9c8');
      colors.push(dye.r, dye.g, dye.b);
      if (row && col) {
        const n = row * 5 + col;
        indices.push(n - 6, n - 5, n, n - 6, n, n - 1);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createRidgeMill() {
  const group = new Group(),
    rotor = new Group();
  group.name = 'Cloudmill · limestone tower and linen sails';
  group.userData.soundSite = 'windmill';
  const stone = millSurface(false),
    slate = millSurface(true);
  const wood = new MeshStandardMaterial({ color: '#705847', roughness: 0.94 });
  const coping = new MeshStandardMaterial({ color: '#c7b89d', roughness: 0.91 });
  const frame = new MeshStandardMaterial({ color: '#505458', roughness: 0.84 });
  const glass = new MeshStandardMaterial({
    color: '#77716a',
    emissive: '#ffd48e',
    emissiveIntensity: 0.13,
    roughness: 0.44,
  });
  const linen = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 1 });
  function turned(profile: number[][], material: MeshStandardMaterial) {
    group.add(
      new Mesh(
        new LatheGeometry(
          profile.map(([r, y]) => new Vector2(r, y)),
          40,
        ),
        material,
      ),
    );
  }
  turned(
    [
      [1.59, 0],
      [1.48, 0.2],
      [1.39, 0.48],
      [1.26, 1.6],
      [1.04, 3.5],
      [0.92, 4.55],
    ],
    stone,
  );
  turned(
    [
      [1.68, 0],
      [1.68, 0.12],
      [1.48, 0.22],
    ],
    coping,
  );
  turned(
    [
      [1.3, 4.38],
      [1.38, 4.43],
      [1.39, 4.51],
      [0.9, 4.53],
    ],
    wood,
  );
  turned(
    [
      [1.2, 4.87],
      [1.29, 4.99],
      [1.19, 5.14],
      [0.89, 5.51],
      [0.5, 5.92],
      [0.13, 6.12],
      [0.0, 6.19],
    ],
    slate,
  );
  turned(
    [
      [0.92, 4.5],
      [0.93, 4.99],
    ],
    wood,
  );
  // The doorcase clears the splayed mill footing below and beds into the tapered stone above.
  const entrance = new GardenPieces();
  for (let i=0;i<8;i++)entrance.block((i-3.5)*.101, .94, 1.507, .097,1.54,.082,i%2?'#756349':'#816c50');
  for (const x of [-.45,.45])entrance.stone(x,.91,1.49,.123,1.67,.225,'#cabda2');
  entrance.stone(0,1.76,1.40,1.01,.14,.40,'#c4b9a3');
  for(const y of [.49,1.32]){
    entrance.block(-.17,y,1.557,.42,.052,.02,'#535b55');
    entrance.bead([-.33,y,1.573],[.017,.017,.007],'#938164');
  }
  entrance.bead([.29,.94,1.573],[.036,.036,.021],'#ad9973');
  entrance.stone(0,.082,1.59,1.01,.145,.47,'#b0a78e');
  entrance.stone(0,.024,1.86,1.20,.075,.34,'#c2b59c');
  group.add(entrance.model('Larch mill door and worn threshold'));
  for (const [a, y, r] of [
    [0.35, 2.54, 1.18],
    [-1.4, 1.48, 1.31],
    [1.8, 3.45, 1.04],
    [3.12, 2.28, 1.19],
  ]) {
    const face = new Group();
    face.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    face.rotation.y = a;
    for (const [w, h, x, yy, z, material] of [
      [0.36, 0.58, 0, 0, 0, wood],
      [0.255, 0.47, 0, 0, 0.045, glass],
      [0.031, 0.47, 0, 0, 0.07, frame],
      [0.25, 0.03, 0, 0.025, 0.08, frame],
      [0.45, 0.07, 0, -0.32, 0.03, coping],
    ] as const) {
      const block = new Mesh(new BoxGeometry(w, h, 0.09), material);
      block.position.set(x, yy, z);
      face.add(block);
    }
    group.add(face);
    group.updateMatrixWorld(true);
    for (const part of [...face.children]) group.attach(part);
    group.remove(face);
  }
  const axle = new Mesh(new CylinderGeometry(0.22, 0.28, 0.58, 14), wood);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(0, 4.87, 1.22);
  group.add(axle);
  rotor.position.set(0, 4.87, 1.5);
  for (let k = 0; k < 4; k++) {
    const arm = new Group();
    beam(arm, new Vector3(0, 0.13, 0), new Vector3(0, 3.22, 0), 0.097, 0.11, wood);
    beam(arm, new Vector3(0.32, 0.64, 0), new Vector3(0.74, 3.12, 0), 0.049, 0.05, wood);
    for (let j = 0; j < 10; j++) {
      const t = j / 9,
        y = 0.67 + 2.5 * t;
      beam(
        arm,
        new Vector3(-0.075, y, 0.04),
        new Vector3(0.37 + 0.42 * t, y - 0.11 * t, 0.04),
        0.042,
        0.042,
        wood,
      );
    }
    arm.add(new Mesh(canvasSail(), linen));
    arm.rotation.z = (k * Math.PI) / 2;
    rotor.add(arm);
    rotor.updateMatrixWorld(true);
    for (const part of [...arm.children]) rotor.attach(part);
    rotor.remove(arm);
  }
  const pin = new Mesh(new SphereGeometry(0.15, 12, 8), coping);
  pin.position.z = 0.13;
  rotor.add(pin);
  batchTimber(group);
  batchTimber(rotor);
  group.add(rotor);
  rotor.rotation.z = 0.49;
  let speed = 0;
  return {
    group,
    update(delta: number, working: boolean) {
      speed += ((working ? 0.76 : 0) - speed) * (1 - Math.exp(-delta * 1.6));
      rotor.rotation.z += delta * speed;
    },
    heal(ratio: number) {
      glass.emissiveIntensity = 0.13 + ratio * 0.62;
    },
  };
}
