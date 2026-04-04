import { Group, MathUtils, Vector3 } from 'three';
import { buildPlayerAvatar } from './PlayerAvatar';
import type { Input } from '../core/Input';
import { TraversalCollisionSystem } from './TraversalCollisionSystem';
import type { ModelLibrary } from '../assets/ModelLibrary';
import type { GardenerCharacterVisual } from '../assets/CharacterFactory';

const FORWARD = new Vector3();
const RIGHT = new Vector3();
const MOVE = new Vector3();
const DESIRED_OFFSET = new Vector3();

export class PlayerController {
  readonly group: Group;
  private readonly avatarVisual: GardenerCharacterVisual;
  private verticalVelocity = 0;
  private bobPhase = 0;
  private moveSpeed = 0;
  private grounded = true;
  private sprinting = false;
  private jumpedThisFrame = false;
  private landedThisFrame = false;
  private sprintBurstThisFrame = false;
  private elapsed = 0;

  constructor(
    spawnPoint: Vector3,
    accent: string,
    private readonly collisionSystem: TraversalCollisionSystem,
    models: ModelLibrary,
    private readonly boundsHalfExtent = 52,
  ) {
    this.group = new Group();
    this.group.position.copy(spawnPoint);
    this.avatarVisual = buildPlayerAvatar(accent, models);
    this.group.add(this.avatarVisual.group);
  }

  get position(): Vector3 {
    return this.group.position;
  }

  get speed(): number {
    return this.moveSpeed;
  }

  get isGrounded(): boolean {
    return this.grounded;
  }

  get isSprinting(): boolean {
    return this.sprinting;
  }

  consumeJumpedThisFrame(): boolean {
    const value = this.jumpedThisFrame;
    this.jumpedThisFrame = false;
    return value;
  }

  consumeLandedThisFrame(): boolean {
    const value = this.landedThisFrame;
    this.landedThisFrame = false;
    return value;
  }

  consumeSprintBurstThisFrame(): boolean {
    const value = this.sprintBurstThisFrame;
    this.sprintBurstThisFrame = false;
    return value;
  }

  setAccent(accent: string): void {
    this.avatarVisual.setAccent(accent);
  }

  update(delta: number, input: Input, cameraYaw: number): void {
    this.elapsed += delta;
    this.jumpedThisFrame = false;
    this.landedThisFrame = false;
    this.sprintBurstThisFrame = false;

    FORWARD.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    RIGHT.set(FORWARD.z, 0, -FORWARD.x);
    MOVE.set(0, 0, 0);

    if (input.isDown('KeyW')) {
      MOVE.add(FORWARD);
    }
    if (input.isDown('KeyS')) {
      MOVE.sub(FORWARD);
    }
    if (input.isDown('KeyA')) {
      MOVE.sub(RIGHT);
    }
    if (input.isDown('KeyD')) {
      MOVE.add(RIGHT);
    }

    const hasMoveInput = MOVE.lengthSq() > 0;
    if (hasMoveInput) {
      MOVE.normalize();
      const walkSpeed = input.isDown('ShiftLeft') || input.isDown('ShiftRight') ? 8 : 5.2;
      const nextSprinting = walkSpeed > 6.5;
      if (nextSprinting && !this.sprinting) {
        this.sprintBurstThisFrame = true;
      }
      this.sprinting = nextSprinting;
      DESIRED_OFFSET.copy(MOVE).multiplyScalar(walkSpeed * delta);
      this.group.position.copy(
        this.collisionSystem.move(this.group.position, DESIRED_OFFSET),
      );
      this.moveSpeed = walkSpeed;
      const facing = Math.atan2(MOVE.x, MOVE.z);
      this.group.rotation.y = MathUtils.lerp(this.group.rotation.y, facing, 0.2);
      this.bobPhase += delta * 8;
    } else {
      this.moveSpeed = 0;
      this.sprinting = false;
    }

    const wasGrounded = this.grounded;
    this.grounded = this.group.position.y <= 1.1;
    if (this.grounded) {
      this.group.position.y = 1.1;
      this.verticalVelocity = Math.max(this.verticalVelocity, 0);
      if (input.isDown('Space')) {
        this.verticalVelocity = 4.8;
        this.grounded = false;
        this.jumpedThisFrame = true;
      }
    } else {
      this.verticalVelocity -= 12 * delta;
    }

    this.group.position.y += this.verticalVelocity * delta;
    if (!wasGrounded && this.group.position.y <= 1.1) {
      this.landedThisFrame = true;
      this.grounded = true;
    }
    this.group.position.x = MathUtils.clamp(
      this.group.position.x,
      -this.boundsHalfExtent,
      this.boundsHalfExtent,
    );
    this.group.position.z = MathUtils.clamp(
      this.group.position.z,
      -this.boundsHalfExtent,
      this.boundsHalfExtent,
    );

    const bodyBob = hasMoveInput ? Math.sin(this.bobPhase) * 0.04 : 0;
    this.avatarVisual.updateMotion(
      this.elapsed,
      hasMoveInput ? (this.sprinting ? 1 : 0.68) : 0,
      this.grounded,
      this.sprinting,
    );
    this.avatarVisual.group.position.y += bodyBob * 0.18;
  }
}
