import type { PortalContext } from '../utils/url';

type HudTone = 'done' | 'active' | 'idle';

export interface HudJourneyStat {
  label: string;
  value: string;
  detail: string;
  tone: HudTone;
}

export interface HudWorldProgress {
  id: string;
  label: string;
  accent: string;
  ratio: number;
  stage: string;
  tone: HudTone;
}

export interface HudJourneyState {
  ratio: number;
  label: string;
  stats: HudJourneyStat[];
  worlds: HudWorldProgress[];
}

export interface HudPanelState {
  title: string;
  stageLabel: string;
  copy: string;
  progressRatio: number;
  progressLabel: string;
  journey: HudJourneyState;
  lines: Array<{
    text: string;
    tone: HudTone;
  }>;
}

export interface HudPublicStats {
  totalVisitors: number;
  portalArrivals: number;
  completions: number;
}

export class Hud {
  private readonly layer = document.createElement('div');
  private readonly playerLine = document.createElement('div');
  private readonly charmLine = document.createElement('div');
  private readonly valleyStatsLine = document.createElement('div');
  private readonly stageChip = document.createElement('div');
  private readonly regionName = document.createElement('div');
  private readonly regionCopy = document.createElement('div');
  private readonly progressLabel = document.createElement('div');
  private readonly progressFill = document.createElement('span');
  private readonly journeyRing = document.createElement('div');
  private readonly journeyPercent = document.createElement('strong');
  private readonly journeyLabel = document.createElement('span');
  private readonly journeyStats = document.createElement('div');
  private readonly worldTrack = document.createElement('div');
  private readonly taskList = document.createElement('ul');
  private readonly prompt = document.createElement('div');
  private readonly helpToggle = document.createElement('button');
  private readonly corner = document.createElement('section');
  private readonly portalCopy = document.createElement('div');
  private readonly toastLine = document.createElement('div');
  private readonly musicButton = document.createElement('button');
  private readonly voiceButton = document.createElement('button');
  private readonly fxButton = document.createElement('button');
  private readonly muteButton = document.createElement('button');
  private readonly resetButton = document.createElement('button');
  private toastTimer = 0;
  private helpOpen = false;

  constructor(parent: HTMLElement, portal: PortalContext) {
    this.layer.className = 'hud-layer';

    const header = document.createElement('section');
    header.className = 'hud-card hud-header';

    const eyebrowRow = document.createElement('div');
    eyebrowRow.className = 'hud-eyebrow-row';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'hud-title';
    eyebrow.textContent = 'Gilded Bloom Atlas';
    this.stageChip.className = 'hud-stage';
    eyebrowRow.append(eyebrow, this.stageChip);

    this.playerLine.className = 'hud-player';
    this.charmLine.className = 'hud-charm-line';
    this.charmLine.textContent = 'Bloom Charms 0 / 13';
    this.valleyStatsLine.className = 'hud-valley-stats';
    this.valleyStatsLine.hidden = true;

    this.regionName.className = 'hud-region';
    this.regionCopy.className = 'hud-copy';
    this.progressLabel.className = 'hud-progress-label';

    const progress = document.createElement('div');
    progress.className = 'hud-progress';
    progress.appendChild(this.progressFill);

    const journey = document.createElement('section');
    journey.className = 'hud-journey';
    journey.setAttribute('aria-label', 'Journey progress');

    this.journeyRing.className = 'hud-journey-ring';
    this.journeyRing.style.setProperty('--journey-angle', '0deg');
    this.journeyPercent.className = 'hud-journey-percent';
    this.journeyPercent.textContent = '0%';
    this.journeyLabel.className = 'hud-journey-label';
    this.journeyLabel.textContent = 'Journey wake';
    this.journeyRing.append(this.journeyPercent, this.journeyLabel);

    const journeyBody = document.createElement('div');
    journeyBody.className = 'hud-journey-body';
    this.journeyStats.className = 'hud-journey-stats';
    this.worldTrack.className = 'hud-world-track';
    journeyBody.append(this.journeyStats, this.worldTrack);
    journey.append(this.journeyRing, journeyBody);

    this.taskList.className = 'hud-tasks';
    this.toastLine.className = 'toast-line';

    header.append(
      eyebrowRow,
      this.playerLine,
      this.charmLine,
      this.valleyStatsLine,
      this.regionName,
      this.regionCopy,
      journey,
      this.progressLabel,
      progress,
      this.taskList,
      this.toastLine,
    );

    this.helpToggle.type = 'button';
    this.helpToggle.className = 'hud-help-toggle';
    this.helpToggle.setAttribute('aria-controls', 'hud-guide-panel');
    this.helpToggle.addEventListener('click', () => {
      this.setGuideOpen(!this.helpOpen);
    });

    this.corner.id = 'hud-guide-panel';
    this.corner.className = 'hud-card hud-corner is-collapsed';
    this.corner.innerHTML = `
      <div class="hud-title">Guide & Settings</div>
      <div class="hud-corner-copy">
        Follow the portal arches, listen for guide memories, use your pulse when the next care action is unclear, and compare audio options without leaving the scene.
      </div>
      <div class="hud-controls-grid">
        <span class="hud-control-chip">WASD Move</span>
        <span class="hud-control-chip">Mouse Look</span>
        <span class="hud-control-chip">Shift Dash</span>
        <span class="hud-control-chip">Space Jump</span>
        <span class="hud-control-chip">E Tend</span>
        <span class="hud-control-chip">Q Pulse</span>
      </div>
    `;

    this.portalCopy.className = 'hud-portal';
    this.portalCopy.textContent = portal.fromPortal
      ? `Portal arrival detected for ${portal.username}.`
      : 'Heart Grove and all four portal worlds are playable in this build.';
    this.portalCopy.setAttribute('role', 'note');

    const buttons = document.createElement('div');
    buttons.className = 'hud-buttons';
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', 'Audio and save controls');

    this.musicButton.type = 'button';
    this.musicButton.className = 'hud-toggle-button';
    this.musicButton.setAttribute('aria-label', 'Toggle adaptive background music and ambience');
    this.musicButton.textContent = 'Music: On';
    this.voiceButton.textContent = 'Voices: Synth';
    this.voiceButton.type = 'button';
    this.voiceButton.className = 'hud-toggle-button';
    this.voiceButton.setAttribute('aria-label', 'Toggle experimental dialogue voices');
    this.fxButton.textContent = 'FX: Synth';
    this.fxButton.type = 'button';
    this.fxButton.className = 'hud-toggle-button';
    this.fxButton.setAttribute('aria-label', 'Toggle experimental sound effects');
    this.muteButton.textContent = 'Mute';
    this.muteButton.type = 'button';
    this.muteButton.className = 'hud-utility-button';
    this.muteButton.setAttribute('aria-label', 'Mute or unmute all audio');
    this.resetButton.textContent = 'Reset Save';
    this.resetButton.type = 'button';
    this.resetButton.className = 'hud-reset-button';
    this.resetButton.setAttribute('aria-label', 'Reset local save progress');
    buttons.append(
      this.musicButton,
      this.voiceButton,
      this.fxButton,
      this.muteButton,
      this.resetButton,
    );
    this.corner.append(this.portalCopy, buttons);

    this.prompt.className = 'hud-card hud-prompt is-hidden';
    this.prompt.setAttribute('role', 'status');
    this.prompt.setAttribute('aria-live', 'polite');
    this.prompt.setAttribute('aria-atomic', 'true');

    this.toastLine.setAttribute('role', 'status');
    this.toastLine.setAttribute('aria-live', 'polite');

    this.layer.append(header, this.helpToggle, this.corner, this.prompt);
    parent.appendChild(this.layer);
    this.setGuideOpen(false);
  }

  onToggleMute(handler: () => void): void {
    this.muteButton.addEventListener('click', handler);
  }

  onToggleMusic(handler: () => void): void {
    this.musicButton.addEventListener('click', handler);
  }

  onToggleExperimentalVoice(handler: () => void): void {
    this.voiceButton.addEventListener('click', handler);
  }

  onToggleExperimentalFx(handler: () => void): void {
    this.fxButton.addEventListener('click', handler);
  }

  onReset(handler: () => void): void {
    this.resetButton.addEventListener('click', handler);
  }

  setMuted(muted: boolean): void {
    this.muteButton.textContent = muted ? 'Unmute' : 'Mute';
    this.muteButton.setAttribute('aria-pressed', String(muted));
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicButton.textContent = enabled ? 'Music: On' : 'Music: Off';
    this.musicButton.setAttribute('aria-pressed', String(enabled));
    this.musicButton.title = enabled
      ? 'Adaptive music and ambience are enabled'
      : 'Adaptive music and ambience are disabled';
  }

  setExperimentalVoiceEnabled(enabled: boolean): void {
    this.voiceButton.textContent = enabled ? 'Voices: AI' : 'Voices: Synth';
    this.voiceButton.setAttribute('aria-pressed', String(enabled));
    this.voiceButton.title = enabled
      ? 'AI dialogue voices are enabled'
      : 'Dialogue uses synth fallback cues';
  }

  setExperimentalFxEnabled(enabled: boolean): void {
    this.fxButton.textContent = enabled ? 'FX: AI' : 'FX: Synth';
    this.fxButton.setAttribute('aria-pressed', String(enabled));
    this.fxButton.title = enabled
      ? 'AI-generated sound effects are enabled'
      : 'Sound effects use synth fallback cues';
  }

  setPlayerInfo(name: string, color: string): void {
    const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#cccccc';
    this.layer.style.setProperty('--hud-accent', safeColor);
    const swatch = document.createElement('span');
    swatch.className = 'hud-player-swatch';
    swatch.style.background = safeColor;
    this.playerLine.replaceChildren(swatch, document.createTextNode(name));
  }

  setCharmCount(collected: number, total: number): void {
    this.charmLine.textContent = `Bloom Charms ${collected} / ${total}`;
  }

  setPublicStats(stats: HudPublicStats | null): void {
    if (!stats) {
      this.valleyStatsLine.hidden = true;
      this.valleyStatsLine.textContent = '';
      return;
    }

    const visitors = formatCount(stats.totalVisitors);
    const completions = formatCount(stats.completions);
    this.valleyStatsLine.hidden = false;
    this.valleyStatsLine.textContent =
      `${visitors} players have visited the valley • ${completions} restorations`;
    this.valleyStatsLine.title = `${stats.portalArrivals.toLocaleString()} portal arrivals recorded`;
  }

  updatePanel(state: HudPanelState): void {
    const localRatio = clamp01(state.progressRatio);
    const journeyRatio = clamp01(state.journey.ratio);

    this.regionName.textContent = state.title;
    this.stageChip.textContent = state.stageLabel;
    this.regionCopy.textContent = state.copy;
    this.progressLabel.textContent = state.progressLabel;
    this.progressFill.style.width = `${localRatio * 100}%`;

    this.journeyRing.style.setProperty('--journey-angle', `${journeyRatio * 360}deg`);
    this.journeyPercent.textContent = `${Math.round(journeyRatio * 100)}%`;
    this.journeyLabel.textContent = state.journey.label;
    this.journeyStats.replaceChildren(
      ...state.journey.stats.map((stat) => {
        const item = document.createElement('div');
        item.className = `hud-journey-stat is-${stat.tone}`;

        const value = document.createElement('strong');
        value.textContent = stat.value;
        const label = document.createElement('span');
        label.textContent = stat.label;
        const detail = document.createElement('small');
        detail.textContent = stat.detail;

        item.append(value, label, detail);
        return item;
      }),
    );
    this.worldTrack.replaceChildren(
      ...state.journey.worlds.map((world) => {
        const node = document.createElement('div');
        node.className = `hud-world-node is-${world.tone}`;
        node.style.setProperty('--world-accent', world.accent);

        const orb = document.createElement('span');
        orb.className = 'hud-world-orb';
        const label = document.createElement('span');
        label.className = 'hud-world-label';
        label.textContent = world.label;
        const stage = document.createElement('span');
        stage.className = 'hud-world-stage';
        stage.textContent = world.stage;
        const meter = document.createElement('span');
        meter.className = 'hud-world-meter';
        const fill = document.createElement('span');
        fill.style.width = `${clamp01(world.ratio) * 100}%`;
        meter.appendChild(fill);

        node.append(orb, label, stage, meter);
        return node;
      }),
    );

    this.taskList.replaceChildren(
      ...state.lines.map((line) => {
        const item = document.createElement('li');
        item.className = `hud-task-item is-${line.tone}`;
        const dot = document.createElement('span');
        dot.className = 'hud-task-dot';
        const text = document.createElement('span');
        text.className = 'hud-task-text';
        text.textContent = line.text;
        item.append(dot, text);
        return item;
      }),
    );
  }

  setPrompt(text: string | null): void {
    if (!text) {
      this.prompt.textContent = '';
      this.prompt.classList.add('is-hidden');
      return;
    }

    this.prompt.textContent = text;
    this.prompt.classList.remove('is-hidden');
  }

  setPortalMessage(text: string | null): void {
    if (text) {
      this.portalCopy.textContent = text;
    }
  }

  setToast(text: string): void {
    this.toastLine.textContent = text;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastLine.textContent = '';
    }, 2600);
  }

  dispose(): void {
    window.clearTimeout(this.toastTimer);
    this.layer.remove();
  }

  private setGuideOpen(open: boolean): void {
    this.helpOpen = open;
    this.corner.classList.toggle('is-collapsed', !open);
    this.corner.setAttribute('aria-hidden', String(!open));
    this.helpToggle.classList.toggle('is-open', open);
    this.helpToggle.textContent = open ? 'Hide Guide' : 'Guide';
    this.helpToggle.setAttribute('aria-expanded', String(open));
  }
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function formatCount(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}m`;
  }
  if (value >= 10_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`;
  }
  return value.toLocaleString();
}
