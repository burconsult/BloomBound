import { Color, DoubleSide, Mesh, ShaderMaterial, SRGBColorSpace, TextureLoader, UniformsLib, UniformsUtils, Vector4 } from 'three';
import type { Material, Texture } from 'three';
import type { GameSceneId } from './regions/types';

// UV origin is bottom-left. Crop each painting to the doorway's tall aspect ratio.
const frames: Record<GameSceneId, [number, number, number, number]> = {
  sunken_garden: [0.085, 0.515, 0.33, 0.47],
  cinder_meadow: [0.585, 0.515, 0.33, 0.47],
  mosslight_hollow: [0.085, 0.015, 0.33, 0.47],
  cloudmill_ridge: [0.585, 0.015, 0.33, 0.47],
  hub: [0.375, 0.05, 0.38, 0.90],
};

/** Each arch holds a destination-local view. UVs follow the door as the player orbits it. */
export class PortalVistaRig {
  private readonly entries: { mesh: Mesh; previous: Material | Material[]; material: ShaderMaterial }[] = [];
  private readonly textures = new Map<string, Texture>();

  constructor(surfaces: Mesh[]) {
    const loader = new TextureLoader();
    for (const mesh of surfaces) {
      const id = (mesh.userData.destination ?? 'hub') as GameSceneId;
      const url = id === 'hub' ? '/ui/heart-grove.webp' : '/art/pocket-gardens.webp';
      let texture = this.textures.get(url);
      if (!texture) {
        texture = loader.load(url);
        texture.colorSpace = SRGBColorSpace;
        this.textures.set(url, texture);
      }
      const material = new ShaderMaterial({
        fog: true,
        uniforms: {
          ...UniformsUtils.clone(UniformsLib.fog),
          paintingFrame: {value: new Vector4(...frames[id])}, ready: {value: 0},
          vista: {value: texture}, tint: {value: new Color(mesh.userData.portalAccent ?? '#ffc8ab')}, time: {value: 0},
        },
        side: DoubleSide,
        vertexShader: `#include <fog_pars_vertex>
          varying vec2 vDoor;
          void main() {
            vDoor = uv;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `#include <fog_pars_fragment>
          uniform sampler2D vista; uniform vec4 paintingFrame; uniform vec3 tint; uniform float time, ready;
          varying vec2 vDoor;
          void main() {
            vec2 uv = vDoor;
            uv.x += 0.0015 * sin(uv.y * 22.0 + time * 1.4);
            vec3 scene = mix(tint * (0.35 + uv.y * 0.25), texture2D(vista, paintingFrame.xy + uv * paintingFrame.zw).rgb, ready);
            float side = min(vDoor.x, 1.0 - vDoor.x);
            float curve = length(vec2((vDoor.x - 0.5) * 2.0, max(0.0, (vDoor.y - 0.65) / 0.35)));
            float rim = 1.0 - smoothstep(0.0, 0.055, min(min(side, vDoor.y), 1.0 - curve));
            vec2 p = vec2(vDoor.x * 12.0, vDoor.y * 16.0 - time * 0.28);
            vec2 cell = floor(p);
            float scatter = fract(sin(dot(cell, vec2(13.7, 71.2))) * 4312.589);
            float mote = step(0.87, scatter) * (1.0 - smoothstep(0.015, 0.095, length(fract(p) - vec2(scatter, 0.5))));
            gl_FragColor = vec4(mix(scene * 0.9, mix(tint, vec3(1.0), 0.33), rim * 0.33) + mote * 0.11, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
      });
      this.entries.push({ mesh, previous: mesh.material, material });
      mesh.material = material;
    }
  }

  render(delta: number): void {
    for (const {material} of this.entries) {
      material.uniforms.time.value += delta;
      material.uniforms.ready.value = material.uniforms.vista.value.image ? 1 : 0;
    }
  }

  dispose(): void {
    for (const { mesh, previous, material } of this.entries) {
      mesh.material = previous;
      material.dispose();
    }
    for (const texture of this.textures.values()) texture.dispose();
  }
}
