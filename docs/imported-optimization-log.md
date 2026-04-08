# Imported Optimization Log

## 2026-04-08: Core live/review character batch

Tooling used:

- `Blender 5.1.0`
- `@gltf-transform/cli 4.3.0`
- `meshoptimizer 1.1.0`
- `ImageMagick 7.1.2-18`

Workflow:

1. Install local optimization dependencies.
2. Add meshopt decode support to the imported runtime loaders.
3. Run [optimize-imported-models.mjs](/Users/john/Developer/Bloombound/scripts/optimize-imported-models.mjs) against the highest-impact files.
4. Regenerate [imported-asset-audit.md](/Users/john/Developer/Bloombound/docs/imported-asset-audit.md).
5. Verify with `npm run audit:imports` and `npm run build`.

Files optimized in the first batch:

| File | Before KB | After KB | Notes |
| --- | ---: | ---: | --- |
| `review-adventurer.glb` | 1898.6 | 572.7 | Shared player/Rowan file. Pruned to `Idle_Neutral`, `Walk`, `Run`, `Interact`. |
| `review-adventurer-f.glb` | 1548.5 | 258.6 | Ember guide file. |
| `review-hooded-adventurer.glb` | 1561.1 | 234.0 | Lumen guide file. |
| `review-farmer.glb` | 1338.4 | 226.4 | Ferrin guide file. |
| `review-worker.glb` | 1313.4 | 220.9 | Tavi guide file. |
| `review-animated-woman.glb` | 1456.8 | 213.3 | Juniper guide file. |
| `review-woman-dress.glb` | 470.3 | 98.9 | Mira guide file. |
| `review-man-long-sleeves.glb` | 492.2 | 101.5 | Sable guide file. |
| `review-fox-quaternius.glb` | 937.7 | 185.5 | Pruned to the six runtime-used fox clips. |
| `review-dead-trees-quaternius.glb` | 2679.9 | 123.3 | Runtime already stripped textures, so the optimizer removed them offline too. |

Checks after the batch:

- `npm run audit:models`
- `npm run audit:imports`
- `npm run build`

Observations:

- The biggest win was removing dead-tree textures that runtime styling already ignored.
- The shared Quaternius humanoids were carrying large numbers of unused combat clips.
- The player catalog entry had an incorrect `run` matcher and was fixed before finalizing the shared adventurer file.
- The next optimization targets are the optional review fauna set: stag, deer, wolf, and shiba.

## 2026-04-08: Review fauna and heavy static scenery batch

Files optimized in the second batch:

| File | Before KB | After KB | Notes |
| --- | ---: | ---: | --- |
| `review-stag-quaternius.glb` | 1019.7 | 480.3 | Pruned to `Idle_Headlow`, `Idle_2`, `Idle`, `Walk`, `Gallop`. |
| `review-deer-quaternius.glb` | 983.9 | 443.4 | Pruned to the six runtime-used deer clips. |
| `review-wolf-quaternius.glb` | 963.6 | 474.3 | Pruned to the six runtime-used wolf clips. |
| `review-shiba-quaternius.glb` | 831.2 | 409.1 | Pruned to the six runtime-used shiba clips. |
| `review-plant-big-quaternius.glb` | 667.8 | 3.6 | Source texture was the whole payload; runtime already strips it. |
| `review-wooden-fortress-rts.glb` | 465.5 | 111.9 | Static scenery, meshopt only. |
| `review-village-market-rts.glb` | 376.3 | 121.3 | Static scenery, meshopt only. |
| `review-storage-shed-rts.glb` | 250.2 | 79.5 | Static scenery, meshopt only. |
| `review-arch-quaternius.glb` | 234.5 | 73.9 | Static landmark, meshopt only. |
| `review-sail-ship-quaternius.glb` | 209.4 | 70.3 | Static landmark, meshopt only. |
| `review-hedge-quaternius.glb` | 156.4 | 14.6 | Runtime already strips textures; now removed offline too. |
| `review-well-quaternius.glb` | 107.8 | 31.8 | Static scenery, meshopt only. |
| `review-cart-quaternius.glb` | 106.1 | 36.1 | Static scenery, meshopt only. |

Additional cleanup:

- Removed the unused `poly-pizza-player.glb` file, which was no longer referenced anywhere in the catalog or runtime.

Checks after the batch:

- `npm run audit:models`
- `npm run audit:imports`
- `npm run build`

Next likely wins:

- optional review-only chests and remaining textured accent props
- code-splitting the Review Garden from the main runtime bundle
