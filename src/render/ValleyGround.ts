import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector2 } from 'three';
import type { GameSceneId } from './regions/types';
import { paintBankCover } from './BankGroundcover';
import { gardenRandom } from './ValleySky';
import { groveWoodlandStands } from './GroveWoodland';

type Point = [number, number];

const soil: Record<GameSceneId, [string, string, string, string]> = {
  hub: ['#698767', '#a1a871', '#3d6a60', '#c2a179'],
  sunken_garden: ['#638c73', '#9eb382', '#356f69', '#cebd91'],
  cinder_meadow: ['#8a8b5d', '#b6a570', '#68775b', '#d8ad77'],
  mosslight_hollow: ['#375e53', '#658268', '#334d57', '#a2977c'],
  cloudmill_ridge: ['#7c947f', '#abb693', '#5c797c', '#d8c5a0'],
};

const trails: Record<GameSceneId, Point[][]> = {
  hub: [
    [[0.1, 26.7], [-0.36, 22.4], [-0.82, 19.6], [0.04, 16.1], [0.6, 11], [1.2, 7.7], [1.5, 4.4], [-1, 3.1]],
    [[-17.5, -0.22], [-17.34, 1.72], [-17.2, 2.8], [-14.1, 3.6], [-11.9, 3.2], [-8.1, 2.5], [-5.8, 3.8], [-2.4, 3.8], [-1, 3.1]],
    [[1.4, 5.8], [3.0, 6.5], [5.9, 7.0], [7.6, 6.2]],
    [[0, 3], [-3, 5.6], [-7.2, 5.3], [-11.4, 7.8]],
    [[1, 4.3], [4.8, 4], [7.3, 0.7], [11.8, 0.4]],
    [[-1, 3.1], [-2.6, 2.5], [-3.23, 1.05], [-4.2, -1.8], [-4, -5.2], [-6.8, -9.4]],
    [[1.48, 4.36], [2.52, 3.12], [2.72, 1.32], [3.2, -0.55], [4, -2], [4.1, -5.8], [6.8, -9.4]],
    [[5.2, -7.15], [6.9, -6.82], [9.1, -7.8], [9.7, -9.5], [10.0, -11.55], [10.47, -12.82]],
    [[-6.5, 5.4], [-7.85, 6.86], [-8.12, 8.83], [-9.67, 10.50], [-11.62, 10.73], [-13.5, 10.75]],
    [[-11.62, 10.73], [-12.4, 12.3], [-14.72, 14.37], [-17.8, 16.8]],
  ],
  sunken_garden: [
    [[3.0,12.5], [0.7,9.8], [-1.2,8.0], [-3.15,7.25], [-5.2,6.5], [-6.4,4.8], [-7.4,3.05], [-7.0,1.54]],
    [[-6.4,4.8], [-5.7,3.2], [-3.7,2.1], [-1.55,1.2], [0.9,1.09], [3.5,1.17], [5.52,0.38], [7.12,-1.37]],
    [[-5.2,6.5], [-7.45,8.0], [-11.2,9.45], [-13.45,10.48], [-14.92,10.55], [-16.8,11.32], [-17.8,13.2]],
  ],
  cinder_meadow: [
    [[1.9,14], [-0.4,10.6], [-1.8,8.2], [-2.2,6.7], [1,6.65], [3.2,6.9], [5.8,5.6]],
    [[0.8,6.6], [0.2,3.3], [-1.7,0.2], [-2.72,-0.93]],
    [[-1.7,0.2], [0.2,-1.2], [2.73,-4.46]],
    [[0.2,3.3], [-3.6,2.95], [-5.7,2.66]],
    [[-2.72,-0.93], [-4.55,-1.42], [-5.65,-3.38], [-7.81,-4.54], [-8.65,-5.96]],
    [[5.8,5.6], [8.3,8.8], [12.3,10.3], [16.6,14.6]],
  ],
  mosslight_hollow: [
    [[2,14.7], [-0.1,11.4], [-2.6,8.4], [-2.2,6.7], [-2.7,4.6], [-1,2.6], [1.6,1.6], [3.8,0.6]],
    [[-1.0,2.6], [-3.2,1.9], [-3.97,0.50]],
    [[1.6,1.6], [2.3,-0.8], [4.46,-1.86]],
    [[2.3,-0.8], [0,-3.8], [-1.4,-6.3], [-0.25,-8.2]],
    [[-3.8,0.6], [-8.6,-1.8], [-12.7,-4.4], [-18.4,-5.2]],
  ],
  cloudmill_ridge: [
    [[0.5,15], [-2.6,12.3], [-5.8,9.1], [-6.3,6.7], [-6.8,4.7], [-7.23,1.25], [-7.05,-0.52], [-5.45,-1.70], [-2.3,-1.75], [-0.54,-1.68], [0.77,-1.21]],
    [[-6.8,4.7], [-5.2,5.2], [-2.6,5.2], [-0.6,5.2], [2.1,4.4], [5.0,3.56], [7.19,4.09]],
    [[-2.3,-1.75], [1.5,0.1], [4.0,0.6], [6.0,2.42], [7.19,2.59]],
    [[4.0,0.6], [5.18,-0.52], [6.28,-2.05], [6.6,-2.78]],
    [[7.19,4.09], [9.2,6.0], [11.6,10.1], [16.8,13.8]],
  ],
};

const coverage = 62;

/** Fine, tileable dry-brush strokes stay legible between the modeled plants. */
function paintGroundGrain(): CanvasTexture {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const brush = tile.getContext('2d')!;
  const random = gardenRandom(9411);
  brush.fillStyle = '#808080';
  brush.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = random() * 256, y = random() * 256;
    const length = 1 + random() * random() * 7;
    const dy = (random() - 0.75) * length;
    brush.strokeStyle = i % 3 ? '#595959' : '#c6c6c6';
    brush.lineWidth = 0.5 + random();
    brush.beginPath();
    for (const offset of [0, -256, 256]) {
      brush.moveTo(x + offset, y);
      brush.lineTo(x + offset + length, y + dy);
      // Repeat strokes that straddle the top and bottom texture boundaries.
      if (y < 8 || y > 248) {
        const wrapped = y < 8 ? 256 : -256;
        brush.moveTo(x + offset, y + wrapped);
        brush.lineTo(x + offset + length, y + dy + wrapped);
      }
    }
    brush.stroke();
  }
  const texture = new CanvasTexture(tile);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function paintValleyGround(id: GameSceneId, center: Vector2) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const [base, gold, moss, dirt] = soil[id];
  const random = gardenRandom(2311);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Scumbled washes break up the large flat surfaces under the modeled foliage.
  for (let i = 0; i < 1300; i++) {
    const x = random() * size;
    const y = random() * size;
    const w = 4 + random() * 53;
    const h = w * (0.24 + random() * 0.52);
    ctx.globalAlpha = 0.045 + random() * 0.14;
    ctx.fillStyle = i % 3 === 0 ? moss : gold;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, -0.48 + random() * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const project = ([x, z]: Point): Point => [(x / coverage + 0.5) * size, (0.5 - z / coverage) * size];
  if (id === 'hub') {
    for (const [x, z, height] of groveWoodlandStands) {
      const [px, py] = project([x, z]);
      const radius = height * 0.75 * size / coverage;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1.35, 0.78);
      const wash = ctx.createRadialGradient(0, 0, radius * 0.05, 0, 0, radius);
      wash.addColorStop(0, '#385746');
      wash.addColorStop(0.48, '#4a6851');
      wash.addColorStop(1, '#4a685100');
      ctx.globalAlpha = 0.63;
      ctx.fillStyle = wash;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    }
  }
  const path = new Path2D();
  for (const route of trails[id]) {
    const points = route.map(project);
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    path.lineTo(...points[points.length - 1]);
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.lineWidth = ((id === 'hub' ? 2.1 : 2.65) - i * 0.22) * size / coverage;
    ctx.strokeStyle = dirt;
    ctx.globalAlpha = (id === 'hub' ? 0.12 : 0.20) + i * 0.025;
    ctx.stroke(path);
  }

  ctx.lineWidth = size / coverage * (id === 'hub' ? 1.5 : 2.45);
  for (let i = 0; i < 29000; i++) {
    const x = random() * size;
    const y = random() * size;
    const onPath = ctx.isPointInStroke(path, x, y);
    ctx.fillStyle = onPath ? (i % 3 === 0 ? '#ede1ae' : '#82785f') : (i % 3 === 0 ? moss : gold);
    ctx.globalAlpha = 0.24 + random() * 0.33;
    ctx.beginPath();
    ctx.ellipse(x, y, 0.8 + random() * (onPath ? 2.3 : 4.3), 0.4 + random() * 0.6, -0.6 + random() * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  if (id === 'hub') {
    // Fallen petals gather beneath the crown and trail away on the wind.
    for (let i = 0; i < 2400; i++) {
      const angle = random() * Math.PI * 2, distance = random() ** 0.79 * 6;
      const [x, y] = project([Math.cos(angle) * distance * 1.18 + 0.45, Math.sin(angle) * distance]);
      ctx.globalAlpha = 0.32 + random() * 0.48;
      ctx.fillStyle = i % 3 === 0 ? '#f7c6bb' : '#d89e9e';
      ctx.beginPath(); ctx.ellipse(x, y, 0.61 + random() * 0.75, 0.4 + random() * 0.4, angle, 0, Math.PI * 2); ctx.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const grain = paintGroundGrain();
  const cover = paintBankCover(id);
  texture.addEventListener('dispose', () => { grain.dispose(); cover.texture.dispose(); cover.shade.dispose(); });
  return {
    texture,
    shadeRoots: cover.shadeRoots,
    nearPath(x: number, z: number) {
      return ctx.isPointInStroke(path, ...project([x, z]));
    },
    apply(material: MeshStandardMaterial, distant: boolean) {
      material.vertexColors = true;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.bankCover = {value:cover.texture};
        shader.uniforms.bankShade = {value:cover.shade};
        shader.uniforms.valleyPaint = { value: texture };
        shader.uniforms.valleyOrigin = { value: center };
        shader.vertexShader = 'varying vec2 vMeadowUv; varying float vBank, vEdge; attribute float bankBlend, edgeDistance;\nuniform vec2 valleyOrigin;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vBank = bankBlend; vEdge = edgeDistance;
          vMeadowUv = ((modelMatrix * vec4(transformed, 1.0)).xz - valleyOrigin) / ${coverage.toFixed(1)} + 0.5;
        `);
        shader.fragmentShader = 'varying vec2 vMeadowUv; varying float vBank, vEdge;\nuniform sampler2D valleyPaint, bankCover, bankShade;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 meadow = texture2D(valleyPaint, vMeadowUv).rgb;
          vec2 land = (vMeadowUv - 0.5) * ${coverage.toFixed(1)};
          float wash = texture2D(bankCover, land / 19.0).r;
          float scatter = texture2D(bankCover, land / 3.7 + wash * 0.34).r;
          float sweep = sin(land.x*0.27+land.y*0.11+1.8*sin(land.y*0.14)+wash*1.36);
          vec3 cover = vColor.rgb * (0.48 + 0.47*wash + 0.43*scatter + 0.07*sweep);
          ${id === 'cinder_meadow' ? `float fallow=smoothstep(-0.57,0.3,sweep+wash*0.5);
            cover=mix(cover*vec3(.87,1.02,.83),cover*vec3(1.19,1.07,.91),fallow);` : ''}
          ${id === 'mosslight_hollow' ? `cover*=mix(vec3(.83,.91,.88),vec3(1.11,1.09,.94),smoothstep(.37,.72,wash+0.08*sweep));` : ''}
          float roots = texture2D(bankShade,land/180.0+0.5).r;
          diffuseColor.rgb = mix(meadow * (0.89 + diffuse * 0.75), cover, vBank) * (0.50+0.50*roots);
        `);
        shader.uniforms.meadowGrain = { value: grain };
        shader.fragmentShader = 'uniform sampler2D meadowGrain;\n' + shader.fragmentShader.replace(
            '#include <roughnessmap_fragment>', `
            diffuseColor.rgb *= 0.64 + 0.72 * texture2D(meadowGrain, vMeadowUv * 24.0).r;
              #include <roughnessmap_fragment>
            `);
        if (distant) {
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
            diffuseColor.a *= 1.0 - smoothstep(20.0, 63.0, vEdge);
            #include <opaque_fragment>`);
        }
      };
      material.customProgramCacheKey = () => id + (distant ? '-horizon' : '-floor');
    },
  };
}
