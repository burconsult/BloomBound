import {
  BloomEffect,
  BrightnessContrastEffect,
  EffectComposer,
  EffectPass,
  HueSaturationEffect,
  RenderPass,
  VignetteEffect,
} from 'postprocessing';
import type { Camera, Scene, WebGLRenderer } from 'three';

export class PostProcessingPipeline {
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloomEffect = new BloomEffect({
    intensity: 0.2,
    luminanceThreshold: 0.78,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    radius: 0.78,
  });
  private readonly brightnessContrastEffect = new BrightnessContrastEffect({
    brightness: -0.01,
    contrast: 0.08,
  });
  private readonly hueSaturationEffect = new HueSaturationEffect({
    saturation: -0.03,
  });
  private readonly vignetteEffect = new VignetteEffect({
    offset: 0.36,
    darkness: 0.34,
  });
  private healingProgress = 0;
  private bloomIntensityScale = 1;
  private bloomThresholdLift = 0;
  private reducedMotion = false;

  constructor(
    renderer: WebGLRenderer,
    camera: Camera,
    multisampling: number,
  ) {
    this.composer = new EffectComposer(renderer, {
      multisampling,
    });
    this.renderPass = new RenderPass(undefined, camera);

    this.composer.addPass(this.renderPass);
    this.composer.addPass(
      new EffectPass(
        camera,
        this.bloomEffect,
        this.brightnessContrastEffect,
        this.hueSaturationEffect,
        this.vignetteEffect,
      ),
    );
  }

  attachScene(scene: Scene): void {
    this.renderPass.mainScene = scene;
    this.composer.setMainScene(scene);
    const nextBloomIntensityScale =
      typeof scene.userData.bloomIntensityScale === 'number'
        ? scene.userData.bloomIntensityScale
        : 1;
    const nextBloomThresholdLift =
      typeof scene.userData.bloomThresholdLift === 'number'
        ? scene.userData.bloomThresholdLift
        : 0;
    if (
      nextBloomIntensityScale !== this.bloomIntensityScale ||
      nextBloomThresholdLift !== this.bloomThresholdLift
    ) {
      this.bloomIntensityScale = nextBloomIntensityScale;
      this.bloomThresholdLift = nextBloomThresholdLift;
      this.updateEffects();
    }
  }

  setSamples(count: number): void {
    if (this.composer.multisampling !== count) this.composer.multisampling = count;
  }

  setHealingProgress(progress: number): void {
    this.healingProgress = Math.min(Math.max(progress, 0), 1);
    this.updateEffects();
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    this.updateEffects();
  }

  private updateEffects(): void {
    const clamped = this.healingProgress;

    const motionScale = this.reducedMotion ? 0.42 : 1;
    this.bloomEffect.intensity =
      (0.2 + clamped * 0.5) * this.bloomIntensityScale * motionScale;
    this.bloomEffect.luminanceMaterial.threshold = Math.min(
      0.96,
      0.8 - clamped * 0.18 + this.bloomThresholdLift,
    );
    this.bloomEffect.luminanceMaterial.smoothing = 0.22 - clamped * 0.08;

    this.brightnessContrastEffect.brightness = -0.015 + clamped * 0.06;
    this.brightnessContrastEffect.contrast = 0.08 + clamped * 0.14;
    this.hueSaturationEffect.saturation = -0.03 + clamped * 0.13;

    this.vignetteEffect.offset = 0.36 + clamped * 0.05;
    this.vignetteEffect.darkness =
      (0.34 - clamped * 0.12) * (this.reducedMotion ? 0.7 : 1);
  }

  render(delta: number): void {
    this.composer.render(delta);
  }

  setSize(width: number, height: number): void {
    this.composer.setSize(width, height);
  }

  dispose(): void {
    this.composer.dispose();
  }
}
