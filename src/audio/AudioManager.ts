import { dialogueVoiceSamples, effectSamples } from '../content/audioSamples';
import type { SettingsStore } from '../core/SettingsStore';
import type { RegionStage, TaskKind } from '../world/types';

const DIALOGUE_SAMPLE_URLS = Object.values(dialogueVoiceSamples).flatMap((entry) =>
  Object.values(entry),
);
const EFFECT_SAMPLE_URLS = Object.values(effectSamples);

export class AudioManager {
  private readonly settings;
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;
  private readonly sampleBuffers = new Map<string, AudioBuffer | null>();
  private readonly sampleLoads = new Map<string, Promise<AudioBuffer | null>>();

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

  activate(): void {
    if (!this.context) {
      this.context = new AudioContext();
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.settings.muted ? 0 : 0.16;
      this.masterGain.connect(this.context.destination);

      this.ambientGain = this.context.createGain();
      this.ambientGain.gain.value = 0.05;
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

    if (this.context.state === 'suspended') {
      void this.context.resume();
    }

    void this.preloadExperimentalAudio();
  }

  toggleMute(): boolean {
    this.settings.muted = !this.settings.muted;
    this.settingsStore.save(this.settings);

    if (this.masterGain) {
      this.masterGain.gain.value = this.settings.muted ? 0 : 0.16;
    }

    return this.settings.muted;
  }

  toggleExperimentalVoice(): boolean {
    this.settings.experimentalVoice = !this.settings.experimentalVoice;
    this.settingsStore.save(this.settings);
    void this.preloadExperimentalAudio();
    return this.settings.experimentalVoice;
  }

  toggleExperimentalFx(): boolean {
    this.settings.experimentalFx = !this.settings.experimentalFx;
    this.settingsStore.save(this.settings);
    void this.preloadExperimentalAudio();
    return this.settings.experimentalFx;
  }

  applyStage(stage: RegionStage): void {
    this.activate();
    if (!this.droneA || !this.droneB || !this.ambientGain || !this.context) {
      return;
    }

    const target =
      stage === 'blighted'
        ? { a: 146, b: 220, gain: 0.035 }
        : stage === 'awakening'
          ? { a: 174, b: 261, gain: 0.05 }
          : { a: 196, b: 294, gain: 0.075 };

    this.droneA.frequency.linearRampToValueAtTime(target.a, this.context.currentTime + 0.35);
    this.droneB.frequency.linearRampToValueAtTime(target.b, this.context.currentTime + 0.35);
    this.ambientGain.gain.linearRampToValueAtTime(target.gain, this.context.currentTime + 0.35);
  }

  playPlantTone(): void {
    if (this.experimentalFx && this.playSample(effectSamples.plant, 0.52)) {
      return;
    }

    this.playTone(523.25, 0.18, 'triangle', 0.12);
    this.playTone(659.25, 0.26, 'sine', 0.08);
  }

  playRepairTone(): void {
    if (this.experimentalFx && this.playSample(effectSamples.repair, 0.48)) {
      return;
    }

    this.playTone(220, 0.22, 'square', 0.1);
    this.playTone(329.63, 0.28, 'triangle', 0.08);
  }

  playReleaseTone(): void {
    if (this.experimentalFx && this.playSample(effectSamples.release, 0.58)) {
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
    if (this.experimentalFx && this.playSample(effectSamples.pulse, 0.46)) {
      return;
    }

    this.playTone(440, 0.1, 'triangle', 0.06);
  }

  playDialogueVoice(speakerId: string, line: string): boolean {
    if (!this.experimentalVoice) {
      return false;
    }

    return this.playSample(dialogueVoiceSamples[speakerId]?.[line], 0.72);
  }

  playDialogueLine(speakerId: string, line: string): void {
    if (!this.playDialogueVoice(speakerId, line)) {
      this.playVoiceTone();
    }
  }

  playTaskCue(kind: TaskKind): void {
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
        this.playPulseTone();
        break;
      case 'listen':
        this.playPulseTone();
        break;
    }
  }

  playRegionBloomCue(): void {
    this.playPulseTone();
  }

  private playTone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
  ): void {
    this.activate();
    if (!this.context || !this.masterGain || this.settings.muted) {
      return;
    }

    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;

    const gain = this.context.createGain();
    gain.gain.value = 0.0001;
    oscillator.connect(gain);
    gain.connect(this.masterGain);

    const now = this.context.currentTime;
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  private playSample(url: string | undefined, gainValue: number): boolean {
    this.activate();
    if (!url || !this.context || !this.masterGain || this.settings.muted) {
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
    gain.connect(this.masterGain);
    source.start();
    return true;
  }

  private async preloadExperimentalAudio(): Promise<void> {
    if (!this.context) {
      return;
    }

    const urls = new Set<string>();
    if (this.settings.experimentalVoice) {
      DIALOGUE_SAMPLE_URLS.forEach((url) => urls.add(url));
    }
    if (this.settings.experimentalFx) {
      EFFECT_SAMPLE_URLS.forEach((url) => urls.add(url));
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
        console.warn(`Experimental audio sample failed: ${url}`, error);
        this.sampleBuffers.set(url, null);
        return null;
      })
      .finally(() => {
        this.sampleLoads.delete(url);
      });

    this.sampleLoads.set(url, request);
    return request;
  }
}
