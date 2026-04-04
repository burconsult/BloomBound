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
  scene.fog = new Fog(Palette.fog, 18, 88);

  const sky = new HemisphereLight(
    makeColor('#9dc3ff'),
    makeColor('#2e3127'),
    1.35,
  );
  sky.position.set(0, 30, 0);

  const sun = new DirectionalLight(makeColor('#fff6d9'), 1.65);
  sun.position.set(12, 20, 8);
  sun.castShadow = false;

  const heartGlow = new PointLight(makeColor(Palette.heartGlow), 1.25, 24, 2);
  heartGlow.position.set(0, 6, 0);

  scene.add(sky, sun, heartGlow);

  return {
    sun,
    sky,
    heartGlow,
  };
}
