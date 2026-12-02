import { MathUtils, type Object3D } from 'three';
import type { GroveGuideId } from './GroveGuidePortraits';
import { festivalReel, reelSway } from '../content/festivalReel';

interface ArmPose {
  /** Lift forward, spread sideways, turn toward the tool, and flex the elbow, in radians. */
  lift: number; spread: number; turn: number; bend: number;
}
const arm = (lift: number, spread: number, turn: number, bend: number): ArmPose => ({ lift, spread, turn, bend });
interface Performance {
  width: number; phase: number; period: number;
  workLeft: ArmPose; workRight: ArmPose;
  pitch: number; yaw: number; tilt: number;
}

/** New guides can pair a resting pose and a four-beat work phrase with any matching hand tools. */
export const guidePerformances = {
  // Juniper lifts a small flower to her nose, holding the basket clear of her skirt.
  juniper: { width: 1.035, phase: 1.2, period: 9.3, workLeft: arm(0.19,0.11,0.05,0.26), workRight: arm(1.07,0,-0.34,1.26), pitch: 0.21, yaw: 0.16, tilt: -0.09 },
  // Rowan unfolds a trail map and traces a route with the other hand.
  rowan: { width: 0.99, phase: 3.4, period: 10.4, workLeft: arm(0.36,-0.12,0.8,0.7), workRight: arm(0.61,-0.28,-1.07,0.61), pitch: 0.33, yaw: -0.24, tilt: 0.055 },
  // Mira lifts the ribbon wand like a conductor’s baton, with the reel in her right hand.
  mira: { width: 0.97, phase: 5.1, period: 8.8, workLeft: arm(0.68,0.4,0.18,0.84), workRight: arm(0.23,0.09,-0.24,0.42), pitch: -0.07, yaw: -0.29, tilt: 0.10 },
  // Sable leans on the archkey and indicates the portals with an open hand.
  sable: { width: 1.07, phase: 3.5, period: 11.7, workLeft: arm(0,0,0,0), workRight: arm(0.64,0.37,0.7,0.29), pitch: -0.035, yaw: 0.37, tilt: -0.045 },
  // Ferrin inclines his ear to the channel, keeping the staff planted in the bank.
  ferrin: { width: 1.06, phase: 1.5, period: 9.5, workLeft: arm(0,0,0,0), workRight: arm(1.82,0.01,-0.31,1.36), pitch: 0.075, yaw: -0.32, tilt: -0.14 },
  // Ember swings the handbell and lets her other hand carry the beat.
  ember: { width: 0.98, phase: 2.8, period: 8.45, workLeft: arm(0.55,0.33,-0.09,0.54), workRight: arm(0.45,0.24,-0.12,0.35), pitch: 0.014, yaw: -0.24, tilt: 0.12 },
  // Lumen raises the spore lantern, then shelters the growing caps with one hand.
  lumen: { width: 1.015, phase: 4.6, period: 10.3, workLeft: arm(0.79,0.24,0.35,0.95), workRight: arm(0.49,0.03,-0.88,0.62), pitch: 0.24, yaw: -0.28, tilt: 0.085 },
  // Tavi shades her eyes to look for the next flock.
  tavi: { width: 0.95, phase: 2.1, period: 9.2, workLeft: arm(0.13,0.13,-0.08,0.36), workRight: arm(2.1,0.15,-0.60,0.42), pitch: -0.18, yaw: 0.34, tilt: -0.065 },
} satisfies Record<GroveGuideId, Performance>;

export interface GuideArm {
  shoulder: Object3D; elbow: Object3D; tool?: Object3D; ribbons?: number[];
}
interface GuideJoints { body: Object3D; head: Object3D; arms: GuideArm[]; expression: number[]; hem: number[] }
const smooth = MathUtils.smoothstep;

export function createGuidePerformance(id: GroveGuideId, rig: GuideJoints) {
  const pose = guidePerformances[id];
  let visitor = 0, yaw = 0, talking = 0, lastTime = 0, salutation = 1;
  let nearby = false;
  return (elapsed: number, speaking: boolean, targetYaw: number, proximity: number, reducedMotion: boolean, reelAge: number) => {
    const dt = Math.min(0.12, Math.max(0, elapsed - lastTime));
    lastTime = elapsed;
    const follow = 1 - Math.exp(-dt * 6);
    visitor += (proximity - visitor) * follow;
    yaw += (targetYaw - yaw) * follow;
    talking += ((speaking ? 1 : 0) - talking) * follow;
    if (!nearby && proximity > 0.74) { salutation = 0; nearby = true; }
    if (nearby && proximity < 0.18) nearby = false;
    salutation = Math.min(1, salutation + dt / 2.0);
    const greeting = Math.sin(Math.PI * salutation) ** 2;
    const motion = reducedMotion ? 0 : 1;
    const beat = ((elapsed + pose.phase) % pose.period) / pose.period;
    const envelope = smooth(beat, 0.08, 0.27) * (1 - smooth(beat, 0.6, 0.81));
    const dancing = reelAge < festivalReel.duration;
    const dance = dancing ? smooth(reelAge, 0, 0.42) * (1 - smooth(reelAge, festivalReel.finalNote, festivalReel.duration)) : 0;
    const sway = dancing ? reelSway(reelAge) * dance * motion : 0;
    const work = envelope * (1 - talking * 0.92) * (1 - greeting * 0.85) * motion * (1 - dance);
    const breath = Math.sin(elapsed * 1.48 + pose.phase) * motion;
    const rhythm = Math.sin(beat * Math.PI * 8);
    const syllable = Math.sin(elapsed * 9.7 + pose.phase) * 0.5 + 0.5;
    const cadence = Math.sin(elapsed * 2.8 + pose.phase);
    const breeze = elapsed * 1.7 + pose.phase;
    rig.hem[0] = Math.sin(breeze) * motion;
    rig.hem[1] = Math.cos(breeze) * motion;
    const lean = work * 0.012;
    rig.body.position.set(breath * 0.0025 + lean + sway * 0.035, breath * 0.0035 - Math.abs(sway) * 0.009, 0);
    rig.body.rotation.z = -lean - sway * 0.043;
    rig.body.rotation.y = sway * 0.15;
    rig.head.rotation.set(-0.025 + work * pose.pitch + 0.115 * greeting * motion + talking * cadence * 0.039 * motion,
      work * pose.yaw + yaw * visitor * 0.83 + Math.sin(elapsed * 0.57 + pose.phase) * 0.064 * (1 - visitor) * motion,
      work * pose.tilt + breath * 0.014 - visitor * 0.027);
    const blink = (elapsed + pose.phase) % (3.9 + pose.phase * 0.21);
    rig.expression[0] = blink < 0.185 ? Math.sin(Math.PI * blink / 0.185) : 0;
    rig.expression[1] = talking * (0.15 + 0.85 * syllable) * (0.72 + cadence * 0.28);
    rig.expression[2] = Math.min(1, 0.12 + visitor * 0.43 + greeting * 0.3 + talking * (0.12 + 0.05 * cadence) + dance * 0.38);
    rig.expression[3] = visitor * 0.25 + greeting * 0.66 + talking * 0.17 * (1 + cadence);
    const glance = Math.tanh(Math.sin(elapsed * 0.82 + pose.phase) * 4);
    rig.expression[4] = MathUtils.clamp((targetYaw - yaw) * visitor * 2.2 + yaw * visitor * 0.55
      + glance * (1 - visitor) * 0.45 * motion, -1, 1);
    for (let i = 0; i < rig.arms.length; i++) {
      const { shoulder, elbow, tool, ribbons } = rig.arms[i];
      const side = i === 0 ? -1 : 1;
      // The staves of Ferrin and Sable are planted on the ground on the left.
      if (side < 0 && (id === 'ferrin' || id === 'sable')) continue;
      const target = i === 0 ? pose.workLeft : pose.workRight;
      const restBend = i === 0 ? 0.19 : 0.13;
      const wave = i === 1 ? greeting * motion : 0;
      const tell = i === 1 ? talking * (0.78 + cadence * 0.22) * motion : 0;
      const swing = (id === 'mira' || id === 'ember') && i === 0 ? rhythm * work : 0;
      const lift = MathUtils.lerp(0.12 + breath * 0.018, target.lift, work) + wave * 0.54 + tell * 0.39 + swing * 0.14;
      const spread = MathUtils.lerp(0.08, target.spread, work) + wave * 0.24 + tell * 0.15;
      shoulder.rotation.set(-lift - dance * 0.38, target.turn * work, side * (spread + dance * 0.31) + sway * 0.11, 'ZXY');
      elbow.rotation.set(-MathUtils.lerp(restBend, target.bend, work) - wave * 0.82 - tell * 0.52 - dance * 0.45,
        -side * tell * 0.3, -side * Math.sin(salutation * Math.PI * 4) * wave * 0.16 + swing * 0.14);
      if (ribbons) {
        const flick = breeze + rhythm * work * 1.8;
        ribbons[0] = Math.sin(flick) * (0.38 + work * 0.62) * motion;
        ribbons[1] = Math.cos(flick) * (0.38 + work * 0.62) * motion;
      }
      if (tool && i === 0 && (id === 'juniper' || id === 'lumen' || id === 'ember')) {
        // Counter-rotate the hanging basket, lantern or bell about the fingers under its own weight.
        tool.rotation.set(-shoulder.rotation.x - elbow.rotation.x + swing * 0.34,
          0, -shoulder.rotation.z - elbow.rotation.z + breath * 0.022, 'XYZ');
      }
    }
    return talking;
  };
}
