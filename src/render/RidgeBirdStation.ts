import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { batchTimber, beam } from './RidgeJoinery';

/** A larch feeding rail with three hammered-copper nectar trumpets beneath a little slate roof. */
export function createBirdStation() {
  const group = new Group();
  group.name = 'Windward nectar station';
  const wood = new MeshStandardMaterial({ color: '#816246', roughness: 0.94 });
  const slate = new MeshStandardMaterial({ color: '#666c7f', roughness: 0.93 });
  const copper = new MeshStandardMaterial({ color: '#bb8052', roughness: 0.58, metalness: 0.21 });
  const glass = new MeshStandardMaterial({
    color: '#df8266',
    emissive: '#e1a069',
    emissiveIntensity: 0.15,
    side: DoubleSide,
    roughness: 0.4,
  });
  for (const x of [-0.81, 0.81]) {
    const post = new Mesh(new CylinderGeometry(0.06, 0.088, 1.7, 8), wood);
    post.position.set(x, 0.85, 0);
    group.add(post);
    beam(group, new Vector3(x, 1.11, 0), new Vector3(x * 0.53, 1.55, 0), 0.065, 0.075, wood);
  }
  beam(group, new Vector3(-1.07, 1.57, 0), new Vector3(1.07, 1.57, 0), 0.085, 0.1, wood);
  beam(group, new Vector3(-0.95, 0.83, 0.12), new Vector3(0.95, 0.83, 0.12), 0.065, 0.07, wood);
  for (const z of [-1, 1]) {
    for (let board = 0; board < 8; board++) {
      const shingle = new Mesh(new BoxGeometry(0.268, 0.045, 0.42), slate);
      shingle.rotation.x = z * 0.43;
      shingle.position.set(-0.93 + board * 0.266, 1.74 + Math.cos(board * 2.8) * 0.01, z * 0.18);
      group.add(shingle);
    }
  }
  for (const x of [-0.59, 0.04, 0.56]) {
    const flower = new Mesh(
      new LatheGeometry(
        [
          [0.024, 0],
          [0.046, 0.12],
          [0.1, 0.19],
          [0.126, 0.218],
          [0.131, 0.224],
          [0.119, 0.226],
          [0.06, 0.161],
          [0.018, 0.046],
        ].map(([r, h]) => new Vector2(r, h)),
        17,
      ),
      glass,
    );
    flower.rotation.x = 0.58;
    flower.position.set(x, 0.83, 0.13);
    group.add(flower);
    const perch = new Mesh(new TorusGeometry(0.123, 0.009, 6, 18), copper);
    perch.rotation.x = Math.PI / 2;
    perch.position.set(x, 0.9, 0.22);
    group.add(perch);
  }
  batchTimber(group);
  return { group, glass };
}
