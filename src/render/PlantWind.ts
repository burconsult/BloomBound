import type { GardenRestoration } from './GardenRestoration';
import { DoubleSide, MeshLambertMaterial } from 'three';

export function windMaterial(clock: { value: number }, restoration?: GardenRestoration) {
  const material = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGardenTime = clock;
    shader.vertexShader = 'uniform float uGardenTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec2 bed = instanceMatrix[3].xz;
      float wind = sin(uGardenTime * 1.3 + dot(bed, vec2(0.57, 0.38))) + 0.32 * sin(uGardenTime * 2.3 - bed.y);
      transformed.xz += vec2(0.28, 0.09) * wind * position.y * position.y;
    `,
    );
    if (restoration) {
      shader.uniforms.uRootSites = {value: restoration.centers};
      shader.uniforms.uBloomFront = {value: restoration.fronts};
      shader.vertexShader = `
        attribute vec3 budPosition;
        uniform vec2 uRootSites[3];
        uniform vec3 uBloomFront[3];
        varying float vOpened;
      ` + shader.vertexShader.replace('vec2 bed = instanceMatrix[3].xz;', `
        vec2 bed = instanceMatrix[3].xz;
        float seed = fract(sin(dot(bed, vec2(13.81, 59.24))) * 3741.26);
        int owner = 0;
        float nearest = distance(bed, uRootSites[0]);
        for (int i = 1; i < 3; i++) {
          float d = distance(bed, uRootSites[i]);
          if (d < nearest) { nearest = d; owner = i; }
        }
        vec3 front = uBloomFront[owner];
        float arrival = min(21.0, distance(bed, front.xy) / 1.95) + seed * 0.65;
        float open = smoothstep(0.0, 1.85, front.z - arrival);
        // A few early flowers guide the visitor even in an unrestored bed.
        float early = smoothstep(0.62, 0.96, seed);
        vOpened = mix(early, 1.0, open);
        transformed = mix(budPosition, position, vOpened);
        transformed.y *= mix(0.51 + seed*0.12, 1.0, vOpened);
        transformed.xz *= mix(0.76, 1.0, vOpened);
      `);
      shader.fragmentShader = 'varying float vOpened;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>', `
          #include <color_fragment>
          float luma = dot(diffuseColor.rgb, vec3(0.25, 0.60, 0.15));
          vec3 dormant = mix(vec3(luma) * vec3(0.62, 0.82, 0.58), diffuseColor.rgb, 0.38);
          diffuseColor.rgb = mix(dormant, diffuseColor.rgb, vOpened);
        `);
    }
    // Thin pale and red-violet petals transmit light through their folded edges.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
        float petal = smoothstep(0.04, 0.18, max(vColor.r, vColor.b) - vColor.g);
        outgoingLight += diffuseColor.rgb * vec3(0.23, 0.24, 0.37) * petal;
        #include <opaque_fragment>
      `,
    );
  };
  material.customProgramCacheKey = () => restoration ? 'unfolding-garden-petals' : 'garden-petals';
  return material;
}
