import {
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';
import type { ModelLibrary } from './ModelLibrary';
import { applyShadowPolicy } from './PrefabFactory';

export function createFoxVisual(models: ModelLibrary, accent = '#ffc57b'): Group {
  const group = new Group();
  const holder = new Group();
  group.add(holder);

  const body = new Mesh(
    new SphereGeometry(0.18, 12, 12),
    new MeshStandardMaterial({
      color: '#f6a35a',
      roughness: 0.34,
      emissive: new Color(accent),
      emissiveIntensity: 0.18,
    }),
  );
  body.scale.set(1.72, 1, 1.08);

  const head = new Mesh(
    new SphereGeometry(0.11, 10, 10),
    new MeshStandardMaterial({
      color: '#fff0d4',
      roughness: 0.4,
    }),
  );
  head.position.set(0.18, 0.04, 0.12);

  const tail = new Mesh(
    new SphereGeometry(0.08, 10, 10),
    new MeshStandardMaterial({
      color: '#f6a35a',
      roughness: 0.32,
      emissive: new Color(accent),
      emissiveIntensity: 0.12,
    }),
  );
  tail.scale.set(0.62, 0.46, 1.3);
  tail.position.set(-0.22, 0.08, -0.12);

  const earLeft = new Mesh(
    new ConeGeometry(0.04, 0.12, 8),
    new MeshStandardMaterial({
      color: '#fff5dd',
      roughness: 0.36,
    }),
  );
  earLeft.position.set(0.22, 0.14, 0.18);
  earLeft.rotation.z = -0.22;
  const earRight = earLeft.clone();
  earRight.position.z = 0.06;
  earRight.rotation.z = 0.18;

  holder.add(body, head, tail, earLeft, earRight);
  applyShadowPolicy(holder);

  models.swapIn('meadowFox', holder, { accent });

  return group;
}
