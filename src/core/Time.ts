export class Time {
  delta = 0;
  elapsed = 0;
  private lastTick = performance.now();

  tick(now = performance.now()): void {
    const frameDelta = (now - this.lastTick) / 1000;
    this.delta = Math.min(frameDelta, 1 / 20);
    this.elapsed += this.delta;
    this.lastTick = now;
  }
}
