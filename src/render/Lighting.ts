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
  scene.fog = new Fog(Palette.fog, 14, 68);

  const sky = new HemisphereLight(
    makeColor('#6d83a8'),
    makeColor('#253022'),
    0.95,
  );
  sky.position.set(0, 30, 0);

  const sun = new DirectionalLight(makeColor('#d8e0ef'), 0.95);
  sun.position.set(10, 14, 6);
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
