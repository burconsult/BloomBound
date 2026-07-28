import {
  ACESFilmicToneMapping,
  Mesh,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three';
import { PostProcessingPipeline } from './PostProcessingPipeline';
import { PortalVistaRig } from './PortalVistaRig';
import type { SettingsStore } from '../core/SettingsStore';
import type { SettingsData } from '../world/types';

export class Renderer {
  readonly renderer: WebGLRenderer;
  readonly camera: PerspectiveCamera;
  readonly size = new Vector2();
  private readonly post: PostProcessingPipeline;
  private portalVista: PortalVistaRig | null = null;
  private contextLost = false;
  private contextLostOverlay: HTMLElement | null = null;
  private readonly unsubscribeSettings: () => void;

  constructor(
    private readonly root: HTMLElement,
    settingsStore: SettingsStore,
  ) {
    const canvas = document.createElement('canvas');
    const probeContext =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl');

    if (!probeContext) {
      throw new Error(
        'WebGL is unavailable in this browser or the current sandboxed environment.',
      );
    }

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    this.camera = new PerspectiveCamera(62, 1, 0.1, 160);
    this.post = new PostProcessingPipeline(
      this.renderer,
      this.camera,
      probeContext instanceof WebGL2RenderingContext ? 4 : 0,
    );
    this.unsubscribeSettings = settingsStore.subscribe((settings) => {
      this.applySettings(settings);
    });
    this.root.appendChild(this.renderer.domElement);

    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);

    this.resize();
    window.addEventListener('resize', this.resize);
  }

  get canvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  attachScene(scene: Scene): void {
    this.post.attachScene(scene);
  }

  setHealingProgress(progress: number): void {
    this.post.setHealingProgress(progress);
  }

  setPortalSurfaces(surfaces: Mesh[]): void {
    this.portalVista?.dispose();
    this.portalVista = surfaces.length > 0 ? new PortalVistaRig(this.renderer, surfaces) : null;
    if (this.portalVista) {
      this.portalVista.setSize(this.size.x || 1, this.size.y || 1);
    }
  }

  render(scene: Scene, delta: number): void {
    if (this.contextLost) return;
    this.renderer.toneMappingExposure =
      typeof scene.userData.toneMappingExposure === 'number'
        ? scene.userData.toneMappingExposure
        : 1;
    this.post.attachScene(scene);
    this.portalVista?.render(delta);
    this.post.render(delta);
  }

  dispose(): void {
    this.unsubscribeSettings();
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.portalVista?.dispose();
    this.post.dispose();
    this.renderer.dispose();
    this.contextLostOverlay?.remove();
  }

  private readonly onContextLost = (event: Event): void => {
    event.preventDefault();
    this.contextLost = true;
    const overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.85);color:#fff;font:1.1rem/1.6 sans-serif;text-align:center;padding:2rem;';
    overlay.textContent =
      'Graphics context lost — the GPU was reset. The game will resume automatically when the context is restored.';
    this.root.appendChild(overlay);
    this.contextLostOverlay = overlay;
  };

  private readonly onContextRestored = (): void => {
    this.contextLost = false;
    this.contextLostOverlay?.remove();
    this.contextLostOverlay = null;
    this.resize();
  };

  private readonly resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.size.set(width, height);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.portalVista?.setSize(width, height);
    this.post.setSize(width, height);
  };

  private applySettings(settings: SettingsData): void {
    const deviceMemory =
      'deviceMemory' in navigator
        ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 0)
        : 0;
    const autoLow =
      (deviceMemory > 0 && deviceMemory <= 4) ||
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
    const maxPixelRatio =
      settings.quality === 'low'
        ? 1
        : settings.quality === 'high'
          ? 2
          : autoLow
            ? 1
            : 1.5;
    const enableRealtimeShadows =
      settings.quality === 'high' ||
      (settings.quality === 'auto' && !autoLow);
    this.renderer.shadowMap.enabled = enableRealtimeShadows;
    this.renderer.shadowMap.autoUpdate = enableRealtimeShadows;
    this.renderer.shadowMap.needsUpdate = enableRealtimeShadows;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
    this.post.setReducedMotion(settings.reducedMotion);
    this.resize();
  }
}
