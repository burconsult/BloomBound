import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { GroveFigureSculpt, type Point } from './GroveFigureSculpt';

/** Sections are ordered tail to nose, each describing depth, center height and two radii. */
type Section = [depth: number, height: number, halfWidth: number, halfHeight: number, pigment?: string];

export class FaunaSculpt extends GroveFigureSculpt {
  coat(
    sections: Section[],
    upper: string,
    flank: string,
    belly: string,
    segments = 18,
    marking?: (pigment: Color, depth: number, top: number) => void,
    subdivisions = 3,
  ): void {
    const p: number[] = [],
      c: number[] = [],
      indices: number[] = [];
    const dark = new Color(upper),
      middle = new Color(flank),
      pale = new Color(belly),
      tint = new Color();
    // A monotonic cubic loft rounds the transitions between anatomical landmarks.
    const fine: Section[] = [];
    for (let j = 0; j < sections.length - 1; j++) {
      const a = sections[j],
        b = sections[j + 1],
        prev = sections[Math.max(0, j - 1)],
        next = sections[Math.min(sections.length - 1, j + 2)];
      for (let step = 0; step < subdivisions; step++) {
        const t = step / subdivisions,
          depth = b[0] - a[0];
        const smooth = (k: 1 | 2 | 3) => {
          const slopeA = ((b[k] - prev[k]) * depth) / (b[0] - prev[0] || 1),
            slopeB = ((next[k] - a[k]) * depth) / (next[0] - a[0] || 1);
          const v =
            a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * slopeA - t * slopeB);
          return MathUtils.clamp(v, Math.min(a[k], b[k]), Math.max(a[k], b[k]));
        };
        fine.push([a[0] + depth * t, smooth(1), smooth(2), smooth(3), a[4]]);
      }
    }
    fine.push(sections[sections.length - 1]);
    fine.forEach(([z, y, rx, ry, override], row) => {
      for (let i = 0; i < segments; i++) {
        const a = (i * Math.PI * 2) / segments;
        const side = Math.cos(a),
          top = Math.sin(a);
        p.push(side * rx, y + top * ry, z);
        if (override) tint.set(override);
        else {
          tint.copy(middle).lerp(dark, MathUtils.smoothstep(top, 0.04, 0.95));
          tint.lerp(pale, MathUtils.smoothstep(-top, 0.24, 0.8));
        }
        marking?.(tint, z, top);
        c.push(tint.r, tint.g, tint.b);
        if (row === 0) continue;
        const n = row * segments + i,
          next = row * segments + ((i + 1) % segments);
        indices.push(n - segments, next - segments, n, n, next - segments, next);
      }
    });
    // Closing both ends matters when a neck lifts or a bill opens and reveals the seam.
    const end = (fine.length - 1) * segments;
    for (let i = 1; i < segments - 1; i++) {
      indices.push(0, i + 1, i, end, end + i, end + i + 1);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(p, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(c, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    this.append(geometry, '#ffffff');
  }

  neck(rings: [number, number, number, number][], back: string, side: string, throat: string): void {
    const xyz: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    const dark = new Color(back),
      flank = new Color(side),
      bib = new Color(throat),
      tint = new Color();
    const count = 26;
    rings.forEach(([y, width, depth, z], row) => {
      for (let i = 0; i < count; i++) {
        const a = (2 * Math.PI * i) / count,
          front = Math.cos(a);
        xyz.push(Math.sin(a) * width, y, z + front * depth);
        tint.copy(flank).lerp(dark, MathUtils.smoothstep(-front, 0.02, 1));
        tint.lerp(bib, MathUtils.smoothstep(front, 0.28 + 0.27 * Math.cos(row * 1.04), 0.9));
        colors.push(tint.r, tint.g, tint.b);
        if (row) {
          const j = row * count + i,
            k = row * count + ((i + 1) % count);
          indices.push(j - count, k - count, j, k - count, k, j);
        }
      }
    });
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.append(geo, '#ffffff');
  }

  /** Tapered tufts, tines and feather shafts, fused into the surrounding part. */
  taper(points: Point[], widths: number[], color: string): void {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    const rings = (points.length - 1) * 3,
      sides = 8;
    const frames = curve.computeFrenetFrames(rings, false);
    const vertices: number[] = [],
      indices: number[] = [];
    const center = new Vector3(),
      offset = new Vector3();
    for (let row = 0; row <= rings; row++) {
      const t = row / rings;
      const segment = Math.min(points.length - 2, Math.floor(t * (points.length - 1)));
      const width = MathUtils.lerp(widths[segment], widths[segment + 1], t * (points.length - 1) - segment);
      curve.getPoint(t, center);
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * Math.PI) / sides;
        offset
          .copy(center)
          .addScaledVector(frames.normals[row], Math.cos(a) * width)
          .addScaledVector(frames.binormals[row], Math.sin(a) * width);
        vertices.push(offset.x, offset.y, offset.z);
        if (row > 0) {
          const j = row * sides + i,
            k = row * sides + ((i + 1) % sides);
          indices.push(j - sides, k - sides, j, j, k - sides, k);
        }
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.append(geo, color);
  }

  feather(root: Point, bend: Point, tip: Point, width: number, color: string): void {
    const dx = tip[0] - root[0],
      dz = tip[2] - root[2];
    const length = Math.hypot(dx, dz) || 1;
    const wx = (-dz * width) / length,
      wz = (dx * width) / length;
    this.fabric(
      [
        [root, [root[0], root[1] + 0.004, root[2]], root],
        [
          [bend[0] - wx, bend[1], bend[2] - wz],
          [bend[0], bend[1] + width * 0.34, bend[2]],
          [bend[0] + wx, bend[1], bend[2] + wz],
        ],
        [tip, [tip[0], tip[1] + 0.002, tip[2]], tip],
      ],
      color,
    );
  }
}

export function coatMaterial() {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vGroom;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vGroom = transformed;',
      );
    shader.fragmentShader =
      'varying vec3 vGroom;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec3 p = vGroom * vec3(102.0, 131.0, 41.0);
        float grain = sin(2.7*p.x + 1.6*p.y + 0.4*p.z + 1.8*sin(p.z + 0.4*p.x));
        float breakup = sin(0.71*p.x + 0.62*p.y + 0.33*p.z);
        float resolution = 1.0 - smoothstep(0.4, 1.7, length(fwidth(p)));
        diffuseColor.rgb *= 1.0 + 0.067*grain*breakup*resolution;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float rim = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0), 2.6);
      outgoingLight += diffuseColor.rgb * vec3(1.0,0.97,0.91) * (0.09 + 0.24*rim);
      #include <opaque_fragment>`,
    );
  };
  return material;
}

/** A fallow's spots are pigment on the curved hide; the pattern stays crisp at any viewing angle. */
export function fallowMaterial(stag: boolean) {
  const material = coatMaterial(),
    compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.uStag = { value: stag ? 1 : 0 };
    shader.fragmentShader =
      'uniform float uStag;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float level=(vGroom.y-0.53)/0.19;
      float row=floor((level-0.15)/0.29+0.5);
      float col=floor((vGroom.z+0.376-row*0.033)/0.093+0.5);
      float z=-0.376+row*0.033+col*0.093;
      float h=0.15+row*0.29+0.044*sin(col*1.91+row*0.9);
      float spot=length(vec2((vGroom.z-z)/0.022,(level-h)/0.067));
      float visible=step(0.0,col)*step(col,4.0)*step(0.0,row)*step(row,2.0-uStag);
      float aa=max(0.17,fwidth(spot));
      vec3 dapple=mix(diffuseColor.rgb,vec3(0.86,0.73,0.52),0.78-uStag*0.39);
      diffuseColor.rgb=mix(diffuseColor.rgb,dapple,visible*(1.0-smoothstep(1.0-aa,1.0+aa,spot)));
    `,
      );
  };
  return material;
}
