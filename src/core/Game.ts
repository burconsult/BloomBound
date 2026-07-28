import { MathUtils, Vector3 } from 'three';
import { EventBus } from './EventBus';
import { Input } from './Input';
import {
  ProfileStore,
  normalizePlayerProfile,
  type PlayerProfile,
} from './ProfileStore';
import { Time } from './Time';
import type { GameEvents } from './GameEvents';
import { Renderer } from '../render/Renderer';
import { BloomReactionSystem } from '../render/BloomReactionSystem';
import { CameraRig } from '../player/CameraRig';
import { InteractionSensor } from '../player/InteractionSensor';
import { PlayerController } from '../player/PlayerController';
import { TraversalCollisionSystem } from '../player/TraversalCollisionSystem';
import { SettingsStore } from './SettingsStore';
import { PerformanceMonitor } from './PerformanceMonitor';
import {
  GameAnalytics,
  type PublicStats,
} from './Analytics';
import { AudioManager } from '../audio/AudioManager';
import { DialoguePanel } from '../ui/DialoguePanel';
import { Hud } from '../ui/Hud';
import type { HudPanelState } from '../ui/Hud';
import { IntroOverlay } from '../ui/IntroOverlay';
import { MobileControls } from '../ui/MobileControls';
import { PortalFarewellOverlay } from '../ui/PortalFarewellOverlay';
import { CompletionNotice } from '../ui/CompletionNotice';
import {
  downloadSouvenirCard,
  type SouvenirCardData,
} from '../ui/SouvenirCard';
import { PortalSystem } from '../world/PortalSystem';
import { RegionController } from '../world/RegionController';
import { WorldState } from '../world/WorldState';
import type {
  Interactable,
  PortalTransitionKind,
  PortalTransitionOptions,
} from '../entities/Interactable';
import type { RegionStage } from '../world/types';
import type { SettingsData } from '../world/types';
import type { GameWorldMode } from '../render/SceneFactory';
import type { GameSceneId, SceneRuntime } from '../render/regions/types';
import {
  CREATURE_CARE_GOAL,
  CREATURE_CARE_TASK_IDS,
  WILDLIFE_INTERACTION_IDS,
} from '../content/journeyCounters';

export type SceneRuntimeFactory = (
  world: WorldState,
  portal: PortalSystem,
  sceneId?: GameSceneId,
) => SceneRuntime;

export interface GameOptions {
  worldMode: GameWorldMode;
  sceneRuntimeFactory: SceneRuntimeFactory;
}

const INTERACTION_FOCUS_HOLD_SECONDS = 3.2;
const ACTIVE_SPEAKER_FOCUS_RANGE = 8.5;
const TASK_INTERACTION_FOCUS_MAX_STRENGTH = 0.72;
const NPC_SPEAKER_FOCUS_MAX_STRENGTH = 0.86;
export class Game {
  private readonly time = new Time();
  private readonly events = new EventBus<GameEvents>();
  private readonly root: HTMLDivElement;
  private readonly renderer: Renderer;
  private readonly input: Input;
  private readonly settingsStore = new SettingsStore();
  private currentSettings = this.settingsStore.load();
  private readonly performanceMonitor = new PerformanceMonitor();
  private readonly profileStore = new ProfileStore();
  private readonly savedProfile = this.profileStore.load();
  private readonly audio = new AudioManager(this.settingsStore);
  private readonly portal = new PortalSystem(this.savedProfile);
  private readonly analytics = new GameAnalytics(this.portal.context);
  private readonly world = new WorldState(this.events);
  private readonly worldMode: GameWorldMode;
  private readonly sceneRuntimeFactory: SceneRuntimeFactory;
  private sceneRuntime: SceneRuntime;
  private readonly traversal: TraversalCollisionSystem;
  private readonly bloom: BloomReactionSystem;
  private readonly cameraRig: CameraRig;
  private readonly player: PlayerController;
  private readonly interactionSensor = new InteractionSensor(3.2);
  private readonly hud: Hud;
  private readonly dialogue: DialoguePanel;
  private readonly introOverlay: IntroOverlay;
  private readonly mobileControls: MobileControls;
  private readonly farewellOverlay: PortalFarewellOverlay;
  private readonly completionNotice: CompletionNotice;
  private readonly regionControllers: RegionController[];
  private currentInteractable: Interactable | null = null;
  private activeRegionId = 'heart_grove';
  private finaleAnnounced = false;
  private pendingPortalUrl: string | null = null;
  private portalTransitionTimer = 0;
  private sceneTransitionTimer = 0;
  private rafId = 0;
  private readonly knownRegionStages = new Map<string, RegionStage>();
  private readonly eventUnsubscribers: Array<() => void> = [];
  private interactionFocusTarget: Vector3 | null = null;
  private interactionFocusStrength = 0;
  private interactionFocusExpiresAt = 0;
  private pendingPortalTransitionKind: PortalTransitionKind | null = null;
  private pendingPortalEarlyExit = false;

  constructor(root: HTMLDivElement, options: GameOptions) {
    this.root = root;
    this.worldMode = options.worldMode;
    this.sceneRuntimeFactory = options.sceneRuntimeFactory;
    this.sceneRuntime = this.sceneRuntimeFactory(this.world, this.portal, 'hub');
    this.traversal = new TraversalCollisionSystem(
      this.sceneRuntime.colliders,
      this.sceneRuntime.boundsHalfExtent,
    );
    this.bloom = new BloomReactionSystem(this.sceneRuntime.scene);
    this.renderer = new Renderer(root, this.settingsStore);
    this.renderer.attachScene(this.sceneRuntime.scene);
    this.renderer.setPortalSurfaces(this.sceneRuntime.portalSurfaces);
    this.input = new Input(this.renderer.canvas);
    this.cameraRig = new CameraRig(this.renderer.camera);
    this.player = new PlayerController(
      this.portal.getSpawnPoint(
        this.sceneRuntime.spawnPoint,
        this.sceneRuntime.portalSpawn,
      ),
      this.portal.getPlayerAccent(),
      this.traversal,
      this.sceneRuntime.elevationSurfaces,
      this.sceneRuntime.boundsHalfExtent,
      this.sceneRuntime.spawnFacingYaw,
    );
    this.sceneRuntime.scene.add(this.player.group);

    this.eventUnsubscribers.push(
      this.settingsStore.subscribe((settings) => {
        this.applySettings(settings);
      }),
    );

    this.hud = new Hud(root, this.portal.context, this.settingsStore);
    this.dialogue = new DialoguePanel(root);
    this.mobileControls = new MobileControls(root, this.input, {
      onActivate: () => {
        this.audio.activate();
      },
      onInteract: () => {
        this.audio.activate();
        this.tryInteract();
      },
      onPulse: () => {
        this.audio.activate();
        this.triggerPulse();
      },
      onGuide: () => {
        this.hud.toggleGuide();
      },
    });
    this.introOverlay = new IntroOverlay(
      root,
      this.portal.getProfile(),
      {
        preloadNarration: () => {
          this.audio.preloadUiNarration('intro');
        },
        playNarration: (onEnded) => this.audio.playUiNarration('intro', onEnded),
        stopNarration: () => {
          this.audio.stopUiNarration();
        },
        isMuted: () => this.audio.muted,
      },
      this.worldMode,
      (profile, mode) => {
        this.applyProfile(profile);
        if (mode !== this.worldMode) {
          this.switchWorldMode(mode);
          return;
        }
        root.classList.remove('intro-open');
      },
    );
    this.farewellOverlay = new PortalFarewellOverlay(
      root,
      () => {
        this.completePortalTransition();
      },
      () => {
        this.cancelPortalTransition();
      },
    );
    this.completionNotice = new CompletionNotice(root, {
      onStay: () => {
        this.hideCompletionNotice();
        this.hud.setToast('Stay as long as you like: collect charms, keepsakes, guide memories, and creature greetings.');
      },
      onPortal: () => {
        this.hideCompletionNotice();
        this.beginPortalTransition('exit', this.player.speed || this.portal.context.speed);
      },
      onReset: () => {
        this.resetGame();
      },
    });

    this.regionControllers = this.world.getRegionIds().map(
      (regionId) =>
        new RegionController(regionId, this.world, this.events, (snapshot) => {
          this.sceneRuntime.applyRegion(regionId, snapshot);
        }),
    );
    this.captureRegionStages();

    this.registerEvents();
    this.applyProfile(this.portal.getProfile());
    this.syncNpcStates();
    this.syncHud();
    this.syncRendererMood();
    this.syncAudioWorldState();
    this.sceneRuntime.setActiveRegion?.(this.activeRegionId);
    this.hud.setPortalMessage(
      this.worldMode === 'review'
        ? 'Reference Garden: greet the cast, inspect the scenery lane, and compare portal displays.'
        : this.portal.getGreeting(),
    );
    this.hud.setMuted(this.audio.muted);
    this.audio.applyStage(this.world.getRegionStage('heart_grove'));

    if (!this.portal.context.fromPortal) {
      root.classList.add('intro-open');
      this.introOverlay.show();
    }
    void this.updatePublicStats(this.analytics.recordVisit());
  }

  start(): void {
    this.loop();
  }

  private registerEvents(): void {
    this.renderer.canvas.addEventListener(
      'pointerdown',
      () => {
        this.audio.activate();
      },
      { once: true },
    );

    window.addEventListener('keydown', this.handleKeyDown);

    this.eventUnsubscribers.push(
      this.events.on('taskCompleted', () => {
        this.syncHud();
        this.syncNpcStates();
        this.syncRendererMood();
        this.syncAudioWorldState();
        this.audio.applyStage(this.world.getRegionStage(this.activeRegionId));

        const summary = this.world.getValleySummary();
        if (
          !this.finaleAnnounced &&
          summary.thrivingRegions === summary.totalRegions
        ) {
          this.finaleAnnounced = true;
          this.showCompletionNotice();
          void this.updatePublicStats(this.analytics.recordGameComplete());
        }
      }),

      this.events.on('regionStateChanged', (snapshot) => {
        if (snapshot.id !== 'heart_grove') {
          const previousStage = this.knownRegionStages.get(snapshot.id);
          this.knownRegionStages.set(snapshot.id, snapshot.stage);
          if (previousStage !== 'thriving' && snapshot.stage === 'thriving') {
            this.audio.playRegionBloomCue();
          }
        }

        this.syncHud();
        this.syncNpcStates();
        this.syncRendererMood();
        this.syncAudioWorldState();
      }),

      this.events.on('collectibleCollected', () => {
        this.syncHud();
      }),

      this.events.on('npcInteracted', () => {
        this.syncHud();
      }),
    );

    this.hud.onToggleMute(() => {
      const muted = this.audio.toggleMute();
      this.hud.setMuted(muted);
      this.syncUiNarrationState();
      this.hud.setToast(muted ? 'Audio muted.' : 'Audio restored.');
    });

    this.hud.onReset(() => {
      this.resetGame();
    });

    this.hud.onGuideToggle((open) => {
      this.syncGuideInputState(open);
    });
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.audio.activate();

    if (event.repeat) {
      return;
    }

    if (this.farewellOverlay.isOpen) {
      if (event.code === 'Escape') {
        this.cancelPortalTransition();
        return;
      }

      if (event.code !== 'KeyM') {
        return;
      }
    }

    if (this.completionNotice.isOpen) {
      if (event.code === 'Escape') {
        this.hideCompletionNotice();
      }

      if (event.code !== 'KeyM') {
        return;
      }
    }

    if (this.introOverlay.isOpen && event.code !== 'KeyM') {
      return;
    }

    switch (event.code) {
      case 'Escape': {
        this.hud.toggleGuide();
        break;
      }

      case 'KeyE': {
        this.tryInteract();
        break;
      }

      case 'KeyQ': {
        this.triggerPulse();
        break;
      }

      case 'KeyM': {
        const muted = this.audio.toggleMute();
        this.hud.setMuted(muted);
        this.syncUiNarrationState();
        this.hud.setToast(muted ? 'Audio muted.' : 'Audio restored.');
        break;
      }
    }
  };

  private loop = (): void => {
    this.time.tick();
    this.performanceMonitor.recordFrame(this.time.delta);

    if (
      this.introOverlay.isOpen ||
      this.farewellOverlay.isOpen ||
      this.completionNotice.isOpen
    ) {
      this.mobileControls.setActive(false);
      this.sceneRuntime.tick(
        this.time.delta,
        this.time.elapsed,
        this.renderer.camera,
        this.audio,
      );
      this.bloom.update(this.time.delta);
      this.audio.update(this.time.delta);
      this.renderer.render(this.sceneRuntime.scene, this.time.delta);
      this.rafId = window.requestAnimationFrame(this.loop);
      return;
    }

    this.mobileControls.setActive(!this.hud.isGuideOpen);
    const look = this.input.consumeLookDelta();
    this.cameraRig.applyLook(look, this.input.isPointerLocked || this.mobileControls.isVisible);
    this.player.update(this.time.delta, this.input, this.cameraRig.yaw);
    this.updateActiveRegion();
    this.audio.updateMovement(
      this.time.delta,
      this.player.speed,
      this.player.isGrounded,
      this.player.consumeJumpedThisFrame(),
      this.player.consumeLandedThisFrame(),
      this.player.consumeSprintBurstThisFrame(),
    );
    this.audio.update(this.time.delta);

    const activeSpeakerId = this.dialogue.getActiveSpeakerId();
    for (const npc of this.sceneRuntime.npcs) {
      npc.setSpeaking(npc.id === activeSpeakerId);
      npc.update(this.time.elapsed);
    }

    for (const interactable of this.sceneRuntime.interactables) {
      interactable.update?.(this.time.elapsed);
    }

    this.currentInteractable = this.interactionSensor.resolve(
      this.player.position,
      this.sceneRuntime.interactables,
      this.world,
    );

    const focus = this.resolveCameraFocus();
    this.cameraRig.setFocus(focus.target, focus.strength);
    this.cameraRig.update(this.player.position);

    this.hud.setPrompt(
      this.currentInteractable?.getPrompt(this.world) ??
        this.getAmbientPrompt(),
    );

    this.sceneRuntime.tick(
      this.time.delta,
      this.time.elapsed,
      this.renderer.camera,
      this.audio,
    );
    this.bloom.update(this.time.delta);
    this.renderer.render(this.sceneRuntime.scene, this.time.delta);

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private syncGuideInputState(open = this.hud.isGuideOpen): void {
    if (open) {
      this.input.releasePointerLock();
      this.mobileControls.setActive(false);
      return;
    }

    this.restorePlayableInput();
  }

  private restorePlayableInput(): void {
    const canPlay =
      !this.introOverlay.isOpen &&
      !this.farewellOverlay.isOpen &&
      !this.completionNotice.isOpen &&
      !this.hud.isGuideOpen;

    this.mobileControls.setActive(canPlay);

    if (canPlay && !this.mobileControls.isVisible) {
      this.input.requestPointerLock();
    }
  }

  private syncHud(): void {
    this.hud.updatePanel(this.buildHudPanel());
    const charmSummary = this.world.getBloomCharmSummary();
    this.hud.setCharmCount(charmSummary.collected, charmSummary.total);
  }

  private async updatePublicStats(source: Promise<PublicStats | null>): Promise<void> {
    const stats = await source;
    if (!stats?.available) {
      this.hud.setPublicStats(null);
      return;
    }

    this.hud.setPublicStats({
      totalVisitors: stats.totalVisitors ?? 0,
      portalArrivals: stats.portalArrivals ?? 0,
      completions: stats.completions ?? 0,
    });
  }

  private syncNpcStates(): void {
    for (const npc of this.sceneRuntime.npcs) {
      npc.applyStage(this.world.getNpcStage(npc.id));
    }
  }

  private syncRendererMood(): void {
    const summary = this.world.getValleySummary();
    const progress =
      summary.totalTasks > 0 ? summary.completedTasks / summary.totalTasks : 0;
    this.renderer.setHealingProgress(progress);
  }

  private syncAudioWorldState(): void {
    const summary = this.world.getValleySummary();
    const valleyProgress =
      summary.totalTasks > 0 ? summary.completedTasks / summary.totalTasks : 0;

    this.audio.updateWorldMix({
      valleyProgress,
      activeRegionId: this.activeRegionId,
      tasks: {
        repairIrrigation: this.world.isTaskComplete('repair_irrigation'),
        freePollinators: this.world.isTaskComplete('free_pollinators'),
        ringWindChimes: this.world.isTaskComplete('ring_wind_chimes'),
        awakenFungiLanterns: this.world.isTaskComplete('awaken_fungi_lanterns'),
        restartWindmill: this.world.isTaskComplete('restart_windmill'),
        guideBirdsSkyward: this.world.isTaskComplete('guide_birds_skyward'),
      },
    });
  }

  private updateActiveRegion(): void {
    const nextRegionId = this.sceneRuntime.getActiveRegionId(this.player.position);
    if (nextRegionId === this.activeRegionId) {
      return;
    }

    this.activeRegionId = nextRegionId;
    this.sceneRuntime.setActiveRegion?.(nextRegionId);
    this.audio.applyStage(this.world.getRegionStage(nextRegionId));
    this.syncAudioWorldState();
    this.syncHud();
  }

  private beginSceneTransition(sceneId: GameSceneId): void {
    if (this.worldMode === 'review' || this.sceneRuntime.id === sceneId) {
      return;
    }

    window.clearTimeout(this.sceneTransitionTimer);
    this.root.classList.add('scene-transitioning');

    this.sceneRuntime.scene.remove(this.player.group);
    this.sceneRuntime.dispose?.();
    this.sceneRuntime = this.sceneRuntimeFactory(this.world, this.portal, sceneId);
    this.sceneRuntime.scene.add(this.player.group);

    this.traversal.configure(
      this.sceneRuntime.colliders,
      this.sceneRuntime.boundsHalfExtent,
    );
    this.player.setElevationSurfaces(this.sceneRuntime.elevationSurfaces);
    this.player.setBoundsHalfExtent(this.sceneRuntime.boundsHalfExtent);
    this.player.teleport(
      this.sceneRuntime.spawnPoint,
      this.sceneRuntime.spawnFacingYaw,
    );

    this.bloom.attachScene(this.sceneRuntime.scene);
    this.renderer.attachScene(this.sceneRuntime.scene);
    this.renderer.setPortalSurfaces(this.sceneRuntime.portalSurfaces);
    this.currentInteractable = null;
    this.interactionSensor.clear();
    this.clearInteractionFocus();
    this.dialogue.clear();

    this.activeRegionId = sceneId === 'hub' ? 'heart_grove' : sceneId;
    this.regionControllers.forEach((controller) => {
      controller.sync();
    });
    this.sceneRuntime.setActiveRegion?.(this.activeRegionId);
    this.syncNpcStates();
    this.syncHud();
    this.syncRendererMood();
    this.syncAudioWorldState();
    this.audio.applyStage(this.world.getRegionStage(this.activeRegionId));
    this.hud.setToast(
      sceneId === 'hub'
        ? 'Returned to Heart Grove.'
        : `Entered ${this.world.getRegionDefinition(sceneId).displayName}.`,
    );

    this.sceneTransitionTimer = window.setTimeout(() => {
      this.root.classList.remove('scene-transitioning');
    }, 280);
  }

  private buildHudPanel(): HudPanelState {
    if (this.worldMode === 'review') {
      return {
        title: 'Reference Garden',
        stageLabel: 'reference',
        copy:
          'A quiet reference grove for checking player scale, guide silhouettes, creature staging, portal readability, and prop proportions.',
        progressRatio: 1,
        progressLabel: 'Reference grove ready',
        journey: {
          ratio: 1,
          label: 'Reference pass',
          stats: [
            { label: 'Worlds', value: '1/1', detail: 'reference scene', tone: 'done' },
            { label: 'Actions', value: '3/3', detail: 'checks listed', tone: 'done' },
            { label: 'Charms', value: 'n/a', detail: 'reference mode', tone: 'idle' },
            { label: 'Guides', value: 'cast', detail: 'silhouettes', tone: 'active' },
            { label: 'Creatures', value: 'refs', detail: 'scale props', tone: 'active' },
          ],
          worlds: [],
        },
        lines: [
          { text: 'Player avatar at live gameplay scale', tone: 'done' },
          { text: 'Guide NPC silhouettes grouped by role', tone: 'active' },
          { text: 'Fox, cage, lantern, beacon, charm, and portal displays', tone: 'active' },
        ],
      };
    }

    const charmSummary = this.world.getBloomCharmSummary();
    if (this.activeRegionId === 'heart_grove') {
      const heart = this.world.getRegionSnapshot('heart_grove');
      const summary = this.world.getValleySummary();
      const regionLines = this.world.getOuterRegionIds().map((regionId) => {
        const snapshot = this.world.getRegionSnapshot(regionId);
        return {
          text: `${snapshot.displayName} • ${snapshot.stage}`,
          tone:
            snapshot.stage === 'thriving'
              ? 'done'
              : snapshot.stage === 'awakening'
                ? 'active'
                : 'idle',
        } as const;
      });

      return {
        title: heart.displayName,
        stageLabel: heart.stage,
        copy:
          summary.thrivingRegions === summary.totalRegions
            ? `The valley is restored. ${charmSummary.collected}/${charmSummary.total} Bloom Charms are gathered. Stay for extras, reset from the Guide, or use the Vibeverse arch to leave.`
            : `Heart Grove brightens as the outer regions recover. ${summary.completedTasks}/${summary.totalTasks} restorative tasks are complete, and ${charmSummary.collected}/${charmSummary.total} Bloom Charms have been found.`,
        progressRatio:
          summary.totalTasks === 0 ? 0 : summary.completedTasks / summary.totalTasks,
        progressLabel: `${summary.thrivingRegions}/${summary.totalRegions} regions thriving`,
        journey: this.buildJourneyState(),
        lines: regionLines,
      };
    }

    const snapshot = this.world.getRegionSnapshot(this.activeRegionId);
    const tasks = this.world.getTasksForRegion(this.activeRegionId);
    const nextTask = this.world.getNextIncompleteTask(this.activeRegionId);

    return {
      title: snapshot.displayName,
      stageLabel: snapshot.stage,
      copy:
        snapshot.stage === 'blighted'
          ? `${snapshot.description} Start the first chain reaction here.`
          : snapshot.stage === 'awakening'
            ? `${snapshot.description} The region is answering back. Keep the momentum going.`
            : `${snapshot.description} This region is thriving. Return to Bloom Valley / Heart Grove through the portal to choose another world.`,
      progressRatio: snapshot.completionRatio,
      progressLabel: `${snapshot.completedTasks.length}/${snapshot.totalTasks} local tasks completed`,
      journey: this.buildJourneyState(),
      lines: tasks.map((task) => {
        return {
          text: task.displayName,
          tone: this.world.isTaskComplete(task.id)
            ? 'done'
            : nextTask?.id === task.id
              ? 'active'
              : 'idle',
        } as const;
      }),
    };
  }

  private buildJourneyState(): HudPanelState['journey'] {
    const summary = this.world.getValleySummary();
    const charmSummary = this.world.getBloomCharmSummary();
    const guideSummary = this.world.getNpcInteractionSummary();
    const guideTotal = guideSummary.total;
    const guidesHeard = Math.min(guideSummary.talked, guideTotal);
    const creatureCareTasks = CREATURE_CARE_TASK_IDS.filter((taskId) =>
      this.world.isTaskComplete(taskId),
    ).length;
    const creatureInteractions = this.world.getCreatureInteractionCount(
      WILDLIFE_INTERACTION_IDS,
    );
    const creatureMoments = creatureCareTasks + creatureInteractions;

    const taskRatio = ratio(summary.completedTasks, summary.totalTasks);
    const worldRatio = ratio(summary.thrivingRegions, summary.totalRegions);
    const charmRatio = ratio(charmSummary.collected, charmSummary.total);
    const guideRatio = ratio(guidesHeard, guideTotal);
    const creatureRatio = ratio(creatureMoments, CREATURE_CARE_GOAL);
    const journeyRatio =
      (taskRatio + worldRatio + charmRatio + guideRatio + creatureRatio) / 5;

    return {
      ratio: journeyRatio,
      label:
        summary.thrivingRegions === summary.totalRegions
          ? 'Festival bloom'
          : 'Journey bloom',
      stats: [
        {
          label: 'Worlds',
          value: `${summary.thrivingRegions}/${summary.totalRegions}`,
          detail: 'portal lanterns',
          tone: getProgressTone(summary.thrivingRegions, summary.totalRegions),
        },
        {
          label: 'Tasks',
          value: `${summary.completedTasks}/${summary.totalTasks}`,
          detail: 'healing tasks',
          tone: getProgressTone(summary.completedTasks, summary.totalTasks),
        },
        {
          label: 'Charms',
          value: `${charmSummary.collected}/${charmSummary.total}`,
          detail: 'blooms found',
          tone: getProgressTone(charmSummary.collected, charmSummary.total),
        },
        {
          label: 'Guides',
          value: `${guidesHeard}/${guideTotal}`,
          detail: 'memories heard',
          tone: getProgressTone(guidesHeard, guideTotal),
        },
        {
          label: 'Care',
          value: `${creatureMoments}/${CREATURE_CARE_GOAL}`,
          detail: 'care & wildlife',
          tone: getProgressTone(creatureMoments, CREATURE_CARE_GOAL),
        },
      ],
      worlds: this.world.getOuterRegionIds().map((regionId) => {
        const snapshot = this.world.getRegionSnapshot(regionId);
        return {
          id: regionId,
          label: getWorldShortLabel(regionId, snapshot.displayName),
          accent: snapshot.accent,
          ratio: snapshot.completionRatio,
          stage: snapshot.stage,
          tone:
            snapshot.stage === 'thriving'
              ? 'done'
              : snapshot.stage === 'awakening'
                ? 'active'
                : 'idle',
        };
      }),
    };
  }

  private getAmbientPrompt(): string {
    if (this.worldMode === 'review') {
      return 'Reference Garden: greet the cast, inspect the placards, and compare fit, scale, and style.';
    }

    if (this.activeRegionId === 'heart_grove') {
      const summary = this.world.getValleySummary();
      return summary.thrivingRegions === summary.totalRegions
        ? 'Speak with the grove or step through the bloom arch.'
        : 'Choose a glowing path and restore another region of the valley.';
    }

    const nextTask = this.world.getNextIncompleteTask(this.activeRegionId);
    return nextTask
      ? `Explore ${this.world.getRegionDefinition(this.activeRegionId).displayName}. Next: ${nextTask.displayName}.`
      : `${this.world.getRegionDefinition(this.activeRegionId).displayName} is complete. Return to Bloom Valley / Heart Grove through the portal to choose another world.`;
  }

  private applyProfile(profile: PlayerProfile): void {
    const normalized = normalizePlayerProfile(profile);
    this.profileStore.save(normalized);
    this.portal.setProfile(normalized);
    this.player.setAccent(normalized.color);
    this.hud.setPlayerInfo(normalized.username, normalized.color);
    const charmSummary = this.world.getBloomCharmSummary();
    this.hud.setCharmCount(charmSummary.collected, charmSummary.total);
  }

  private switchWorldMode(mode: GameWorldMode): void {
    const url = new URL(window.location.href);
    if (mode === 'review') {
      url.searchParams.set('world', 'review');
    } else {
      url.searchParams.delete('world');
    }
    window.location.href = url.toString();
  }

  private captureRegionStages(): void {
    for (const regionId of this.world.getOuterRegionIds()) {
      this.knownRegionStages.set(regionId, this.world.getRegionStage(regionId));
    }
  }

  private resolveCameraFocus(): {
    target: Vector3 | null;
    strength: number;
  } {
    if (this.currentSettings.reducedMotion) {
      return { target: null, strength: 0 };
    }
    const activeSpeakerId = this.dialogue.getActiveSpeakerId();
    if (activeSpeakerId) {
      const speaker = this.sceneRuntime.npcs.find((npc) => npc.id === activeSpeakerId);
      if (
        speaker &&
        speaker.object.position.distanceTo(this.player.position) <= ACTIVE_SPEAKER_FOCUS_RANGE
      ) {
        return {
          target: speaker.getFocusTarget?.() ?? speaker.object.position,
          strength: MathUtils.clamp(
            speaker.getFocusStrength?.() ?? 1,
            0,
            NPC_SPEAKER_FOCUS_MAX_STRENGTH,
          ),
        };
      }
    }

    if (
      this.interactionFocusTarget &&
      this.time.elapsed <= this.interactionFocusExpiresAt
    ) {
      return {
        target: this.interactionFocusTarget,
        strength: this.interactionFocusStrength,
      };
    }

    return {
      target: null,
      strength: 0,
    };
  }

  private captureInteractionFocus(interactable: Interactable): void {
    const target = interactable.getFocusTarget?.() ?? interactable.object.position;
    if (!target) {
      this.clearInteractionFocus();
      return;
    }

    this.interactionFocusTarget = target.clone();
    this.interactionFocusStrength = MathUtils.clamp(
      interactable.getFocusStrength?.() ?? 0.58,
      0.2,
      TASK_INTERACTION_FOCUS_MAX_STRENGTH,
    );
    this.interactionFocusExpiresAt =
      this.time.elapsed + INTERACTION_FOCUS_HOLD_SECONDS;
  }

  private tryInteract(): void {
    const interactable = this.currentInteractable;
    if (!interactable) {
      return;
    }

    if (this.audio.isInteractionAudioBusy()) {
      const remaining = this.audio.getInteractionAudioRemaining();
      this.hud.setToast(
        remaining > 1
          ? 'Let the current voice or creature sound finish first.'
          : 'Almost ready for the next interaction.',
      );
      return;
    }

    this.captureInteractionFocus(interactable);
    interactable.interact({
      world: this.world,
      bloom: this.bloom,
      audio: this.audio,
      dialogue: this.dialogue,
      hud: this.hud,
      portal: this.portal,
      playerSpeed: this.player.speed || this.portal.context.speed,
      recordCreatureInteraction: (creatureId) => {
        this.world.recordCreatureInteraction(creatureId);
        this.syncHud();
      },
      beginPortalTransition: (kind, speed, options) => {
        this.beginPortalTransition(kind, speed, options);
      },
      beginSceneTransition: (sceneId) => {
        this.beginSceneTransition(sceneId);
      },
    });
  }

  private triggerPulse(): void {
    this.bloom.spawnBurst(this.player.position.clone(), '#b6ffd7', 1.8);
    this.audio.playPulseTone();
    this.hud.setToast(this.buildPulseHint());
  }

  private clearInteractionFocus(): void {
    this.interactionFocusTarget = null;
    this.interactionFocusStrength = 0;
    this.interactionFocusExpiresAt = 0;
  }

  private syncUiNarrationState(): void {
    this.introOverlay.syncMuteState();
    this.farewellOverlay.syncMuteState(this.audio.muted);

    if (this.farewellOverlay.isOpen && this.audio.muted) {
      this.audio.stopUiNarration();
      this.schedulePortalRedirect(1200);
    }
  }

  private beginPortalTransition(
    kind: PortalTransitionKind,
    speed: number,
    options: PortalTransitionOptions = {},
  ): void {
    this.input.releasePointerLock();
    const isEarlyExit = kind === 'exit' && options.early === true;
    const target =
      kind === 'return'
        ? this.portal.buildReturnUrl(speed)
        : this.portal.buildExitUrl(speed);

    if (!target) {
      this.hud.setToast('This bloom route has nowhere to return to yet.');
      return;
    }

    let host: string;
    try {
      host = new URL(target).host;
    } catch {
      this.hud.setToast('Portal URL is invalid, cannot open transition.');
      return;
    }

    const title = isEarlyExit
      ? 'Leave the Valley Early'
      : kind === 'exit'
        ? 'Carry the Bloom Forward'
        : 'Return Through the Bloom';
    const copy = isEarlyExit
      ? 'Your progress is saved here. Carry your bloom color onward now, then return later to finish awakening the festival.'
      : kind === 'exit'
        ? 'Heart Grove will keep your color in its lanterns. A short note will play before the portal opens onward.'
        : 'The grove will remember you. A short farewell note will play before the return bloom opens.';
    const continueLabel = isEarlyExit
      ? 'Leave Now'
      : kind === 'exit'
        ? 'Continue Now'
        : 'Return Now';

    this.pendingPortalUrl = target;
    this.pendingPortalTransitionKind = kind;
    this.pendingPortalEarlyExit = isEarlyExit;
    this.root.classList.add('farewell-open');
    this.farewellOverlay.show({
      title,
      copy,
      destinationLabel:
        kind === 'exit'
          ? `Next stop: ${host}`
          : `Returning to: ${host}`,
      continueLabel,
      souvenir:
        kind === 'exit' && !isEarlyExit
          ? {
              label: 'Save Souvenir',
              onClick: () => {
                const saved = downloadSouvenirCard(this.buildSouvenirCardData());
                this.hud.setToast(
                  saved
                    ? 'Souvenir card saved.'
                    : 'Souvenir export failed. Try again before leaving.',
                );
              },
            }
          : undefined,
    });

    this.audio.activate();
    this.audio.preloadUiNarration('farewell');
    this.schedulePortalRedirect(this.audio.muted ? 1200 : 8500);
    const status = isEarlyExit
      ? 'Opening the portal onward. Your valley progress stays saved here.'
      : this.audio.muted
        ? 'Audio is muted. Opening the portal in a moment.'
        : 'A short thank-you note is playing. You can continue now or wait for the portal to open.';
    this.farewellOverlay.setStatus(status);

    void this.audio
      .playUiNarration('farewell', () => {
        this.farewellOverlay.setStatus('Carrying bloom onward...');
        this.schedulePortalRedirect(220);
      })
      .then((started) => {
        if (!started) {
          this.farewellOverlay.setStatus(
            this.audio.muted
              ? 'Audio is muted. Opening the portal in a moment.'
              : 'Opening the portal...',
          );
          this.schedulePortalRedirect(this.audio.muted ? 1200 : 1600);
        }
      });
  }

  private buildSouvenirCardData(): SouvenirCardData {
    const profile = this.portal.getProfile();
    const summary = this.world.getValleySummary();
    const charmSummary = this.world.getBloomCharmSummary();
    const guideSummary = this.world.getNpcInteractionSummary();
    const creatureCare =
      CREATURE_CARE_TASK_IDS.filter((taskId) =>
        this.world.isTaskComplete(taskId),
      ).length + this.world.getCreatureInteractionCount(WILDLIFE_INTERACTION_IDS);

    return {
      playerName: profile.username,
      accentColor: profile.color,
      achievement: 'Valley Restorer',
      phrase: getSouvenirPhrase(summary.completedTasks, charmSummary.collected),
      worldsRestored: summary.thrivingRegions,
      totalWorlds: summary.totalRegions,
      actionsCompleted: summary.completedTasks,
      totalActions: summary.totalTasks,
      charmsCollected: charmSummary.collected,
      totalCharms: charmSummary.total,
      guidesHeard: guideSummary.talked,
      totalGuides: guideSummary.total,
      creatureCare,
      totalCreatureCare: CREATURE_CARE_GOAL,
      completedAt: new Date(),
    };
  }

  private schedulePortalRedirect(delayMs: number): void {
    window.clearTimeout(this.portalTransitionTimer);
    this.portalTransitionTimer = window.setTimeout(() => {
      this.completePortalTransition();
    }, delayMs);
  }

  private completePortalTransition(): void {
    window.clearTimeout(this.portalTransitionTimer);
    const target = this.pendingPortalUrl;
    if (!target) {
      return;
    }

    this.audio.stopUiNarration();
    if (this.pendingPortalTransitionKind === 'return') {
      void this.analytics.recordReturnPortal();
    } else if (this.pendingPortalTransitionKind === 'exit') {
      void this.analytics.recordPortalExit(this.pendingPortalEarlyExit);
    }

    window.location.href = target;
  }

  private cancelPortalTransition(): void {
    window.clearTimeout(this.portalTransitionTimer);
    this.pendingPortalUrl = null;
    this.pendingPortalTransitionKind = null;
    this.pendingPortalEarlyExit = false;
    this.audio.stopUiNarration();
    this.root.classList.remove('farewell-open');
    this.farewellOverlay.hide();
    this.hud.setToast('Stayed in Heart Grove.');
    this.restorePlayableInput();
  }

  private showCompletionNotice(): void {
    this.input.releasePointerLock();
    this.root.classList.add('completion-open');
    this.completionNotice.show();
  }

  private hideCompletionNotice(): void {
    this.root.classList.remove('completion-open');
    this.completionNotice.hide();
    this.restorePlayableInput();
  }

  private resetGame(): void {
    this.world.reset();
    window.location.reload();
  }

  private applySettings(settings: SettingsData): void {
    this.currentSettings = settings;
    document.documentElement.classList.toggle(
      'reduced-motion',
      settings.reducedMotion,
    );
    document.documentElement.classList.toggle(
      'high-contrast',
      settings.highContrast,
    );
    document.documentElement.classList.toggle(
      'large-text',
      settings.textScale === 'large',
    );
    document.documentElement.classList.toggle(
      'subtitles-off',
      !settings.subtitles,
    );
    this.bloom.setReducedMotion(settings.reducedMotion);
  }

  private buildPulseHint(): string {
    const activeRegion = this.world.getRegionDefinition(this.activeRegionId);
    const activeRegionTask = this.world
      .getTasksForRegion(this.activeRegionId)
      .find(
        (task) =>
          !this.world.isTaskComplete(task.id) &&
          this.world.areTaskPrerequisitesMet(task.id),
      );

    if (activeRegionTask) {
      return `Life pulse: ${activeRegionTask.displayName} in ${activeRegion.displayName}.`;
    }

    if (this.activeRegionId !== 'heart_grove') {
      const summary = this.world.getValleySummary();
      return summary.thrivingRegions === summary.totalRegions
        ? 'Life pulse: main restoration is complete. Return to Heart Grove for extras or the Vibeverse arch.'
        : `Life pulse: ${activeRegion.displayName} is complete. Return to Heart Grove through the portal to choose another world.`;
    }

    const nextTask = this.world.getNextIncompleteTask(this.activeRegionId);
    if (nextTask) {
      return `Life pulse: take a portal to ${this.world.getRegionDefinition(nextTask.regionId).displayName} for ${nextTask.displayName}.`;
    }

    return 'Life pulse: main restoration is complete. Stay for charms and creatures, reset from the Guide, or use the Vibeverse arch to leave.';
  }

  destroy(): void {
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.portalTransitionTimer);
    window.clearTimeout(this.sceneTransitionTimer);
    this.audio.stopUiNarration();
    window.removeEventListener('keydown', this.handleKeyDown);
    this.eventUnsubscribers.forEach((unsub) => unsub());
    this.eventUnsubscribers.length = 0;
    this.input.dispose();
    this.bloom.clear();
    this.sceneRuntime.dispose?.();
    this.renderer.dispose();
    this.regionControllers.forEach((controller) => controller.dispose());
    this.hud.dispose();
    this.dialogue.dispose();
    this.mobileControls.dispose();
    this.introOverlay.dispose();
    this.farewellOverlay.dispose();
    this.completionNotice.dispose();
  }
}

function ratio(current: number, total: number): number {
  if (total <= 0) {
    return 1;
  }
  return Math.max(0, Math.min(1, current / total));
}

function getProgressTone(current: number, total: number): 'done' | 'active' | 'idle' {
  if (total > 0 && current >= total) {
    return 'done';
  }
  return current > 0 ? 'active' : 'idle';
}

function getWorldShortLabel(regionId: string, displayName: string): string {
  switch (regionId) {
    case 'sunken_garden':
      return 'Garden';
    case 'cinder_meadow':
      return 'Cinder';
    case 'mosslight_hollow':
      return 'Mosslight';
    case 'cloudmill_ridge':
      return 'Cloudmill';
    default:
      return displayName;
  }
}

function getSouvenirPhrase(actionsCompleted: number, charmsCollected: number): string {
  const phrases = [
    'You carried kindness through every portal and left the grove in bloom.',
    'Every restored path now glows with your color.',
    'The festival lanterns remember the gardener who woke them.',
    'A pocket of the Vibeverse is brighter because you passed through.',
  ];
  return phrases[(actionsCompleted + charmsCollected) % phrases.length];
}
