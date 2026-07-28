import type { PortalContext } from '../utils/url';
import { prefersTouchControls } from '../utils/device';
import type { SettingsStore } from '../core/SettingsStore';
import { SettingsPanel } from './SettingsPanel';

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
  private readonly useTouchControls = prefersTouchControls();
  private readonly header = document.createElement('section');
  private readonly mobilePanel = document.createElement('section');
  private readonly playerLine = document.createElement('div');
  private readonly charmLine = document.createElement('div');
  private readonly valleyStatsLine = document.createElement('div');
  private readonly stageChip = document.createElement('div');
  private readonly scoreToggle = document.createElement('button');
  private readonly regionName = document.createElement('div');
  private readonly regionCopy = document.createElement('div');
  private readonly progressLabel = document.createElement('div');
  private readonly progressFill = document.createElement('span');
  private readonly journeyRing = document.createElement('div');
  private readonly journeyPercent = document.createElement('strong');
  private readonly journeyLabel = document.createElement('span');
  private readonly journeyStats = document.createElement('div');
  private readonly detailsToggle = document.createElement('button');
  private readonly detailsPanel = document.createElement('div');
  private readonly worldTrack = document.createElement('div');
  private readonly taskList = document.createElement('ul');
  private readonly prompt = document.createElement('div');
  private readonly helpToggle = document.createElement('button');
  private readonly corner = document.createElement('section');
  private readonly portalCopy = document.createElement('div');
  private readonly toastLine = document.createElement('div');
  private readonly muteButton = document.createElement('button');
  private readonly resetButton = document.createElement('button');
  private toastTimer = 0;
  private helpOpen = false;
  private detailsOpen = false;
  private scoreOpen = true;
  private readonly guideToggleHandlers = new Set<(open: boolean) => void>();
  private readonly settingsPanel: SettingsPanel;

  constructor(
    parent: HTMLElement,
    portal: PortalContext,
    settingsStore: SettingsStore,
  ) {
    this.layer.className = 'hud-layer';

    this.header.id = this.useTouchControls ? 'hud-mobile-score' : 'hud-score-panel';
    this.header.className = this.useTouchControls
      ? 'hud-mobile-score'
      : 'hud-card hud-header';

    const eyebrowRow = document.createElement('div');
    eyebrowRow.className = 'hud-eyebrow-row';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'hud-title';
    eyebrow.textContent = 'Bloom Atlas';
    this.stageChip.className = 'hud-stage';
    this.scoreToggle.type = 'button';
    this.scoreToggle.className = 'hud-score-toggle';
    this.scoreToggle.setAttribute('aria-controls', 'hud-score-panel');
    this.scoreToggle.addEventListener('click', () => {
      this.setScoreOpen(!this.scoreOpen);
    });
    eyebrowRow.append(eyebrow, this.stageChip);
    if (!this.useTouchControls) {
      eyebrowRow.append(this.scoreToggle);
    }

    this.playerLine.className = 'hud-player';
    this.charmLine.className = 'hud-charm-line';
    this.charmLine.textContent = 'Bloom Charms 0 / 18';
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
    journeyBody.append(this.journeyStats);
    journey.append(this.journeyRing, journeyBody);

    this.detailsToggle.type = 'button';
    this.detailsToggle.className = 'hud-details-toggle';
    this.detailsToggle.setAttribute('aria-controls', 'hud-details-panel');
    this.detailsToggle.addEventListener('click', () => {
      this.setDetailsOpen(!this.detailsOpen);
    });

    this.detailsPanel.id = 'hud-details-panel';
    this.detailsPanel.className = 'hud-details-panel is-collapsed';
    this.detailsPanel.append(
      this.regionCopy,
      this.progressLabel,
      progress,
      this.worldTrack,
      this.taskList,
    );

    this.taskList.className = 'hud-tasks';
    this.toastLine.className = 'toast-line';

    this.header.append(
      eyebrowRow,
      this.playerLine,
      this.charmLine,
      this.valleyStatsLine,
      this.regionName,
      journey,
      this.detailsToggle,
      this.detailsPanel,
      this.toastLine,
    );

    this.helpToggle.type = 'button';
    this.helpToggle.className = 'hud-help-toggle';
    this.helpToggle.setAttribute(
      'aria-controls',
      this.useTouchControls ? 'hud-mobile-panel' : 'hud-guide-panel',
    );
    this.helpToggle.addEventListener('click', () => {
      this.setGuideOpen(!this.helpOpen);
    });

    this.corner.id = 'hud-guide-panel';
    this.corner.className = 'hud-card hud-corner is-collapsed';
    const controlTips = this.useTouchControls
      ? [
          'Move Pad',
          'Drag Look',
          'Dash Hold',
          'Jump',
          'Use',
          'Pulse',
          'Guide',
        ]
      : [
          'WASD Move',
          'Mouse Look',
          'Shift Dash',
          'Space Jump',
          'E Tend',
          'Q Pulse',
          'Esc UI',
        ];
    this.corner.innerHTML = `
      <div class="hud-title">Guide</div>
      <div class="hud-corner-copy">
        Follow the portal arches, listen for guide memories, and use your pulse when the next care action is unclear.
      </div>
      <div class="hud-controls-grid">
        ${controlTips.map((tip) => `<span class="hud-control-chip">${tip}</span>`).join('')}
      </div>
      <a class="hud-credits-link" href="/credits.html" target="_blank" rel="noreferrer">Game Credits</a>
    `;

    this.mobilePanel.id = 'hud-mobile-panel';
    this.mobilePanel.className = 'hud-card hud-mobile-panel is-collapsed';
    const mobileGuide = document.createElement('div');
    mobileGuide.className = 'hud-mobile-guide';
    mobileGuide.innerHTML = `
      <div class="hud-title">Guide</div>
      <div class="hud-corner-copy">
        Follow the portal arches, listen for guide memories, and use your pulse when the next care action is unclear.
      </div>
      <div class="hud-controls-grid">
        ${controlTips.map((tip) => `<span class="hud-control-chip">${tip}</span>`).join('')}
      </div>
      <a class="hud-credits-link" href="/credits.html" target="_blank" rel="noreferrer">Game Credits</a>
    `;
    this.settingsPanel = new SettingsPanel(settingsStore);

    this.portalCopy.className = 'hud-portal';
    this.portalCopy.textContent = portal.fromPortal
      ? `Portal arrival detected for ${portal.username}.`
      : 'Heart Grove and four pocket worlds are waiting beyond the bloom arches.';
    this.portalCopy.setAttribute('role', 'note');

    const buttons = document.createElement('div');
    buttons.className = 'hud-buttons';
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', 'Audio and save controls');

    this.muteButton.textContent = 'Mute';
    this.muteButton.type = 'button';
    this.muteButton.className = 'hud-utility-button';
    this.muteButton.setAttribute('aria-label', 'Mute or unmute all audio');
    this.resetButton.textContent = 'Reset Save';
    this.resetButton.type = 'button';
    this.resetButton.className = 'hud-reset-button';
    this.resetButton.setAttribute('aria-label', 'Reset local save progress');
    buttons.append(this.muteButton, this.resetButton);
    if (this.useTouchControls) {
      this.mobilePanel.append(
        this.header,
        mobileGuide,
        this.settingsPanel.element,
        this.portalCopy,
        buttons,
      );
    } else {
      this.corner.append(this.settingsPanel.element, this.portalCopy, buttons);
    }

    this.prompt.className = 'hud-card hud-prompt is-hidden';
    this.prompt.setAttribute('role', 'status');
    this.prompt.setAttribute('aria-live', 'polite');
    this.prompt.setAttribute('aria-atomic', 'true');

    this.toastLine.setAttribute('role', 'status');
    this.toastLine.setAttribute('aria-live', 'polite');

    if (this.useTouchControls) {
      this.layer.append(this.helpToggle, this.mobilePanel, this.prompt);
    } else {
      this.layer.append(this.header, this.helpToggle, this.corner, this.prompt);
    }
    parent.appendChild(this.layer);
    this.setGuideOpen(false);
    this.setDetailsOpen(false);
    if (!this.useTouchControls) {
      this.setScoreOpen(true);
    }
  }

  onToggleMute(handler: () => void): void {
    this.muteButton.addEventListener('click', handler);
  }

  onReset(handler: () => void): void {
    this.resetButton.addEventListener('click', handler);
  }

  onGuideToggle(handler: (open: boolean) => void): void {
    this.guideToggleHandlers.add(handler);
  }

  setMuted(muted: boolean): void {
    this.muteButton.textContent = muted ? 'Unmute' : 'Mute';
    this.muteButton.setAttribute('aria-pressed', String(muted));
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
    this.settingsPanel.dispose();
    this.layer.remove();
  }

  get isGuideOpen(): boolean {
    return this.helpOpen;
  }

  toggleGuide(): boolean {
    this.setGuideOpen(!this.helpOpen);
    return this.helpOpen;
  }

  private setGuideOpen(open: boolean): void {
    const changed = this.helpOpen !== open;
    this.helpOpen = open;
    const panel = this.useTouchControls ? this.mobilePanel : this.corner;
    panel.classList.toggle('is-collapsed', !open);
    panel.setAttribute('aria-hidden', String(!open));
    panel.toggleAttribute('inert', !open);
    this.helpToggle.classList.toggle('is-open', open);
    this.helpToggle.textContent = open
      ? this.useTouchControls
        ? 'Close'
        : 'Hide Guide'
      : 'Guide';
    this.helpToggle.setAttribute('aria-expanded', String(open));

    if (changed) {
      this.guideToggleHandlers.forEach((handler) => handler(open));
    }
  }

  private setDetailsOpen(open: boolean): void {
    this.detailsOpen = open;
    this.detailsPanel.classList.toggle('is-collapsed', !open);
    this.detailsPanel.setAttribute('aria-hidden', String(!open));
    this.detailsToggle.classList.toggle('is-open', open);
    this.detailsToggle.textContent = open ? 'Hide Details' : 'Details';
    this.detailsToggle.setAttribute('aria-expanded', String(open));
  }

  private setScoreOpen(open: boolean): void {
    this.scoreOpen = open;
    this.header.classList.toggle('is-score-collapsed', !open);
    this.scoreToggle.classList.toggle('is-open', open);
    this.scoreToggle.textContent = open ? 'Hide' : 'Score';
    this.scoreToggle.setAttribute('aria-expanded', String(open));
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
