import {
  CanvasTexture,
  CircleGeometry,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
} from 'three';

const SHADOW_GEOMETRY = new CircleGeometry(0.5, 32);
let shadowTexture: CanvasTexture | null = null;

export type GroundingShadow = Mesh<CircleGeometry, MeshBasicMaterial>;

export function createGroundingShadow(
  width: number,
  depth: number,
  opacity = 0.24,
): GroundingShadow {
  const material = new MeshBasicMaterial({
    color: '#18202a',
    alphaMap: getShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });
  const shadow = new Mesh(SHADOW_GEOMETRY, material);
  shadow.name = 'grounding-shadow';
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  shadow.scale.set(
    Math.max(width * 0.82, 0.18),
    Math.max(depth * 0.82, 0.14),
    1,
  );
  shadow.castShadow = false;
  shadow.receiveShadow = false;
  shadow.renderOrder = 1;
  shadow.userData.isGroundingShadow = true;
  return shadow;
}

function getShadowTexture(): CanvasTexture {
  if (shadowTexture) {
    return shadowTexture;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 3, 32, 32, 31);
    gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(0.42, 'rgba(255,255,255,0.62)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  shadowTexture = new CanvasTexture(canvas);
  shadowTexture.colorSpace = SRGBColorSpace;
  shadowTexture.needsUpdate = true;
  return shadowTexture;
}
