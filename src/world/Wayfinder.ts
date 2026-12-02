import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry, TorusGeometry, Vector3 } from 'three';

/** A single reusable beacon and migrating sparks for both Life Pulse and walking activities. */
export class Wayfinder {
  readonly group = new Group();
  private readonly beacon = new Group();
  private readonly light = new MeshBasicMaterial({ color: '#c8f5b2', toneMapped: false });
  private readonly gold = new MeshBasicMaterial({ color: '#ffe9a4', toneMapped: false });
  private readonly seed = new Mesh(new OctahedronGeometry(0.22), this.gold);
  private readonly hoop = new Mesh(new TorusGeometry(0.72, 0.029, 5, 40), this.light);
  private readonly sparkGeometry = new OctahedronGeometry(0.075);
  private readonly sparks: Mesh[] = [];
  private readonly trailMarks: Group[] = [];
  private readonly target = new Vector3();
  private endsAt = 0;

  constructor() {
    this.beacon.add(this.seed, this.hoop);
    this.hoop.rotation.x = Math.PI / 2;
    this.hoop.position.y = 0.28;
    this.seed.scale.set(0.8, 1.7, 0.8);
    this.group.add(this.beacon);
    for (let i = 0; i < 8; i++) {
      const spark = new Mesh(this.sparkGeometry, this.light);
      this.sparks.push(spark);
      this.group.add(spark);
    }
    for (let index = 0; index < 3; index++) {
      const mark = new Group();
      const ring = new Mesh(this.hoop.geometry, this.light);
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(0.7);
      const bud = new Mesh(this.seed.geometry, this.gold);
      bud.position.y = 0.21;
      mark.add(ring, bud);
      mark.visible = false;
      this.trailMarks.push(mark);
      this.group.add(mark);
    }
    this.group.visible = false;
  }

  markStop(index: number, position: Vector3): void {
    const mark = this.trailMarks[index];
    if (!mark) return;
    mark.position.set(position.x, 0.32, position.z);
    mark.visible = true;
  }

  pointAt(position: Vector3, accent: string, until = Infinity): void {
    this.target.copy(position);
    this.beacon.position.set(position.x, 0.3, position.z);
    this.light.color.set(accent);
    this.endsAt = until;
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
    this.trailMarks.forEach((mark) => { mark.visible = false; });
  }

  update(origin: Vector3, elapsed: number, reducedMotion: boolean): void {
    if (!this.group.visible) return;
    if (elapsed > this.endsAt) {
      this.hide();
      return;
    }
    const phase = reducedMotion ? 0 : elapsed;
    this.seed.position.y = 2.4 + Math.sin(phase * 2) * 0.18;
    this.seed.rotation.y = phase;
    this.hoop.scale.setScalar(1 + Math.sin(phase * 2) * 0.07);
    const distance = Math.hypot(this.target.x - origin.x, this.target.z - origin.z);
    const pathLength = Math.min(12, distance);
    this.sparks.forEach((spark, index) => {
      const t = (index + 0.35 + (phase * 1.2 % 1)) / this.sparks.length;
      const fraction = Math.min(1, t * pathLength / Math.max(0.01, distance));
      spark.visible = distance > 1.7;
      spark.position.set(
        origin.x + (this.target.x - origin.x) * fraction,
        0.52 + Math.sin(t * Math.PI) * 0.5,
        origin.z + (this.target.z - origin.z) * fraction,
      );
    });
  }

  dispose(): void {
    this.group.removeFromParent();
    this.hoop.geometry.dispose();
    this.seed.geometry.dispose();
    this.sparkGeometry.dispose();
    this.light.dispose();
    this.gold.dispose();
  }
}
