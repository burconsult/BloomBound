// The first dance is scored in pairs of 325 ms steps, with a held last note.
export const festivalReel = { stepPair: 0.65, finalNote: 5.52, duration: 7.1 } as const;

const wallSeconds = () => performance.now() / 1000;

/** Start the dance on the downbeat even while the sound is loading or muted. */
export class ReelPlayhead {
  private clock = wallSeconds;
  private start = this.clock();
  private finished = false;

  age(): number {
    return this.finished ? festivalReel.duration : Math.max(0, this.clock() - this.start);
  }

  /** Preserve the beat when a speaker becomes available or falls silent. */
  useClock(clock = wallSeconds): number {
    const age = this.age();
    this.clock = clock;
    this.start = clock() - age;
    return age;
  }

  finish(): void {
    this.finished = true;
  }
}

export function reelSway(age: number): number {
  return Math.sin((age * Math.PI * 2) / festivalReel.stepPair);
}
