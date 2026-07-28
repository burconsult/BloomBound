import { Box3, Group, Mesh, Object3D, SkinnedMesh, Vector3 } from 'three';

const BOX = new Box3();
const TEMP_BOX = new Box3();
const SIZE = new Vector3();
const CENTER = new Vector3();

export function normalizeImportedFigure(
  root: Group,
  targetHeight: number,
  hiddenNodeNames: string[] = [],
  disableFrustumCulling = false,
): void {
  const nodesToRemove: Object3D[] = [];
  root.traverse((child) => {
    if (
      child.name.startsWith('NurbsPath') ||
      child.name.startsWith('NurbsCurve') ||
      hiddenNodeNames.includes(child.name)
    ) {
      nodesToRemove.push(child);
    }
    if (child instanceof Mesh) {
      child.frustumCulled = !(disableFrustumCulling || child instanceof SkinnedMesh);
    }
  });
  nodesToRemove.forEach((child) => child.removeFromParent());

  root.updateMatrixWorld(true);
  getImportedFigureBounds(root, BOX);
  BOX.getSize(SIZE);
  BOX.getCenter(CENTER);
  const scale = targetHeight / Math.max(SIZE.y, 0.001);
  root.scale.setScalar(scale);
  root.userData.baseScale = scale;

  root.updateMatrixWorld(true);
  getImportedFigureBounds(root, BOX);
  BOX.getCenter(CENTER);
  root.position.x -= CENTER.x;
  root.position.z -= CENTER.z;
  root.position.y -= BOX.min.y;
  root.updateMatrixWorld(true);
  getImportedFigureBounds(root, BOX);
  BOX.getSize(SIZE);
  root.userData.normalizedFootprint = [
    Math.max(SIZE.x, 0.05),
    Math.max(SIZE.z, 0.05),
  ];
}

export function getNormalizedImportedFootprint(
  root: Group,
): [number, number] {
  const footprint = root.userData.normalizedFootprint;
  if (
    Array.isArray(footprint) &&
    typeof footprint[0] === 'number' &&
    typeof footprint[1] === 'number'
  ) {
    return [footprint[0], footprint[1]];
  }
  return [0.5, 0.5];
}

export function countRenderableMeshes(root: Group): number {
  let count = 0;
  root.traverse((child) => {
    if (child instanceof Mesh || child instanceof SkinnedMesh) {
      count += 1;
    }
  });
  return count;
}

function getImportedFigureBounds(root: Group, target: Box3): Box3 {
  target.makeEmpty();
  root.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) {
      return;
    }

    TEMP_BOX.setFromObject(child);
    if (!TEMP_BOX.isEmpty()) {
      target.union(TEMP_BOX);
    }
  });

  if (target.isEmpty()) {
    target.setFromObject(root);
  }

  return target;
}
