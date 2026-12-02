import { Color, Float32BufferAttribute, Group, MathUtils } from 'three';
import { createGroundingShadow } from './GroundingShadow';
import { FaunaSculpt, coatMaterial, fallowMaterial } from './FaunaSculpt';
import { woodlandPortrait, type WoodlandSpecies } from './WoodlandPortrait';
import { woodlandLeg, footfall } from './WoodlandGait';
export type { WoodlandSpecies } from './WoodlandPortrait';

export interface AnimalVisualRig {
  object: Group;
  update(elapsed: number, reducedMotion?: boolean): void;
  setMoving(moving: boolean, sprinting: boolean, speed?: number): void;
  greet(): void;
  triggerIdleGesture(): void;
}

const coats = {
  fox: { back: '#ad502e', side: '#db8146', belly: '#fff0cd', guard: '#724536', socks: '#533c39' },
  wolf: { back: '#4b5968', side: '#83999e', belly: '#e0e0c6', guard: '#485461', socks: '#727e80' },
  deer: { back: '#86604a', side: '#b7835d', belly: '#ede0c1', guard: '#6c5142', socks: '#846c55' },
};
export function createWoodlandAnimal(
  species: WoodlandSpecies,
  height = species === 'fox' ? 0.84 : 0.92,
  options: { antlers?: boolean } = {},
): AnimalVisualRig {
  const deer = species === 'deer',
    wolf = species === 'wolf',
    pelt = coats[species];
  const material = coatMaterial();
  const object = new Group(),
    model = new Group();
  const crowned = deer && Boolean(options.antlers);
  object.name = crowned ? 'Garden stag' : 'Garden ' + species;
  object.add(model);
  const shoulder = deer ? 0.64 : wolf ? 0.53 : 0.47;
  const offset = shoulder - 0.47;
  const torso = new FaunaSculpt();
  const saddle = new Color(wolf ? '#3b4c60' : deer ? '#8c6049' : '#a65031');
  torso.coat(
    [
      [-0.53, 0.53, 0.008, 0.038],
      [-0.47, 0.52, 0.113, 0.154],
      [-0.32, 0.53, deer ? 0.16 : 0.174, 0.195],
      [-0.205, 0.548, wolf ? 0.165 : 0.144, deer ? 0.163 : 0.151],
      [-0.085, 0.546, 0.152, deer ? 0.173 : 0.156],
      [0.1, 0.53, 0.169, wolf ? 0.224 : 0.188],
      [0.27, 0.55, 0.178, 0.219],
      [0.37, 0.58, 0.143, 0.164],
      [0.415, 0.602, 0.066, 0.084],
      [0.436, 0.605, 0.006, 0.013],
    ],
    pelt.back,
    pelt.side,
    pelt.belly,
    28,
    (tint, z, top) => {
      const mantle = MathUtils.smoothstep(top, 0.17 + 0.21 * Math.sin(z * 6.7), 0.94);
      tint.lerp(saddle, mantle * (wolf ? 0.87 : 0.48));
    },
    4,
  );
  const neckTop = deer ? 0.9 : 0.738;
  const neck = new FaunaSculpt();
  const neckBase = 0.51,
    neckZ = 0.25;
  // Fair the throat into the chest; the curved bib is painted into the same continuous surface.
  neck.neck(
    [
      [-0.055, 0.13, 0.103, -0.043],
      [0.028, 0.157, 0.142, -0.015],
      [0.089, 0.151, 0.142, 0.025],
      [0.144, deer ? 0.106 : 0.138, 0.118, 0.054],
      [neckTop - neckBase - 0.033, deer ? 0.078 : 0.113, 0.105, 0.086],
      [neckTop - neckBase + 0.032, 0.077, 0.076, 0.12],
    ],
    pelt.back,
    pelt.side,
    pelt.belly,
  );
  if (wolf) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = 0.112 + i * 0.01,
          y = 0.145 - i * 0.027,
          z = 0.03 - i * 0.017;
        neck.taper(
          [
            [sign * x, y + 0.024, z + 0.006],
            [sign * (x + 0.014), y, z - 0.014],
            [sign * (x + 0.031), y - 0.058, z - 0.064],
          ],
          [0.011, 0.023, 0.001],
          i % 2 ? '#91a09e' : '#aeb6aa',
        );
      }
    }
  }
  const trunk = torso.finish(species + ' coat', deer ? fallowMaterial(crowned) : material);
  trunk.position.y = offset;
  const neckJoint = neck.finish('Throat and breast', material);
  neckJoint.position.set(0, neckBase + offset, neckZ);
  const { head, ears, gaze, jaw } = woodlandPortrait(species, pelt, material, crowned);
  head.position.set(0, neckTop - neckBase - 0.04, 0.37 - neckZ);
  neckJoint.add(head);
  const body = new Group();
  body.add(trunk, neckJoint);
  model.add(body, createGroundingShadow(deer ? 0.85 : 0.82, 1.62, 0.32));
  const tailSculpt = new FaunaSculpt();
  if (deer) {
    tailSculpt.coat(
      [
        [-0.17, -0.1, 0.008, 0.005],
        [-0.12, -0.044, 0.05, 0.06],
        [-0.047, 0.018, 0.069, 0.068],
        [0.014, 0, 0.035, 0.04],
      ],
      pelt.back,
      pelt.belly,
      '#fff2cf',
    );
  } else {
    tailSculpt.coat(
      [
        [-0.67, wolf ? -0.26 : 0.058, 0.008, 0.008, wolf ? pelt.guard : '#ffeecc'],
        [-0.57, wolf ? -0.22 : 0.015, 0.071, 0.066, wolf ? pelt.guard : '#f5e3bd'],
        [-0.47, wolf ? -0.19 : -0.029, 0.1, 0.1, wolf ? pelt.back : '#e9cfaa'],
        [-0.43, -0.09, 0.106, 0.108],
        [-0.28, -0.09, 0.115, 0.109],
        [-0.11, -0.04, 0.094, 0.091],
        [0.05, 0, 0.039, 0.046],
      ],
      pelt.back,
      pelt.side,
      pelt.belly,
    );
  }
  const tail = tailSculpt.finish(species + ' brush', material);
  tail.position.set(0, 0.593 + offset, -0.393);
  body.add(tail);
  // Continuous brush bends with a delay toward its tip, with no visible seam between rigid sections.
  const base = tail.geometry.getAttribute('position');
  const flex = new Float32BufferAttribute(new Float32Array(base.count * 3), 3);
  for (let i = 0; i < base.count; i++) {
    const tip = MathUtils.smoothstep(-base.getZ(i), 0, deer ? 0.17 : 0.67);
    flex.setXYZ(i, tip * tip * (deer ? 0.09 : 0.22), tip * 0.018, 0);
  }
  tail.geometry.morphTargetsRelative = true;
  tail.geometry.morphAttributes.position = [flex];
  tail.updateMorphTargets();
  const legs = [
    woodlandLeg(species, pelt, false, -1, shoulder, material),
    woodlandLeg(species, pelt, false, 1, shoulder, material),
    woodlandLeg(species, pelt, true, -1, shoulder, material),
    woodlandLeg(species, pelt, true, 1, shoulder, material),
  ];
  model.add(...legs.map((limb) => limb.root));
  model.scale.setScalar(height / (neckTop + offset - 0.04 + (deer ? 0.295 : wolf ? 0.37 : 0.42)));
  const phase = Math.random() * Math.PI * 2,
    stepOffsets = [0, 0.5, 0.72, 0.22];
  let moving = false,
    sprint = false,
    speed = 0.82,
    weight = 0,
    gait = phase,
    previous = -1,
    graze = -8,
    greeting = -8;
  return {
    object,
    setMoving(walk, run, pace) {
      moving = walk;
      sprint = run;
      if (pace !== undefined) speed = pace;
    },
    triggerIdleGesture() {
      graze = previous;
    },
    greet() {
      greeting = previous;
    },
    update(elapsed, reducedMotion = false) {
      const delta = previous < 0 ? 0 : MathUtils.clamp(elapsed - previous, 0, 0.12);
      previous = elapsed;
      const calm = reducedMotion ? 0.28 : 1;
      weight = MathUtils.damp(weight, moving ? 1 : 0, 7.8, delta);
      const travel = shoulder * (sprint ? 1.34 : 0.89),
        realScale = model.scale.x * object.scale.x;
      gait += ((delta * speed * 0.6) / (travel * realScale)) * weight;
      const heave = (Math.cos(gait * Math.PI * 4) * 0.008 + (sprint ? 0.015 : 0)) * weight;
      const sniff = Math.sin(MathUtils.clamp((elapsed - graze) / 2.4, 0, 1) * Math.PI) ** 2 * (1 - weight);
      const helloAge = elapsed - greeting;
      const hello =
        MathUtils.smoothstep(helloAge, 0, 0.33) * (1 - MathUtils.smoothstep(helloAge, 1.26, 2.25)) * calm;
      const listen = Math.sin(elapsed * 0.85 + phase);
      const flick = Math.max(0, 1 - ((elapsed + phase) % 4.1) / 0.4);
      const blinkAge = (elapsed + phase) % 4.67;
      const blink = Math.max(0, 1 - Math.abs(blinkAge - 0.09) / 0.09);
      legs.forEach((limb, i) => {
        const offset = sprint ? (i === 1 || i === 2 ? 0.5 : 0) : stepOffsets[i];
        const step = footfall(gait + offset, travel, shoulder * (sprint ? 0.23 : 0.15));
        limb.pose(step.z * weight, step.y * weight, heave);
      });
      body.position.y = heave + 0.0025 * Math.sin(elapsed * 2.7 + phase) * calm;
      trunk.scale.y = 1 + Math.sin(elapsed * 2.7 + phase) * 0.006 * calm;
      neckJoint.rotation.x =
        (deer ? 0.61 : 0.23) * sniff * calm + (wolf ? -0.43 : deer ? -0.22 : -0.09) * hello;
      head.rotation.x =
        (deer ? 0.44 : 0.26) * sniff * calm +
        (wolf ? -0.52 : deer ? -0.13 : -0.12) * hello +
        0.032 * Math.cos(gait * Math.PI * 4) * weight;
      head.rotation.y = listen * (0.13 - weight * 0.09) * calm;
      head.rotation.z = listen * 0.032 * calm + (species === 'fox' ? 0.34 : 0.07) * hello;
      jaw.rotation.x =
        hello * (wolf ? 0.32 : deer ? 0.085 : 0.19) + 0.083 * sniff * (0.5 + 0.5 * Math.sin(elapsed * 9.3));
      gaze.scale.y = 1 - 0.92 * blink;
      for (const [i, ear] of ears.entries()) {
        const side = i === 0 ? -1 : 1;
        ear.rotation.y =
          side * (0.15 + 0.1 * Math.sin(elapsed * 0.71 + phase + i * 2.4) + 0.34 * hello) * calm;
        ear.rotation.z =
          side *
          (0.028 * Math.sin(elapsed * 1.16 + i) +
            0.27 * flick * Math.sin(flick * 6.4 + i) +
            0.074 * weight * Math.sin(gait * Math.PI * 2 - i)) *
          calm;
        ear.rotation.x = -sniff * 0.15 - hello * 0.14;
      }
      const wag = elapsed * (deer ? 2.7 : 2.3) + phase;
      tail.rotation.y =
        Math.sin(wag) * (deer ? 0.15 : 0.21) * calm + Math.sin(helloAge * 11) * hello * (deer ? 0.1 : 0.37);
      tail.rotation.x = (deer ? 0.68 : 0.32) * hello + 0.051 * Math.cos(gait * Math.PI * 2) * weight;
      tail.morphTargetInfluences![0] =
        (Math.sin(wag - 0.69) * 0.54 + Math.sin(helloAge * 11 - 0.8) * hello * 0.68) * calm;
    },
  };
}
