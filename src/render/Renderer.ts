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

export class Renderer {
  readonly renderer: WebGLRenderer;
  readonly camera: PerspectiveCamera;
  readonly size = new Vector2();
  private readonly post: PostProcessingPipeline;
  private portalVista: PortalVistaRig | null = null;

  constructor(private readonly root: HTMLElement) {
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    this.camera = new PerspectiveCamera(62, 1, 0.1, 160);
    this.post = new PostProcessingPipeline(
      this.renderer,
      this.camera,
      probeContext instanceof WebGL2RenderingContext ? 4 : 0,
    );
    this.root.appendChild(this.renderer.domElement);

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
    this.renderer.toneMappingExposure =
      typeof scene.userData.toneMappingExposure === 'number'
        ? scene.userData.toneMappingExposure
        : 1;
    this.post.attachScene(scene);
    this.portalVista?.render(delta);
    this.post.render(delta);
  }

  dispose(): void {
    window.removeEventListener('resize', this.resize);
    this.portalVista?.dispose();
    this.post.dispose();
    this.renderer.dispose();
  }

  private readonly resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.size.set(width, height);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.portalVista?.setSize(width, height);
    this.post.setSize(width, height);
  };
}
