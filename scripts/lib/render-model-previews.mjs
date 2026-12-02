import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

/** Render the bundled GLBs. All browser requests are fulfilled directly from disk. */
export async function renderModelPreviews(root, models) {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://catalogue.test') return route.abort();
      if (url.pathname === '/') {
        return route.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>' });
      }
      if (!/^\/(node_modules\/(three|meshoptimizer)\/|public\/models\/)/.test(url.pathname)) return route.abort();
      await route.fulfill({ path: path.join(root, url.pathname) });
    });
    await page.goto('http://catalogue.test/');
    const columns = Math.ceil(Math.sqrt(models.length));
    const rows = Math.ceil(models.length / columns);
    const encoded = await page.evaluate(drawPlates, { files: models.map(model => model.localFile), columns, rows });
    await fs.writeFile(path.join(root, 'public/art/model-plates.webp'), Buffer.from(encoded, 'base64'));
    const layout = { columns, rows, models: models.map(model => model.id) };
    await fs.writeFile(path.join(root, 'scripts/lib/model-preview-layout.json'), JSON.stringify(layout, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

async function drawPlates({ files, columns, rows }) {
  const THREE = await import('/node_modules/three/build/three.module.js');
  const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const { MeshoptDecoder } = await import('/node_modules/meshoptimizer/meshopt_decoder.mjs');
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const width = 256;
  const height = 168;
  const atlas = document.createElement('canvas');
  atlas.width = width * columns;
  atlas.height = height * rows;
  const context = atlas.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff8e8, 0xb5c3b0, 1.6));
  const key = new THREE.DirectionalLight(0xffedce, 2.4);
  key.position.set(-3, 5, 5);
  scene.add(key);
  const camera = new THREE.OrthographicCamera();
  camera.position.set(.65, .38, 1.25);
  camera.lookAt(0, 0, 0);
  const inverseView = camera.quaternion.clone().invert();
  const point = new THREE.Vector3();

  for (const [index, file] of files.entries()) {
    const { scene: model, animations } = await loader.loadAsync('/public/models/' + file);
    const idle = animations.find(clip => /idle/i.test(clip.name));
    if (idle) {
      const mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(idle).play();
      mixer.setTime(Math.min(idle.duration / 2, .25));
    }
    scene.add(model);
    model.updateMatrixWorld(true);
    // Fit visible vertices in camera space. Armature bounds include helper bones beyond the model.
    const bounds = new THREE.Box3();
    model.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      mesh.skeleton?.update();
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).applyQuaternion(inverseView);
        bounds.expandByPoint(point);
      }
    });
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const span = Math.max(size.y, size.x * height / width) * 1.12;
    camera.left = -span * width / height / 2;
    camera.right = -camera.left;
    camera.bottom = -span / 2;
    camera.top = -camera.bottom;
    camera.near = .001;
    camera.far = size.z + 2 * span + 1;
    center.z = bounds.max.z + span;
    camera.position.copy(center.applyQuaternion(camera.quaternion));
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    context.drawImage(renderer.domElement, index % columns * width, Math.floor(index / columns) * height);
    scene.remove(model);
    model.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach(material => { material.map?.dispose(); material.dispose(); });
    });
  }
  renderer.dispose();
  return atlas.toDataURL('image/webp', .9).split(',')[1];
}
