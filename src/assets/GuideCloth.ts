import { Float32BufferAttribute, MathUtils, type Mesh } from 'three';

/** Two bend shapes let a traveling ripple run down a pinned strip or garment. */
export function rigHangingCloth(mesh: Mesh, top: number, length: number, swing: number, firstVertex = 0): number[] {
  const geometry = mesh.geometry, pos = geometry.getAttribute('position');
  const along = new Float32Array(pos.count * 3), across = new Float32Array(along.length);
  for (let i = firstVertex; i < pos.count; i++) {
    const fall = MathUtils.clamp((top - pos.getY(i)) / length, 0, 1);
    const strength = swing * fall * fall;
    const phase = fall * 2 + pos.getX(i) * 4;
    along[i*3] = Math.sin(phase) * strength;
    along[i*3+2] = Math.cos(phase) * strength * 0.52;
    across[i*3] = Math.cos(phase) * strength;
    across[i*3+2] = -Math.sin(phase) * strength * 0.52;
  }
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [along, across].map(values => new Float32BufferAttribute(values, 3));
  mesh.updateMorphTargets();
  geometry.computeBoundingSphere();
  return mesh.morphTargetInfluences!;
}
