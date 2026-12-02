import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dialogueVoiceSamples } from '../../src/content/audioSamples';
import { journeyLines } from '../../src/content/dialogue/journey';
import guides from '../../src/content/dialogue/npcs.json';

describe('the valley voice cast', () => {
  it('plays a shipped recording of the speaker’s own line for each stage and story beat', () => {
    const check = (speaker: string, caption: string, take: string) => {
      const url = dialogueVoiceSamples[speaker][caption];
      expect(url).toBe(`/audio/voices/${speaker}-${take}.mp3`);
      expect(existsSync(new URL(`../../public${url}`, import.meta.url))).toBe(true);
    };
    for (const guide of guides) {
      for (const [stage, lines] of Object.entries(guide.dialoguePools)) {
        lines.forEach((line, index) => check(guide.id, line, `${stage}-${index}`));
      }
    }
    for (const [beat, { speakerId, text }] of Object.entries(journeyLines)) {
      check(speakerId, text, beat);
    }
  });
});
