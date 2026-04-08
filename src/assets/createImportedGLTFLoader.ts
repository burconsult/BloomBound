import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';

let importedLoader: GLTFLoader | null = null;

export function getImportedGLTFLoader(): GLTFLoader {
  if (!importedLoader) {
    importedLoader = new GLTFLoader();
    importedLoader.setMeshoptDecoder(MeshoptDecoder);
  }

  return importedLoader;
}
