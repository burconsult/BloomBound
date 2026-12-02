import { Color, Fog, MeshStandardMaterial, Scene, Vector2, Vector3 } from 'three';
import type { GameSceneId } from './regions/types';
import type { LightingRig } from './Lighting';
import { createGardenMist } from './GardenMist';
import { createGroveJourney, type GroveJourneyPhase } from './GroveJourney';
import { createBloomFestival } from './BloomFestival';
import { settledAge, type GardenSite } from './GardenRestoration';
import { createValleySky } from './ValleySky';
import { createGardenPond } from './GardenPond';
import { createFoothills } from './ValleyFoothills';
import { createWildflowerBeds, createDriftingPetals } from './ValleyFlowers';
import { createHeartTree } from './HeartTree';
import { paintValleyGround } from './ValleyGround';

// Separate sky, bounce, and directional colors keep each biome readable in shadow.
const pocketLight = {
  sunken_garden: {
    skyTint: '#fffcf3',
    mist: '#adc4bc',
    near: 15,
    far: 77,
    fill: '#d9eeea',
    bounce: '#91ad93',
    ambient: 1.64,
    sun: '#ffe2b1',
    key: 2.14,
    bearing: [-14, 22, 17],
  },
  cinder_meadow: {
    skyTint: '#fff2eb',
    mist: '#c3a29a',
    near: 19,
    far: 89,
    fill: '#e1d8e4',
    bounce: '#ad9373',
    ambient: 1.44,
    sun: '#ffd49e',
    key: 2.15,
    bearing: [-18, 17, 12],
  },
  mosslight_hollow: {
    skyTint: '#a4bcd5',
    mist: '#799395',
    near: 13,
    far: 77,
    fill: '#c3d9e6',
    bounce: '#78988a',
    ambient: 1.36,
    sun: '#d8e8c7',
    key: 1.48,
    bearing: [-9, 24, 14],
  },
  cloudmill_ridge: {
    skyTint: '#f2f6ff',
    mist: '#b1b6ca',
    near: 18,
    far: 95,
    fill: '#d3dff7',
    bounce: '#98a99f',
    ambient: 1.58,
    sun: '#ffecd0',
    key: 2.05,
    bearing: [-13, 23, 19],
  },
};

const landscapes = new WeakMap<Scene, ValleyLandscape>();
// Cache palette endpoints. Lighting changes continuously while a restored garden opens.
const palette = new Map<string, Color>();
function pigment(hex: string) {
  let color = palette.get(hex);
  if (!color) {
    color = new Color(hex);
    palette.set(hex, color);
  }
  return color;
}

export function getGardenTaskAge(scene: Scene, taskId: string): number {
  return landscapes.get(scene)?.taskAge(taskId) ?? -1;
}

export function getSunkenWaterLevels(scene: Scene) {
  return landscapes.get(scene)?.sunkenWaterLevels;
}

export function setLandscapeDetail(scene: Scene, low: boolean, reducedMotion: boolean): void {
  scene.userData.reducedMotion = reducedMotion;
  landscapes.get(scene)?.setDetail(low, reducedMotion);
}

export class ValleyLandscape {
  readonly ground: ReturnType<typeof paintValleyGround>;
  private readonly beds: ReturnType<typeof createWildflowerBeds>;
  private readonly sky: ReturnType<typeof createValleySky>;
  private readonly petals: ReturnType<typeof createDriftingPetals> | null;
  private readonly foothills: ReturnType<typeof createFoothills>;
  private readonly pond: ReturnType<typeof createGardenPond> | null;
  private readonly crown: ReturnType<typeof createHeartTree> | null;
  private readonly mist: ReturnType<typeof createGardenMist> | null;
  private readonly hush = { value: 0 };
  private readonly festivalDusk = { value: 0 };
  private duskTarget = 0;
  private readonly lanternPath: ReturnType<typeof createGroveJourney> | null;
  private festival?: ReturnType<typeof createBloomFestival>;
  private phase?: GroveJourneyPhase;
  private lightTarget = 0;
  private initialized = false;
  private lowDetail = false;
  private reducedMotion = false;
  private healing = 0;
  private lightRatio = 0;

  constructor(
    private readonly scene: Scene,
    private readonly id: GameSceneId,
    private readonly center: Vector3,
    private readonly lights: LightingRig,
    terrainMaterial: MeshStandardMaterial,
  ) {
    landscapes.set(scene, this);
    this.ground = paintValleyGround(id, new Vector2(center.x, center.z));
    this.beds = createWildflowerBeds(id, this.ground.nearPath);
    this.beds.group.position.copy(center);
    this.mist =
      id !== 'hub' && this.beds.restoration
        ? createGardenMist(id, this.beds.restoration, this.beds.clock)
        : null;
    if (this.mist) {
      this.mist.mesh.position.copy(center);
      scene.add(this.mist.mesh);
    }
    this.crown = id === 'hub' ? createHeartTree() : null;
    if (this.crown) scene.add(this.crown.group);
    this.petals = id === 'hub' ? createDriftingPetals(this.beds.clock) : null;
    if (this.petals) scene.add(this.petals);
    this.lanternPath = id === 'hub' ? createGroveJourney(this.beds.clock) : null;
    if (this.lanternPath) {
      scene.add(this.lanternPath.group);
      this.lanternPath.setPhase('exploring', true);
    }
    this.sky = createValleySky(id, this.hush, id === 'hub' ? this.festivalDusk : undefined);
    this.pond =
      id === 'sunken_garden'
        ? createGardenPond(this.beds.clock, this.sky.material.map, this.ground.nearPath)
        : null;
    if (this.pond) {
      this.pond.group.position.copy(center);
      scene.add(this.pond.group);
    }
    this.foothills = createFoothills(id, this.ground, terrainMaterial);
    this.foothills.group.position.copy(center);
    scene.add(this.sky, this.beds.group, this.foothills.group);

    // Portal worlds are offset from the origin. Light and shadow camera follow the actual island.
    lights.sun.target.position.copy(center);
    scene.add(lights.sun.target);
    lights.heartGlow.position.copy(center).y += 6;
  }

  taskAge(taskId: string): number {
    return this.beds.restoration?.age(taskId) ?? -1;
  }

  get sunkenWaterLevels() {
    return this.pond?.waterLevels;
  }

  configureSites(sites: GardenSite[]) {
    if (this.beds.restoration) this.beds.restoration.configure(sites);
    this.mist?.place(sites);
  }

  setDetail(low: boolean, reducedMotion: boolean): void {
    this.lowDetail = low;
    this.foothills.setDetail(low);
    this.lanternPath?.setDetail(low);
    this.reducedMotion = reducedMotion;
    this.updateCounts();
  }

  setHealing(ratio: number, tasks: readonly string[], origin?: Vector3): void {
    this.healing = ratio;
    const immediate = !this.initialized || this.reducedMotion;
    this.pond?.setRestoration(tasks, immediate);
    if (this.beds.restoration) {
      const local = origin && new Vector2(origin.x - this.center.x, origin.z - this.center.z);
      this.beds.restoration.sync(tasks, immediate, local);
    }
    this.initialized = true;
    this.setLightTarget(immediate);
    this.updateCounts();
  }

  setJourneyScene(phase: GroveJourneyPhase): void {
    if (!this.lanternPath || phase === this.phase) return;
    const immediate = !this.phase || this.reducedMotion;
    this.phase = phase;
    this.lanternPath.setPhase(phase, immediate);
    const festive = phase === 'homecoming' || phase === 'farewell';
    this.duskTarget = festive ? 1 : 0;
    if (immediate) this.festivalDusk.value = this.duskTarget;
    if (festive && !this.festival) {
      this.festival = createBloomFestival(this.beds.clock);
      this.scene.add(this.festival);
    }
    if (this.festival) this.festival.visible = festive;
    this.setLightTarget(immediate);
    this.updateCounts();
  }

  private setLightTarget(immediate: boolean) {
    this.lightTarget =
      this.id !== 'hub'
        ? this.healing
        : this.phase === 'arrival'
          ? 0
          : this.phase === 'lantern'
            ? 0.19
            : this.phase === 'homecoming' || this.phase === 'farewell'
              ? 1
              : 0.36 + this.healing * 0.64;
    if (immediate) {
      this.lightRatio = this.lightTarget;
      this.setLight(this.lightRatio);
    }
  }

  private setLight(ratio: number): void {
    const fog = this.scene.fog,
      { sky, sun } = this.lights;
    if (!(fog instanceof Fog)) return;
    if (this.id === 'hub') {
      this.hush.value = (1 - ratio) ** 1.7;
      this.sky.material.color.lerpColors(pigment('#abb5c7'), pigment('#fff9ee'), ratio);
      fog.color.lerpColors(pigment('#586b81'), pigment('#b0a6ac'), ratio);
      fog.near = 3.4 + 16.6 * ratio;
      fog.far = 26 + 86 * ratio;
      sky.color.lerpColors(pigment('#a0b7cb'), pigment('#ebe2e9'), ratio);
      sky.groundColor.lerpColors(pigment('#686e83'), pigment('#98a18d'), ratio);
      sky.intensity = 0.82 + 0.77 * ratio;
      sun.color.lerpColors(pigment('#a7c6e3'), pigment('#ffe5ba'), ratio);
      sun.intensity = 0.78 + 1.6 * ratio;
      sun.position.set(this.center.x - 11, 17 + ratio * 4, this.center.z + 19);
      sun.shadow.intensity = 0.42 + 0.19 * ratio;
      if (this.festivalDusk.value > 0) {
        const dusk = this.festivalDusk.value;
        fog.color.lerp(pigment('#928296'), dusk);
        sky.color.lerp(pigment('#c6c6ee'), dusk);
        sky.groundColor.lerp(pigment('#a5a3ad'), dusk);
        sky.intensity *= 1 - 0.15 * dusk;
        sun.color.lerp(pigment('#ffcb99'), dusk);
        sun.intensity *= 1 - 0.47 * dusk;
        sun.position.y -= dusk * 10;
        sun.shadow.intensity -= dusk * 0.13;
      }
      return;
    }
    const mood = pocketLight[this.id],
      chill = 1 - ratio;
    // The painted horizon, length of the sightline, fill and key recover together.
    // Keep the landmarks' silhouettes readable on arrival, including in the night wood.
    this.hush.value = 0.64 * chill;
    this.sky.material.color.lerpColors(pigment('#c1c5ce'), pigment(mood.skyTint), ratio);
    fog.color.lerpColors(pigment('#82939d'), pigment(mood.mist), ratio);
    fog.near = mood.near * (0.53 + 0.47 * ratio);
    fog.far = mood.far * (0.61 + 0.39 * ratio) + ratio * 6;
    sky.color.lerpColors(pigment('#c0cedb'), pigment(mood.fill), ratio);
    sky.groundColor.lerpColors(pigment('#899091'), pigment(mood.bounce), ratio);
    sky.intensity = mood.ambient * (0.75 + 0.25 * ratio) + ratio * 0.14;
    sun.color.lerpColors(pigment('#d3d9dd'), pigment(mood.sun), ratio);
    sun.intensity = mood.key * (0.59 + 0.41 * ratio) + ratio * 0.31;
    sun.position.set(this.center.x + mood.bearing[0], mood.bearing[1], this.center.z + mood.bearing[2]);
    sun.shadow.intensity = 0.47 + 0.08 * ratio;
  }

  tick(delta: number, gardener?: Vector3): void {
    if (!this.reducedMotion) this.beds.clock.value += delta;
    this.pond?.tick(delta, this.reducedMotion);
    this.lanternPath?.tick(delta, this.reducedMotion, gardener);
    if (this.lightRatio !== this.lightTarget || this.festivalDusk.value !== this.duskTarget) {
      const remaining = this.lightTarget - this.lightRatio;
      const step = this.reducedMotion ? Math.abs(remaining) : delta / (this.id === 'hub' ? 9 : 16);
      this.lightRatio =
        Math.abs(remaining) <= step ? this.lightTarget : this.lightRatio + Math.sign(remaining) * step;
      const duskStep = this.reducedMotion ? 1 : delta * 0.45;
      this.festivalDusk.value += Math.max(-duskStep, Math.min(duskStep, this.duskTarget - this.festivalDusk.value));
      this.setLight(this.lightRatio);
    }
    if (this.beds.restoration) {
      const growth = this.beds.restoration;
      growth.tick(delta, this.reducedMotion);
      if (this.mist) this.mist.mesh.visible = growth.fronts.some((f) => f.z < settledAge);
    }
  }

  private updateCounts(): void {
    const green = this.id === 'hub' && this.phase === 'arrival' ? 0 : this.healing;
    this.beds.setCounts(this.lowDetail, green);
    this.mist?.setDetail(this.lowDetail);
    if (this.petals) {
      this.petals.visible = !this.reducedMotion && green > 0.12;
      this.petals.count = Math.round((this.lowDetail ? 35 : 76) * (0.42 + this.healing * 0.58));
    }
    this.crown?.setDetail(this.lowDetail, green);
  }

  dispose(): void {
    landscapes.delete(this.scene);
    this.mist?.dispose();
    this.lanternPath?.dispose();
    if (this.petals) {
      this.petals.removeFromParent();
      this.petals.geometry.dispose();
      this.petals.material.dispose();
      this.petals.dispose();
    }
    this.sky.removeFromParent();
    this.beds.group.removeFromParent();
    this.foothills.group.removeFromParent();
    this.pond?.group.removeFromParent();
    this.crown?.group.removeFromParent();
    this.sky.material.map?.dispose();
    this.sky.material.dispose();
    this.sky.geometry.dispose();
    this.ground.texture.dispose();
    this.beds.dispose();
    this.foothills.dispose();
    this.pond?.dispose();
    this.crown?.dispose();
  }
}
