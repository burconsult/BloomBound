import type { SettingsStore } from '../core/SettingsStore';
import type { RegionStage } from '../world/types';

export class AudioManager {
  private readonly settings;
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;

  constructor(private readonly settingsStore: SettingsStore) {
    this.settings = this.settingsStore.load();
  }

  get muted(): boolean {
    return this.settings.muted;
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
  }

  toggleMute(): boolean {
    this.settings.muted = !this.settings.muted;
    this.settingsStore.save(this.settings);

    if (this.masterGain) {
      this.masterGain.gain.value = this.settings.muted ? 0 : 0.16;
    }

    return this.settings.muted;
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
    this.playTone(523.25, 0.18, 'triangle', 0.12);
    this.playTone(659.25, 0.26, 'sine', 0.08);
  }

  playRepairTone(): void {
    this.playTone(220, 0.22, 'square', 0.1);
    this.playTone(329.63, 0.28, 'triangle', 0.08);
  }

  playReleaseTone(): void {
    this.playTone(392, 0.14, 'triangle', 0.12);
    this.playTone(523.25, 0.24, 'triangle', 0.1);
    this.playTone(784, 0.32, 'sine', 0.06);
  }

  playVoiceTone(): void {
    this.playTone(311.13, 0.11, 'sine', 0.04);
  }

  playPulseTone(): void {
    this.playTone(440, 0.1, 'triangle', 0.06);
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
}
