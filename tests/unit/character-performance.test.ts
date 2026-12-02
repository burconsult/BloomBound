import { Box3, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { getGuideAppearance } from '../../src/entities/NPC';
import { buildPlayerAvatar } from '../../src/player/PlayerAvatar';
import { createGroveGuide } from '../../src/assets/GroveGuides';

vi.mock('../../src/assets/GroundingShadow', () => ({
  createGroundingShadow: () => new Mesh(undefined, new MeshBasicMaterial()),
}));

describe('generated character rigs', () => {
  it('lets two speakers share an appearance without sharing their performance or accent', () => {
    const appearance = getGuideAppearance('new-river-guide', 'waterkeeper');
    expect(appearance).toBe('ferrin');
    const first = createGroveGuide(appearance, '#c6ecf4');
    const second = createGroveGuide(appearance, '#c6ecf4');
    first.setAccent('#ffa150');
    first.setSpeaking(true);
    for (let frame = 0; frame <= 38; frame++) {
      first.updateMotion(frame / 60, 0, true, false);
      second.updateMotion(frame / 60, 0, true, false);
    }
    const expressions = (guide: typeof first) => (guide.group.getObjectByName('ferrin-expression') as Mesh).morphTargetInfluences!;
    const pin = (guide: typeof first) => (guide.group.getObjectByName('ferrin-festival-pin') as Mesh).material as MeshStandardMaterial;
    expect(expressions(first)[1]).toBeGreaterThan(expressions(second)[1]);
    expect(pin(first).color.getHexString()).toBe('ffa150');
    expect(pin(second).color.getHexString()).toBe('c6ecf4');
  });

  it('keeps the gardener’s boots on the ground while reaching and then standing back up', () => {
    const gardener = buildPlayerAvatar('#e5b074');
    gardener.group.position.y = 0;
    const soles = gardener.group.getObjectsByProperty('name', 'Gardener boot sole');
    const hips = gardener.group.getObjectByName('Travelling gardener')!;
    gardener.playGesture('offer');
    let lowestHip = 0;
    expect(soles.length).toBe(2);
    for (let frame = 0; frame <= 180; frame++) {
      gardener.updateMotion(frame / 60, 0, true, false, { yaw: 0.35, pitch: 0.52 });
      gardener.group.updateMatrixWorld(true);
      lowestHip = Math.min(lowestHip, hips.position.y);
      for (const sole of soles) {
        const floor = new Box3().setFromObject(sole, true).min.y;
        expect(Math.abs(floor)).toBeLessThan(0.01);
      }
    }
    expect(lowestHip).toBeLessThan(-0.1);
    expect(Math.abs(hips.position.y)).toBeLessThan(0.01);
  });
});
