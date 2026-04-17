import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PointLight,
  Scene,
} from 'three';
import { Palette, makeColor } from './Materials';

export interface LightingRig {
  sun: DirectionalLight;
  sky: HemisphereLight;
  heartGlow: PointLight;
}

export function createLighting(scene: Scene): LightingRig {
  scene.background = new Color(Palette.skyBottom);
  scene.fog = new Fog(Palette.fog, 18, 108);

  const sky = new HemisphereLight(
    makeColor('#6d83a8'),
    makeColor('#253022'),
    0.95,
  );
  sky.position.set(0, 30, 0);

  const sun = new DirectionalLight(makeColor('#d8e0ef'), 0.95);
  sun.position.set(18, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 110;
  sun.shadow.camera.left = -52;
  sun.shadow.camera.right = 52;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.bottom = -50;
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 1.45;

  const heartGlow = new PointLight(makeColor(Palette.heartGlow), 1.25, 24, 2);
  heartGlow.position.set(0, 6, 0);

  scene.add(sky, sun, heartGlow);

  return {
    sun,
    sky,
    heartGlow,
  };
}
