import { Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import type { PlayerCharacterVisual } from '../assets/CharacterVisual';
import { createGardenerFigure } from '../assets/GardenerFigure';
import { createGardenerOutfit } from '../assets/GardenerOutfit';
import { createGroundingShadow } from '../assets/GroundingShadow';
import { createGardenerPerformance } from './GardenerPerformance';

export function buildPlayerAvatar(accent: string): PlayerCharacterVisual {
  const group = new Group();
  group.name = 'Gardener avatar';
  group.position.y = -1.08;
  const figure = createGardenerFigure();
  const performance = createGardenerPerformance(figure);
  const { root, chest, head, limbs } = figure;
  const outfit = createGardenerOutfit(accent);
  outfit.attach(chest, head);
  const shadow = createGroundingShadow(0.67, 0.53, 0.27);
  const claspMaterial = new MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.24,
    roughness: 0.29,
    metalness: 0.14,
  });
  const clasp = new Mesh(new SphereGeometry(1, 12, 8), claspMaterial);
  clasp.position.set(0.007, 0.446, 0.137);
  clasp.scale.set(0.024, 0.03, 0.015);
  chest.add(clasp);
  group.add(root, shadow);

  let lastTime = 0,
    phase = 0,
    pace = 0,
    tuck = 0,
    landing = 0,
    lastGrounded = true;
  let reducedMotion = false;
  let accessoryTime = 0;
  return {
    group,
    playGesture: performance.playGesture,
    setReducedMotion(value) {
      reducedMotion = value;
      performance.setReducedMotion(value);
    },
    setAccent(color) {
      outfit.setAccent(color);
      claspMaterial.color.set(color);
      claspMaterial.emissive.set(color);
    },
    applyStage(stage) {
      claspMaterial.emissiveIntensity = { blighted: 0.24, awakening: 0.4, thriving: 0.58 }[stage];
    },
    setRestoredWorlds: outfit.setBloomCount,
    setSpeaking() {},
    updateMotion(elapsed, movement, grounded, sprinting, gaze) {
      const dt = Math.min(0.1, Math.max(0, elapsed - lastTime));
      lastTime = elapsed;
      const blend = 1 - Math.exp(-13 * dt);
      pace += (movement - pace) * blend;
      tuck += ((grounded ? 0 : 1) - tuck) * blend;
      landing = !lastGrounded && grounded ? 1 : landing * Math.exp(-10 * dt);
      lastGrounded = grounded;
      phase += dt * pace * (sprinting ? 13.4 : 15.5);
      const stride = Math.sin(phase),
        breath = Math.sin(elapsed * 1.7);
      const groundedStride = pace * (1 - tuck);

      root.rotation.z = stride * groundedStride * 0.017;
      chest.position.y = 0.79 + breath * 0.003 + (1 - Math.cos(2 * phase)) * groundedStride * 0.011;
      chest.rotation.set(
        0.1 * pace + 0.065 * tuck + landing * 0.06,
        -stride * groundedStride * 0.104,
        -stride * groundedStride * 0.026,
      );
      head.rotation.set(
        -chest.rotation.x * 0.55 + breath * 0.012,
        -chest.rotation.y * 0.65,
        0.012 * Math.sin(elapsed * 0.75),
      );
      const blink = (elapsed + 0.93) % 4.8;
      figure.expression[0] = blink < 0.16 ? Math.sin((Math.PI * blink) / 0.16) : 0;
      for (const { side, arm, elbow, thigh, knee, ankle } of limbs) {
        const lead = stride * side;
        const swing = Math.max(0, Math.cos(phase) * side);
        const hip =
          -lead * (0.77 + 0.19 * pace) * groundedStride -
          tuck * (side < 0 ? 0.58 : 0.27) -
          landing * 0.16;
        const bend =
          0.035 +
          swing * swing * groundedStride * (0.68 + 0.58 * pace) +
          tuck * (side < 0 ? 0.91 : 0.7) +
          landing * 0.32;
        thigh.rotation.x = hip;
        knee.rotation.x = bend;
        ankle.rotation.x = -(hip + bend) * 0.67 - lead * groundedStride * 0.1;
        arm.rotation.set(
          -0.055 + lead * groundedStride * 0.7 - tuck * 0.3,
          0,
          side * (0.037 + tuck * 0.3 + landing * 0.08),
        );
        elbow.rotation.x = -0.18 - groundedStride * (0.25 + 0.25 * Math.max(0, -lead)) - tuck * 0.3;
      }
      shadow.visible = grounded;
      shadow.material.opacity = 0.27 - 0.05 * pace;
      performance.update(dt, pace, grounded, gaze);
      // Follow the lower sole through heel strike, toe-off and a crouch.
      let floor = Infinity;
      for (const { thigh, knee, ankle } of limbs) {
        const hip = thigh.rotation.x;
        const shin = hip + knee.rotation.x;
        const boot = shin + ankle.rotation.x;
        const soleY = thigh.position.y + knee.position.y * Math.cos(hip) + ankle.position.y * Math.cos(shin)
          - 0.078 * Math.cos(boot) - (boot > 0 ? 0.146 : -0.078) * Math.sin(boot);
        floor = Math.min(floor, soleY + thigh.position.x * Math.sin(root.rotation.z));
      }
      const flight = sprinting ? pace * 0.073 * stride * stride : 0;
      root.position.y = (flight - floor) * (1 - tuck);
      accessoryTime += dt * (reducedMotion ? 0.2 : 1);
      const fabricPace = reducedMotion ? pace * 0.2 : pace;
      const fabricStride = reducedMotion ? 0 : stride;
      figure.updateHair(accessoryTime, fabricPace, fabricStride);
      outfit.update(accessoryTime, fabricPace, fabricStride);
    },
  };
}
