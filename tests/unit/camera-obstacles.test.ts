import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CameraRig } from '../../src/player/CameraRig';
import { registerLoadedCameraObstacle } from '../../src/player/CameraObstacles';

describe('third-person camera clearance', () => {
  it('keeps the gardener visible when a tree finishes loading on the return route', () => {
    const scene = new Scene();
    const camera = new PerspectiveCamera();
    const rig = new CameraRig(camera);
    const player = new Vector3(0, 1.1, 13.6);
    rig.setScene(scene);
    rig.arrive(player, Math.PI);
    const openDistance = camera.position.z - player.z;
    expect(openDistance).toBeGreaterThan(5);

    const tree = new Mesh(new BoxGeometry(2.6, 5, 1.8), new MeshBasicMaterial());
    tree.position.set(0, 2.5, player.z + 3.4);
    scene.add(tree);
    registerLoadedCameraObstacle(tree);
    rig.update(player, 1 / 60);
    expect(camera.position.z).toBeLessThan(tree.position.z - 0.9);
    expect(camera.position.z).toBeGreaterThan(player.z);

    rig.yaw += Math.PI;
    rig.update(player, 0, true);
    expect(player.z - camera.position.z).toBeCloseTo(openDistance);

    rig.yaw -= Math.PI;
    tree.visible = false;
    rig.update(player, 0, true);
    expect(camera.position.z - player.z).toBeCloseTo(openDistance);
  });
});
