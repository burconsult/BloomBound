import type { Fieldwork } from '../content/fieldwork';

export const DIRECTIONS = ['north', 'east', 'south', 'west'] as const;
const OFFSETS = [-3, 1, 3, -1];
const WEST = 3;
const EAST = 1;

export class ChannelBoard {
  readonly tiles: Array<number[] | undefined> = Array.from({ length: 6 });
  readonly inlet: number;
  readonly outlet: number;

  constructor(recipe: Extract<Fieldwork, { kind: 'channels' }>) {
    this.inlet = recipe.path[0];
    this.outlet = recipe.path[recipe.path.length - 1];
    recipe.path.forEach((cell, index) => {
      const previous = index === 0 ? WEST : OFFSETS.indexOf(recipe.path[index - 1] - cell);
      const next = cell === this.outlet ? EAST : OFFSETS.indexOf(recipe.path[index + 1] - cell);
      this.tiles[cell] = [previous, next].map((arm) => (arm + recipe.turns[index]) % 4);
    });
  }

  rotate(cell: number): void {
    this.tiles[cell] = this.tiles[cell]?.map((arm) => (arm + 1) % 4);
  }

  trace(): { lit: Set<number>; complete: boolean } {
    const lit = new Set<number>();
    let cell = this.inlet;
    let incoming = WEST;
    while (!lit.has(cell)) {
      const ports = this.tiles[cell];
      if (!ports?.includes(incoming)) break;
      lit.add(cell);
      const outgoing = ports[0] === incoming ? ports[1] : ports[0];
      if (outgoing === EAST && cell % 3 === 2) {
        return { lit, complete: cell === this.outlet };
      }
      if (outgoing === WEST && cell % 3 === 0) break;
      cell += OFFSETS[outgoing];
      incoming = (outgoing + 2) % 4;
    }
    return { lit, complete: false };
  }
}

export class EchoPhrase {
  matched = 0;
  constructor(readonly notes: readonly number[]) {}

  answer(note: number): 'again' | 'match' | 'complete' {
    if (this.notes[this.matched] !== note) {
      this.matched = 0;
      return 'again';
    }
    this.matched += 1;
    return this.matched === this.notes.length ? 'complete' : 'match';
  }
}
