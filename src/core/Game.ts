import { browserStorage } from './BrowserStorage';
import { MathUtils, Object3D, Vector3 } from 'three';
import { EventBus } from './EventBus';
import { Input } from './Input';
import { fieldwork, type Fieldwork } from '../content/fieldwork';
import { FieldworkPanel } from '../ui/FieldworkPanel';
import { Wayfinder } from '../world/Wayfinder';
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
import { GROVE_ARRIVAL } from '../render/GroveJourney';
import { groveChapter, groveEncounters, groveObjective, storyTarget, type GroveChapter, type GroveEncounter } from '../world/GroveStory';
import { journeyLines } from '../content/dialogue/journey';
import { festivalReel, ReelPlayhead } from '../content/festivalReel';
import type { NPC } from '../entities/NPC';
import { GroveConversation } from '../ui/GroveConversation';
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
import {
  downloadSouvenirCard,
  prepareSouvenirCard,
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
  private readonly fieldPanel: FieldworkPanel;
  private readonly wayfinder = new Wayfinder();
  private fieldSite: Interactable | null = null;
  private trail: { stops: Vector3[]; step: number; label: string; accent: string } | null = null;
  private readonly introOverlay: IntroOverlay;
  private readonly mobileControls: MobileControls;
  private readonly farewellOverlay: PortalFarewellOverlay;
  private readonly conversation: GroveConversation;
  private chapter: GroveChapter = 'gardens';
  private encounter: GroveEncounter | null = null;
  private firstDance: { partner?: NPC; playhead: ReelPlayhead; lastAge: number } | null = null;
  private chapterGreetingShown = false;
  private pathVoiceStarted = false;
  private festivalCuePending = false;
  private readonly regionControllers: RegionController[];
  private currentInteractable: Interactable | null = null;
  private lastInteractionId: string | null = null;
  private activeRegionId = 'heart_grove';
  private observingGarden = false;
  private pendingPortalUrl: string | null = null;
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
    const initialSummary = this.world.getValleySummary();
    const initialCharmSummary = this.world.getBloomCharmSummary();
    this.chapter = this.worldMode === 'review' ? 'gardens'
      : groveChapter(this.world.getGroveMilestone(), initialSummary.completedTasks === initialSummary.totalTasks);
    this.sceneRuntime = this.sceneRuntimeFactory(this.world, this.portal, 'hub');
    this.traversal = new TraversalCollisionSystem(
      this.sceneRuntime.colliders,
      this.sceneRuntime.boundsHalfExtent,
    );
    this.bloom = new BloomReactionSystem(this.sceneRuntime.scene);
    this.renderer = new Renderer(root, this.settingsStore);
    this.renderer.attachScene(this.sceneRuntime.scene);
    this.renderer.setPortalSurfaces(this.sceneRuntime.portalSurfaces);
    this.renderer.canvas.tabIndex = -1;
    this.renderer.canvas.setAttribute('aria-label', 'Bloombound garden');
    this.input = new Input(this.renderer.canvas);
    this.cameraRig = new CameraRig(this.renderer.camera);
    this.cameraRig.setScene(this.sceneRuntime.scene);
    const onTrail = this.chapter === 'trail' || this.chapter === 'lantern';
    const trailSpawn = new Vector3(...GROVE_ARRIVAL.spawn);
    if (this.chapter === 'lantern') trailSpawn.set(GROVE_ARRIVAL.lantern[0] + 1.5, 1.1, GROVE_ARRIVAL.lantern[2] - 0.7);
    this.player = new PlayerController(
      onTrail ? trailSpawn : this.portal.getSpawnPoint(
        this.sceneRuntime.spawnPoint,
        this.sceneRuntime.portalSpawn,
      ),
      this.portal.getPlayerAccent(),
      this.traversal,
      this.sceneRuntime.elevationSurfaces,
      this.sceneRuntime.boundsHalfExtent,
      onTrail ? GROVE_ARRIVAL.facingYaw : this.sceneRuntime.spawnFacingYaw,
    );
    this.player.setBloomLeapUnlocked(initialCharmSummary.collected > 0);
    this.sceneRuntime.scene.add(this.player.group);
    this.cameraRig.arrive(this.player.position, this.player.group.rotation.y);

    this.eventUnsubscribers.push(
      this.settingsStore.subscribe((settings) => {
        this.applySettings(settings);
      }),
    );

    this.hud = new Hud(root, this.portal.context, this.settingsStore);
    this.dialogue = new DialoguePanel(root);
    this.sceneRuntime.scene.add(this.wayfinder.group);
    this.fieldPanel = new FieldworkPanel(
      root,
      () => this.endFieldwork(false),
      () => this.endFieldwork(true),
      (note) => this.audio.playFieldNote(note),
    );
    this.mobileControls = new MobileControls(root, this.input, {
      onActivate: () => {
        this.wakeAudio();
      },
      onInteract: () => {
        this.wakeAudio();
        this.tryInteract();
      },
      onPulse: () => {
        this.wakeAudio();
        this.triggerPulse();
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
        this.performanceMonitor.reset();
        if (this.worldMode !== 'review') this.world.beginJourney();
        this.beginGroveVisit();
        this.wakeAudio();
      },
      (profile) => {
        this.applyProfile(profile);
        this.resetGame();
      },
      this.world.hasSavedJourney ? { ...initialSummary, chapter: this.chapter } : undefined,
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
    this.conversation = new GroveConversation(root,
      () => this.closeConversation(true),
      () => this.closeConversation(false),
    );

    this.regionControllers = this.world.getRegionIds().map(
      (regionId) =>
        new RegionController(regionId, this.world, this.events, (snapshot) => {
          this.sceneRuntime.applyRegion(regionId, snapshot, this.player.position);
        }),
    );
    this.captureRegionStages();

    this.installStoryLantern();
    this.syncGroveStory();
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

    if (!this.portal.context.fromPortal) {
      root.classList.add('intro-open');
      this.introOverlay.show();
    } else {
      if (this.worldMode !== 'review') this.world.beginJourney();
      this.beginGroveVisit();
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
        this.wakeAudio();
      },
      { once: true },
    );

    window.addEventListener('keydown', this.handleKeyDown);

    this.eventUnsubscribers.push(
      this.events.on('taskCompleted', (result) => {
        this.syncGroveStory();
        this.syncHud();
        this.syncNpcStates();
        this.syncRendererMood();
        this.syncAudioWorldState();
        const region = this.world.getRegionSnapshot(result.regionId);
        const nextTask = this.world.getNextIncompleteTask(result.regionId);
        this.hud.showReward({
          kicker:
            result.stage === 'thriving'
              ? 'Pocket world restored'
              : `+${result.reward} vitality`,
          title:
            result.stage === 'thriving'
              ? `${region.displayName} is thriving`
              : result.taskName,
          copy:
            result.stage === 'thriving'
              ? this.chapter === 'homecoming'
                ? 'All four gate lanterns are shining. Come home to Juniper for the Night Bloom Festival.'
                : 'A flower joins your mantle. Follow the return arch to see this world’s lantern shine in Heart Grove.'
              : nextTask?.regionId === result.regionId
                ? nextTask.description
                : 'Follow your Life Pulse to the next restoration.',
          accent: region.accent,
        });

        const summary = this.world.getValleySummary();
        if (summary.completedTasks === summary.totalTasks) {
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

      this.events.on('collectibleCollected', (result) => {
        const firstCharm = result.collected === 1;
        this.player.setBloomLeapUnlocked(true);
        this.syncHud();
        this.hud.showReward({
          kicker: firstCharm ? 'First charm · Ability unlocked' : 'Bloom Charm found',
          title: firstCharm ? 'Bloom Leap' : `${result.collected} of ${result.total} gathered`,
          copy: firstCharm
            ? this.mobileControls.isVisible
              ? 'Tap Jump again in midair to spring from a bloom. Land to recharge.'
              : 'Press Space again in midair to spring from a bloom. Land to recharge.'
            : 'The charm is saved. Keep exploring the edges for hidden memories.',
          accent: result.accent,
        });
      }),

      this.events.on('npcInteracted', () => {
        this.syncHud();
      }),
    );

    this.hud.onToggleMute(() => {
      const muted = this.audio.toggleMute();
      this.hud.setMuted(muted);
      this.introOverlay.syncMuteState();
      this.hud.setToast(muted ? 'Audio muted.' : 'Audio restored.');
    });

    this.hud.onSaveKeepsake(() => downloadSouvenirCard(this.buildSouvenirCardData()));
    if (this.worldMode !== 'review') this.hud.onReset(button => this.introOverlay.confirmNewGame(button));

    this.hud.onGuideToggle((open) => {
      this.syncGuideInputState(open);
    });
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.wakeAudio();

    if (event.repeat) {
      return;
    }

    if (this.fieldPanel.isModal && event.code !== 'KeyM') return;
    if (this.hud.isGuideOpen && event.code !== 'Escape' && event.code !== 'KeyM') return;
    if (this.trail && !this.hud.isGuideOpen && event.code === 'Escape') {
      this.endFieldwork(false);
      return;
    }

    if (this.farewellOverlay.isOpen && event.code !== 'KeyM') return;

    if (this.conversation.isOpen && event.code !== 'KeyM') {
      if (event.code === 'KeyE') {
        event.preventDefault();
        this.closeConversation(true);
      }
      return; // Native dialog handles Escape, Tab and the focused button.
    }

    if (this.introOverlay.isOpen && (event.code !== 'KeyM' || event.target instanceof HTMLInputElement)) {
      return;
    }

    switch (event.code) {
      case 'Escape': {
        event.preventDefault();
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
        const muted = this.audio.toggleMute(!this.introOverlay.isOpen);
        this.hud.setMuted(muted);
        this.introOverlay.syncMuteState();
        this.hud.setToast(muted ? 'Audio muted.' : 'Audio restored.');
        break;
      }
    }
  };

  private loop = (): void => {
    this.time.tick();
    if (this.introOverlay.isOpen) {
      this.input.clearJumpRequests();
      this.mobileControls.setActive(false);
      this.rafId = window.requestAnimationFrame(this.loop);
      return;
    }
    this.performanceMonitor.recordFrame(this.time.frameSeconds);
    this.renderer.observeFrame(this.time.frameSeconds);

    if (
      this.farewellOverlay.isOpen ||
      this.conversation.isOpen ||
      this.fieldPanel.isModal ||
      this.hud.isGuideOpen
    ) {
      this.input.clearJumpRequests();
      this.mobileControls.setActive(false);
      if (this.encounter) {
        const speakerId = journeyLines[this.encounter].speakerId;
        for (const npc of this.sceneRuntime.npcs) {
          const addressing = npc.id === speakerId;
          npc.setSpeaking(addressing && this.audio.isDialoguePlaying(), this.player.position, this.currentSettings.reducedMotion, addressing);
          npc.update(this.time.elapsed);
          if (npc.id === speakerId) this.cameraRig.frameConversation(this.player.position, npc.object.position, this.time.delta, this.currentSettings.reducedMotion);
        }
      }
      this.sceneRuntime.tick(
        this.time.delta,
        this.time.elapsed,
        this.renderer.camera,
        this.audio,
        this.player.position,
      );
      this.bloom.update(this.time.delta);
      this.audio.update(this.time.delta, this.player.position, this.cameraRig.yaw);
      this.renderer.render(this.sceneRuntime.scene, this.time.delta);
      this.rafId = window.requestAnimationFrame(this.loop);
      return;
    }

    this.mobileControls.setActive(!this.hud.isGuideOpen && !this.conversation.isOpen);
    const look = this.input.consumeLookDelta(this.time.delta);
    if (this.firstDance && Math.abs(look.x) + Math.abs(look.y) > 0.01) this.endDanceShot();
    this.cameraRig.applyLook(look);
    const bloomLeap = this.player.update(this.time.delta, this.input, this.cameraRig.yaw);
    if (bloomLeap) {
      this.bloom.spawnBurst(this.player.position, this.portal.getPlayerAccent(), 0.9);
      this.audio.playFieldNote(2);
    }
    this.updateActiveRegion();
    this.audio.updateMovement(
      this.time.delta,
      this.player.travelSpeed,
      this.player.isGrounded,
      this.player.consumeJumpedThisFrame(),
      this.player.consumeLandedThisFrame(),
      this.player.consumeSprintBurstThisFrame(),
      this.player.footing,
    );
    this.audio.update(this.time.delta, this.player.position, this.cameraRig.yaw);

    const activeSpeakerId = this.dialogue.getActiveSpeakerId();
    for (const npc of this.sceneRuntime.npcs) {
      const addressing = npc.id === activeSpeakerId;
      npc.setSpeaking(addressing && this.audio.isDialoguePlaying(), this.player.position, this.currentSettings.reducedMotion, addressing);
    }

    for (const interactable of this.sceneRuntime.interactables) {
      interactable.update?.(this.time.elapsed);
    }

    this.currentInteractable = this.nearbyStoryContact() ?? this.interactionSensor.resolve(
      this.player.position,
      this.sceneRuntime.interactables,
      this.world,
    );

    if (this.observingGarden && (this.time.elapsed > this.interactionFocusExpiresAt || this.player.speed > 0.3 || Math.abs(look.x) + Math.abs(look.y) > 2)) {
      this.clearInteractionFocus();
    }
    const focus = this.resolveCameraFocus();
    this.cameraRig.setFocus(focus.target, focus.strength);
    const danceAge = this.firstDance?.playhead.age() ?? 0;
    if (danceAge >= festivalReel.duration) this.endDanceShot();
    if (this.firstDance?.partner && !this.currentSettings.reducedMotion) {
      this.cameraRig.frameFirstDance(this.player.position, this.firstDance.partner.object.position, danceAge - this.firstDance.lastAge);
      this.firstDance.lastAge = danceAge;
    } else {
      this.cameraRig.update(this.player.position, this.time.delta);
    }

    this.greetAtHeartTree();
    this.updateFieldTrail();
    this.wayfinder.update(this.player.position, this.time.elapsed, this.currentSettings.reducedMotion);
    this.hud.setPrompt(this.fieldSite || this.observingGarden ? null : this.storyPrompt() ?? this.currentInteractable?.getPrompt(this.world) ?? null);

    this.sceneRuntime.tick(
      this.time.delta,
      this.time.elapsed,
      this.renderer.camera,
      this.audio,
      this.player.position,
    );
    this.bloom.update(this.time.delta);
    this.renderer.render(this.sceneRuntime.scene, this.time.delta);

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private syncGuideInputState(open = this.hud.isGuideOpen): void {
    if (open) {
      this.endDanceShot();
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
      !this.conversation.isOpen &&
      !this.fieldPanel.isModal &&
      !this.hud.isGuideOpen;

    this.input.clearJumpRequests();
    this.mobileControls.setActive(canPlay);

    if (canPlay) this.renderer.canvas.focus({ preventScroll: true });
    if (canPlay && !this.mobileControls.isVisible) {
      this.input.requestPointerLock();
    }
  }

  private syncHud(): void {
    this.hud.updatePanel(this.buildHudPanel());
    this.hud.setKeepsakeAvailable(this.worldMode !== 'review' && this.chapter === 'farewell');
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
    this.player.setRestoredWorlds(summary.thrivingRegions);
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
      localProgress: this.activeRegionId === 'heart_grove' ? valleyProgress
        : ratio(this.world.getRegionSnapshot(this.activeRegionId).completedTasks.length,
                this.world.getTasksForRegion(this.activeRegionId).length),
      journeyMood: this.sceneRuntime.id !== 'hub' ? 'gardens' :
        this.chapter === 'homecoming' || this.chapter === 'sendoff' ? 'festival' : this.chapter,
      tasks: {
        repairIrrigation: this.world.isTaskComplete('repair_irrigation'),
        freePollinators: this.world.isTaskComplete('free_pollinators'),
        ringWindChimes: this.world.isTaskComplete('ring_wind_chimes'),
        awakenFungiLanterns: this.world.isTaskComplete('awaken_fungi_lanterns'),
        restartWindmill: this.world.isTaskComplete('restart_windmill'),
        guideBirdsSkyward: this.world.isTaskComplete('guide_birds_skyward'),
      },
    }, this.sceneRuntime.id === 'review' ? null : this.sceneRuntime.scene);
  }

  private updateActiveRegion(): void {
    const nextRegionId = this.sceneRuntime.getActiveRegionId(this.player.position);
    if (nextRegionId === this.activeRegionId) {
      return;
    }

    this.activeRegionId = nextRegionId;
    this.sceneRuntime.setActiveRegion?.(nextRegionId);
    this.syncAudioWorldState();
    this.syncHud();
  }

  private beginSceneTransition(sceneId: GameSceneId, startOnTrail = false): void {
    if (this.worldMode === 'review' || (this.sceneRuntime.id === sceneId && !startOnTrail)) {
      return;
    }

    window.clearTimeout(this.sceneTransitionTimer);
    this.root.classList.add('scene-transitioning');

    this.festivalCuePending = false;
    this.endDanceShot();
    this.audio.stopDialogue();
    this.wayfinder.hide();
    this.wayfinder.group.removeFromParent();
    this.sceneRuntime.scene.remove(this.player.group);
    this.sceneRuntime.dispose?.();
    this.sceneRuntime = this.sceneRuntimeFactory(this.world, this.portal, sceneId);
    this.cameraRig.setScene(this.sceneRuntime.scene);
    this.sceneRuntime.scene.add(this.wayfinder.group);
    this.sceneRuntime.scene.add(this.player.group);

    this.traversal.configure(
      this.sceneRuntime.colliders,
      this.sceneRuntime.boundsHalfExtent,
    );
    this.player.setElevationSurfaces(this.sceneRuntime.elevationSurfaces);
    this.player.setBoundsHalfExtent(this.sceneRuntime.boundsHalfExtent);
    const spawn = startOnTrail ? new Vector3(...GROVE_ARRIVAL.spawn) : this.sceneRuntime.spawnPoint;
    const yaw = startOnTrail ? GROVE_ARRIVAL.facingYaw
      : sceneId === 'hub' ? Math.atan2(-spawn.x, -spawn.z) : this.sceneRuntime.spawnFacingYaw;
    this.player.teleport(spawn, yaw);
    this.cameraRig.arrive(this.player.position, this.player.group.rotation.y);

    this.bloom.attachScene(this.sceneRuntime.scene);
    this.renderer.attachScene(this.sceneRuntime.scene);
    this.renderer.setPortalSurfaces(this.sceneRuntime.portalSurfaces);
    this.currentInteractable = null;
    this.lastInteractionId = null;
    this.interactionSensor.clear();
    this.clearInteractionFocus();
    this.dialogue.clear();

    this.activeRegionId = sceneId === 'hub' ? 'heart_grove' : sceneId;
    if (sceneId !== 'hub') this.world.completeFirstBloom();
    this.installStoryLantern();
    this.syncGroveStory();
    this.regionControllers.forEach((controller) => {
      controller.sync();
    });
    this.sceneRuntime.setActiveRegion?.(this.activeRegionId);
    this.syncNpcStates();
    this.syncHud();
    this.syncRendererMood();
    this.syncAudioWorldState();
    if (!startOnTrail) {
      this.hud.setToast(sceneId === 'hub'
        ? 'Returned to Heart Grove.'
        : `Entered ${this.world.getRegionDefinition(sceneId).displayName}.`);
    }

    if (sceneId === 'hub') {
      this.beginGroveVisit();
      this.wakeAudio();
    }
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
        objective: {
          kicker: 'Review objective',
          title: 'Judge assets at gameplay distance',
          description:
            'Compare silhouette, scale, material response, grounding, and animation before promoting an asset.',
          hint: 'Use E on a model to trigger its review interaction.',
          progressLabel: 'Reference environment ready',
          ratio: 1,
        },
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
      return {
        title: heart.displayName,
        stageLabel: heart.stage,
        copy:
          summary.thrivingRegions === summary.totalRegions
            ? `The Night Bloom Festival is underway. All four garden keepers are here, and ${charmSummary.collected} of ${charmSummary.total} Bloom Charms have been gathered.`
            : 'Each garden you tend brings another branch of the Heart Tree into bloom.',
        progressRatio:
          summary.totalTasks === 0 ? 0 : summary.completedTasks / summary.totalTasks,
        progressLabel: `${summary.completedTasks}/${summary.totalTasks} restorations complete`,
        objective: this.buildObjectiveState(),
        journey: this.buildJourneyState(),
        lines: [],
      };
    }

    const snapshot = this.world.getRegionSnapshot(this.activeRegionId);
    const tasks = this.world.getTasksForRegion(this.activeRegionId);
    const nextTask = this.world.getNextIncompleteTask(this.activeRegionId);

    return {
      title: snapshot.displayName,
      stageLabel: snapshot.stage,
      copy: tasks.findLast(task => this.world.isTaskComplete(task.id))?.resultDescription ?? snapshot.description,
      progressRatio: snapshot.completionRatio,
      progressLabel: `${snapshot.completedTasks.length}/${snapshot.totalTasks} local tasks completed`,
      objective: this.buildObjectiveState(),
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
    return {
      ratio: taskRatio,
      label: 'Restored',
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
          label: snapshot.displayName,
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
    if (this.observingGarden && this.time.elapsed <= this.interactionFocusExpiresAt) {
      return {target: this.interactionFocusTarget, strength: this.interactionFocusStrength};
    }
    const activeSpeakerId = this.dialogue.getFocusSpeakerId();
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
    this.observingGarden = false;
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

  private syncGroveStory(): void {
    if (this.worldMode === 'review') return;
    const summary = this.world.getValleySummary();
    this.chapter = groveChapter(this.world.getGroveMilestone(), summary.completedTasks === summary.totalTasks);
    const phase = { trail: 'arrival', lantern: 'lantern', gardens: 'exploring', homecoming: 'homecoming', sendoff: 'farewell', farewell: 'farewell' } as const;
    this.sceneRuntime.setJourneyScene?.(phase[this.chapter]);
  }

  private installStoryLantern(): void {
    if (this.sceneRuntime.id !== 'hub' || this.chapter !== 'trail') return;
    const object = new Object3D();
    object.position.fromArray(GROVE_ARRIVAL.lantern);
    this.sceneRuntime.interactables.push({
      id: 'wick_lantern', object,
      isActive: () => this.chapter === 'trail',
      getPrompt: () => 'E Kindle the path lantern',
      interact: () => this.lightWick(),
    });
  }

  private beginGroveVisit(): void {
    this.chapterGreetingShown = false;
    if (this.sceneRuntime.id !== 'hub') return;
    if (this.chapter === 'homecoming' || this.chapter === 'sendoff' || this.chapter === 'farewell') {
      void prepareSouvenirCard();
    }
    if (this.chapter === 'trail') {
      const { text } = journeyLines.path;
      this.dialogue.show('A voice in the mist', text, { accent: '#efc38a', fieldCaption: true });
    } else if (this.chapter === 'homecoming') {
      this.festivalCuePending = true;
      this.hud.showReward({ kicker: 'Heart Grove', title: 'The Night Bloom Festival', copy: 'Juniper and the garden keepers are waiting under the Heart Tree.', accent: '#f2c982' });
      this.pointToStoryTarget();
    } else if (this.chapter === 'lantern' || this.chapter === 'sendoff') {
      this.pointToStoryTarget();
    }
  }

  private wakeAudio(): void {
    if (this.introOverlay?.isOpen) return;
    this.audio.activate();
    if (this.worldMode === 'review') return;
    if (this.chapter === 'trail' && !this.pathVoiceStarted && !this.audio.muted) {
      const { speakerId, text } = journeyLines.path;
      this.audio.playDialogueLine(speakerId, text);
      this.dialogue.show('A voice in the mist', text, { accent: '#efc38a', fieldCaption: true });
      this.pathVoiceStarted = true;
    }
    if (this.festivalCuePending && !this.audio.muted) {
      this.audio.playJourneyCue('lantern');
      this.festivalCuePending = false;
    }
  }

  private getStoryTarget(): string | null {
    return storyTarget(this.chapter, this.sceneRuntime.id === 'hub', this.activeRegionId);
  }

  private pointToStoryTarget(): Interactable | undefined {
    const id = this.getStoryTarget();
    const target = this.sceneRuntime.interactables.find(item => item.id === id);
    if (target) this.wayfinder.pointAt(target.object.position, '#ffe6a0', this.time.elapsed + 9);
    return target;
  }

  private nearStoryPoint(target: Interactable, range: number): boolean {
    const p = target.object.position;
    return Math.hypot(this.player.position.x - p.x, this.player.position.z - p.z) < range;
  }

  private nearbyStoryContact(): Interactable | undefined {
    if (this.sceneRuntime.id !== 'hub') return;
    const id = this.getStoryTarget();
    if (!id) return;
    const contact = this.sceneRuntime.interactables.find(item => item.id === id);
    if (contact && this.nearStoryPoint(contact, 3.2)) return contact;
  }

  private lightWick(): void {
    if (!this.world.advanceGroveStory('lantern')) return;
    this.audio.stopDialogue();
    this.dialogue.clear();
    this.wayfinder.hide();
    const wick = new Vector3(...GROVE_ARRIVAL.lantern);
    wick.y += 1.25;
    this.player.playGesture('pulse');
    this.bloom.spawnBurst(wick, '#ffdc86', 0.85);
    this.audio.playJourneyCue('lantern');
    this.syncGroveStory();
    this.syncAudioWorldState();
    this.syncHud();
    this.hud.showReward({ kicker: 'A light answers', title: 'The wick catches', copy: 'One by one, the little lamps lead on to Juniper.', accent: '#eccb83' });
    this.pointToStoryTarget();
  }

  private greetAtHeartTree(): void {
    if (this.chapterGreetingShown || this.sceneRuntime.id !== 'hub' ||
        (this.chapter !== 'lantern' && this.chapter !== 'homecoming')) return;
    const juniper = this.currentInteractable;
    if (juniper?.id === 'juniper') {
      this.openConversation(this.chapter === 'lantern' ? 'mission' : 'welcome', juniper);
    }
  }

  private storyPrompt(): string | null {
    if (this.sceneRuntime.id !== 'hub') return null;
    const id = this.currentInteractable?.id;
    if (id === 'juniper' && this.chapter === 'lantern') return 'E Meet Juniper';
    if (id === 'juniper' && this.chapter === 'homecoming') return 'E Join the festival';
    if (id === 'sable' && this.chapter === 'sendoff') return 'E Receive Sable’s farewell';
    if (id?.startsWith('portal_') && (this.chapter === 'trail' || this.chapter === 'lantern')) return 'E Listen at the quiet gate';
    return null;
  }

  private tryStoryInteraction(target: Interactable): boolean {
    if (this.sceneRuntime.id !== 'hub') return false;
    if (target.id === 'juniper' && (this.chapter === 'lantern' || this.chapter === 'homecoming')) {
      this.openConversation(this.chapter === 'lantern' ? 'mission' : 'welcome', target);
      return true;
    }
    if (target.id === 'sable' && this.chapter === 'sendoff') {
      this.openConversation('farewell', target);
      return true;
    }
    if (target.id.startsWith('portal_') && (this.chapter === 'trail' || this.chapter === 'lantern')) {
      this.hud.setToast(this.chapter === 'trail' ? 'The gate is quiet. Kindle the lantern on the south path first.' : 'Juniper is waiting by the Heart Tree before you set out.');
      this.pointToStoryTarget();
      return true;
    }
    return false;
  }

  private endDanceShot(): void {
    if (!this.firstDance) return;
    this.audio.stopFestivalReel(this.firstDance.playhead);
    this.firstDance.playhead.finish();
    this.firstDance = null;
    this.root.classList.remove('first-dance');
  }

  private openConversation(kind: GroveEncounter, speaker: Interactable): void {
    if (this.conversation.isOpen) return;
    this.endDanceShot();
    if (kind === 'welcome') this.audio.preloadJourneyCue('welcome');
    this.chapterGreetingShown = true;
    this.encounter = kind;
    this.wayfinder.hide();
    this.dialogue.clear();
    this.audio.stopDialogue();
    this.input.releasePointerLock();
    this.mobileControls.setActive(false);
    this.player.playGesture('greet', speaker.object);
    const { speakerId, text } = journeyLines[kind];
    const character = this.world.getNpcDefinition(speakerId);
    this.world.recordNpcInteraction(speakerId);
    this.audio.playDialogueLine(speakerId, text);
    const beat = groveEncounters[kind];
    this.root.classList.add('conversation-open');
    this.conversation.show(beat.occasion, character.displayName, text, beat.answer, kind === 'farewell' ? this.buildSouvenirCardData() : undefined);
  }

  private closeConversation(accepted: boolean): void {
    const kind = this.encounter;
    if (!kind) return;
    this.encounter = null;
    this.conversation.hide();
    this.root.classList.remove('conversation-open');
    this.audio.stopDialogue();
    this.clearInteractionFocus();
    this.input.releasePointerLock();
    if (this.currentSettings.reducedMotion) this.cameraRig.arrive(this.player.position, this.player.group.rotation.y);
    if (accepted && this.world.advanceGroveStory(groveEncounters[kind].next)) {
      this.syncGroveStory();
      this.syncAudioWorldState();
      if (kind === 'mission') {
        this.hud.setToast('The gates are awake. Sunken Garden’s lantern is the color of river glass.');
        const gate = this.sceneRuntime.interactables.find(item => item.id === 'portal_sunken_garden');
        if (gate) this.wayfinder.pointAt(gate.object.position, '#9ff1dc', this.time.elapsed + 10);
      } else if (kind === 'welcome') {
        const partner = this.sceneRuntime.npcs.find(npc => npc.id === journeyLines.welcome.speakerId);
        const playhead = new ReelPlayhead();
        this.firstDance = { partner, playhead, lastAge: 0 };
        partner?.joinFirstDance(playhead);
        if (partner && !this.currentSettings.reducedMotion) this.root.classList.add('first-dance');
        this.player.playGesture('dance', partner?.object, playhead);
        this.audio.playJourneyCue('welcome', playhead);
        this.hud.showReward({ kicker: 'The Night Bloom Festival', title: 'Gardener of the four gates', copy: 'Juniper takes the first dance.', accent: '#eccc86' });
      } else {
        this.audio.playJourneyCue('farewell');
        this.player.playGesture('greet');
        this.hud.setToast('Heart Grove will remember you. Stay for the music, or visit the Bloom Arch whenever you like.');
      }
    }
    this.syncHud();
    this.restorePlayableInput();
  }

  private tryInteract(): void {
    const interactable = this.currentInteractable;
    if (!interactable || this.fieldSite || this.hud.isGuideOpen || !interactable.isActive(this.world)) {
      return;
    }

    this.endDanceShot();
    if (this.tryStoryInteraction(interactable)) return;
    const activity = fieldwork[interactable.id];
    if (activity) {
      this.beginFieldwork(interactable, activity);
      return;
    }

    if (this.lastInteractionId === interactable.id && this.audio.isInteractionAudioBusy()) {
      const remaining = this.audio.getInteractionAudioRemaining();
      this.hud.setToast(
        remaining > 1
          ? 'Let the current voice or creature sound finish first.'
          : 'Almost ready for the next interaction.',
      );
      return;
    }

    this.performInteraction(interactable);
  }

  private performInteraction(interactable: Interactable): void {
    this.lastInteractionId = interactable.id;
    this.captureInteractionFocus(interactable);
    if (this.sceneRuntime.npcs.some(npc => npc === interactable)) {
      this.player.playGesture('greet', interactable.object);
    }
    interactable.interact({
      world: this.world,
      bloom: this.bloom,
      audio: this.audio,
      dialogue: this.dialogue,
      hud: this.hud,
      portal: this.portal,
      playerSpeed: this.player.speed || this.portal.context.speed,
      recordCreatureInteraction: (creatureId) => {
        this.player.playGesture('offer', interactable.object);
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

  private beginFieldwork(site: Interactable, activity: Fieldwork): void {
    const task = this.world.getTaskDefinition(site.id);
    const region = this.world.getRegionDefinition(task.regionId);
    this.fieldSite = site;
    this.wayfinder.hide();
    this.dialogue.clear();
    this.hud.setPrompt(null);
    if (activity.kind === 'trail') {
      const origin = site.object.getWorldPosition(new Vector3());
      const stops = activity.stops.map(([x, z]) => new Vector3(origin.x + x, 0, origin.z + z));
      this.trail = { stops, step: 0, label: activity.waypoint, accent: region.accent };
      this.root.classList.add('field-trail-open');
      this.fieldPanel.openTrail(task.displayName, activity.instruction, region.accent);
      this.wayfinder.pointAt(stops[0], region.accent);
      return;
    }
    this.input.releasePointerLock();
    this.mobileControls.setActive(false);
    this.root.classList.add('fieldwork-open');
    this.fieldPanel.openDesk(activity, task.displayName, region.displayName, region.accent);
  }

  private updateFieldTrail(): void {
    const trail = this.trail;
    if (!trail) return;
    const stop = trail.stops[trail.step];
    const dx = stop.x - this.player.position.x;
    const dz = stop.z - this.player.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 1.4) {
      this.fieldPanel.updateTrail(trail.label, trail.step, trail.stops.length, Math.ceil(distance), Math.atan2(dx, -dz) + this.cameraRig.yaw);
      return;
    }
    this.wayfinder.markStop(trail.step, stop);
    this.bloom.spawnBurst(stop, trail.accent, 0.85);
    this.audio.playFieldNote(trail.step);
    trail.step += 1;
    if (trail.step === trail.stops.length) {
      this.endFieldwork(true);
    } else {
      this.wayfinder.pointAt(trail.stops[trail.step], trail.accent);
    }
  }

  private endFieldwork(completed: boolean): void {
    const site = this.fieldSite;
    if (!site) return;
    this.fieldSite = null;
    this.trail = null;
    this.wayfinder.hide();
    this.fieldPanel.close();
    this.root.classList.remove('fieldwork-open', 'field-trail-open');
    if (completed && site.isActive(this.world)) {
      this.performInteraction(site);
      if (this.world.isTaskComplete(site.id)) {
        this.player.playGesture('tend');
        const bed = site.getRestorationFocus?.();
        this.interactionFocusTarget = bed ?? null;
        this.interactionFocusStrength = bed ? 0.80 : 0;
        this.interactionFocusExpiresAt = this.time.elapsed + 8.5;
        this.observingGarden = true;
      }
    }
    this.restorePlayableInput();
  }

  private triggerPulse(): void {
    this.endDanceShot();
    this.player.playGesture('pulse');
    const footing = this.player.position.clone();
    footing.y -= 1.07;
    this.bloom.spawnBurst(footing, '#b6ffd7', 1.8, 'pulse');
    this.audio.playPulseTone();
    if (this.trail) {
      this.wayfinder.pointAt(this.trail.stops[this.trail.step], this.trail.accent);
      return;
    }
    const storyId = this.getStoryTarget();
    if (storyId) {
      const target = this.pointToStoryTarget();
      if (storyId === 'wick_lantern' && target && this.nearStoryPoint(target, 3.2)) this.lightWick();
      else this.hud.setToast(this.buildObjectiveState().title);
      return;
    }
    const next = this.world.getNextIncompleteTask(this.activeRegionId);
    const targetId = this.activeRegionId === 'heart_grove'
      ? next ? `portal_${next.regionId}` : 'exit_portal'
      : next?.regionId === this.activeRegionId ? next.id : `return_to_hub_${this.activeRegionId}`;
    const target = this.sceneRuntime.interactables.find((item) => item.id === targetId);
    if (target) {
      this.wayfinder.pointAt(target.object.getWorldPosition(new Vector3()), '#f0dea5', this.time.elapsed + 10);
    }
    this.hud.setToast(this.buildPulseHint());
  }

  private buildObjectiveState(): HudPanelState['objective'] {
    const story = groveObjective(this.chapter, this.sceneRuntime.id === 'hub', this.mobileControls.isVisible);
    if (story) return story;
    const summary = this.world.getValleySummary();
    if (summary.thrivingRegions === summary.totalRegions) {
      return {
        kicker: 'The Night Bloom Festival',
        title: this.sceneRuntime.id === 'hub' ? 'Stay for the festival' : 'Visit the blooming gardens',
        description: 'The valley is yours to wander. Visit the keepers, greet the wildlife, or look for the hidden keepsakes.',
        hint: 'The Bloom Arch in Heart Grove is open whenever you’re ready to leave.',
        progressLabel: `${summary.completedTasks}/${summary.totalTasks} restorations complete`,
        ratio: 1,
      };
    }

    if (this.activeRegionId === 'heart_grove') {
      const nextTask = this.world.getNextIncompleteTask('heart_grove');
      const destination = nextTask
        ? this.world.getRegionDefinition(nextTask.regionId)
        : null;
      return {
        kicker: 'Next restoration',
        title: destination ? `Enter ${destination.displayName}` : 'Choose a pocket world',
        description: nextTask
          ? `${nextTask.displayName} is the next care action waiting beyond its portal.`
          : 'Choose any glowing portal whose lantern has not fully awakened.',
        hint: this.mobileControls.isVisible ? 'Tap Pulse for a path to the gate.' : 'Press Q for a path to the gate.',
        progressLabel: `${summary.completedTasks}/${summary.totalTasks} valley actions`,
        ratio: ratio(summary.completedTasks, summary.totalTasks),
      };
    }

    const region = this.world.getRegionSnapshot(this.activeRegionId);
    const nextTask = this.world.getNextIncompleteTask(this.activeRegionId);
    if (nextTask?.regionId === this.activeRegionId) {
      return {
        kicker: 'Current objective',
        title: nextTask.displayName,
        description: nextTask.description,
        hint: this.mobileControls.isVisible ? 'Follow your Pulse to the site, then tap Use.' : 'Press Q to find the site, then E to begin.',
        progressLabel: `${region.completedTasks.length}/${region.totalTasks} local actions`,
        ratio: region.completionRatio,
      };
    }

    return {
      kicker: 'Pocket world restored',
      title: 'Return to Heart Grove',
      description:
        'This world is thriving. Its portal lantern is now lit in the central grove.',
      hint: 'Follow the return portal to choose the next pocket world.',
      progressLabel: `${region.completedTasks.length}/${region.totalTasks} local actions`,
      ratio: 1,
    };
  }

  private clearInteractionFocus(): void {
    this.observingGarden = false;
    this.interactionFocusTarget = null;
    this.interactionFocusStrength = 0;
    this.interactionFocusExpiresAt = 0;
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

    const { completedTasks, totalTasks } = this.world.getValleySummary();
    const title = kind === 'return' ? 'Return through the arch?' : 'Leave Heart Grove?';
    const copy = browserStorage.temporary
      ? 'This browser can keep your journey only while this page is open. Crossing the arch leaves this page.'
      : completedTasks < totalTasks
        ? 'The unfinished gardens will be here when you return. Your journey is saved in this browser.'
        : 'The lanterns will be here when you return. Cross the arch whenever you’re ready.';

    this.pendingPortalUrl = target;
    this.pendingPortalTransitionKind = kind;
    this.pendingPortalEarlyExit = isEarlyExit;
    this.root.classList.add('farewell-open');
    this.farewellOverlay.show({
      title,
      copy,
      destination: host,
      continueLabel: kind === 'return' ? 'Return through the arch' : 'Cross the arch',
      saveKeepsake: completedTasks === totalTasks
        ? () => downloadSouvenirCard(this.buildSouvenirCardData()) : undefined,
    });
    this.wakeAudio();
    void this.audio.playUiNarration('farewell');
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
      achievement: summary.completedTasks === summary.totalTasks ? 'Gardener of the four gates' : 'Travelling gardener',
      phrase: 'Whenever you come back, this gate will know your step.',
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

  private completePortalTransition(): void {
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
    this.pendingPortalUrl = null;
    this.pendingPortalTransitionKind = null;
    this.pendingPortalEarlyExit = false;
    this.audio.stopUiNarration();
    this.root.classList.remove('farewell-open');
    this.farewellOverlay.hide();
    this.hud.setToast('Stayed in Heart Grove.');
    this.restorePlayableInput();
  }

  private resetGame(): void {
    this.root.classList.remove('intro-open');
    if (this.fieldSite) this.endFieldwork(false);
    this.audio.resetJourney();
    this.hud.resetJourney();
    this.input.releasePointerLock();
    this.world.restartJourney();
    this.captureRegionStages();
    this.chapter = 'trail';
    this.pathVoiceStarted = false;
    this.player.setBloomLeapUnlocked(false);
    this.performanceMonitor.reset();
    this.beginSceneTransition('hub', true);
  }

  private applySettings(settings: SettingsData): void {
    this.currentSettings = settings;
    this.player.setReducedMotion(settings.reducedMotion);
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
        ? 'The return arch leads back to the lanterns and music in Heart Grove.'
        : `Life pulse: ${activeRegion.displayName} is complete. Return to Heart Grove through the portal to choose another world.`;
    }

    const nextTask = this.world.getNextIncompleteTask(this.activeRegionId);
    if (nextTask) {
      return `Life pulse: take a portal to ${this.world.getRegionDefinition(nextTask.regionId).displayName} for ${nextTask.displayName}.`;
    }

    return 'The Bloom Arch is lit whenever you’re ready to leave. The festival is yours to enjoy.';
  }

  destroy(): void {
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.sceneTransitionTimer);
    this.audio.stopUiNarration();
    window.removeEventListener('keydown', this.handleKeyDown);
    this.eventUnsubscribers.forEach((unsub) => unsub());
    this.eventUnsubscribers.length = 0;
    this.fieldPanel.dispose();
    this.wayfinder.dispose();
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
    this.conversation.dispose();
    this.audio.dispose();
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
