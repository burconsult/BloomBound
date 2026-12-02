import { Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { festivalReel, type ReelPlayhead } from '../content/festivalReel';
import type { GardenerCharacterVisual } from './CharacterVisual';
import { createGroundingShadow } from './GroundingShadow';
import { GroveFigureSculpt } from './GroveFigureSculpt';
import { addFacialExpressions, GUIDE_PALETTES, sculptPortrait, type GroveGuideId } from './GroveGuidePortraits';
import { createGuidePerformance, guidePerformances, type GuideArm } from './GuidePerformance';
import { rigHangingCloth } from './GuideCloth';
import { addGuideNeedlework } from './GuideWardrobeDetails';
import { sculptArm, sculptEquipment, sculptWardrobe } from './GroveGuideWardrobe';
import { sculptSporeLanternCaps } from './PocketGuideWardrobe';

function paintedMaterial(cloth = false) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: cloth ? 0.95 : 0.76 });
  material.customProgramCacheKey = () => cloth ? 'guide-fabric' : 'guide-portrait';
  material.onBeforeCompile = shader => {
    if (cloth) {
      shader.vertexShader = 'varying vec3 vClothPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvClothPoint = position;');
      shader.fragmentShader = 'varying vec3 vClothPoint;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 weave = vec2(vClothPoint.x * 0.82 + vClothPoint.z * 0.44, vClothPoint.y) * 470.0;
        vec2 visibleWeave = 1.0 - smoothstep(vec2(0.5), vec2(3.0), fwidth(weave));
        diffuseColor.rgb *= 1.0 + dot(sin(weave), visibleWeave * vec2(0.031, 0.020));
      `);
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);
      outgoingLight += diffuseColor.rgb * (0.19 + edge * 0.27) * vec3(1.02, 0.95, 0.92);
      #include <opaque_fragment>
    `);
  };
  return material;
}

export function createGroveGuide(id: GroveGuideId, accent: string): GardenerCharacterVisual {
  const palette = GUIDE_PALETTES[id];
  const group = new Group();
  group.name = id + '-guide';
  group.scale.setScalar(palette.scale);
  const pigment = paintedMaterial();
  const fabric = paintedMaterial(true);
  const boots = new GroveFigureSculpt();
  const clothing = new GroveFigureSculpt();
  sculptWardrobe(id, boots, clothing);
  addGuideNeedlework(id, clothing, boots);
  const body = clothing.finish(id + '-garments', fabric);
  const hem = rigHangingCloth(body, 0.875, 0.5, 0.018);
  const pose = guidePerformances[id];
  body.scale.x = pose.width;
  group.add(boots.finish(id + '-boots', pigment), body);
  const shadow = createGroundingShadow(0.77, 0.49, 0.27);
  shadow.position.y = 0.036;
  group.add(shadow);

  const portrait = new GroveFigureSculpt();
  const faceDetails = new GroveFigureSculpt();
  const parts = sculptPortrait(id, portrait, faceDetails);
  const head = portrait.finish(id + '-portrait', pigment);
  head.position.set(0, 1.338, 0.005);
  const features = faceDetails.finish(id + '-expression', pigment);
  const expression = addFacialExpressions(features, parts);
  features.position.y = 0.204;
  head.add(features);
  body.add(head);

  const arms: GuideArm[] = [-1, 1].map(side => {
    const upper = new GroveFigureSculpt(), lower = new GroveFigureSculpt(), gear = new GroveFigureSculpt();
    sculptArm(id, side, upper, lower);
    const ribbonsStart = sculptEquipment(id, side, gear);
    const prefix = `${id}-${side < 0 ? 'left' : 'right'}`;
    const shoulder = upper.finish(prefix + '-sleeve', fabric);
    const elbow = lower.finish(prefix + '-forearm', pigment);
    shoulder.position.set(side * 0.173, 1.237, 0);
    elbow.position.set(side * 0.056, -0.198, -0.006);
    elbow.geometry.translate(-elbow.position.x, -elbow.position.y, -elbow.position.z);
    shoulder.add(elbow);
    body.add(shoulder);
    if (!gear.vertexCount) return { shoulder, elbow };
    const tool = gear.finish(prefix + '-tool', pigment);
    const handX = side * 0.077, handY = -0.394, handZ = 0.125;
    tool.geometry.translate(-handX, -handY, -handZ);
    tool.position.set(handX - elbow.position.x, handY - elbow.position.y, handZ - elbow.position.z);
    elbow.add(tool);
    if (id === 'lumen' && side < 0) {
      const phosphor = new MeshStandardMaterial({
        vertexColors: true, emissive: '#ade9bc', emissiveIntensity: 0.72, roughness: 0.76,
      });
      const caps = sculptSporeLanternCaps().finish('Spore lantern glow', phosphor);
      caps.position.set(-handX, -handY, -handZ);
      tool.add(caps);
    }
    const ribbons = ribbonsStart === undefined ? undefined : rigHangingCloth(tool, -0.187 - handY, 0.32, 0.095, ribbonsStart);
    return { shoulder, elbow, tool, ribbons };
  });

  const claspMaterial = new MeshStandardMaterial({
    color: accent, emissive: accent, roughness: 0.36, metalness: 0.24, emissiveIntensity: 0.075,
  });
  const clasp = new Mesh(new SphereGeometry(1, 10, 6), claspMaterial);
  clasp.name = id + '-festival-pin';
  clasp.position.set(-0.061, 1.213, 0.142);
  clasp.scale.set(0.022, 0.024, 0.01);
  body.add(clasp);

  const perform = createGuidePerformance(id, { body, head, arms, expression, hem });
  let speaking = false, targetYaw = 0, proximity = 0, reducedMotion = false;
  let stageGlow = 0.075;
  let reel: ReelPlayhead | null = null;

  return {
    group,
    setAccent(color) {
      claspMaterial.color.set(color);
      claspMaterial.emissive.set(color);
    },
    applyStage(stage) {
      stageGlow = { blighted: 0.075, awakening: 0.17, thriving: 0.27 }[stage];
    },
    setSpeaking(active) { speaking = active; },
    startReel(playhead) { reel = playhead; },
    setAttention(yaw, distanceBlend, reduceMotion) {
      targetYaw = yaw;
      proximity = distanceBlend;
      reducedMotion = reduceMotion;
    },
    updateMotion(elapsed) {
      const age = reel?.age() ?? Infinity;
      if (age >= festivalReel.duration) reel = null;
      const speech = perform(elapsed, speaking, targetYaw, proximity, reducedMotion, age);
      claspMaterial.emissiveIntensity = stageGlow + speech * 0.3;
    },
  };
}
