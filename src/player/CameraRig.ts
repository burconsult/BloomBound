import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Scene } from 'three';
import { CameraObstacles } from './CameraObstacles';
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
  pitch = -0.22;
  private readonly distance = 5.9;
  private readonly height = 1.95;
  private focusTarget: Vector3 | null = null;
  private smoothedFocusTarget = new Vector3();
  private hasSmoothedFocusTarget = false;
  private desiredFocusStrength = 0;
  private focusStrength = 0;
  private obstacles: CameraObstacles | null = null;
  private readonly orbitPosition = new Vector3();
  private boomLength = 0;

  constructor(private readonly camera: PerspectiveCamera) {}

  setScene(scene: Scene): void {
    this.obstacles = new CameraObstacles(scene);
  }

  applyLook(delta: LookDelta): void {
    this.yaw -= delta.x * 0.0022;
    this.pitch = MathUtils.clamp(this.pitch - delta.y * 0.0016, -1.1, 0.26);
  }

  setFocus(target: Vector3 | null, strength = 0): void {
    this.focusTarget = target;
    this.desiredFocusStrength = target ? strength : 0;
  }

  arrive(targetPosition: Vector3, facingYaw: number): void {
    this.yaw = facingYaw + Math.PI;
    this.pitch = -0.22;
    this.setFocus(null);
    this.focusStrength = 0;
    this.hasSmoothedFocusTarget = false;
    this.update(targetPosition, 0, true);
  }

  /** Look over the visitor's shoulder so the speaker's face stays above the dialogue card. */
  frameConversation(visitor: Vector3, speaker: Vector3, delta: number, reducedMotion: boolean): void {
    const bearing = Math.atan2(visitor.x - speaker.x, visitor.z - speaker.z) + 0.48;
    const distance = this.camera.aspect < 0.8 ? 3.15 : 2.8;
    LERP_TARGET.set(speaker.x + Math.sin(bearing) * distance, speaker.y + 1.85,
      speaker.z + Math.cos(bearing) * distance);
    LOOK_TARGET.copy(speaker).y += 1.15;
    this.orbitPosition.lerp(LERP_TARGET, reducedMotion ? 1 : 1 - Math.exp(-5 * delta));
    this.camera.position.copy(this.orbitPosition);
    this.obstacles?.constrain(LOOK_TARGET, this.camera.position);
    this.camera.lookAt(LOOK_TARGET);
    this.boomLength = this.camera.position.distanceTo(visitor) + 1;
  }

  frameFirstDance(visitor: Vector3, partner: Vector3, delta: number): void {
    LOOK_TARGET.copy(partner).lerp(visitor, 0.5);
    LOOK_TARGET.y = partner.y + 1.02;
    const bearing = Math.atan2(visitor.x - partner.x, visitor.z - partner.z);
    const tangentX = Math.cos(bearing), tangentZ = -Math.sin(bearing);
    const side = (this.camera.position.x - LOOK_TARGET.x) * tangentX +
      (this.camera.position.z - LOOK_TARGET.z) * tangentZ >= 0 ? 1 : -1;
    const halfWidth = Math.hypot(visitor.x - partner.x, visitor.z - partner.z) * 0.5 + 0.8;
    const horizontalFov = Math.tan(MathUtils.degToRad(this.camera.fov * 0.5)) * this.camera.aspect;
    const distance = MathUtils.clamp(halfWidth / horizontalFov, 3.5, 8.5);
    const angle = bearing + side * 1.27;
    LERP_TARGET.set(LOOK_TARGET.x + Math.sin(angle) * distance, partner.y + 2.0,
      LOOK_TARGET.z + Math.cos(angle) * distance);
    this.orbitPosition.lerp(LERP_TARGET, 1 - Math.exp(-3.5 * delta));
    this.camera.position.copy(this.orbitPosition);
    this.obstacles?.constrain(LOOK_TARGET, this.camera.position);
    this.camera.lookAt(LOOK_TARGET);
    this.yaw = Math.atan2(this.camera.position.x - visitor.x, this.camera.position.z - visitor.z);
    this.boomLength = this.camera.position.distanceTo(visitor);
  }

  update(targetPosition: Vector3, delta: number, snap = false): void {
    this.focusStrength = MathUtils.lerp(
      this.focusStrength,
      this.desiredFocusStrength,
      1 - Math.exp(-5 * delta),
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
    // Keep the orbit independent of collision. Lean in immediately, then ease back
    // out once the branch or wall clears so a stationary camera never jitters.
    this.orbitPosition.lerp(LERP_TARGET, snap ? 1 : 1 - Math.exp(-10 * delta));
    this.camera.position.copy(this.orbitPosition);
    this.obstacles?.constrain(targetPosition, this.camera.position);
    LOOK_TARGET.copy(targetPosition).y += 0.52;
    const clearLength = this.camera.position.distanceTo(LOOK_TARGET);
    this.boomLength = snap || clearLength <= this.boomLength
      ? clearLength : MathUtils.lerp(this.boomLength, clearLength, 1 - Math.exp(-8 * delta));
    if (clearLength > 0.001) this.camera.position.lerp(LOOK_TARGET, 1 - this.boomLength / clearLength);
    LOOK_TARGET.y = targetPosition.y + 1.03;
    if ((this.focusTarget || this.hasSmoothedFocusTarget) && this.focusStrength > 0.02) {
      if (this.focusTarget) {
        if (!this.hasSmoothedFocusTarget) {
          this.smoothedFocusTarget.copy(this.focusTarget);
          this.hasSmoothedFocusTarget = true;
        } else {
          this.smoothedFocusTarget.lerp(this.focusTarget, 1 - Math.pow(1 - FOCUS_TARGET_LERP, delta * 60));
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
