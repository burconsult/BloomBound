import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let importedLoaderPromise: Promise<GLTFLoader> | null = null;

export function getImportedGLTFLoader(): Promise<GLTFLoader> {
  if (!importedLoaderPromise) {
    importedLoaderPromise = Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('meshoptimizer'),
    ]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      return loader;
    });
  }

  return importedLoaderPromise;
}
