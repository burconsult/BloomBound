import type { Fieldwork } from '../content/fieldwork';
import { ChannelBoard, DIRECTIONS, EchoPhrase } from '../world/Fieldwork';
import { prefersTouchControls } from '../utils/device';
import './fieldwork.css';

type DeskActivity = Exclude<Fieldwork, { kind: 'trail' }>;

export class FieldworkPanel {
  private readonly dialog = document.createElement('dialog');
  private readonly title = document.createElement('h2');
  private readonly instruction = document.createElement('p');
  private readonly nameplate = document.createElement('div');
  private readonly playArea = document.createElement('div');
  private readonly status = document.createElement('div');
  private readonly tracker = document.createElement('aside');
  private readonly trackerTitle = document.createElement('strong');
  private readonly trackerCopy = document.createElement('p');
  private readonly bearing = document.createElement('span');
  private readonly distance = document.createElement('span');
  private readonly trackerProgress = document.createElement('span');
  private readonly timers: number[] = [];
  private shortcuts: HTMLButtonElement[] = [];
  private finished = false;

  constructor(parent: HTMLElement, private readonly onLeave: () => void, private readonly onWin: () => void, private readonly playNote: (note: number) => void) {
    this.dialog.className = 'fieldwork-desk';
    this.title.id = 'fieldwork-title';
    this.instruction.id = 'fieldwork-instruction';
    this.dialog.setAttribute('aria-labelledby', this.title.id);
    this.dialog.setAttribute('aria-describedby', this.instruction.id);
    this.nameplate.className = 'fieldwork-label';
    this.playArea.className = 'fieldwork-play';
    this.status.className = 'fieldwork-status';
    this.status.setAttribute('role', 'status');
    const close = this.leaveButton();
    this.dialog.append(this.nameplate, this.title, this.instruction, this.playArea, this.status, close);
    this.dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      if (!this.finished) this.onLeave();
    });
    this.dialog.addEventListener('keydown', (event) => {
      const index = Number(event.key) - 1;
      if (event.repeat || !this.shortcuts[index]) return;
      event.preventDefault();
      this.shortcuts[index].click();
    });

    this.tracker.className = 'fieldwork-tracker';
    this.tracker.hidden = true;
    this.tracker.setAttribute('aria-label', 'Trail objective');
    this.trackerProgress.className = 'fieldwork-label';
    this.trackerProgress.setAttribute('role', 'status');
    const direction = document.createElement('div');
    direction.className = 'fieldwork-bearing';
    this.bearing.textContent = '↑';
    this.bearing.setAttribute('aria-hidden', 'true');
    direction.append(this.bearing, this.distance);
    this.tracker.append(this.trackerProgress, this.trackerTitle, this.trackerCopy, direction, this.leaveButton());
    parent.append(this.dialog, this.tracker);
  }

  get isModal(): boolean { return this.dialog.open; }

  openDesk(activity: DeskActivity, title: string, region: string, accent: string): void {
    this.finished = false;
    this.dialog.style.setProperty('--field-accent', accent);
    this.nameplate.textContent = region;
    this.title.textContent = title;
    this.instruction.textContent = activity.instruction;
    this.playArea.replaceChildren();
    this.status.textContent = '';
    this.shortcuts = [];
    if (activity.kind === 'channels') this.buildBoard(activity);
    else this.buildEcho(activity);
    this.dialog.showModal();
    const first = this.shortcuts.find((button) => !button.disabled);
    (first ?? this.title).focus({ preventScroll: true });
  }

  openTrail(title: string, copy: string, accent: string): void {
    this.tracker.style.setProperty('--field-accent', accent);
    this.trackerTitle.textContent = title;
    this.trackerCopy.textContent = copy;
    this.tracker.hidden = false;
  }

  updateTrail(label: string, step: number, total: number, meters: number, angle: number): void {
    const progress = `${label} · ${step + 1} / ${total}`;
    if (this.trackerProgress.textContent !== progress) this.trackerProgress.textContent = progress;
    const range = `${meters} m`;
    if (this.distance.textContent !== range) this.distance.textContent = range;
    this.bearing.style.transform = `rotate(${angle}rad)`;
  }

  close(): void {
    this.clearTimers();
    this.dialog.close();
    this.tracker.hidden = true;
    this.shortcuts = [];
    this.finished = false;
  }

  dispose(): void {
    this.close();
    this.dialog.remove();
    this.tracker.remove();
  }

  private leaveButton(): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fieldwork-leave';
    button.textContent = 'Leave activity';
    button.addEventListener('click', () => { if (!this.finished) this.onLeave(); });
    return button;
  }

  private buildBoard(recipe: Extract<Fieldwork, { kind: 'channels' }>): void {
    const board = new ChannelBoard(recipe);
    const layout = document.createElement('div');
    layout.className = 'fieldwork-channels';
    const makePort = (name: string, cell: number, side: 'inlet' | 'outlet') => {
      const port = document.createElement('div');
      port.className = `fieldwork-port ${side}`;
      port.style.gridRow = String(Math.floor(cell / 3) + 1);
      port.textContent = name;
      layout.append(port);
    };
    makePort(recipe.source, board.inlet, 'inlet');
    makePort(recipe.destination, board.outlet, 'outlet');

    const sync = () => {
      const { lit, complete } = board.trace();
      this.shortcuts.forEach((button, cell) => {
        const arms = board.tiles[cell];
        if (!arms) return;
        button.classList.toggle('is-lit', lit.has(cell));
        button.setAttribute('aria-label', `Turn tile ${cell + 1}, ${arms.map((arm) => DIRECTIONS[arm]).join(' and ')}${lit.has(cell) ? ', connected' : ''}`);
        button.querySelectorAll<HTMLElement>('.channel-arm').forEach((arm, i) => {
          arm.style.transform = `rotate(${90 * arms[i]}deg)`;
        });
      });
      this.status.textContent = complete ? `${recipe.destination} connected.` : `${lit.size} of ${recipe.path.length} tiles connected to the ${recipe.source.toLowerCase()}.`;
      if (complete) this.finish();
    };
    board.tiles.forEach((arms, cell) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'fieldwork-tile';
      tile.style.gridColumn = String(cell % 3 + 2);
      tile.style.gridRow = String(Math.floor(cell / 3) + 1);
      tile.disabled = !arms;
      this.shortcuts[cell] = tile;
      if (arms) {
        for (let index = 0; index < 2; index++) {
          const arm = document.createElement('i');
          arm.className = 'channel-arm';
          tile.append(arm);
        }
        const number = document.createElement('small');
        number.textContent = String(cell + 1);
        tile.append(number);
        tile.addEventListener('click', () => {
          if (this.finished) return;
          board.rotate(cell);
          this.playNote(board.trace().lit.size % 3);
          sync();
        });
      } else {
        tile.classList.add('is-stone');
        tile.setAttribute('aria-label', 'Stone');
      }
      layout.append(tile);
    });
    const hint = prefersTouchControls() ? 'Tap a tile to turn it clockwise.' : 'Click a tile or press its number to turn it clockwise.';
    this.playArea.append(layout, this.controlsHint(hint));
    sync();
  }

  private buildEcho(recipe: Extract<Fieldwork, { kind: 'echo' }>): void {
    const echo = new EchoPhrase(recipe.phrase);
    const notes = document.createElement('div');
    notes.className = 'fieldwork-notes';
    const sequence = document.createElement('div');
    sequence.className = 'fieldwork-phrase';
    sequence.setAttribute('aria-label', 'Phrase progress');
    const marks = recipe.phrase.map(() => {
      const mark = document.createElement('i');
      sequence.append(mark);
      return mark;
    });
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'fieldwork-replay';
    replay.textContent = 'Replay the call';
    const hint = this.controlsHint(prefersTouchControls()
      ? 'Watch the notes light up, then tap them in the same order.'
      : 'Watch the notes light up, then click them or use keys 1–3.');
    let misses = 0;
    let listening = false;
    const playback = () => {
      if (this.finished) return;
      this.clearTimers();
      echo.matched = 0;
      listening = true;
      marks.forEach((mark) => mark.classList.remove('is-lit'));
      this.status.textContent = 'Follow the call…';
      this.shortcuts.forEach((button) => button.classList.remove('is-sounding'));
      recipe.phrase.forEach((note, index) => {
        this.later(() => {
          this.playNote(note);
          this.shortcuts[note].classList.add('is-sounding');
          this.status.textContent = `${index + 1} · ${recipe.notes[note]}`;
        }, 300 + index * 660);
        this.later(() => this.shortcuts[note].classList.remove('is-sounding'), 760 + index * 660);
      });
      this.later(() => {
        listening = false;
        this.status.textContent = 'Your turn. Play the notes in order.';
      }, 360 + recipe.phrase.length * 660);
    };
    recipe.notes.forEach((label, note) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'fieldwork-note';
      const key = document.createElement('small');
      key.textContent = String(note + 1);
      const pitch = document.createElement('i');
      pitch.className = 'fieldwork-pitch';
      pitch.style.setProperty('--pitch', String(note + 1));
      pitch.setAttribute('aria-hidden', 'true');
      button.append(pitch, key, label);
      button.addEventListener('click', () => {
        if (this.finished || listening) return;
        this.playNote(note);
        const result = echo.answer(note);
        if (result === 'again') {
          misses += 1;
          if (misses >= 2) hint.textContent = recipe.phrase.map((index) => recipe.notes[index]).join(' → ');
          this.status.textContent = 'Listen once more, then try again.';
          marks.forEach((mark) => mark.classList.remove('is-lit'));
          listening = true;
          this.later(playback, 950);
          return;
        }
        marks[echo.matched - 1].classList.add('is-lit');
        this.status.textContent = `${echo.matched} / ${recipe.phrase.length} notes echoed`;
        if (result === 'complete') this.finish();
      });
      this.shortcuts.push(button);
      notes.append(button);
    });
    replay.addEventListener('click', playback);
    this.playArea.append(sequence, notes, hint, replay);
    playback();
  }

  private controlsHint(text: string): HTMLElement {
    const hint = document.createElement('p');
    hint.className = 'fieldwork-hint';
    hint.textContent = text;
    return hint;
  }

  private finish(): void {
    this.finished = true;
    this.later(this.onWin, 600);
  }

  private later(fn: () => void, delay: number): void {
    this.timers.push(window.setTimeout(fn, delay));
  }

  private clearTimers(): void {
    this.timers.forEach((timer) => window.clearTimeout(timer));
    this.timers.length = 0;
  }
}
