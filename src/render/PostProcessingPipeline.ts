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
    brightness: -0.04,
    contrast: 0.08,
  });
  private readonly hueSaturationEffect = new HueSaturationEffect({
    saturation: -0.08,
  });
  private readonly vignetteEffect = new VignetteEffect({
    offset: 0.33,
    darkness: 0.54,
  });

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
  }

  setHealingProgress(progress: number): void {
    const clamped = Math.min(Math.max(progress, 0), 1);

    this.bloomEffect.intensity = 0.2 + clamped * 0.5;
    this.bloomEffect.luminanceMaterial.threshold = 0.8 - clamped * 0.18;
    this.bloomEffect.luminanceMaterial.smoothing = 0.22 - clamped * 0.08;

    this.brightnessContrastEffect.brightness = -0.05 + clamped * 0.08;
    this.brightnessContrastEffect.contrast = 0.06 + clamped * 0.18;
    this.hueSaturationEffect.saturation = -0.08 + clamped * 0.16;

    this.vignetteEffect.offset = 0.33 + clamped * 0.08;
    this.vignetteEffect.darkness = 0.54 - clamped * 0.18;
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
