import npcData from './dialogue/npcs.json';
import type { NpcDefinition, RegionStage } from '../world/types';

const stages: readonly RegionStage[] = ['blighted', 'awakening', 'thriving'];

const voiceFiles = {
  ferrin: {
    blighted: ['ember-blighted-0.mp3', 'ember-blighted-1.mp3'],
    awakening: ['ember-awakening-0.mp3', 'ember-awakening-1.mp3'],
    thriving: ['ember-thriving-0.mp3', 'ember-thriving-1.mp3'],
  },
  ember: {
    blighted: ['ferrin-blighted-0.mp3', 'ferrin-blighted-1.mp3'],
    awakening: ['ferrin-awakening-0.mp3', 'ferrin-awakening-1.mp3'],
    thriving: ['ferrin-thriving-0.mp3', 'ferrin-thriving-1.mp3'],
  },
  lumen: {
    blighted: ['lumen-blighted-0.mp3', 'lumen-blighted-1.mp3'],
    awakening: ['lumen-awakening-0.mp3', 'lumen-awakening-1.mp3'],
    thriving: ['lumen-thriving-0.mp3', 'lumen-thriving-1.mp3'],
  },
  tavi: {
    blighted: ['tavi-blighted-0.mp3', 'tavi-blighted-1.mp3'],
    awakening: ['tavi-awakening-0.mp3', 'tavi-awakening-1.mp3'],
    thriving: ['tavi-thriving-0.mp3', 'tavi-thriving-1.mp3'],
  },
  juniper: {
    blighted: ['juniper-blighted-0.mp3', 'juniper-blighted-1.mp3'],
    awakening: ['juniper-awakening-0.mp3', 'juniper-awakening-1.mp3'],
    thriving: ['juniper-thriving-0.mp3', 'juniper-thriving-1.mp3'],
  },
  rowan: {
    blighted: ['rowan-blighted-0.mp3', 'rowan-blighted-1.mp3'],
    awakening: ['rowan-awakening-0.mp3', 'rowan-awakening-1.mp3'],
    thriving: ['rowan-thriving-0.mp3', 'rowan-thriving-1.mp3'],
  },
  mira: {
    blighted: ['mira-blighted-0.mp3', 'mira-blighted-1.mp3'],
    awakening: ['mira-awakening-0.mp3', 'mira-awakening-1.mp3'],
    thriving: ['mira-thriving-0.mp3', 'mira-thriving-1.mp3'],
  },
  sable: {
    blighted: ['sable-blighted-0.mp3', 'sable-blighted-1.mp3'],
    awakening: ['sable-awakening-0.mp3', 'sable-awakening-1.mp3'],
    thriving: ['sable-thriving-0.mp3', 'sable-thriving-1.mp3'],
  },
} as const;

export const dialogueVoiceSamples = Object.fromEntries(
  (npcData as NpcDefinition[]).map((npc) => {
    const npcVoiceFiles = voiceFiles[npc.id as keyof typeof voiceFiles];
    const lines = Object.fromEntries(
      stages.flatMap((stage) =>
        npc.dialoguePools[stage].map((line, index) => [
          line,
          `/audio/voices/${npcVoiceFiles[stage][index]}`,
        ]),
      ),
    );
    return [npc.id, lines];
  }),
) as Record<string, Record<string, string>>;

export const taskFxSamples = {
  plant: '/audio/sfx/bloom-plant.mp3',
  repair: '/audio/sfx/bloom-repair.mp3',
  release: '/audio/sfx/bloom-release.mp3',
  pulse: '/audio/sfx/bloom-pulse.mp3',
  lanternAwaken: '/audio/sfx/lantern-awaken.mp3',
  restorationCue: '/audio/sfx/restoration-cue.mp3',
} as const;

export const movementFxSamples = {
  footstepA: '/audio/sfx/step-soft-a.mp3',
  footstepB: '/audio/sfx/step-soft-b.mp3',
  jump: '/audio/sfx/jump-soft.mp3',
  land: '/audio/sfx/land-soft.mp3',
  dash: '/audio/sfx/dash-whoosh.mp3',
} as const;

export const reviewAnimalFxSamples = {
  wolf: '/audio/review/wolf-howl.mp3',
  fox: '/audio/review/fox-chirp.mp3',
  crow: '/audio/review/crow-caw.mp3',
  hummingbird: '/audio/review/hummingbird-flutter.mp3',
  deer: '/audio/review/deer-snort.mp3',
} as const;

export const ambienceLoopSamples = {
  musicBed: '/audio/music/valley-bed-loop.mp3',
  musicBloom: '/audio/music/valley-bloom-loop.mp3',
  birds: '/audio/loops/birds-loop.mp3',
  bees: '/audio/loops/bees-loop.mp3',
  water: '/audio/loops/water-loop.mp3',
  windmill: '/audio/loops/windmill-loop.mp3',
  chimes: '/audio/loops/chimes-loop.mp3',
  hollow: '/audio/loops/hollow-loop.mp3',
} as const;

export const uiNarrationSamples = {
  intro: '/audio/ui/intro-narration.mp3',
  farewell: '/audio/ui/farewell-note.mp3',
} as const;

export const allDialogueSampleUrls = Object.values(dialogueVoiceSamples).flatMap((lines) =>
  Object.values(lines),
);

export const allEffectSampleUrls = [
  ...new Set([
    ...Object.values(taskFxSamples),
    ...Object.values(movementFxSamples),
    ...Object.values(reviewAnimalFxSamples),
  ]),
];

export const allLoopSampleUrls = Object.values(ambienceLoopSamples);
