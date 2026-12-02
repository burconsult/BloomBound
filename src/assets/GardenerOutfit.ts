import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  type Object3D,
} from 'three';
import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';
import { createBotanistSatchel } from './GardenerSatchel';

const saffron = new Color('#c49343');
const panels = 36, rows = 20;

/** An open-backed cut lets the field bag sit on the hip while the long panel catches the wind. */
function cutTravellersCape() {
  const positions: number[] = [], colors: number[] = [], triangles: number[] = [];
  const loose: number[] = [], stitches: number[] = [];
  const color = new Color();
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, squared = t * t, ease = t * (2 - t);
    for (let i = 0; i <= panels; i++) {
      const u = i / panels, a = (u - 0.49) * 2.34;
      const wing = (1 - u) ** 1.4;
      const fold = Math.cos(u * 22 + t * 2.8 - t * t * 1.2);
      const notch = 0.034 * Math.sin(u * 60) ** 4 + 0.026 * Math.max(0, Math.sin(u * 131 - 0.4)) ** 7;
      const hem = 0.73 - 0.26 * wing + 0.07 * Math.sin(u * Math.PI) - notch;
      const x = Math.sin(a) * (0.157 + 0.12 * ease) - wing * (0.32 * t + 0.16 * squared) - 0.16 * t;
      const y = 0.015 - t * hem + 0.025 * (1 - t) * Math.cos(a) + 0.027 * fold * ease + 0.06 * wing * squared;
      const z = -Math.cos(a) * (0.071 + 0.15 * ease) - 0.068 * t - wing * 0.119 * ease - 0.045 * fold * ease;
      positions.push(x, y, z);
      loose.push(squared * (0.47 + wing * 0.53));
      stitches.push(u, t);
      const occlusion = 0.73 + 0.13 * (1 + fold) + 0.09 * wing;
      color.setRGB(occlusion, occlusion * (0.93 + 0.07 * ease), occlusion * (0.83 + 0.13 * ease));
      colors.push(color.r, color.g, color.b);
      if (r && i) {
        const d = r * (panels + 1) + i, b = d - panels - 1;
        triangles.push(b - 1, b, d - 1, b, d, d - 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('looseCloth', new Float32BufferAttribute(loose, 1));
  geometry.setAttribute('uv', new Float32BufferAttribute(stitches, 2));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

/** Sew the hood rolled down, with a dark lining and two offset folds across the back. */
function foldedHood(material: MeshStandardMaterial) {
  const cowl = new GroveFigureSculpt(), sides = 36;
  const folds: Point[][] = Array.from({ length: 8 }, () => []);
  for (let i = 0; i <= sides; i++) {
    const a = i * Math.PI * 2 / sides, back = (1 - Math.cos(a)) / 2;
    const twist = Math.sin(a) * 0.025;
    const front = 1 - back;
    const side = Math.abs(Math.sin(a));
    const gathers = Math.cos(a * 5 + back * 1.8);
    for (const [r, [x, z, y, drop]] of [
      [0.086, 0.081, 0.043, 0.02], [0.104, 0.098, 0.058, 0.026],
      [0.133, 0.121, 0.063, -0.014], [0.16, 0.153, 0.05, -0.005],
      [0.149, 0.132, 0.022, 0.035], [0.199, 0.183, -0.012, 0.076],
      [0.189, 0.155, -0.039, 0.111], [0.222, 0.19, -0.061, 0.19],
    ].entries()) {
      const hem = r / 7;
      const fall = 0.068 * front ** 3 + 0.032 * side ** 2 * hem + 0.016 * gathers * hem;
      folds[r].push([Math.sin(a) * (x + hem * 0.009 * gathers), y - drop * back ** 3 + twist - fall,
      Math.cos(a) * (z + 0.011 * hem * gathers) - 0.02 * back]);
    }
  }
  const colors = ['#594c38', '#785d3c', '#b89964', '#bc9860', '#846136', '#b59962', '#7e633f', '#a88750'];
  const panel = new BufferGeometry(), positions: number[] = [], tint: number[] = [], indices: number[] = [];
  for (const [r, fold] of folds.entries()) {
    const shade = new Color(colors[r]);
    for (let i = 0; i < sides; i++) {
      positions.push(...fold[i]);
      tint.push(shade.r, shade.g, shade.b);
      if (r) {
        const a = (r - 1) * sides + i, b = (r - 1) * sides + (i + 1) % sides;
        indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
  }
  panel.setAttribute('position', new Float32BufferAttribute(positions, 3));
  panel.setAttribute('color', new Float32BufferAttribute(tint, 3));
  panel.setIndex(indices);
  panel.computeVertexNormals();
  cowl.append(panel, '#ffffff');
  const boundEdge = folds[7].map(([x, y, z]): Point => [x * 1.003, y + 0.003, z * 1.005]);
  cowl.stroke(boundEdge, 0.0032, '#b29967');
  // A short over-the-shoulder panel overlaps the long cut and gathers under the throat clasp.
  cowl.fabric([
    [[0.015, -0.018, 0.101], [-0.061, 0.012, 0.082], [-0.095, 0.019, 0.021], [-0.099, 0.028, -0.055]],
    [[0.005, -0.063, 0.122], [-0.094, -0.043, 0.141], [-0.166, -0.019, 0.08], [-0.176, -0.029, -0.053]],
    [[-0.009, -0.082, 0.139], [-0.119, -0.097, 0.141], [-0.209, -0.105, 0.079], [-0.233, -0.093, -0.061]],
    [[-0.023, -0.092, 0.145], [-0.131, -0.145, 0.139], [-0.248, -0.206, 0.058], [-0.247, -0.178, -0.081]],
  ], '#b68a48');
  cowl.stroke([[-0.021, -0.089, 0.145], [-0.13, -0.144, 0.138], [-0.248, -0.204, 0.059], [-0.247, -0.178, -0.081]], 0.0038, '#caab77');
  return cowl.finish('Folded travel hood', material);
}

function scarfTies(material: MeshStandardMaterial) {
  const ties = new GroveFigureSculpt();
  for (const [index, path] of [
    [[-0.119, 0.007, -0.119], [-0.17, -0.006, -0.156], [-0.225, 0, -0.174], [-0.289, -0.015, -0.181], [-0.338, -0.002, -0.198], [-0.383, -0.01, -0.201]],
    [[-0.12, 0.009, -0.122], [-0.172, -0.022, -0.151], [-0.233, -0.034, -0.17], [-0.277, -0.051, -0.19], [-0.312, -0.047, -0.189]],
  ].entries()) {
    ties.fabric(path.map(([x, y, z], i) => {
      const twist = Math.cos(i * 1.2) * 0.006;
      const w = i === path.length - 1 ? 0.002 : 0.01;
      return [[x, y - w, z - twist], [x - 0.002, y + w, z + twist]];
    }), index ? '#967343' : '#b49356');
  }
  const mesh = ties.finish('Two trailing scarf ties', material);
  const geometry = mesh.geometry, positions = geometry.getAttribute('position');
  const breeze = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const free = Math.min(1, Math.max(0, (-positions.getX(i) - 0.12) / 0.26)) ** 1.7;
    breeze.set([-0.028 * free, 0.039 * free, -0.04 * free], i * 3);
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [new Float32BufferAttribute(breeze, 3)];
  mesh.updateMorphTargets();
  return mesh;
}

export function createGardenerOutfit(accent: string) {
  const root = new Group();
  root.name = 'gardener-travelling-mantle';
  const fabric = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.94 });
  const bloomCount = { value: 0 }, time = { value: 0 }, stride = { value: 0 };
  const embroidery = { value: new Color(accent) };
  fabric.onBeforeCompile = shader => {
    shader.uniforms.mantleBlooms = bloomCount;
    shader.uniforms.mantleTime = time;
    shader.uniforms.mantleStride = stride;
    shader.uniforms.threadColor = embroidery;
    shader.vertexShader = 'varying vec2 vStitch; attribute float looseCloth; uniform float mantleTime, mantleStride;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vStitch = uv;
        float ripple = sin(uv.x * 6.8 + uv.y * 3.3 - mantleTime * 2.4);
        float gust = sin(mantleTime * 1.1 + uv.y * 2.0);
        transformed.x -= looseCloth * (gust * 0.07 + 0.075 * mantleStride);
        transformed.z += looseCloth * (ripple * (0.045 + 0.055 * mantleStride) - 0.14 * mantleStride);
        transformed.y += looseCloth * (0.054 * gust + 0.075 * mantleStride);
      `);
    shader.fragmentShader = 'varying vec2 vStitch; uniform float mantleBlooms; uniform vec3 threadColor;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float u = vStitch.x, v = vStitch.y;
        // A row of tiny wheat leaves and four earned wild-rose roundels, stitched in the hem.
        float band = 1.0 - smoothstep(0.008,0.016,abs(v - 0.883 - 0.018 * sin(u * 53.0)));
        vec2 leaf = vec2(fract(u * 20.0)-0.5,(v-0.849)*12.0);
        leaf.y += leaf.x * 0.8;
        float leaves = 1.0 - smoothstep(0.52,0.75,length(leaf * vec2(2.9,9.0)));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.68,0.48,0.24),0.57*max(band,leaves));
        float index = floor((u - 0.1)/0.20);
        vec2 bud = vec2((fract((u-0.1)/0.20)-0.5)*3.8,(v - 0.77)*13.0);
        float flower = 1.0 - smoothstep(0.29,0.37,length(bud)-0.12*cos(atan(bud.y,bud.x)*5.0));
        float earned = step(0.0,index) * (1.0 - step(mantleBlooms,index));
        diffuseColor.rgb = mix(diffuseColor.rgb,mix(threadColor,vec3(0.96,0.82,0.57),0.68),earned*flower);
        float warp = sin(v*1400.0)*sin(u*1300.0);
        diffuseColor.rgb *= 1.0 + 0.025*warp/(1.0+fwidth(u*1300.0)+fwidth(v*1400.0));
      `);
  };
  const cloth = new Mesh(cutTravellersCape(), fabric);
  cloth.name = 'Wind-caught ochre cape';
  cloth.castShadow = cloth.receiveShadow = true;
  const pigment = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  const { bag, animate } = createBotanistSatchel(pigment);
  const hood = foldedHood(pigment);
  const ties = scarfTies(pigment);
  root.add(cloth, hood, ties);
  function setAccent(color: string) {
    embroidery.value.set(color);
    fabric.color.copy(saffron).lerp(embroidery.value, 0.09);
  }
  setAccent(accent);
  return {
    attach(chest: Object3D, _head: Object3D) {
      root.position.set(0, 0.48, 0);
      chest.add(root, bag);
    },
    setAccent,
    setBloomCount(count: number) { bloomCount.value = Math.max(0, Math.min(4, count)); },
    update(elapsed: number, movement: number, step = 0) {
      time.value = elapsed;
      stride.value = movement;
      animate(elapsed, movement, step);
      ties.morphTargetInfluences![0] = 0.54 * Math.sin(elapsed * 2.1) + 0.2 * Math.cos(elapsed * 3.6) + movement * 0.5;
    },
  };
}
