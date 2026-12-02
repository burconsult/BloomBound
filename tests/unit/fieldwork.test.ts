import { describe, expect, it } from 'vitest';
import { regionDefinitions, taskDefinitions } from '../../src/content';
import { fieldwork } from '../../src/content/fieldwork';
import { ChannelBoard, EchoPhrase } from '../../src/world/Fieldwork';

describe('restoration activities', () => {
  it('gives every pocket world one puzzle, a trail and a playable call', () => {
    expect(Object.keys(fieldwork).sort()).toEqual(taskDefinitions.map((task) => task.id).sort());
    for (const region of new Set(taskDefinitions.map((task) => task.regionId))) {
      const tasks = taskDefinitions.filter((task) => task.regionId === region);
      const definition = regionDefinitions.find((item) => item.id === region);
      expect(definition?.tasks).toEqual(tasks.map((task) => task.id));
      const kinds = tasks.map((task) => fieldwork[task.id]?.kind);
      expect(kinds.sort()).toEqual(['channels', 'echo', 'trail']);
      const vitality = tasks.reduce((sum, task) => sum + task.vitalityReward, 0);
      expect(vitality).toBe(definition?.vitality.max);
    }
  });

  for (const [id, recipe] of Object.entries(fieldwork)) {
    if (recipe?.kind !== 'channels') continue;
    it(`connects the inlet and outlet at ${id} only through a continuous path`, () => {
      const board = new ChannelBoard(recipe);
      expect(board.trace().complete).toBe(false);
      recipe.path.forEach((cell, index) => {
        for (let turn = 0; turn < (4 - recipe.turns[index]) % 4; turn++) board.rotate(cell);
      });
      expect(board.trace()).toEqual({ complete: true, lit: new Set(recipe.path) });
      for (const cell of recipe.path) {
        board.rotate(cell);
        expect(board.trace().complete).toBe(false);
        for (let i = 0; i < 3; i++) board.rotate(cell);
      }
    });
  }

  it('allows a phrase to be retried without keeping an incorrect partial match', () => {
    const phrase = new EchoPhrase([2, 1, 2, 0]);
    expect(phrase.answer(2)).toBe('match');
    expect(phrase.answer(0)).toBe('again');
    expect(phrase.matched).toBe(0);
    expect([2, 1, 2, 0].map((note) => phrase.answer(note))).toEqual(['match', 'match', 'match', 'complete']);
  });
});
