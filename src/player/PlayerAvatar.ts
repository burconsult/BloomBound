import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';

export function buildPlayerAvatar(accent: string): Group {
  const root = new Group();

  const body = new Mesh(
    new CylinderGeometry(0.42, 0.5, 1.4, 12),
    new MeshStandardMaterial({
      color: '#f8e7c7',
      roughness: 0.76,
    }),
  );
  body.position.y = 0.82;

  const head = new Mesh(
    new SphereGeometry(0.35, 18, 18),
    new MeshStandardMaterial({
      color: '#f7ddb3',
      roughness: 0.64,
    }),
  );
  head.position.y = 1.74;

  const scarf = new Mesh(
    new TorusGeometry(0.34, 0.08, 12, 24),
    new MeshStandardMaterial({
      color: accent,
      emissive: new Color(accent),
      emissiveIntensity: 0.65,
      roughness: 0.34,
    }),
  );
  scarf.position.y = 1.2;
  scarf.rotation.x = Math.PI / 2;
  scarf.name = 'player-accent';

  const aura = new Mesh(
    new SphereGeometry(0.18, 12, 12),
    new MeshStandardMaterial({
      color: accent,
      emissive: new Color(accent),
      emissiveIntensity: 2.2,
      roughness: 0.25,
    }),
  );
  aura.position.set(0, 0.98, 0.35);
  aura.name = 'player-accent';

  root.add(body, head, scarf, aura);
  return root;
}
