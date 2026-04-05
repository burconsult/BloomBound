import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MODEL_NAMES = [
  'bloom-lantern',
  'gardener-base',
  'ferrin-guide',
  'ember-guide',
  'lumen-guide',
  'tavi-guide',
  'juniper-hero',
  'rowan-hero',
  'mira-hero',
  'sable-hero',
  'player-fairy',
  'meadow-fox',
  'meadow-cage',
  'path-beacon',
  'bloom-charm',
];

const GLTF_TRANSFORM_BIN = resolve(
  process.cwd(),
  'node_modules/.bin/gltf-transform',
);

async function optimizeModel(modelName) {
  const inputPath = resolve(process.cwd(), `.generated/models/${modelName}.raw.glb`);
  const outputPath = resolve(process.cwd(), `public/models/${modelName}.glb`);

  await execFileAsync(
    GLTF_TRANSFORM_BIN,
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
