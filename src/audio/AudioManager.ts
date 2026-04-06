import {
  allDialogueSampleUrls,
  allEffectSampleUrls,
  allLoopSampleUrls,
  ambienceLoopSamples,
  dialogueVoiceSamples,
  movementFxSamples,
  reviewAnimalFxSamples,
  taskFxSamples,
  uiNarrationSamples,
} from '../content/audioSamples';
import type { SettingsStore } from '../core/SettingsStore';
import type { RegionStage, TaskKind } from '../world/types';

type LoopId = keyof typeof ambienceLoopSamples;
type MovementCueId = keyof typeof movementFxSamples;
export type UiNarrationId = keyof typeof uiNarrationSamples;
const MUSIC_LOOP_IDS = ['musicBed', 'musicBloom'] as const satisfies readonly LoopId[];
type MusicLoopId = (typeof MUSIC_LOOP_IDS)[number];

interface LoopPlaybackState {
  source: AudioBufferSourceNode | null;
  gain: GainNode | null;
}

interface EnvironmentLayers {
  birds: number;
  bees: number;
  water: number;
  windmill: number;
  chimes: number;
  hollow: number;
}

interface WorldMixState {
  valleyProgress: number;
  activeRegionId: string;
  tasks: {
    repairIrrigation: boolean;
    freePollinators: boolean;
    ringWindChimes?: boolean;
    awakenFungiLanterns: boolean;
    restartWindmill: boolean;
    guideBirdsSkyward: boolean;
  };
}

const EMPTY_LAYERS: EnvironmentLayers = {
  birds: 0,
  bees: 0,
  water: 0,
  windmill: 0,
  chimes: 0,
  hollow: 0,
};

export class AudioManager {
  private readonly settings;
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fxBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private loopBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;
  private readonly sampleBuffers = new Map<string, AudioBuffer | null>();
  private readonly sampleLoads = new Map<string, Promise<AudioBuffer | null>>();
  private readonly loops: Partial<Record<LoopId, LoopPlaybackState>> = {};
  private currentStage: RegionStage = 'blighted';
  private valleyProgress = 0;
  private environmentLayers: EnvironmentLayers = { ...EMPTY_LAYERS };
  private footstepTimer = 0;
  private lastFootstepRight = false;
  private readonly uiNarrationPlayers = new Map<UiNarrationId, HTMLAudioElement>();
  private activeUiNarration: HTMLAudioElement | null = null;

  constructor(private readonly settingsStore: SettingsStore) {
    this.settings = this.settingsStore.load();
  }

  get muted(): boolean {
    return this.settings.muted;
  }

  get experimentalVoice(): boolean {
    return this.settings.experimentalVoice;
  }

  get experimentalFx(): boolean {
    return this.settings.experimentalFx;
  }

  get musicEnabled(): boolean {
    return this.settings.musicEnabled;
  }

  activate(): void {
    this.ensureContext();
    if (!this.context) {
      return;
    }

    if (this.context.state === 'suspended') {
      void this.context.resume();
    }

    void this.preloadEnabledAudio();
    this.ensureLoopsRunning();
    this.applyStageState();
    this.updateLoopMix();
  }

  private ensureContext(): void {
    if (!this.context) {
      this.context = new AudioContext();

      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.settings.muted ? 0 : 0.18;
      this.masterGain.connect(this.context.destination);

      this.fxBus = this.context.createGain();
      this.fxBus.gain.value = 1.08;
      this.fxBus.connect(this.masterGain);

      this.voiceBus = this.context.createGain();
      this.voiceBus.gain.value = 1.04;
      this.voiceBus.connect(this.masterGain);

      this.loopBus = this.context.createGain();
      this.loopBus.gain.value = 1;
      this.loopBus.connect(this.masterGain);

      this.musicBus = this.context.createGain();
      this.musicBus.gain.value = 0;
      this.musicBus.connect(this.masterGain);

      this.musicFilter = this.context.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 900;
      this.musicFilter.Q.value = 0.4;
      this.musicFilter.connect(this.musicBus);

      this.ambientGain = this.context.createGain();
      this.ambientGain.gain.value = 0.0001;
      this.ambientGain.connect(this.masterGain);

      this.droneA = this.context.createOscillator();
      this.droneA.type = 'triangle';
      this.droneA.frequency.value = 164;
      this.droneA.connect(this.ambientGain);
      this.droneA.start();

      this.droneB = this.context.createOscillator();
      this.droneB.type = 'sine';
      this.droneB.frequency.value = 246;
      this.droneB.connect(this.ambientGain);
      this.droneB.start();
    }
  }

  toggleMute(): boolean {
    this.settings.muted = !this.settings.muted;
    this.settingsStore.save(this.settings);

    if (this.masterGain) {
      this.masterGain.gain.value = this.settings.muted ? 0 : 0.18;
    }

    if (this.settings.muted) {
      this.stopUiNarration();
    } else {
      for (const player of this.uiNarrationPlayers.values()) {
        player.muted = false;
      }
    }

    return this.settings.muted;
  }

  toggleExperimentalVoice(): boolean {
    this.settings.experimentalVoice = !this.settings.experimentalVoice;
    this.settingsStore.save(this.settings);
    void this.preloadEnabledAudio();
    return this.settings.experimentalVoice;
  }

  toggleExperimentalFx(): boolean {
    this.settings.experimentalFx = !this.settings.experimentalFx;
    this.settingsStore.save(this.settings);
    void this.preloadEnabledAudio();
    this.updateLoopMix();
    return this.settings.experimentalFx;
  }

  toggleMusic(): boolean {
    this.settings.musicEnabled = !this.settings.musicEnabled;
    this.settingsStore.save(this.settings);
    this.activate();
    this.updateLoopMix();
    return this.settings.musicEnabled;
  }

  applyStage(stage: RegionStage): void {
    this.currentStage = stage;
    if (!this.context) {
      return;
    }

    this.applyStageState();
  }

  private applyStageState(): void {
    if (!this.droneA || !this.droneB || !this.ambientGain || !this.context) {
      return;
    }

    const target =
      this.currentStage === 'blighted'
        ? { a: 146, b: 220, gain: 0.035 }
        : this.currentStage === 'awakening'
          ? { a: 174, b: 261, gain: 0.05 }
          : { a: 196, b: 294, gain: 0.075 };

    const ambientScale = this.shouldUseSyntheticBed() ? 0.22 : 0;
    this.droneA.frequency.linearRampToValueAtTime(target.a, this.context.currentTime + 0.35);
    this.droneB.frequency.linearRampToValueAtTime(target.b, this.context.currentTime + 0.35);
    this.ambientGain.gain.linearRampToValueAtTime(
      target.gain * ambientScale,
      this.context.currentTime + 0.35,
    );
  }

  setValleyProgress(progress: number): void {
    this.valleyProgress = clamp01(progress);
    if (this.context) {
      this.updateLoopMix();
    }
  }

  setEnvironmentLayers(layers: Partial<EnvironmentLayers>): void {
    this.environmentLayers = {
      birds: clamp01(layers.birds ?? this.environmentLayers.birds),
      bees: clamp01(layers.bees ?? this.environmentLayers.bees),
      water: clamp01(layers.water ?? this.environmentLayers.water),
      windmill: clamp01(layers.windmill ?? this.environmentLayers.windmill),
      chimes: clamp01(layers.chimes ?? this.environmentLayers.chimes),
      hollow: clamp01(layers.hollow ?? this.environmentLayers.hollow),
    };
    if (this.context) {
      this.updateLoopMix();
    }
  }

  update(delta: number): void {
    if (delta <= 0) {
      return;
    }

    if (this.context && this.settings.musicEnabled) {
      this.ensureLoopsRunning();
    }
  }

  updateWorldMix(state: WorldMixState): void {
    const localWeight = (regionId: string): number =>
      state.activeRegionId === regionId ? 1 : 0.38;

    this.setValleyProgress(state.valleyProgress);
    this.setEnvironmentLayers({
      birds:
        state.valleyProgress * 0.7 +
        (state.tasks.guideBirdsSkyward ? 0.3 * localWeight('cloudmill_ridge') : 0),
      bees: state.tasks.freePollinators ? localWeight('sunken_garden') : 0,
      water: state.tasks.repairIrrigation ? localWeight('sunken_garden') : 0,
      windmill: state.tasks.restartWindmill ? localWeight('cloudmill_ridge') : 0,
      chimes: state.tasks.ringWindChimes ? localWeight('cinder_meadow') : 0,
      hollow: state.tasks.awakenFungiLanterns ? localWeight('mosslight_hollow') : 0,
    });
  }

  updateMovement(
    delta: number,
    speed: number,
    grounded: boolean,
    jumpedThisFrame = false,
    landedThisFrame = false,
    sprintBurstThisFrame = false,
  ): void {
    this.activate();

    const sprinting = grounded && speed > 7;
    if (sprintBurstThisFrame) {
      this.playMovementCue('dash');
    }

    if (jumpedThisFrame) {
      this.playMovementCue('jump');
    } else if (landedThisFrame) {
      this.playMovementCue('land');
    }

    if (grounded && speed > 0.45) {
      this.footstepTimer -= delta;
      if (this.footstepTimer <= 0) {
        this.playMovementCue(this.lastFootstepRight ? 'footstepA' : 'footstepB');
        this.lastFootstepRight = !this.lastFootstepRight;
        this.footstepTimer = sprinting ? 0.21 : 0.34;
      }
    } else {
      this.footstepTimer = 0;
    }

  }

  playPlantTone(): void {
    if (this.experimentalFx && this.playSample(taskFxSamples.plant, 0.86)) {
      return;
    }

    this.playTone(523.25, 0.18, 'triangle', 0.12);
    this.playTone(659.25, 0.26, 'sine', 0.08);
  }

  playRepairTone(): void {
    if (this.experimentalFx && this.playSample(taskFxSamples.repair, 0.98)) {
      return;
    }

    this.playTone(220, 0.22, 'square', 0.1);
    this.playTone(329.63, 0.28, 'triangle', 0.08);
  }

  playReleaseTone(): void {
    if (this.experimentalFx && this.playSample(taskFxSamples.release, 1.08)) {
      return;
    }

    this.playTone(392, 0.14, 'triangle', 0.12);
    this.playTone(523.25, 0.24, 'triangle', 0.1);
    this.playTone(784, 0.32, 'sine', 0.06);
  }

  playVoiceTone(): void {
    this.playTone(311.13, 0.11, 'sine', 0.04);
  }

  playPulseTone(): void {
    if (this.experimentalFx && this.playSample(taskFxSamples.pulse, 1.12)) {
      return;
    }

    this.playTone(440, 0.1, 'triangle', 0.06);
  }

  playDialogueVoice(speakerId: string, line: string): boolean {
    if (!this.experimentalVoice) {
      return false;
    }

    const played = this.playSample(dialogueVoiceSamples[speakerId]?.[line], 0.9, 'voice');
    if (played) {
      this.duckAmbience();
    }
    return played;
  }

  playDialogueLine(speakerId: string, line: string): void {
    if (!this.playDialogueVoice(speakerId, line)) {
      this.playVoiceTone();
    }
  }

  playTaskCue(kind: TaskKind, taskId?: string): void {
    if (this.experimentalFx) {
      if (taskId === 'awaken_fungi_lanterns' && this.playSample(taskFxSamples.lanternAwaken, 0.94)) {
        return;
      }
    }

    switch (kind) {
      case 'plant':
        this.playPlantTone();
        break;
      case 'free':
        this.playReleaseTone();
        break;
      case 'repair':
        this.playRepairTone();
        break;
      case 'guide':
      case 'listen':
        this.playPulseTone();
        break;
    }
  }

  playRegionBloomCue(): void {
    if (this.experimentalFx && this.playSample(taskFxSamples.restorationCue, 0.92)) {
      return;
    }
    this.playPulseTone();
  }

  playReviewAnimalCue(
    animalId: keyof typeof reviewAnimalFxSamples,
  ): void {
    if (this.experimentalFx && this.playSample(reviewAnimalFxSamples[animalId], 0.9)) {
      return;
    }
    this.playPulseTone();
  }

  preloadUiNarration(kind: UiNarrationId): void {
    const player = this.getUiNarrationElement(kind);
    if (player.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
      player.load();
    }
  }

  async playUiNarration(
    kind: UiNarrationId,
    onEnded?: () => void,
  ): Promise<boolean> {
    if (this.settings.muted) {
      return false;
    }

    this.stopUiNarration();
    const player = this.getUiNarrationElement(kind);
    player.currentTime = 0;
    player.muted = this.settings.muted;
    player.onended = () => {
      if (this.activeUiNarration === player) {
        this.activeUiNarration = null;
      }
      onEnded?.();
    };

    try {
      await player.play();
      this.activeUiNarration = player;
      this.duckAmbience();
      return true;
    } catch (error) {
      console.warn(`UI narration failed: ${kind}`, error);
      if (this.activeUiNarration === player) {
        this.activeUiNarration = null;
      }
      player.onended = null;
      return false;
    }
  }

  stopUiNarration(): void {
    if (!this.activeUiNarration) {
      return;
    }

    this.activeUiNarration.onended = null;
    this.activeUiNarration.pause();
    this.activeUiNarration.currentTime = 0;
    this.activeUiNarration = null;
  }

  private playMovementCue(kind: MovementCueId): void {
    if (this.experimentalFx && this.playSample(movementFxSamples[kind], movementGain(kind))) {
      return;
    }

    switch (kind) {
      case 'footstepA':
      case 'footstepB':
        this.playTone(180, 0.06, 'triangle', 0.022);
        break;
      case 'jump':
        this.playTone(340, 0.1, 'sine', 0.04);
        break;
      case 'land':
        this.playTone(132, 0.11, 'triangle', 0.045);
        break;
      case 'dash':
        this.playTone(520, 0.07, 'triangle', 0.036);
        break;
    }
  }

  private playTone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
  ): void {
    this.activate();
    if (!this.context || !this.fxBus || this.settings.muted) {
      return;
    }

    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;

    const gain = this.context.createGain();
    gain.gain.value = 0.0001;
    oscillator.connect(gain);
    gain.connect(this.fxBus);

    const now = this.context.currentTime;
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  private playSample(url: string | undefined, gainValue: number, bus: 'fx' | 'voice' = 'fx'): boolean {
    this.activate();
    if (
      !url ||
      !this.context ||
      this.settings.muted ||
      (bus === 'fx' && !this.fxBus) ||
      (bus === 'voice' && !this.voiceBus)
    ) {
      return false;
    }

    const buffer = this.sampleBuffers.get(url);
    if (!buffer) {
      void this.ensureSampleLoaded(url);
      return false;
    }

    const source = this.context.createBufferSource();
    source.buffer = buffer;

    const gain = this.context.createGain();
    gain.gain.value = gainValue;

    source.connect(gain);
    gain.connect(bus === 'voice' ? this.voiceBus! : this.fxBus!);
    source.start();
    return true;
  }

  private duckAmbience(): void {
    if (!this.context || !this.loopBus || !this.musicBus) {
      return;
    }

    const now = this.context.currentTime;
    const baseMusicTarget = this.getMusicBusTarget();
    this.loopBus.gain.cancelScheduledValues(now);
    this.loopBus.gain.linearRampToValueAtTime(0.54, now + 0.08);
    this.loopBus.gain.linearRampToValueAtTime(1, now + 1.5);

    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.linearRampToValueAtTime(baseMusicTarget * 0.62, now + 0.08);
    this.musicBus.gain.linearRampToValueAtTime(baseMusicTarget, now + 1.5);
  }

  private ensureLoopsRunning(): void {
    (Object.keys(ambienceLoopSamples) as LoopId[]).forEach((loopId) => {
      this.ensureLoopRunning(loopId);
    });
  }

  private ensureLoopRunning(loopId: LoopId): void {
    this.ensureContext();
    if (!this.context || !this.masterGain) {
      return;
    }

    const existing = this.loops[loopId];
    if (existing?.source && existing.gain) {
      return;
    }

    const url = ambienceLoopSamples[loopId];
    const loaded = this.sampleBuffers.get(url);
    if (!loaded) {
      if (!this.sampleBuffers.has(url)) {
        void this.ensureSampleLoaded(url).then((buffer) => {
          if (buffer) {
            this.ensureLoopRunning(loopId);
            this.updateLoopMix();
          }
        });
      }
      return;
    }

    const source = this.context.createBufferSource();
    source.buffer = loaded;
    source.loop = true;

    const gain = this.context.createGain();
    gain.gain.value = 0.0001;

    source.connect(gain);
    if (isMusicLoop(loopId)) {
      if (!this.musicFilter) {
        return;
      }
      gain.connect(this.musicFilter);
    } else {
      if (!this.loopBus) {
        return;
      }
      gain.connect(this.loopBus);
    }

    source.start();
    this.loops[loopId] = { source, gain };
  }

  private updateLoopMix(): void {
    if (!this.context || !this.musicBus || !this.musicFilter) {
      return;
    }

    this.ensureLoopsRunning();
    this.applyStageState();

    const now = this.context.currentTime;
    const musicTarget = this.getMusicBusTarget();
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.linearRampToValueAtTime(musicTarget, now + 0.4);

    this.musicFilter.frequency.cancelScheduledValues(now);
    this.musicFilter.frequency.linearRampToValueAtTime(
      720 + this.valleyProgress * 5200,
      now + 0.45,
    );

    const bloomLift = Math.max(this.valleyProgress - 0.08, 0);
    this.rampLoopGain(
      'musicBed',
      this.settings.musicEnabled ? Math.max(0.18, 0.34 - this.valleyProgress * 0.09) : 0,
    );
    this.rampLoopGain(
      'musicBloom',
      this.settings.musicEnabled ? bloomLift * 0.42 : 0,
    );
    this.rampLoopGain(
      'birds',
      this.settings.musicEnabled
        ? 0.025 + this.valleyProgress * 0.16 + this.environmentLayers.birds * 0.22
        : 0,
    );
    this.rampLoopGain(
      'bees',
      this.settings.musicEnabled ? this.environmentLayers.bees * 0.18 : 0,
    );
    this.rampLoopGain(
      'water',
      this.settings.musicEnabled ? this.environmentLayers.water * 0.12 : 0,
    );
    this.rampLoopGain(
      'windmill',
      this.settings.musicEnabled ? this.environmentLayers.windmill * 0.24 : 0,
    );
    this.rampLoopGain(
      'chimes',
      this.settings.musicEnabled ? this.environmentLayers.chimes * 0.18 : 0,
    );
    this.rampLoopGain(
      'hollow',
      this.settings.musicEnabled ? this.environmentLayers.hollow * 0.24 : 0,
    );
  }

  private rampLoopGain(loopId: LoopId, target: number): void {
    const loop = this.loops[loopId];
    if (!loop?.gain || !this.context) {
      return;
    }

    const now = this.context.currentTime;
    loop.gain.gain.cancelScheduledValues(now);
    loop.gain.gain.linearRampToValueAtTime(target, now + 0.45);
  }

  private async preloadEnabledAudio(): Promise<void> {
    if (!this.context) {
      return;
    }

    const urls = new Set<string>();
    if (this.settings.experimentalVoice) {
      allDialogueSampleUrls.forEach((url) => urls.add(url));
    }
    if (this.settings.experimentalFx) {
      allEffectSampleUrls.forEach((url) => urls.add(url));
    }
    if (this.settings.musicEnabled) {
      allLoopSampleUrls.forEach((url) => urls.add(url));
    }

    await Promise.all([...urls].map((url) => this.ensureSampleLoaded(url)));
  }

  private ensureSampleLoaded(url: string): Promise<AudioBuffer | null> {
    if (!this.context) {
      return Promise.resolve(null);
    }

    if (this.sampleBuffers.has(url)) {
      return Promise.resolve(this.sampleBuffers.get(url) ?? null);
    }

    const inFlight = this.sampleLoads.get(url);
    if (inFlight) {
      return inFlight;
    }

    const request = fetch(url)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return response.arrayBuffer();
      })
      .then((buffer) => this.context!.decodeAudioData(buffer.slice(0)))
      .then((buffer) => {
        this.sampleBuffers.set(url, buffer);
        return buffer;
      })
      .catch((error) => {
        console.warn(`Audio sample failed: ${url}`, error);
        this.sampleBuffers.set(url, null);
        return null;
      })
      .finally(() => {
        this.sampleLoads.delete(url);
      });

    this.sampleLoads.set(url, request);
    return request;
  }

  private getUiNarrationElement(kind: UiNarrationId): HTMLAudioElement {
    const existing = this.uiNarrationPlayers.get(kind);
    if (existing) {
      return existing;
    }

    const player = new Audio(uiNarrationSamples[kind]);
    player.preload = 'auto';
    player.volume = kind === 'intro' ? 0.96 : 0.92;
    player.muted = this.settings.muted;
    this.uiNarrationPlayers.set(kind, player);
    return player;
  }

  private shouldUseSyntheticBed(): boolean {
    if (!this.settings.musicEnabled) {
      return false;
    }

    return !MUSIC_LOOP_IDS.some((loopId) => Boolean(this.loops[loopId]?.source));
  }

  private getMusicBusTarget(): number {
    return this.settings.musicEnabled ? 0.8 + this.valleyProgress * 0.14 : 0;
  }
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function isMusicLoop(loopId: LoopId): loopId is MusicLoopId {
  return MUSIC_LOOP_IDS.some((musicLoopId) => musicLoopId === loopId);
}

function movementGain(kind: MovementCueId): number {
  switch (kind) {
    case 'footstepA':
      return 3.2;
    case 'footstepB':
      return 1.9;
    case 'jump':
      return 0.28;
    case 'land':
      return 2.4;
    case 'dash':
      return 0.4;
  }
}
