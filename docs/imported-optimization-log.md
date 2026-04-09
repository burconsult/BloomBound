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

## 2026-04-08: Full catalog meshopt sweep

Additional workflow change:

- Added `npm run sync:import-sizes` to rewrite catalog `compressedSizeKb` targets from the actual shipped `.glb` files.

Notable gains from the full sweep after the first two targeted batches:

| File | Before KB | After KB |
| --- | ---: | ---: |
| `review-house.glb` | 105.7 | 41.0 |
| `review-pine-trees-small.glb` | 97.3 | 40.7 |
| `review-autumn-tree.glb` | 159.3 | 54.5 |
| `review-oak-tree.glb` | 127.9 | 42.5 |
| `review-small-farm-rts.glb` | 124.6 | 39.5 |
| `review-wheelbarrow-google.glb` | 87.1 | 10.3 |
| `review-fountain-isa.glb` | 83.9 | 20.5 |
| `review-tree-cluster-rts.glb` | 90.2 | 36.3 |
| `review-small-bridge-quaternius.glb` | 71.1 | 27.6 |
| `review-flowers-creative.glb` | 52.1 | 13.1 |
| `review-hummingbird.glb` | 25.9 | 8.0 |
| `review-crow.glb` | 38.8 | 12.6 |

Bundle note:

- Asset payload improved substantially again, but the main Vite JS chunk stayed around `319 KB` gzip. The next meaningful size win is architectural: split the Review Garden runtime out of the main bundle.

## 2026-04-09: New asset intake batch

Files optimized in the intake batch:

| File | Before KB | After KB | Notes |
| --- | ---: | ---: | --- |
| `review-bee-jeremy.glb` | 31.4 | 13.9 | Already texture-free; meshopt reduced it to a near-free pollinator candidate. |
| `review-birdnest-google.glb` | 300.4 | 14.5 | Source texture dominated the payload; stripped offline because runtime theming does not need it. |
| `review-grass-quaternius-alt.glb` | 749.7 | 11.9 | Another texture-heavy flora file; after stripping, only the silhouette remained. |
| `review-ocean-google.glb` | 37.3 | 10.7 | Static ocean mesh is already cheap; meshopt still cut it down further. |
| `review-lighthouse-cgart.glb` | 353.0 | 23.6 | Texture stripping made this skyline landmark practical as a review candidate. |

Additional workflow:

- Added `npm run catalogue:assets`, which generates [public/asset-catalogue.html](/Users/john/Developer/Bloombound/public/asset-catalogue.html) from [credits.md](/Users/john/Developer/Bloombound/docs/credits.md) and a cached metadata crawl of the Poly Pizza source pages.

Checks after the batch:

- `npm run sync:import-sizes`
- `npm run audit:models`
- `npm run audit:imports`
- `npm run build`

Observations:

- The biggest payload wins are still texture removal on small scenery/flora assets.
- The new `Ocean` source is cheap enough to keep as a review candidate, but it remains a static mesh and not a live replacement for the procedural island water system.
- The `Lighthouse` and `Birds nest` are both much more viable after stripping their source textures than they looked in raw form.
