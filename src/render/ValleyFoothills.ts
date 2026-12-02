import { Group, InstancedMesh, Mesh, MeshStandardMaterial, type Material } from 'three';
import { createValleyTerrain } from './ValleyTerrain';
import { createTreeline } from './ValleyTreeline';
import { createGardenVerge } from './ValleyVerge';
import type { GameSceneId } from './regions/types';
import type { paintValleyGround } from './ValleyGround';

export function createFoothills(
  id: GameSceneId,
  ground: ReturnType<typeof paintValleyGround>,
  meadow: MeshStandardMaterial,
) {
  const group = new Group();
  const { geo, heightAt } = createValleyTerrain(id);
  const horizon = meadow.clone();
  horizon.transparent = true;
  ground.apply(meadow, false);
  ground.apply(horizon, true);
  const terrain = new Mesh(geo, [meadow, horizon]);
  terrain.name = 'Meadow and outer slopes';
  terrain.receiveShadow = true;
  terrain.renderOrder = -3;
  const trees = createTreeline(id, heightAt, ground.shadeRoots);
  const verge = createGardenVerge(id, heightAt, ground.shadeRoots);
  group.add(terrain, verge, ...trees);
  const detail = [
    ...trees,
    ...verge.children.filter(
      (child): child is InstancedMesh => child.name === 'Bank vegetation' && child instanceof InstancedMesh,
    ),
  ].map((mesh) => ({ mesh, count: mesh.count }));
  return {
    group,
    setDetail(low: boolean) {
      for (const { mesh, count } of detail) mesh.count = low ? Math.ceil(count * 0.56) : count;
    },
    dispose() {
      const materials = new Set<Material>();
      group.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        if (node instanceof InstancedMesh) node.dispose();
        node.geometry.dispose();
        for (const mat of Array.isArray(node.material) ? node.material : [node.material]) materials.add(mat);
      });
      for (const material of materials) material.dispose();
    },
  };
}
