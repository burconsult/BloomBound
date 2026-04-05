import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { applyShadowPolicy } from '../../assets/PrefabFactory';

export function createReviewPlacard(
  title: string,
  subtitle: string,
  accentColor: string,
): {
  group: Group;
  focusTarget: Vector3;
} {
  const group = new Group();
  const focusTarget = new Vector3(0, 1.7, 0);

  const plaqueMaterial = new MeshStandardMaterial({
    color: '#f7f0df',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.06,
    roughness: 0.28,
    metalness: 0.02,
    side: DoubleSide,
    map: createPlacardTexture(title, subtitle, accentColor),
  });
  plaqueMaterial.map!.needsUpdate = true;

  const plaque = new Mesh(new PlaneGeometry(1.5, 0.76), plaqueMaterial);
  plaque.position.set(0, 1.1, 0);
  group.add(plaque);

  const postMaterial = new MeshStandardMaterial({
    color: '#836e58',
    roughness: 0.86,
  });
  const post = new Mesh(new SphereGeometry(0.055, 8, 8), postMaterial);
  post.scale.set(0.7, 8.6, 0.7);
  post.position.set(0, 0.5, -0.03);
  group.add(post);

  const capMaterial = new MeshStandardMaterial({
    color: '#f4e4ba',
    emissive: new Color(accentColor),
    emissiveIntensity: 0.1,
    roughness: 0.24,
  });
  const cap = new Mesh(new SphereGeometry(0.08, 10, 10), capMaterial);
  cap.position.set(0, 1.5, 0);
  cap.scale.set(1.2, 0.6, 1.2);
  group.add(cap);

  applyShadowPolicy(group);
  return { group, focusTarget };
}

function createPlacardTexture(
  title: string,
  subtitle: string,
  accentColor: string,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) {
    return new CanvasTexture(canvas);
  }

  context.fillStyle = '#f7f0df';
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = accentColor;
  context.lineWidth = 12;
  context.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  context.fillStyle = accentColor;
  context.fillRect(28, 28, canvas.width - 56, 34);

  context.fillStyle = '#2f3a31';
  context.font = '700 44px "Fraunces", serif';
  context.textAlign = 'center';
  context.fillText(title, canvas.width / 2, 126);

  context.fillStyle = '#506255';
  context.font = '600 28px "Nunito Sans", sans-serif';
  context.fillText(subtitle, canvas.width / 2, 182);

  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}
