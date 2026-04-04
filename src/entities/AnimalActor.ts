import { Group, MathUtils, Vector3 } from 'three';

const TARGET = new Vector3();
const DIRECTION = new Vector3();

export class AnimalActor {
  readonly object: Group;
  private path: Vector3[] = [];
  private currentIndex = 0;
  private active = false;
  private delay = 0;

  constructor(
    object: Group,
    private readonly moveSpeed = 1.6,
    private readonly bobAmplitude = 0.06,
  ) {
    this.object = object;
  }

  setPosition(position: Vector3): void {
    this.object.position.copy(position);
  }

  startPath(points: Vector3[], delaySeconds = 0): void {
    this.path = points.map((point) => point.clone());
    this.currentIndex = 0;
    this.active = this.path.length > 0;
    this.delay = delaySeconds;
  }

  stop(): void {
    this.active = false;
    this.path = [];
    this.currentIndex = 0;
    this.delay = 0;
  }

  update(delta: number, elapsed: number): void {
    this.object.position.y = Math.sin(elapsed * 3.1 + this.currentIndex * 0.8) * this.bobAmplitude;

    if (!this.active) {
      return;
    }

    if (this.delay > 0) {
      this.delay = Math.max(0, this.delay - delta);
      return;
    }

    const nextTarget = this.path[this.currentIndex];
    if (!nextTarget) {
      this.active = false;
      return;
    }

    TARGET.copy(nextTarget);
    TARGET.y = this.object.position.y;
    DIRECTION.copy(TARGET).sub(this.object.position);
    const distance = DIRECTION.length();

    if (distance <= this.moveSpeed * delta + 0.02) {
      this.object.position.x = nextTarget.x;
      this.object.position.z = nextTarget.z;
      this.currentIndex += 1;
      if (this.currentIndex >= this.path.length) {
        this.active = false;
      }
      return;
    }

    DIRECTION.normalize();
    this.object.position.addScaledVector(DIRECTION, this.moveSpeed * delta);
    const facing = Math.atan2(DIRECTION.x, DIRECTION.z);
    this.object.rotation.y = MathUtils.lerp(this.object.rotation.y, facing, 0.16);
  }
}
