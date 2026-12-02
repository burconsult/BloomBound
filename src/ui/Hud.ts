import { browserStorage } from '../core/BrowserStorage';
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

export interface HudObjectiveState {
  kicker: string;
  title: string;
  description: string;
  hint: string;
  progressLabel: string;
  ratio: number;
}

export interface HudRewardState {
  kicker: string;
  title: string;
  copy: string;
  accent: string;
}

export interface HudPanelState {
  title: string;
  stageLabel: string;
  copy: string;
  progressRatio: number;
  progressLabel: string;
  objective: HudObjectiveState;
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
  private readonly playerLine = document.createElement('div');
  private readonly charmLine = document.createElement('div');
  private readonly valleyStatsLine = document.createElement('div');
  private readonly stageChip = document.createElement('div');
  private readonly scoreToggle = document.createElement('button');
  private readonly regionName = document.createElement('div');
  private readonly objective = document.createElement('section');
  private readonly objectiveKicker = document.createElement('div');
  private readonly objectiveTitle = document.createElement('strong');
  private readonly objectiveDescription = document.createElement('div');
  private readonly objectiveHint = document.createElement('div');
  private readonly objectiveProgressLabel = document.createElement('span');
  private readonly objectiveProgressFill = document.createElement('span');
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
  private lastPrompt: string | null = null;
  private readonly helpToggle = document.createElement('button');
  private readonly corner = document.createElement('dialog');
  private readonly portalCopy = document.createElement('div');
  private readonly saveStatus = document.createElement('p');
  private readonly toastLine = document.createElement('div');
  private readonly muteButton = document.createElement('button');
  private readonly resetButton = document.createElement('button');
  private readonly keepsakeButton = document.createElement('button');
  private readonly keepsakeStatus = document.createElement('p');
  private readonly reward = document.createElement('section');
  private readonly rewardKicker = document.createElement('div');
  private readonly rewardTitle = document.createElement('strong');
  private readonly rewardCopy = document.createElement('div');
  private toastTimer = 0;
  private rewardTimer = 0;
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

    this.header.className = 'hud-card hud-header';

    const eyebrowRow = document.createElement('div');
    eyebrowRow.className = 'hud-eyebrow-row';

    const blossom = document.createElement('span');
    blossom.className = 'start-emblem hud-blossom';
    blossom.setAttribute('aria-hidden', 'true');
    blossom.append(...Array.from({ length: 4 }, () => document.createElement('i')));
    this.stageChip.className = 'hud-stage';
    this.scoreToggle.type = 'button';
    this.scoreToggle.className = 'hud-score-toggle';
    this.scoreToggle.setAttribute('aria-controls', 'hud-current-objective');
    this.scoreToggle.addEventListener('click', () => this.setScoreOpen(!this.scoreOpen));
    const location = document.createElement('div');
    location.className = 'hud-location';
    location.append(this.regionName, this.stageChip);
    eyebrowRow.append(blossom, location, this.scoreToggle);

    this.playerLine.className = 'hud-player';
    this.charmLine.className = 'hud-charm-line';
    this.charmLine.textContent = 'Bloom Charms 0 / 18';
    this.valleyStatsLine.className = 'hud-valley-stats';
    this.valleyStatsLine.hidden = true;

    this.regionName.className = 'hud-region';
    this.objective.id = 'hud-current-objective';
    this.objective.className = 'hud-objective';
    this.objective.setAttribute('aria-label', 'Current objective');
    this.objectiveKicker.className = 'hud-objective-kicker';
    this.objectiveTitle.className = 'hud-objective-title';
    this.objectiveDescription.className = 'hud-objective-description';
    this.objectiveHint.className = 'hud-objective-hint';
    const objectiveProgress = document.createElement('div');
    objectiveProgress.className = 'hud-objective-progress';
    objectiveProgress.appendChild(this.objectiveProgressFill);
    const objectiveFooter = document.createElement('div');
    objectiveFooter.className = 'hud-objective-footer';
    objectiveFooter.append(this.objectiveProgressLabel, objectiveProgress);
    this.objective.append(
      this.objectiveKicker,
      this.objectiveTitle,
      this.objectiveDescription,
      this.objectiveHint,
      objectiveFooter,
    );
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
      journey,
      this.regionCopy,
      this.progressLabel,
      progress,
      this.worldTrack,
      this.taskList,
    );

    this.taskList.className = 'hud-tasks';
    this.toastLine.className = 'toast-line';

    this.header.append(eyebrowRow, this.objective);

    this.helpToggle.type = 'button';
    this.helpToggle.className = 'hud-help-toggle';
    this.helpToggle.textContent = 'Guide';
    this.helpToggle.setAttribute('aria-controls', 'hud-guide-panel');
    this.helpToggle.setAttribute('aria-haspopup', 'dialog');
    this.helpToggle.addEventListener('click', () => this.toggleGuide());

    this.saveStatus.textContent = 'This browser can only keep progress while this tab is open.';
    this.saveStatus.hidden = true;
    this.corner.id = 'hud-guide-panel';
    this.corner.className = 'hud-card hud-corner';
    this.corner.setAttribute('aria-labelledby', 'hud-guide-title');
    this.corner.addEventListener('cancel', event => {
      event.preventDefault();
      this.setGuideOpen(false);
    });
    const masthead = document.createElement('header');
    masthead.className = 'hud-guide-heading';
    const guideTitle = document.createElement('h2');
    guideTitle.id = 'hud-guide-title';
    guideTitle.className = 'hud-guide-title';
    guideTitle.textContent = 'Field guide';
    const identity = document.createElement('div');
    identity.className = 'hud-identity';
    identity.append(this.playerLine, this.charmLine);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'hud-guide-close';
    close.setAttribute('aria-label', 'Close field guide');
    close.title = 'Close field guide';
    close.autofocus = true;
    close.addEventListener('click', () => this.setGuideOpen(false));
    masthead.append(guideTitle, identity, close);
    const controls = document.createElement('details');
    controls.className = 'hud-controls';
    const controlTips = this.useTouchControls
      ? [['Stick', 'Move'], ['Drag', 'Look around'], ['Dash', 'Hold to sprint'], ['Jump', 'Leap'], ['Use', 'Interact'], ['Pulse', 'Find a path']]
      : [['WASD', 'Move'], ['Arrows', 'Look around'], ['Shift', 'Hold to sprint'], ['Space', 'Jump'], ['E', 'Interact'], ['Q', 'Find a path']];
    controls.innerHTML = `
      <summary class="hud-details-toggle">Controls</summary>
      <div class="hud-controls-grid">
        ${controlTips.map(([key, action]) => `<div><kbd>${key}</kbd><span>${action}</span></div>`).join('')}
      </div>
      <p class="hud-copy">${this.useTouchControls ? 'Drag the right side of the screen to look around.' : 'Click the scenery to look with the mouse. Press Esc to open or close the guide.'}</p>
      <p class="hud-copy"><strong>Bloom leap.</strong> Find a Bloom Charm, then
        ${this.useTouchControls ? 'tap Jump' : 'press Space'} again in midair.</p>
    `;
    const credits = document.createElement('a');
    credits.className = 'hud-credits-link';
    credits.href = '/credits.html?from=game';
    credits.target = '_blank';
    credits.rel = 'noopener noreferrer';
    credits.textContent = 'About & credits';
    credits.setAttribute('aria-label', 'About & credits (opens in a new tab)');
    this.settingsPanel = new SettingsPanel(settingsStore);

    this.portalCopy.className = 'hud-portal';
    this.portalCopy.textContent = portal.fromPortal
      ? `${portal.username} arrived through a bloom portal.`
      : '';
    this.portalCopy.setAttribute('role', 'note');

    const buttons = document.createElement('div');
    buttons.className = 'hud-buttons';
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', 'Audio and save controls');

    this.muteButton.textContent = 'Mute';
    this.muteButton.type = 'button';
    this.muteButton.className = 'hud-utility-button';
    this.resetButton.textContent = 'Start new game';
    this.resetButton.type = 'button';
    this.resetButton.className = 'hud-reset-button';
    this.resetButton.hidden = true;
    this.keepsakeButton.type = 'button';
    this.keepsakeButton.className = 'hud-keepsake-button';
    this.keepsakeButton.textContent = 'Save a keepsake';
    this.keepsakeButton.hidden = true;
    this.keepsakeStatus.className = 'hud-keepsake-status';
    this.keepsakeStatus.setAttribute('role', 'status');
    buttons.append(this.muteButton, this.resetButton);
    const pages = document.createElement('div');
    pages.className = 'hud-guide-pages';
    pages.append(this.keepsakeButton, this.keepsakeStatus, this.detailsToggle, this.detailsPanel, controls,
      this.settingsPanel.element, this.portalCopy, this.valleyStatsLine, buttons, this.saveStatus, credits);
    this.corner.append(masthead, pages);

    this.prompt.className = 'hud-card hud-prompt is-hidden';
    this.prompt.setAttribute('role', 'status');
    this.prompt.setAttribute('aria-live', 'polite');
    this.prompt.setAttribute('aria-atomic', 'true');

    this.toastLine.setAttribute('role', 'status');
    this.toastLine.setAttribute('aria-live', 'polite');

    this.reward.className = 'hud-reward';
    this.reward.setAttribute('role', 'status');
    this.reward.setAttribute('aria-live', 'polite');
    this.reward.setAttribute('aria-hidden', 'true');
    this.rewardKicker.className = 'hud-reward-kicker';
    this.rewardTitle.className = 'hud-reward-title';
    this.rewardCopy.className = 'hud-reward-copy';
    this.reward.append(this.rewardKicker, this.rewardTitle, this.rewardCopy);

    // The toast stays in the field of view even when the journal is folded.
    this.layer.append(this.header, this.helpToggle, this.corner, this.prompt, this.reward, this.toastLine);
    parent.appendChild(this.layer);
    this.setGuideOpen(false);
    this.setDetailsOpen(true);
    this.setScoreOpen(true);
  }

  onToggleMute(handler: () => void): void {
    this.muteButton.addEventListener('click', handler);
  }

  onReset(handler: (button: HTMLButtonElement) => void): void {
    this.resetButton.hidden = false;
    this.resetButton.addEventListener('click', () => handler(this.resetButton));
  }

  onSaveKeepsake(handler: () => boolean): void {
    this.keepsakeButton.addEventListener('click', () => {
      try {
        this.keepsakeStatus.textContent = handler()
          ? 'Keepsake download started.'
          : 'The image could not be saved. Try again.';
      } catch {
        this.keepsakeStatus.textContent = 'The image could not be saved. Try again.';
      }
    });
  }

  setKeepsakeAvailable(available: boolean): void {
    this.keepsakeButton.hidden = !available;
    if (!available) this.keepsakeStatus.textContent = '';
  }

  onGuideToggle(handler: (open: boolean) => void): void {
    this.guideToggleHandlers.add(handler);
  }

  setMuted(muted: boolean): void {
    this.muteButton.textContent = muted ? 'Turn sound on' : 'Mute sound';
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
      `${visitors} visiting ${stats.totalVisitors === 1 ? 'gardener' : 'gardeners'} · ${completions} ${stats.completions === 1 ? 'valley' : 'valleys'} restored`;
    this.valleyStatsLine.title = `${stats.portalArrivals.toLocaleString()} portal arrivals recorded`;
  }

  updatePanel(state: HudPanelState): void {
    const localRatio = clamp01(state.progressRatio);
    const journeyRatio = clamp01(state.journey.ratio);

    this.regionName.textContent = state.title;
    this.stageChip.textContent = state.stageLabel;
    this.stageChip.dataset.stage = state.stageLabel;
    this.regionCopy.textContent = state.copy;
    this.progressLabel.textContent = state.progressLabel;
    this.progressFill.style.width = `${localRatio * 100}%`;
    this.objectiveKicker.textContent = state.objective.kicker;
    this.objectiveTitle.textContent = state.objective.title;
    this.objectiveDescription.textContent = state.objective.description;
    this.objectiveHint.textContent = state.objective.hint;
    this.objectiveProgressLabel.textContent = state.objective.progressLabel;
    this.objectiveProgressFill.style.width =
      `${clamp01(state.objective.ratio) * 100}%`;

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
        node.dataset.world = world.id;
        node.style.setProperty('--world-accent', world.accent);

        const art = document.createElement('span');
        art.className = 'hud-world-art';
        art.setAttribute('aria-hidden', 'true');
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

        node.append(art, label, stage, meter);
        return node;
      }),
    );

    this.taskList.replaceChildren(
      ...state.lines.map((line) => {
        const item = document.createElement('li');
        item.className = `hud-task-item is-${line.tone}`;
        const dot = document.createElement('span');
        dot.className = 'hud-task-dot';
        dot.textContent = line.tone === 'done' ? '✓' : line.tone === 'active' ? '›' : '·';
        dot.setAttribute('aria-hidden', 'true');
        const status = document.createElement('span');
        status.className = 'hud-reader-text';
        status.textContent = line.tone === 'done' ? 'Complete. ' : line.tone === 'active' ? 'Next. ' : 'Upcoming. ';
        const text = document.createElement('span');
        text.className = 'hud-task-text';
        text.textContent = line.text;
        item.append(dot, status, text);
        return item;
      }),
    );
  }

  setPrompt(text: string | null): void {
    if (this.lastPrompt === text) return;
    this.lastPrompt = text;
    this.prompt.replaceChildren();
    this.prompt.classList.toggle('is-hidden', !text);
    if (!text) return;

    if (text.startsWith('E ')) {
      const key = document.createElement('kbd');
      key.textContent = this.useTouchControls ? 'Use' : 'E';
      this.prompt.append(key, document.createTextNode(text.slice(2)));
    } else {
      this.prompt.textContent = text;
    }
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

  resetJourney(): void {
    window.clearTimeout(this.toastTimer);
    window.clearTimeout(this.rewardTimer);
    this.toastLine.textContent = '';
    this.reward.classList.remove('is-visible');
    this.reward.setAttribute('aria-hidden', 'true');
    this.setGuideOpen(false);
    this.setDetailsOpen(true);
    this.setScoreOpen(true);
  }

  showReward(state: HudRewardState): void {
    const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(state.accent)
      ? state.accent
      : '#f0c56b';
    this.reward.style.setProperty('--reward-accent', safeAccent);
    this.rewardKicker.textContent = state.kicker;
    this.rewardTitle.textContent = state.title;
    this.rewardCopy.textContent = state.copy;
    this.reward.classList.add('is-visible');
    this.reward.setAttribute('aria-hidden', 'false');
    window.clearTimeout(this.rewardTimer);
    this.rewardTimer = window.setTimeout(() => {
      this.reward.classList.remove('is-visible');
      this.reward.setAttribute('aria-hidden', 'true');
    }, 4200);
  }

  dispose(): void {
    window.clearTimeout(this.toastTimer);
    window.clearTimeout(this.rewardTimer);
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
    this.layer.classList.toggle('guide-open', open);
    if (open && !this.corner.open) this.corner.showModal();
    if (!open && this.corner.open) this.corner.close();
    this.keepsakeStatus.textContent = '';
    this.saveStatus.hidden = !browserStorage.temporary;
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
    this.detailsToggle.textContent = 'Restoration journal';
    this.detailsToggle.setAttribute('aria-expanded', String(open));
  }

  private setScoreOpen(open: boolean): void {
    this.scoreOpen = open;
    this.header.classList.toggle('is-score-collapsed', !open);
    this.scoreToggle.classList.toggle('is-open', open);
    const label = open ? 'Hide current objective' : 'Show current objective';
    this.scoreToggle.setAttribute('aria-label', label);
    this.scoreToggle.title = label;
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
