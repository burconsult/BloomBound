import { Group } from 'three';
import { createBloomCharmProp } from '../assets/PropFactory';
import type { Interactable, InteractionContext } from './Interactable';
import type { WorldState } from '../world/WorldState';
import {
  assertLiveImportedAsset,
  getImportedAssetModelSpec,
} from '../assets/ImportedAssetCatalog';
import { createImportedTheme } from '../assets/ImportedCharacterThemes';
import {
  createImportedReviewFigure,
  type ImportedReviewFigure,
} from '../assets/ImportedReviewFigure';

const HEART_CHARM_ASSET_ID = 'review-scenery-heart-icon-user';

export class BloomCharm implements Interactable {
  readonly object: Group;
  private readonly holder = new Group();
  private readonly importedHeart: ImportedReviewFigure | null = null;

  constructor(
    readonly id: string,
    position: [number, number, number],
    accent: string,
    private readonly world: WorldState,
    private readonly unlocksWhen?: (world: WorldState) => boolean,
    private readonly displayName = 'Bloom Charm',
    private readonly discoveryText?: string,
  ) {
    this.object = new Group();
    this.object.position.set(position[0], position[1], position[2]);
    this.object.add(this.holder);

    const fallback = createBloomCharmProp(accent).group;
    this.importedHeart = createBloomCharmFigure(accent, fallback, !!discoveryText);
    this.holder.add(this.importedHeart?.group ?? fallback);
    this.syncVisibility();
  }

  isActive(world: WorldState): boolean {
    return !world.isBloomCharmCollected(this.id) && this.isUnlocked(world);
  }

  getPrompt(world: WorldState): string | null {
    return this.isActive(world) ? `E Gather ${this.displayName}` : null;
  }

  interact(context: InteractionContext): void {
    if (!this.isUnlocked(context.world)) {
      return;
    }

    const result = context.world.collectBloomCharm(this.id);
    if (!result) {
      return;
    }

    context.audio.playPulseTone();
    context.bloom.spawnBurst(this.object.position.clone(), result.accent, 1.15);
    const countLabel = `${result.collected}/${result.total} found`;
    context.hud.setToast(
      this.discoveryText
        ? `${this.displayName} found. ${this.discoveryText} (${countLabel})`
        : `Bloom Charm gathered. ${countLabel}.`,
    );
    this.syncVisibility();
  }

  update(elapsed: number): void {
    this.syncVisibility();
    if (!this.object.visible) {
      return;
    }

    this.holder.rotation.y += 0.012;
    this.holder.position.y = Math.sin(elapsed * 2.2) * 0.08;
    this.importedHeart?.update(elapsed);
  }

  private isUnlocked(world: WorldState): boolean {
    return this.unlocksWhen ? this.unlocksWhen(world) : true;
  }

  private syncVisibility(): void {
    this.object.visible = !this.world.isBloomCharmCollected(this.id) && this.isUnlocked(this.world);
  }
}

function createBloomCharmFigure(
  accent: string,
  fallback: Group,
  isKeepsake: boolean,
): ImportedReviewFigure | null {
  try {
    assertLiveImportedAsset(HEART_CHARM_ASSET_ID);
    return createImportedReviewFigure({
      ...getImportedAssetModelSpec(HEART_CHARM_ASSET_ID, {
        targetHeight: isKeepsake ? 0.48 : 0.42,
        theme: createImportedTheme({
          skin: '#f2ead8',
          primary: accent,
          secondary: '#f7d8e2',
          accent,
          metal: '#c9c2b5',
          trim: '#fff5d8',
          hair: '#5b534a',
          boots: '#4b3c33',
          neutral: '#8a8277',
          eyes: '#2f3436',
        }),
        allowGlow: true,
        motionMode: 'hover',
        orbitRadius: isKeepsake ? [0.06, 0.04] : [0.04, 0.03],
        orbitSpeed: isKeepsake ? 1.12 : 1.32,
        orbitDrift: 0.04,
      }),
      fallback,
      bobAmplitude: 0,
      bobSpeed: 0,
      yaw: 0,
    });
  } catch (error) {
    console.warn('Heart charm model is unavailable; using procedural fallback.', error);
    return null;
  }
}
