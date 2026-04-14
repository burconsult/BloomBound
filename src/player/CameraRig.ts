import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { LookDelta } from '../core/Input';

const CAMERA_OFFSET = new Vector3();
const LOOK_TARGET = new Vector3();
const FOCUS_POINT = new Vector3();
const BLENDED_TARGET = new Vector3();
const LERP_TARGET = new Vector3();

const FOCUS_TARGET_LERP = 0.11;
const FOCUS_DISTANCE_PULL = 1.18;
const FOCUS_HEIGHT_LIFT = 0.32;

export class CameraRig {
  yaw = Math.PI;
  pitch = -0.34;
  private readonly distance = 7.2;
  private readonly height = 2.6;
  private focusTarget: Vector3 | null = null;
  private smoothedFocusTarget = new Vector3();
  private hasSmoothedFocusTarget = false;
  private desiredFocusStrength = 0;
  private focusStrength = 0;

  constructor(private readonly camera: PerspectiveCamera) {}

  applyLook(delta: LookDelta, enabled: boolean): void {
    if (!enabled) {
      return;
    }

    this.yaw -= delta.x * 0.0022;
    this.pitch = MathUtils.clamp(this.pitch - delta.y * 0.0016, -1.1, -0.12);
  }

  setFocus(target: Vector3 | null, strength = 0): void {
    this.focusTarget = target ? target.clone() : null;
    this.desiredFocusStrength = target ? strength : 0;
  }

  update(targetPosition: Vector3): void {
    this.focusStrength = MathUtils.lerp(
      this.focusStrength,
      this.desiredFocusStrength,
      0.08,
    );
    const activeDistance = MathUtils.lerp(
      this.distance,
      this.distance - FOCUS_DISTANCE_PULL,
      this.focusStrength,
    );
    const activeHeight = MathUtils.lerp(
      this.height,
      this.height + FOCUS_HEIGHT_LIFT,
      this.focusStrength,
    );

    CAMERA_OFFSET.set(
      Math.sin(this.yaw) * Math.cos(this.pitch) * activeDistance,
      activeHeight + Math.sin(-this.pitch) * activeDistance * 0.55,
      Math.cos(this.yaw) * Math.cos(this.pitch) * activeDistance,
    );

    LERP_TARGET.copy(targetPosition).add(CAMERA_OFFSET);
    this.camera.position.lerp(LERP_TARGET, 0.14);

    LOOK_TARGET.copy(targetPosition);
    LOOK_TARGET.y += 1.5;
    if ((this.focusTarget || this.hasSmoothedFocusTarget) && this.focusStrength > 0.02) {
      if (this.focusTarget) {
        if (!this.hasSmoothedFocusTarget) {
          this.smoothedFocusTarget.copy(this.focusTarget);
          this.hasSmoothedFocusTarget = true;
        } else {
          this.smoothedFocusTarget.lerp(this.focusTarget, FOCUS_TARGET_LERP);
        }
      }

      FOCUS_POINT.copy(this.smoothedFocusTarget);
      FOCUS_POINT.y += 1.28 + this.focusStrength * 0.56;
      BLENDED_TARGET.copy(LOOK_TARGET).lerp(
        FOCUS_POINT,
        0.14 + 0.34 * this.focusStrength,
      );
      this.camera.lookAt(BLENDED_TARGET);
      return;
    }

    if (this.focusStrength <= 0.02) {
      this.hasSmoothedFocusTarget = false;
    }

    this.camera.lookAt(LOOK_TARGET);
  }
}
