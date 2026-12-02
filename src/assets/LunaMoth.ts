import {
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
} from 'three';
import { FaunaSculpt } from './FaunaSculpt';

/** A perched or airborne moon moth. Its owner places the thorax and supplies the flight weight. */
export function createLunaMoth() {
  const group = new Group();
  group.name = 'Luna moth';
  const body = new FaunaSculpt();
  body.oval([0, 0.009, 0], [0.049, 0.087, 0.051], '#f1e8c5');
  body.oval([0, -0.079, -0.007], [0.039, 0.087, 0.039], '#c3be9d');
  body.oval([0, 0.096, 0.019], [0.037, 0.041, 0.037], '#e6dcb1');
  const eyes = '#51445a';
  for (const side of [-1, 1]) {
    body.oval([side * 0.027, 0.101, 0.036], [0.014, 0.016, 0.014], eyes);
    body.oval([side * 0.032, 0.109, 0.043], [0.005, 0.005, 0.004], '#e0e3c5');
    body.taper(
      [
        [side * 0.023, 0.125, 0.016],
        [side * 0.047, 0.216, 0.014],
        [side * 0.113, 0.267, -0.006],
      ],
      [0.005, 0.004, 0.001],
      '#ae8d68',
    );
    for (let i = 0; i < 9; i++) {
      const f = i / 9,
        x = 0.035 + f * 0.072,
        y = 0.164 + 0.103 * f,
        extent = 0.024 * Math.sin(Math.PI * (f + 0.1));
      body.taper(
        [
          [side * x, y, 0.013 - f * 0.016],
          [side * (x - extent), y + 0.017, 0.011],
          [side * (x - extent * 1.5), y + 0.025, 0.003],
        ],
        [0.002, 0.004, 0.001],
        '#c8a576',
      );
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.043 - i * 0.03;
      body.taper(
        [
          [side * 0.026, y, 0.019],
          [side * (0.07 + i * 0.003), y - 0.015, 0.031],
          [side * 0.081, y - 0.052, 0.035],
        ],
        [0.004, 0.003, 0.001],
        '#c4b895',
      );
    }
  }
  const velvet = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    emissive: '#e5c895',
    emissiveIntensity: 0.09,
  });
  group.add(body.finish('Velvet thorax, legs and feathered antennae', velvet));
  const silk = new MeshStandardMaterial({
    vertexColors: true,
    side: DoubleSide,
    roughness: 0.6,
    emissive: '#91bba8',
    emissiveIntensity: 0.13,
  });
  silk.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 vWing;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWing=vec2(abs(position.x),position.y);',
      );
    shader.fragmentShader =
      'varying vec2 vWing;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float theta=atan(vWing.y-0.036,vWing.x+0.002)+vWing.x*0.17;
      float vein=smoothstep(0.93,0.998,cos(theta*31.0))*smoothstep(0.06,0.23,vWing.x);
      diffuseColor.rgb*=1.0-0.30*vein;
      float ripple=0.5+0.5*sin(53.0*length(vWing*vec2(0.9,1.24))+2.8*sin(theta*8.0));
      diffuseColor.rgb*=1.0-0.095*smoothstep(0.20,0.45,vWing.x)*ripple;
      float eye=min(length((vWing-vec2(0.268,0.171))*vec2(1.05,0.74)),length((vWing-vec2(0.205,-0.084))*vec2(1.03,0.79)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.19,0.14,0.21),1.0-smoothstep(0.026,0.033,eye));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.68,0.27),1.0-smoothstep(0.022,0.025,eye));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.46,0.77,0.69),1.0-smoothstep(0.011,0.016,eye));
    `,
      );
  };
  const forewing = new Shape(),
    hindwing = new Shape();
  forewing.moveTo(0, 0.061);
  forewing.bezierCurveTo(0.117, 0.205, 0.439, 0.38, 0.527, 0.322);
  forewing.bezierCurveTo(0.499, 0.181, 0.366, 0.03, 0.248, -0.009);
  forewing.bezierCurveTo(0.155, -0.037, 0.041, 0.021, 0, 0.016);
  forewing.closePath();
  hindwing.moveTo(0, 0.065);
  hindwing.bezierCurveTo(0.138, 0.083, 0.365, 0.013, 0.311, -0.156);
  hindwing.bezierCurveTo(0.278, -0.255, 0.235, -0.297, 0.305, -0.469);
  hindwing.bezierCurveTo(0.176, -0.421, 0.192, -0.253, 0.134, -0.222);
  hindwing.bezierCurveTo(0.063, -0.172, 0.014, -0.073, 0, 0.015);
  hindwing.closePath();
  const wings = [-1, 1].map((side) =>
    [forewing, hindwing].map((shape, i) => {
      const geo = new ShapeGeometry(shape, 12),
        pos = geo.getAttribute('position'),
        colors: number[] = [];
      const pigment = new Color();
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j),
          y = pos.getY(j);
        pos.setXYZ(j, side * x, y, x * x * 0.63 - i * 0.01);
        pigment.set(
          y < -0.29
            ? '#c4a0b9'
            : y > 0.29
              ? '#c9a4aa'
              : y > 0.21
                ? '#f1eac0'
                : x > 0.22
                  ? '#b1e4bc'
                  : '#79b8aa',
        );
        colors.push(pigment.r, pigment.g, pigment.b);
      }
      geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const wing = new Mesh(geo, silk);
      group.add(wing);
      return wing;
    }),
  );
  return {
    group,
    update(t: number, flight: number, reducedMotion = false) {
      const amp = (0.16 + 0.26 * flight) * (reducedMotion ? 0.3 : 1);
      for (const [i, pair] of wings.entries()) {
        const side = i === 0 ? 1 : -1;
        for (const [lobe, wing] of pair.entries()) {
          const flutter = Math.sin(t * (2.7 + 3.6 * flight) - lobe * 0.46);
          wing.rotation.y = side * (0.43 + amp * flutter);
          wing.rotation.z = side * flutter * amp * (lobe ? 0.14 : 0.055);
        }
      }
    },
  };
}
