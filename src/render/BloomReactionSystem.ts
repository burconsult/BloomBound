import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  Vector3,
} from 'three';
import type { ColorRepresentation } from 'three';

interface BloomBurst {
  group: Group;
  ring: Mesh;
  ringMaterial: MeshBasicMaterial;
  points: Points;
  pointsMaterial: PointsMaterial;
  directions: Float32Array;
  duration: number;
  age: number;
  spread: number;
}

export class BloomReactionSystem {
  private readonly bursts: BloomBurst[] = [];
  private reducedMotion = false;

  constructor(private scene: Scene) {}

  attachScene(scene: Scene): void {
    this.clear();
    this.scene = scene;
  }

  clear(): void {
    for (const burst of this.bursts) {
      burst.group.removeFromParent();
      burst.points.geometry.dispose();
      burst.pointsMaterial.dispose();
      burst.ring.geometry.dispose();
      burst.ringMaterial.dispose();
    }
    this.bursts.length = 0;
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    if (reducedMotion) {
      this.clear();
    }
  }

  spawnBurst(position: Vector3, color: ColorRepresentation, spread = 1, kind: 'bloom' | 'pulse' = 'bloom'): void {
    const group = new Group();
    group.position.copy(position);
    group.position.y += 0.05;

    const ringMaterial = new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const pulse = kind === 'pulse';
    const ring = new Mesh(new RingGeometry(pulse ? 0.78 : 0.77, 0.82, 48), ringMaterial);
    ring.rotation.x = -Math.PI / 2;

    const pointCount = this.reducedMotion ? 8 : 28;
    const positions = new Float32Array(pointCount * 3);
    const directions = new Float32Array(pointCount * 3);

    for (let index = 0; index < pointCount; index += 1) {
      const stride = index * 3;
      const angle = Math.random() * Math.PI * 2;
      const lift = Math.random() * 0.7 + 0.25;
      const radius = Math.random() * 0.8 + 0.35;
      directions[stride] = Math.cos(angle) * radius;
      directions[stride + 1] = lift;
      directions[stride + 2] = Math.sin(angle) * radius;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));

    const pointsMaterial = new PointsMaterial({
      color,
      size: pulse ? 0.09 : 0.22,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    pointsMaterial.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', `
          #include <alphamap_fragment>
          vec2 p = (gl_PointCoord - 0.5) * vec2(2.7, 2.0);
          diffuseColor.a *= 1.0 - smoothstep(0.3, 1.0, dot(p, p));
        `);
    };
    const points = new Points(geometry, pointsMaterial);

    group.add(ring, points);
    this.scene.add(group);

    this.bursts.push({
      group,
      ring,
      ringMaterial,
      points,
      pointsMaterial,
      directions,
      duration: this.reducedMotion ? 0.35 : 1.15,
      age: 0,
      spread: this.reducedMotion ? Math.min(spread, 0.45) : spread,
    });
  }

  update(delta: number): void {
    for (let index = this.bursts.length - 1; index >= 0; index -= 1) {
      const burst = this.bursts[index];
      burst.age += delta;

      const progress = burst.age / burst.duration;
      if (progress >= 1) {
        burst.group.removeFromParent();
        burst.points.geometry.dispose();
        burst.pointsMaterial.dispose();
        burst.ring.geometry.dispose();
        burst.ringMaterial.dispose();
        this.bursts.splice(index, 1);
        continue;
      }

      burst.ring.scale.setScalar(1 + progress * 3.2 * burst.spread);
      burst.ringMaterial.opacity = 0.95 - progress * 0.95;

      const positions = burst.points.geometry.getAttribute(
        'position',
      ) as Float32BufferAttribute;

      for (let pointIndex = 0; pointIndex < positions.count; pointIndex += 1) {
        const stride = pointIndex * 3;
        const drift = 0.28 + progress * burst.spread * 1.9;
        positions.array[stride] = burst.directions[stride] * drift;
        positions.array[stride + 1] =
          burst.directions[stride + 1] * drift + progress * 0.22;
        positions.array[stride + 2] = burst.directions[stride + 2] * drift;
      }

      positions.needsUpdate = true;
      burst.pointsMaterial.opacity = 1 - progress;
    }
  }
}
