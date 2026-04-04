export const dialogueVoiceSamples: Record<string, Record<string, string>> = {
  ferrin: {
    "You can hear it now, can't you? The stone is beginning to sing under the water.":
      '/audio/voices/ferrin-awakening-0.mp3',
  },
  ember: {
    'Hear that? The field has rhythm again.':
      '/audio/voices/ember-awakening-0.mp3',
  },
  lumen: {
    'The lantern fungi have started speaking to each other again.':
      '/audio/voices/lumen-awakening-0.mp3',
  },
  tavi: {
    'There it is. The first real gust.':
      '/audio/voices/tavi-awakening-0.mp3',
  },
  juniper: {
    'The festival arch is awake again. Even the air feels lighter.':
      '/audio/voices/juniper-thriving-0.mp3',
  },
};

export const effectSamples = {
  plant: '/audio/sfx/restoration-cue.mp3',
  repair: '/audio/sfx/restoration-cue.mp3',
  release: '/audio/sfx/restoration-cue.mp3',
  pulse: '/audio/sfx/lantern-awaken.mp3',
} as const;
