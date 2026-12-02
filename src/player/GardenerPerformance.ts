import { MathUtils } from 'three';
import type { CharacterGaze, GardenerGesture } from '../assets/CharacterVisual';
import type { createGardenerFigure } from '../assets/GardenerFigure';
import { festivalReel, ReelPlayhead, reelSway } from '../content/festivalReel';

const durations = { greet: 1.9, offer: 2.35, tend: 2.15, pulse: 0.95, dance: festivalReel.duration };

/** Layers a brief action over the pose produced by the walking rig. */
export function createGardenerPerformance(figure: ReturnType<typeof createGardenerFigure>) {
  let action: GardenerGesture | null = null;
  let reel: ReelPlayhead | null = null;
  let age = 0;
  let idleTime = 0;
  let yaw = 0;
  let pitch = 0;
  let reduced = false;

  return {
    setReducedMotion(value: boolean) { reduced = value; },
    playGesture(next: GardenerGesture | null, playhead?: ReelPlayhead) {
      action = next;
      reel = next === 'dance' ? playhead ?? new ReelPlayhead() : null;
      age = idleTime = 0;
      if (!next) yaw = pitch = 0;
    },
    update(dt: number, pace: number, grounded: boolean, gaze?: Readonly<CharacterGaze>) {
      const { head, chest, limbs } = figure;
      const still = grounded ? 1 - MathUtils.smoothstep(pace, 0.02, 0.59) : 0;
      if (action) {
        age = reel ? reel.age() : age + dt;
        if (age >= durations[action]) {
          action = null;
          reel = null;
        }
      }
      idleTime = action || gaze || still < 0.98 ? 0 : idleTime + dt;

      // A long quiet interval between glances and a small hitch of the satchel strap.
      const cycle = idleTime % 17.5;
      const glance = reduced ? 0 : MathUtils.smoothstep(cycle, 4.8, 5.5) * (1 - MathUtils.smoothstep(cycle, 7.3, 8.35));
      const hitch = reduced ? 0 : MathUtils.smoothstep(cycle, 13.2, 13.75) * (1 - MathUtils.smoothstep(cycle, 14.3, 15.15));
      yaw = MathUtils.damp(yaw, (gaze?.yaw ?? glance * 0.42) * still, 7, dt);
      pitch = MathUtils.damp(pitch, (gaze?.pitch ?? hitch * 0.22) * still, 6, dt);
      head.rotation.y += yaw;
      head.rotation.x += pitch;
      chest.rotation.y += yaw * 0.17;

      const envelope = action
        ? MathUtils.smoothstep(age, 0, durations[action] * 0.23) *
          (1 - MathUtils.smoothstep(age, durations[action] * 0.64, durations[action]))
        : 0;
      const weight = envelope * (reduced ? 0.42 : 1);
      const greet = action === 'greet' ? weight : 0;
      const offer = action === 'offer' ? weight : 0;
      const tend = action === 'tend' ? weight : 0;
      const pulse = action === 'pulse' ? weight : 0;
      const dance = action === 'dance' ? weight * still : 0;
      const beat = dance && !reduced ? reelSway(age) : 0;
      chest.rotation.z += dance * beat * 0.14;
      chest.rotation.y += dance * beat * 0.27;
      head.rotation.z -= dance * beat * 0.09;
      figure.expression[2] = 0.12 + greet * 0.78 + offer * 0.48 + dance * 0.8;
      figure.expression[3] = pulse * 0.68 + greet * 0.32;
      figure.expression[4] = MathUtils.clamp(yaw * 1.4, -1, 1);
      // Birds receive a raised hand. A low fox or a flower bed draws the gardener down.
      const low = MathUtils.smoothstep(pitch, 0.02, 0.44);
      const kneeAngle = (offer * low * 0.66 + tend * 0.7) * still;
      chest.rotation.x += (offer * low * 0.25 + tend * 0.34) * still;
      head.rotation.x += (greet * 0.085 + tend * 0.17) * still;
      for (const { side, arm, elbow, thigh, knee, ankle } of limbs) {
        const step = dance * Math.max(0, side * beat);
        thigh.rotation.x -= step * 0.35;
        knee.rotation.x += step * 0.68;
        ankle.rotation.x -= step * 0.38;
        arm.rotation.z += dance * side * (0.52 + side * beat * 0.17);
        elbow.rotation.x -= dance * (0.66 + side * beat * 0.24);
        thigh.rotation.x -= kneeAngle;
        knee.rotation.x += 2 * kneeAngle;
        ankle.rotation.x -= kneeAngle;
        if (side > 0) {
          const wave = reduced ? 0 : Math.sin(age * 11) * 0.13;
          arm.rotation.z += greet * (0.88 + wave) + pulse * 0.66 + offer * 0.15;
          arm.rotation.x -= greet * 0.42 + offer * (1.05 - low * 0.34) + tend * 0.68 + pulse * 0.8;
          elbow.rotation.x -= greet * 1.52 + pulse * 0.64 + offer * 0.33;
        } else {
          arm.rotation.z -= pulse * 0.35 + kneeAngle * 0.21;
          arm.rotation.x -= hitch * 0.6 + pulse * 0.49;
          elbow.rotation.x -= hitch * 1.59 + pulse * 0.44;
        }
      }
    },
  };
}
