import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MODEL_NAMES = [
  'bloom-lantern',
  'gardener-base',
  'player-fairy',
  'meadow-fox',
  'meadow-cage',
  'path-beacon',
  'bloom-charm',
];

async function optimizeModel(modelName) {
  const inputPath = resolve(process.cwd(), `.generated/models/${modelName}.raw.glb`);
  const outputPath = resolve(process.cwd(), `public/models/${modelName}.glb`);

  await execFileAsync(
    'gltf-transform',
    [
      'optimize',
      inputPath,
      outputPath,
      '--compress',
      'meshopt',
      '--flatten',
      'false',
      '--join',
      'false',
      '--instance',
      'false',
      '--palette',
      'false',
      '--simplify',
      'false',
      '--texture-compress',
      'false',
    ],
    {
      cwd: process.cwd(),
    },
  );

  console.log(`Optimized ${modelName}`);
}

async function main() {
  await mkdir(resolve(process.cwd(), 'public/models'), { recursive: true });
  for (const modelName of MODEL_NAMES) {
    await optimizeModel(modelName);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
