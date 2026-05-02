import { Group, MathUtils, Vector2, Vector3 } from 'three';
import { buildPlayerAvatar } from './PlayerAvatar';
import type { Input } from '../core/Input';
import type { ElevationSurface } from './ElevationSurface';
import { TraversalCollisionSystem } from './TraversalCollisionSystem';
import type { GardenerCharacterVisual } from '../assets/CharacterVisual';

const FORWARD = new Vector3();
const RIGHT = new Vector3();
const MOVE = new Vector3();
const DESIRED_OFFSET = new Vector3();
const ELEVATION_LOCAL = new Vector2();
const ELEVATION_ORIGIN = new Vector2(0, 0);
const BASE_GROUND_Y = 1.1;
const GROUND_SNAP_THRESHOLD = 0.42;

export class PlayerController {
  readonly group: Group;
  private readonly avatarVisual: GardenerCharacterVisual;
  private verticalVelocity = 0;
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
    private elevationSurfaces: ElevationSurface[] = [],
    private boundsHalfExtent = 52,
    spawnYaw = 0,
  ) {
    this.group = new Group();
    this.group.position.copy(spawnPoint);
    this.group.rotation.y = spawnYaw;
    this.avatarVisual = buildPlayerAvatar(accent);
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

  setElevationSurfaces(elevationSurfaces: ElevationSurface[]): void {
    this.elevationSurfaces = elevationSurfaces;
  }

  setBoundsHalfExtent(boundsHalfExtent: number): void {
    this.boundsHalfExtent = boundsHalfExtent;
  }

  teleport(position: Vector3, yaw = this.group.rotation.y): void {
    this.group.position.copy(position);
    this.group.rotation.y = yaw;
    this.verticalVelocity = 0;
    this.grounded = true;
    this.moveSpeed = 0;
    this.sprinting = false;
  }

  update(delta: number, input: Input, cameraYaw: number): void {
    this.elapsed += delta;
    this.jumpedThisFrame = false;
    this.landedThisFrame = false;
    this.sprintBurstThisFrame = false;

    FORWARD.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    RIGHT.set(-FORWARD.z, 0, FORWARD.x);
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

    const virtualMove = input.getVirtualMove();
    if (virtualMove.y !== 0) {
      MOVE.addScaledVector(FORWARD, virtualMove.y);
    }
    if (virtualMove.x !== 0) {
      MOVE.addScaledVector(RIGHT, virtualMove.x);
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
    } else {
      this.moveSpeed = 0;
      this.sprinting = false;
    }

    const wasGrounded = this.grounded;
    const groundY = this.resolveGroundHeight(
      this.group.position.x,
      this.group.position.z,
    );
    this.grounded =
      this.group.position.y <= groundY + GROUND_SNAP_THRESHOLD &&
      this.verticalVelocity <= 1.6;
    if (this.grounded) {
      this.group.position.y = groundY;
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
    const resolvedGroundY = this.resolveGroundHeight(
      this.group.position.x,
      this.group.position.z,
    );
    if (this.group.position.y <= resolvedGroundY) {
      this.group.position.y = resolvedGroundY;
      this.verticalVelocity = Math.max(this.verticalVelocity, 0);
    }
    if (!wasGrounded && this.group.position.y <= resolvedGroundY + 0.01) {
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

    this.avatarVisual.updateMotion(
      this.elapsed,
      hasMoveInput ? (this.sprinting ? 1 : 0.68) : 0,
      this.grounded,
      this.sprinting,
    );
  }

  private resolveGroundHeight(x: number, z: number): number {
    let groundY = BASE_GROUND_Y;

    for (const surface of this.elevationSurfaces) {
      ELEVATION_LOCAL.set(x - surface.x, z - surface.z);
      if (surface.rotation) {
        ELEVATION_LOCAL.rotateAround(ELEVATION_ORIGIN, -surface.rotation);
      }

      if (
        Math.abs(ELEVATION_LOCAL.x) <= surface.halfX &&
        Math.abs(ELEVATION_LOCAL.y) <= surface.halfZ
      ) {
        groundY = Math.max(groundY, surface.topY);
      }
    }

    return groundY;
  }
}
