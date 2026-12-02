import { Group, BoxGeometry, MeshStandardMaterial, BufferGeometry, Mesh, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function beam(
  group: Group,
  a: Vector3,
  b: Vector3,
  w: number,
  d: number,
  material: MeshStandardMaterial,
) {
  const delta = b.clone().sub(a);
  const mesh = new Mesh(new BoxGeometry(w, delta.length(), d), material);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
  group.add(mesh);
}

/** Bake static architectural parts into their parent space, with one draw per finish. */
export function batchTimber(group: Group) {
  const batches = new Map<MeshStandardMaterial, BufferGeometry[]>();
  for (const child of [...group.children]) {
    if (!(child instanceof Mesh) || !(child.material instanceof MeshStandardMaterial)) continue;
    child.updateMatrix();
    const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    geometry.applyMatrix4(child.matrix);
    child.geometry.dispose();
    group.remove(child);
    const batch = batches.get(child.material) ?? [];
    batch.push(geometry);
    batches.set(child.material, batch);
  }
  for (const [material, parts] of batches) {
    const geometry = mergeGeometries(parts)!;
    parts.forEach((part) => part.dispose());
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
}
