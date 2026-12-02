import type { PlayerProfile } from '../core/ProfileStore';
import type { GameWorldMode } from '../render/SceneFactory';
import type { GroveChapter } from '../world/GroveStory';
import { prefersTouchControls } from '../utils/device';
import './titleScreen.css';

interface IntroNarrationControls {
  preloadNarration(): void;
  playNarration(onEnded: () => void): Promise<boolean>;
  stopNarration(): void;
  isMuted(): boolean;
}

interface SavedJourney {
  chapter: GroveChapter;
  completedTasks: number;
  totalTasks: number;
}

function describeJourney(saved?: SavedJourney): string {
  if (!saved) return 'The Heart Tree is fading. Wander four pocket worlds, mend what was lost, and bring the valley back into bloom.';
  switch (saved.chapter) {
    case 'trail': return 'A single wick glimmers on the foggy path. Your journey begins there.';
    case 'lantern': return 'Your lantern is lit. Follow its little lights to Juniper at the Heart Tree.';
    case 'homecoming': return 'All four gardens are in bloom. Juniper has saved you the first dance at the Night Bloom Festival.';
    case 'sendoff': return 'The festival lanterns are shining. Sable has a parting wish for you at the Heart Tree.';
    case 'farewell': return 'All four gardens are in bloom. Come back for the music, the keepers, and the paths you brought to life.';
    case 'gardens': return saved.completedTasks
      ? `You’ve completed ${saved.completedTasks} of ${saved.totalTasks} restorations. The keepers are tending your gardens until you return.`
      : 'Juniper has opened the four gates. The keepers are waiting for you beyond them.';
  }
}

const GLOW_COLORS = [
  ['Sun honey', '#f5d48b'],
  ['Tide mint', '#8de3d0'],
  ['Petal pink', '#ff9bb7'],
  ['Sky blue', '#9dc7ff'],
  ['Fern green', '#b4ef8f'],
  ['Lilac', '#d0aff4'],
] as const;

export class IntroOverlay {
  private readonly screen = document.createElement('dialog');
  private readonly voice: HTMLButtonElement;
  private readonly status: HTMLElement;
  private readonly profileDialog: HTMLDialogElement;
  private readonly restartDialog = document.createElement('dialog');
  private restartTrigger?: HTMLButtonElement;
  private readonly startButton: HTMLButtonElement;
  private readonly gardenerButton: HTMLButtonElement;
  private readonly nameInput: HTMLInputElement;
  private readonly colorInput: HTMLInputElement;
  private readonly swatches: HTMLButtonElement[] = [];
  private readonly mutedVoiceHint = prefersTouchControls()
    ? 'Sound is muted. Open the field guide during play to turn it on.'
    : 'Narration muted. Press M to enable sound.';
  private voiceRequest = 0;
  private playing = false;

  constructor(
    parent: HTMLElement,
    private profile: PlayerProfile,
    private readonly narration: IntroNarrationControls,
    currentMode: GameWorldMode,
    onStart: (profile: PlayerProfile, mode: GameWorldMode) => void,
    onNewGame: (profile: PlayerProfile) => void,
    saved?: SavedJourney,
  ) {
    const review = currentMode === 'review';
    this.screen.className = 'start-screen';
    this.screen.setAttribute('aria-labelledby', 'start-title');
    this.screen.innerHTML = `
      <div class="start-landscape" aria-hidden="true"></div>
      <div class="start-layout">
        <header class="start-header">
          <div class="start-place"><span class="start-emblem" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            <span>${review ? 'Reference Garden' : 'Heart Grove'}</span>
          </div>
          <div class="start-audio"><button type="button" class="start-voice" aria-label="Play Voice Note"><span class="start-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>Voice note</span></button>
            <span class="start-voice-status" role="status"></span></div>
        </header>
        <main class="start-story">
          <div class="start-genre"><i aria-hidden="true"></i>A restoration adventure</div>
          <h1 id="start-title">Bloombound</h1>
          <p>${review
            ? 'Meet the inhabitants of Heart Grove and explore the objects that make up their world.'
            : describeJourney(saved)}</p>
          <div class="start-actions">
            <button type="button" class="start-enter">${review ? 'Enter the garden' : saved ? 'Continue journey' : 'Begin journey'} <span aria-hidden="true">→</span></button>
            ${saved && !review ? '<button type="button" class="start-new">Start new game</button>' : ''}
            <button type="button" class="start-gardener"><span class="start-glow" aria-hidden="true"></span>Gardener <span class="start-chevron" aria-hidden="true">⌄</span></button>
          </div>
        </main>
        <footer class="start-footer"><div class="start-controls" aria-label="Game controls"></div>
          <a class="start-about" href="/credits.html?from=game" target="_blank" rel="noopener noreferrer" aria-label="About &amp; credits (opens in a new tab)">About &amp; credits</a>
        </footer>
      </div>
      <dialog class="start-profile" aria-labelledby="gardener-heading">
        <form method="dialog">
          <h2 id="gardener-heading">Your gardener</h2>
          <label>Gardener name<input type="text" maxlength="24" autocomplete="off" placeholder="Gardener"></label>
          <fieldset><legend>Glow color</legend><div class="start-swatches"></div>
            <label class="start-custom">Custom color<input type="color"></label>
          </fieldset>
          <div class="start-profile-actions"><button type="button" class="start-cancel">Cancel</button><button class="start-enter" type="submit">Save gardener</button></div>
        </form>
      </dialog>`;
    this.startButton = this.screen.querySelector('.start-enter')!;
    this.voice = this.screen.querySelector('.start-voice')!;
    this.status = this.screen.querySelector('.start-voice-status')!;
    this.gardenerButton = this.screen.querySelector('.start-gardener')!;
    const startNew = this.screen.querySelector<HTMLButtonElement>('.start-new');
    startNew?.addEventListener('click', () => this.confirmNewGame(startNew));
    this.restartDialog.className = 'start-profile start-restart-confirm';
    this.restartDialog.setAttribute('aria-labelledby', 'restart-heading');
    this.restartDialog.setAttribute('aria-describedby', 'restart-explanation');
    this.restartDialog.innerHTML = `
      <h2 id="restart-heading">Start a new game?</h2>
      <p id="restart-explanation">Start again on the lantern path. This replaces your saved story, restorations, and discoveries. You keep your gardener and settings.</p>
      <div class="start-profile-actions">
        <button type="button" class="start-cancel" autofocus>Cancel</button>
        <button type="button" class="start-enter">Start new game</button>
      </div>`;
    const cancelRestart = () => {
      this.restartDialog.close();
      this.restartTrigger?.focus({ preventScroll: true });
      this.restartTrigger = undefined;
    };
    this.restartDialog.querySelector('.start-cancel')!.addEventListener('click', cancelRestart);
    this.restartDialog.addEventListener('cancel', event => {
      event.preventDefault();
      cancelRestart();
    });
    this.restartDialog.querySelector('.start-enter')!.addEventListener('click', () => {
      this.hide();
      onNewGame(this.profile);
    });
    this.profileDialog = this.screen.querySelector('.start-profile')!;
    this.nameInput = this.profileDialog.querySelector('input[type=text]')!;
    this.colorInput = this.profileDialog.querySelector('input[type=color]')!;
    const controls = this.screen.querySelector('.start-controls')!;
    const pairs = prefersTouchControls()
      ? [['Stick', 'Move'], ['Drag', 'Look'], ['Use', 'Interact'], ['Pulse', 'Find a path']]
      : [['WASD', 'Move'], ['Mouse', 'Look'], ['E', 'Interact'], ['Q', 'Life pulse']];
    for (const [key, action] of pairs) {
      const pair = document.createElement('span');
      const keycap = document.createElement('kbd');
      keycap.textContent = key;
      pair.append(keycap, action);
      controls.append(pair);
    }
    const row = this.profileDialog.querySelector('.start-swatches')!;
    for (const [name, color] of GLOW_COLORS) {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.style.setProperty('--swatch', color);
      swatch.setAttribute('aria-label', name);
      swatch.title = name;
      swatch.addEventListener('click', () => {
        this.colorInput.value = color;
        this.syncColors();
      });
      row.append(swatch);
      this.swatches.push(swatch);
    }
    this.colorInput.addEventListener('input', () => this.syncColors());
    this.gardenerButton.addEventListener('click', () => {
      this.nameInput.value = this.profile.username;
      this.colorInput.value = this.profile.color;
      this.syncColors();
      this.profileDialog.showModal();
      this.nameInput.select();
    });
    this.profileDialog.querySelector('.start-cancel')!.addEventListener('click', () => this.profileDialog.close());
    this.profileDialog.querySelector('form')!.addEventListener('submit', () => {
      this.profile = { username: this.nameInput.value.trim() || 'Gardener', color: this.colorInput.value };
      this.updateProfileLabel();
    });
    this.updateProfileLabel();
    this.voice.addEventListener('click', () => {
      if (this.playing) this.stopVoice('Opening voice note stopped.');
      else void this.playVoice();
    });
    this.screen.addEventListener('cancel', (event) => {
      if (event.target === this.screen) event.preventDefault();
    });
    this.startButton.addEventListener('click', () => {
      this.hide();
      onStart(this.profile, currentMode);
    });
    parent.append(this.screen, this.restartDialog);
  }

  get isOpen(): boolean {
    return this.screen.open || this.restartDialog.open;
  }

  show(): void {
    this.screen.showModal();
    this.startButton.focus({ preventScroll: true });
    this.narration.preloadNarration();
    this.syncMuteState();
  }

  hide(): void {
    if (this.restartDialog.open) this.restartDialog.close();
    this.stopVoice();
    if (this.profileDialog.open) this.profileDialog.close();
    if (this.screen.open) this.screen.close();
  }

  confirmNewGame(trigger: HTMLButtonElement): void {
    if (this.restartDialog.open) return;
    if (this.playing) this.stopVoice('Opening voice note stopped.');
    this.restartTrigger = trigger;
    this.restartDialog.showModal();
  }

  syncMuteState(): void {
    if (!this.isOpen) return;
    if (this.narration.isMuted()) {
      this.stopVoice(this.mutedVoiceHint);
    } else if (!this.playing) {
      this.status.textContent = 'Opening voice note ready.';
    }
  }

  private updateProfileLabel(): void {
    this.gardenerButton.style.setProperty('--glow-color', this.profile.color);
    this.gardenerButton.setAttribute('aria-label', `Customize gardener, ${this.profile.username}`);
    this.gardenerButton.title = `Customize ${this.profile.username}`;
  }

  private syncColors(): void {
    for (const [index, swatch] of this.swatches.entries()) {
      swatch.setAttribute('aria-pressed', String(GLOW_COLORS[index][1] === this.colorInput.value));
    }
  }

  private async playVoice(): Promise<void> {
    if (this.narration.isMuted()) {
      this.status.textContent = this.mutedVoiceHint;
      return;
    }
    const request = ++this.voiceRequest;
    this.playing = true;
    this.voice.setAttribute('aria-label', 'Stop Voice Note');
    this.voice.lastElementChild!.textContent = 'Stop voice note';
    this.status.textContent = 'Playing opening voice note.';
    const started = await this.narration.playNarration(() => {
      if (request === this.voiceRequest) this.stopVoice('Opening voice note finished.');
    });
    if (!started && request === this.voiceRequest) this.stopVoice('Voice note unavailable. Try again.');
  }

  private stopVoice(message = ''): void {
    this.voiceRequest++;
    this.narration.stopNarration();
    this.playing = false;
    this.voice.setAttribute('aria-label', 'Play Voice Note');
    this.voice.lastElementChild!.textContent = 'Voice note';
    this.status.textContent = message;
  }

  dispose(): void {
    this.hide();
    this.screen.remove();
    this.restartDialog.remove();
  }
}
