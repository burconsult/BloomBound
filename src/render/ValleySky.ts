import {
  BackSide,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three';
import type { GameSceneId } from './regions/types';

const horizonArt: Record<GameSceneId, string> = {
  hub: 'grove', sunken_garden: 'sunken', cinder_meadow: 'cinder',
  mosslight_hollow: 'mosslight', cloudmill_ridge: 'ridge',
};

export function gardenRandom(seed: number): () => number {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** One wrapped sky painting. Every direction has land on the horizon, including behind the portals. */
export function createValleySky(id: GameSceneId, hush: { value: number }, festivalDusk?: { value: number }): Mesh<SphereGeometry, MeshBasicMaterial> {
  const painting = new TextureLoader().load('/art/' + horizonArt[id] + '-horizon.webp');
  painting.wrapS = MirroredRepeatWrapping;
  painting.repeat.set(2, id === 'hub' ? 3.1 : 3.6);
  painting.offset.set(-0.37, id === 'hub' ? -1.26 : -1.42);
  return makeSkyDome(painting, hush, festivalDusk);
}

function makeSkyDome(texture: Texture, hush: { value: number }, festivalDusk?: { value: number }): Mesh<SphereGeometry, MeshBasicMaterial> {
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  const material = new MeshBasicMaterial({
    map: texture, side: BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.valleyHush = hush;
    shader.fragmentShader = 'uniform float valleyHush;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float luminance = dot(diffuseColor.rgb, vec3(.22,.66,.12));
      vec3 twilight = mix(vec3(.028,.048,.082), vec3(.25,.32,.42), pow(luminance, .76));
      diffuseColor.rgb = mix(diffuseColor.rgb,twilight,valleyHush);
    `);
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(mat3(viewMatrix) * transformed, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_Position.z = gl_Position.w * 0.999999;
    `);
    if (festivalDusk) {
      shader.uniforms.festivalDusk = festivalDusk;
      shader.vertexShader = 'varying vec3 vDirection;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vDirection = position;');
      shader.fragmentShader = 'varying vec3 vDirection; uniform float festivalDusk;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          if (festivalDusk > 0.001) {
            vec3 dir = normalize(vDirection);
            float height = smoothstep(-.03, .55, dir.y);
            float cloud = dot(diffuseColor.rgb, vec3(.22, .66, .12));
            vec3 shade = mix(vec3(.074,.061,.135), vec3(.019,.027,.093), height);
            vec3 peach = mix(vec3(.60,.31,.30), vec3(.12,.13,.31), height);
            vec3 evening = mix(shade, peach, pow(clamp(cloud,0.,1.), .72));

            // A thin first crescent and a few fixed stars above the painted ridgeline.
            vec3 moon = normalize(vec3(-.65,.26,-.69));
            vec3 east = normalize(cross(moon, vec3(0.,1.,0.)));
            vec2 lunar = vec2(dot(dir,east),dot(dir,cross(east,moon)));
            float lunarDistance = length(lunar);
            float face = 1.-smoothstep(.031,.033,lunarDistance);
            float shadow = smoothstep(.027,.03,length(lunar - vec2(.012,.008)));
            evening += step(.97,dot(dir,moon)) * (face * shadow * vec3(1.85,1.63,1.12)
              + exp(-lunarDistance*31.) * vec3(.16,.12,.078));
            vec2 cell = vec2(atan(dir.x,-dir.z), asin(clamp(dir.y,-1.,1.))) * vec2(26.,30.);
            vec2 grid = floor(cell);
            float star = fract(sin(dot(grid,vec2(127.1,311.7)))*43758.5453);
            vec2 offset = .24 + .52 * fract(sin(vec2(dot(grid,vec2(33.7,78.2)),dot(grid,vec2(52.4,161.9))))*13879.53);
            float glint = 1. - smoothstep(.018,.085,length(fract(cell)-offset));
            evening += step(.945,star) * glint * smoothstep(.10,.45,dir.y) * vec3(.69,.67,.78);
            diffuseColor.rgb = mix(diffuseColor.rgb, evening, festivalDusk);
          }
        `);
    }
  };
  material.customProgramCacheKey = () => festivalDusk ? 'valley-festival-sky' : 'valley-pocket-sky';
  const sky = new Mesh(new SphereGeometry(1, 64, 32), material);
  sky.frustumCulled = false;
  sky.renderOrder = 3;
  sky.name = 'Painted valley horizon';
  return sky;
}
