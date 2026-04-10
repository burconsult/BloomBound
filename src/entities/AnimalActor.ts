import { Group, MathUtils, Vector3 } from 'three';

const TARGET = new Vector3();
const DIRECTION = new Vector3();

interface AnimalVisualHandle {
  object: Group;
  update?(elapsed: number): void;
  setMoving?(moving: boolean, sprinting: boolean): void;
}

export class AnimalActor {
  readonly object: Group;
  private path: Vector3[] = [];
  private currentIndex = 0;
  private active = false;
  private delay = 0;
  private baseHeight = 0;
  private rigResolved = false;
  private body: Group | null = null;
  private head: Group | null = null;
  private tailRoot: Group | null = null;
  private earLeft: Group | null = null;
  private earRight: Group | null = null;
  private bodyBaseRotation = new Vector3();
  private headBaseRotation = new Vector3();
  private tailBaseRotation = new Vector3();
  private earLeftBaseRotation = new Vector3();
  private earRightBaseRotation = new Vector3();
  private readonly visualUpdate: ((elapsed: number) => void) | null = null;
  private readonly motionSetter: ((moving: boolean, sprinting: boolean) => void) | null = null;
  private lastMoving = false;
  private lastSprinting = false;

  constructor(
    object: Group | AnimalVisualHandle,
    private readonly moveSpeed = 1.6,
    private readonly bobAmplitude = 0.06,
  ) {
    if (object instanceof Group) {
      this.object = object;
    } else {
      this.object = object.object;
      this.visualUpdate = object.update ?? null;
      this.motionSetter = object.setMoving ?? null;
    }
  }

  get isActive(): boolean {
    return this.active;
  }

  setPosition(position: Vector3): void {
    this.baseHeight = position.y;
    this.object.position.copy(position);
  }

  startPath(points: Vector3[], delaySeconds = 0): void {
    this.path = points.map((point) => point.clone());
    this.currentIndex = 0;
    this.active = this.path.length > 0;
    this.delay = delaySeconds;
    this.syncMotionState(this.active && this.delay <= 0, false);
  }

  stop(): void {
    this.active = false;
    this.path = [];
    this.currentIndex = 0;
    this.delay = 0;
    this.syncMotionState(false, false);
  }

  update(delta: number, elapsed: number): void {
    const moving = this.active && this.delay <= 0;
    this.syncMotionState(moving, moving);
    const gaitPhase = elapsed * (moving ? 12 : 4.2) + this.currentIndex * 0.8;
    const bobScale = moving ? 1.45 : 0.55;
    this.object.position.y =
      this.baseHeight +
      Math.sin(gaitPhase) * this.bobAmplitude * bobScale;

    if (!this.active) {
      this.animateRig(elapsed, false);
      this.visualUpdate?.(elapsed);
      return;
    }

    if (this.delay > 0) {
      this.delay = Math.max(0, this.delay - delta);
      this.animateRig(elapsed, false);
      this.syncMotionState(false, false);
      this.visualUpdate?.(elapsed);
      return;
    }

    const nextTarget = this.path[this.currentIndex];
    if (!nextTarget) {
      this.active = false;
      return;
    }

    this.baseHeight = MathUtils.lerp(this.baseHeight, nextTarget.y, 0.1);
    TARGET.copy(nextTarget);
    TARGET.y = this.baseHeight;
    DIRECTION.copy(TARGET).sub(this.object.position);
    DIRECTION.y = 0;
    const distance = DIRECTION.length();

    if (distance <= this.moveSpeed * delta + 0.02) {
      this.object.position.x = nextTarget.x;
      this.object.position.z = nextTarget.z;
      this.baseHeight = nextTarget.y;
      this.currentIndex += 1;
      if (this.currentIndex >= this.path.length) {
        this.active = false;
        this.syncMotionState(false, false);
      }
      this.animateRig(elapsed, true);
      this.visualUpdate?.(elapsed);
      return;
    }

    DIRECTION.normalize();
    this.object.position.addScaledVector(DIRECTION, this.moveSpeed * delta);
    const facing = Math.atan2(DIRECTION.x, DIRECTION.z);
    this.object.rotation.y = MathUtils.lerp(this.object.rotation.y, facing, 0.16);
    this.animateRig(elapsed, true);
    this.visualUpdate?.(elapsed);
  }

  private syncMotionState(moving: boolean, sprinting: boolean): void {
    if (
      this.lastMoving === moving &&
      this.lastSprinting === sprinting
    ) {
      return;
    }
    this.lastMoving = moving;
    this.lastSprinting = sprinting;
    this.motionSetter?.(moving, sprinting);
  }

  private animateRig(elapsed: number, moving: boolean): void {
    this.resolveRig();
    const idlePhase = elapsed * 2.3 + this.currentIndex * 0.6;
    const gaitPhase = elapsed * (moving ? 12 : 4.2) + this.currentIndex * 0.8;
    const sway = moving ? 1 : 0.45;

    this.object.scale.set(
      1 + Math.sin(gaitPhase + Math.PI / 2) * (moving ? 0.035 : 0.01),
      1 - Math.sin(gaitPhase + Math.PI / 2) * (moving ? 0.03 : 0.008),
      1 + Math.sin(gaitPhase) * (moving ? 0.02 : 0.006),
    );

    if (this.body) {
      this.body.rotation.x =
        this.bodyBaseRotation.x + Math.sin(gaitPhase) * 0.08 * sway;
      this.body.rotation.z =
        this.bodyBaseRotation.z + Math.sin(idlePhase) * 0.04 * sway;
    }

    if (this.head) {
      this.head.rotation.x =
        this.headBaseRotation.x + 0.06 + Math.sin(idlePhase + 0.5) * 0.05;
      this.head.rotation.y =
        this.headBaseRotation.y + Math.sin(idlePhase * 0.9) * 0.08 * (moving ? 0.4 : 1);
      this.head.rotation.z =
        this.headBaseRotation.z + Math.sin(idlePhase) * 0.025 * (moving ? 0.4 : 1);
    }

    if (this.tailRoot) {
      this.tailRoot.rotation.x =
        this.tailBaseRotation.x + Math.sin(gaitPhase + 1.4) * 0.18 * (moving ? 1.15 : 0.7);
      this.tailRoot.rotation.y =
        this.tailBaseRotation.y + Math.sin(idlePhase + 1.1) * 0.1;
      this.tailRoot.rotation.z =
        this.tailBaseRotation.z + Math.sin(gaitPhase * 0.5) * 0.08;
    }

    if (this.earLeft) {
      this.earLeft.rotation.z =
        this.earLeftBaseRotation.z + Math.sin(idlePhase + 0.8) * 0.08;
    }

    if (this.earRight) {
      this.earRight.rotation.z =
        this.earRightBaseRotation.z - Math.sin(idlePhase + 0.8) * 0.08;
    }
  }

  private resolveRig(): void {
    if (this.rigResolved) {
      return;
    }

    this.body = this.findRigNode('fox-body');
    this.head = this.findRigNode('fox-head');
    this.tailRoot = this.findRigNode('fox-tail-root');
    this.earLeft = this.findRigNode('fox-ear-left');
    this.earRight = this.findRigNode('fox-ear-right');

    if (!this.body && !this.head && !this.tailRoot && !this.earLeft && !this.earRight) {
      return;
    }

    if (this.body) {
      this.bodyBaseRotation.copy(this.body.rotation);
    }
    if (this.head) {
      this.headBaseRotation.copy(this.head.rotation);
    }
    if (this.tailRoot) {
      this.tailBaseRotation.copy(this.tailRoot.rotation);
    }
    if (this.earLeft) {
      this.earLeftBaseRotation.copy(this.earLeft.rotation);
    }
    if (this.earRight) {
      this.earRightBaseRotation.copy(this.earRight.rotation);
    }

    this.rigResolved = true;
  }

  private findRigNode(name: string): Group | null {
    const node = this.object.getObjectByName(name);
    return node instanceof Group ? node : null;
  }
}
