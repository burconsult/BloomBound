import { MeshPortalMaterial } from '@pmndrs/vanilla/core/MeshPortalMaterial.js';
import { Sparkles } from '@pmndrs/vanilla/core/Sparkles.js';
import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  HalfFloatType,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';

type PortalVistaMaterial = InstanceType<typeof MeshPortalMaterial>;

export class PortalVistaRig {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(42, 1, 0.1, 32);
  private readonly target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
  });
  private readonly materials: PortalVistaMaterial[] = [];
  private readonly originalSurfaceMaterials: Array<Material | Material[]> = [];
  private readonly surfaces: Mesh[] = [];
  private readonly orbitGroup = new Group();
  private readonly petals: Mesh[] = [];
  private readonly sparkles = new Sparkles({
    count: 28,
    scale: [7.5, 5.5, 7.5],
    size: 5.5,
    speed: 0.55,
    opacity: 0.9,
    color: '#ffe8ad',
    noise: [1.5, 1.8, 1.5],
  });
  private readonly bloomCore = new Mesh(
    new SphereGeometry(0.68, 28, 28),
    new MeshStandardMaterial({
      color: '#fff7da',
      emissive: new Color('#ffd49a'),
      emissiveIntensity: 1.3,
      roughness: 0.12,
    }),
  );
  private elapsed = 0;

  constructor(
    private readonly renderer: WebGLRenderer,
    surfaces: Mesh[],
  ) {
    this.scene.background = new Color('#0d1730');
    this.camera.position.set(0, 0.45, 6.2);
    this.camera.lookAt(0, 0.4, 0);
    const sun = new DirectionalLight('#fff3c1', 1.8);
    sun.position.set(2.5, 4.2, 5.6);

    this.scene.add(
      new AmbientLight('#7fa2d8', 1.2),
      sun,
    );

    this.bloomCore.scale.set(1, 1.1, 1);
    this.scene.add(this.bloomCore);

    for (let index = 0; index < 10; index += 1) {
      const ring = new Mesh(
        new TorusGeometry(0.95 + index * 0.12, 0.018 + (index % 3) * 0.005, 10, 48),
        new MeshStandardMaterial({
          color: index % 2 === 0 ? '#9fe2ff' : '#ffd796',
          emissive: new Color(index % 2 === 0 ? '#74cfff' : '#ffc872'),
          emissiveIntensity: 0.7,
          roughness: 0.18,
        }),
      );
      ring.rotation.set(Math.PI / 2, 0, (index / 10) * Math.PI);
      this.orbitGroup.add(ring);
    }

    for (let index = 0; index < 12; index += 1) {
      const petal = new Mesh(
        new IcosahedronGeometry(0.12 + (index % 3) * 0.03, 0),
        new MeshStandardMaterial({
          color: ['#ffe18c', '#ffb8c4', '#9fe6d0'][index % 3],
          emissive: new Color(['#ffc861', '#ff88ab', '#77e0bc'][index % 3]),
          emissiveIntensity: 0.8,
          roughness: 0.22,
        }),
      );
      this.petals.push(petal);
      this.scene.add(petal);
    }

    this.sparkles.position.set(0, 0.4, 0);
    this.scene.add(this.orbitGroup, this.sparkles);

    surfaces.forEach((surface) => {
      this.originalSurfaceMaterials.push(surface.material);
      this.surfaces.push(surface);
      const material = new MeshPortalMaterial({
        transparent: true,
        blur: 0,
      });
      material.map = this.target.texture;
      surface.material = material;
      this.materials.push(material);
    });

    this.setSize(
      this.renderer.domElement.width || 1,
      this.renderer.domElement.height || 1,
    );
  }

  setSize(width: number, height: number): void {
    this.target.setSize(width, height);
    this.materials.forEach((material) => {
      material.resolution = material.resolution ?? new Vector2();
      material.resolution.set(width, height);
    });
  }

  render(delta: number): void {
    this.elapsed += delta;

    this.orbitGroup.rotation.z += delta * 0.28;
    this.orbitGroup.rotation.x = Math.sin(this.elapsed * 0.35) * 0.16;
    this.bloomCore.scale.setScalar(1 + Math.sin(this.elapsed * 1.4) * 0.04);
    this.sparkles.update(this.elapsed);

    this.petals.forEach((petal, index) => {
      const angle = this.elapsed * 0.8 + index * 0.52;
      const radius = 1.4 + (index % 3) * 0.22;
      petal.position.set(
        Math.cos(angle) * radius,
        Math.sin(this.elapsed * 1.8 + index) * 0.35,
        Math.sin(angle) * radius,
      );
      petal.rotation.x += delta * 0.5;
      petal.rotation.y += delta * 0.9;
    });

    const previousTarget = this.renderer.getRenderTarget();
    const previousAutoClear = this.renderer.autoClear;
    this.renderer.autoClear = true;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(previousTarget);
    this.renderer.autoClear = previousAutoClear;
  }

  dispose(): void {
    this.target.dispose();
    this.materials.forEach((material) => {
      material.dispose();
    });
    this.sparkles.geometry.dispose();
    const sparklesMaterial = this.sparkles.material;
    const materialBucket = Array.isArray(sparklesMaterial)
      ? sparklesMaterial
      : [sparklesMaterial];
    materialBucket.forEach((material: Material) => {
      material.dispose();
    });

    const disposeMesh = (mesh: Mesh): void => {
      mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m.dispose());
    };

    disposeMesh(this.bloomCore);
    this.orbitGroup.children.forEach((child) => {
      if (child instanceof Mesh) disposeMesh(child);
    });
    this.petals.forEach(disposeMesh);

    this.surfaces.forEach((surface, i) => {
      surface.material = this.originalSurfaceMaterials[i];
    });
  }
}
