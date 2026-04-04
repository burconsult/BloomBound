import { Color, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { buildPlayerAvatar } from './PlayerAvatar';
import type { Input } from '../core/Input';
import { TraversalCollisionSystem } from './TraversalCollisionSystem';

const FORWARD = new Vector3();
const RIGHT = new Vector3();
const MOVE = new Vector3();
const DESIRED_OFFSET = new Vector3();

export class PlayerController {
  readonly group: Group;
  private readonly avatar: Group;
  private verticalVelocity = 0;
  private bobPhase = 0;
  private moveSpeed = 0;

  constructor(
    spawnPoint: Vector3,
    accent: string,
    private readonly collisionSystem: TraversalCollisionSystem,
  ) {
    this.group = new Group();
    this.group.position.copy(spawnPoint);
    this.avatar = buildPlayerAvatar(accent);
    this.group.add(this.avatar);
  }

  get position(): Vector3 {
    return this.group.position;
  }

  get speed(): number {
    return this.moveSpeed;
  }

  setAccent(accent: string): void {
    this.avatar.traverse((child) => {
      if (child.name !== 'player-accent' || !(child instanceof Mesh)) {
        return;
      }

      const material = child.material as MeshStandardMaterial;
      material.color.set(accent);
      material.emissive = new Color(accent);
    });
  }

  update(delta: number, input: Input, cameraYaw: number): void {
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
    }

    const grounded = this.group.position.y <= 1.1;
    if (grounded) {
      this.group.position.y = 1.1;
      this.verticalVelocity = Math.max(this.verticalVelocity, 0);
      if (input.isDown('Space')) {
        this.verticalVelocity = 4.8;
      }
    } else {
      this.verticalVelocity -= 12 * delta;
    }

    this.group.position.y += this.verticalVelocity * delta;
    this.group.position.x = MathUtils.clamp(this.group.position.x, -31, 31);
    this.group.position.z = MathUtils.clamp(this.group.position.z, -31, 31);

    const bodyBob = hasMoveInput ? Math.sin(this.bobPhase) * 0.04 : 0;
    this.avatar.position.y = bodyBob;
  }
}
