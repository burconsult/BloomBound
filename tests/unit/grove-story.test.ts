import { describe, expect, it } from 'vitest';
import { migrateSaveData } from '../../src/core/SaveStore';
import { festivalReel, ReelPlayhead } from '../../src/content/festivalReel';
import { groveChapter, storyTarget } from '../../src/world/GroveStory';

describe('the lantern path and Night Bloom Festival', () => {
  it('brings a new gardener in through the mist and keeps their lit lantern on reload', () => {
    const save = { version: 5, regions: {}, journey: {} };
    expect(migrateSaveData(save)?.journey?.groveMilestone).toBe('trail');
    expect(migrateSaveData({ ...save, journey: { groveMilestone: 'lantern', talkedNpcIds: ['mira'] } })?.journey?.groveMilestone).toBe('lantern');
  });

  it('lets gardeners with earlier progress carry on, including collectors', () => {
    for (const oldProgress of [
      { journey: { firstBloomComplete: true } },
      { collectibles: { collectedCharmIds: ['a-charm'] } },
      { regions: { sunken_garden: { completedTasks: ['repair_irrigation'] } } },
    ]) expect(migrateSaveData({ version: 5, ...oldProgress })?.journey?.groveMilestone).toBe('gardens');
  });

  it('leads a restored gardener home, then to Juniper and Sable, and remembers their farewell', () => {
    const party = groveChapter('gardens', true);
    expect(storyTarget(party, false, 'cloudmill_ridge')).toBe('return_to_hub_cloudmill_ridge');
    expect(storyTarget(party, true, 'heart_grove')).toBe('juniper');
    expect(storyTarget(groveChapter('celebrated', true), true, 'heart_grove')).toBe('sable');
    expect(storyTarget(groveChapter('farewell', true), true, 'heart_grove')).toBeNull();
    expect(groveChapter('gardens', false)).toBe('gardens');
  });

  it('keeps the dance on beat when the score loads late or is muted mid-step', () => {
    const reel = new ReelPlayhead();
    let silentClock = 20;
    let audioClock = 4;
    const start = reel.useClock(() => silentClock);
    silentClock += 1.8;
    expect(reel.useClock(() => audioClock)).toBeCloseTo(start + 1.8);
    audioClock += 2.4;
    expect(reel.useClock(() => silentClock)).toBeCloseTo(start + 4.2);
    silentClock += 1;
    expect(reel.age()).toBeCloseTo(start + 5.2);
    reel.finish();
    expect(reel.age()).toBe(festivalReel.duration);
  });
});
