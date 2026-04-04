import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { LookDelta } from '../core/Input';

const CAMERA_OFFSET = new Vector3();
const LOOK_TARGET = new Vector3();

export class CameraRig {
  yaw = Math.PI;
  pitch = -0.34;
  private readonly distance = 7.2;
  private readonly height = 2.6;

  constructor(private readonly camera: PerspectiveCamera) {}

  applyLook(delta: LookDelta, enabled: boolean): void {
    if (!enabled) {
      return;
    }

    this.yaw -= delta.x * 0.0022;
    this.pitch = MathUtils.clamp(this.pitch - delta.y * 0.0016, -1.1, -0.12);
  }

  update(targetPosition: Vector3): void {
    CAMERA_OFFSET.set(
      Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance,
      this.height + Math.sin(-this.pitch) * this.distance * 0.55,
      Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance,
    );

    this.camera.position.lerp(
      targetPosition.clone().add(CAMERA_OFFSET),
      0.14,
    );

    LOOK_TARGET.copy(targetPosition);
    LOOK_TARGET.y += 1.5;
    this.camera.lookAt(LOOK_TARGET);
  }
}
