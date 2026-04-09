# Imported Asset Pipeline

This document records the exact process used to source, normalize, theme, review, and credit imported Poly Pizza / Quaternius assets for Bloombound.

The current policy is:

- the project uses a curated hybrid pipeline
- imported assets are staged in the `Review Garden` first
- only `approved` or `live` entries from [ImportedAssetCatalog.ts](/Users/john/Developer/Bloombound/src/assets/ImportedAssetCatalog.ts) may move into live regions
- `GLB` is the preferred runtime format
- raw `/models/*` references belong only in the catalog
- live imported scenery is mounted through region decorators, not ad hoc scene placement
- the `Review Garden` runtime is code-split and lazy-loaded, so review-only assets do not ride along on the default valley boot path
- live-world atmosphere upgrades such as sea, shore, island framing, and broad water surfaces remain procedural
- the review pond is the exception for water evaluation and now uses Three's official [Water](https://threejs.org/docs/pages/Water.html) addon with a generated normal map

## Why `GLB`, Not `FBX`

Use `GLB` for this project.

- Three.js has first-class `GLTFLoader` support for `.glb` and `.gltf`
- animations, materials, and meshes arrive in one file
- runtime handling is simpler than `FBX`
- file naming and review flow are more reproducible

`FBX` can work, but it adds loader variance and is not the preferred path here.

## Current Runtime Path

Imported review assets currently enter the project through:

- [ImportedAssetCatalog.ts](/Users/john/Developer/Bloombound/src/assets/ImportedAssetCatalog.ts)
- [ImportedPlayerAvatar.ts](/Users/john/Developer/Bloombound/src/assets/ImportedPlayerAvatar.ts)
- [ImportedReviewFigure.ts](/Users/john/Developer/Bloombound/src/assets/ImportedReviewFigure.ts)
- [ImportedFigureUtils.ts](/Users/john/Developer/Bloombound/src/assets/ImportedFigureUtils.ts)
- [catalog.ts](/Users/john/Developer/Bloombound/src/render/review/catalog.ts)
- [SceneFactory.ts](/Users/john/Developer/Bloombound/src/render/SceneFactory.ts)
- [decoratorSpecs.ts](/Users/john/Developer/Bloombound/src/render/regions/decoratorSpecs.ts)
- [importedValley.ts](/Users/john/Developer/Bloombound/src/render/regions/importedValley.ts)

Supporting docs live in:

- [credits.md](/Users/john/Developer/Bloombound/docs/credits.md)
- [review-guide.md](/Users/john/Developer/Bloombound/docs/review-guide.md)
- [public/asset-catalogue.html](/Users/john/Developer/Bloombound/public/asset-catalogue.html)

## Selection Rules

When searching Poly Pizza, prefer assets that satisfy most of these:

1. same creator family when possible, to keep the style coherent
2. `CC0` first, `CC-BY` only if the fit is exceptional
3. `GLB` available
4. readable at gameplay camera distance
5. low-poly silhouette with clean large shapes
6. no hyper-detailed textures
7. for characters: embedded animation clips
8. for scenery: strong silhouette before color tweaks

For Bloombound, the current best source family is Quaternius:

- character families from the animated men/women and adventurer-style packs
- environment pieces from the Stylized Nature MegaKit

There is one deliberate exception in the current review garden:

- [Wheelbarrow](https://poly.pizza/m/7rvJk5Cc9T0) by Poly by Google, which is `Creative Commons Attribution` rather than `CC0`

## Search Workflow

### 1. Find candidates

Use either web search or the Poly Pizza catalog directly.

Useful search patterns:

- `site:poly.pizza Quaternius "Farmer" Poly Pizza`
- `site:poly.pizza Quaternius "Hooded Adventurer" Poly Pizza`
- `site:poly.pizza Quaternius "Pine Trees" Poly Pizza`
- `site:poly.pizza Quaternius "Flowers" Poly Pizza`

For broader bundle discovery, the Quaternius profile page is also useful:

- [Quaternius profile](https://poly.pizza/u/Quaternius)
- [Animated Animal Pack](https://poly.pizza/bundle/Animated-Animal-Pack-ILAPXeUYiS)
- [Ultimate Fantasy RTS](https://poly.pizza/bundle/Ultimate-Fantasy-RTS-nSDjmACoSU)

### 2. Confirm page metadata

Each candidate should be checked for:

- title
- license
- whether it is animated
- source creator

The model page HTML contains this data in the embedded server state.

## Download Workflow

### 1. Resolve the direct `.glb`

Poly Pizza model pages expose the static resource URL in page HTML or page metadata.

Example shell pattern:

```bash
curl -Ls "https://poly.pizza/m/7PDBpElkQr" | rg -o 'https://static\.poly\.pizza/[a-z0-9\-]+\.glb' -m 1
```

### 2. Save with project naming

Always rename downloads into a stable review-friendly filename under `public/models/`.

Examples:

```bash
curl -L "https://static.poly.pizza/65d155f6-705c-4e6c-9e3a-b9974bb82324.glb" -o public/models/review-house.glb
curl -L "https://static.poly.pizza/e6019b9f-aed0-400c-8df4-ce5b648e9b82.glb" -o public/models/review-man-long-sleeves.glb
```

Use prefixes that describe review purpose:

- `review-` for review-garden candidates
- later, if promoted, rename to a production-facing path

## Inspection Workflow

Before wiring an asset into the game, inspect:

- material names
- animation clip names
- rough file size

Example local inspection approach:

```bash
node <<'EOF'
const fs = require('fs');
const data = fs.readFileSync('public/models/review-man-long-sleeves.glb');
const jsonLength = data.readUInt32LE(12);
const jsonText = data.toString('utf8', 20, 20 + jsonLength);
const gltf = JSON.parse(jsonText);
console.log((gltf.materials || []).map((m) => m.name));
console.log((gltf.animations || []).map((a) => a.name));
EOF
```

## Character Animation Families

There are currently two useful Quaternius animation families in the repo.

### Family A: adventurer-style clips

Used by the current player pilot and most of the first review batch.

Typical clips:

- `Idle`
- `Walk`
- `Run`

This is the easiest family to reuse with the current imported-player logic.

### Family B: animated men/women pack

Used by the new Mira/Sable review candidates.

Typical clips:

- `HumanArmature|Man_Idle`
- `HumanArmature|Man_Walk`
- `HumanArmature|Man_Run`
- `HumanArmature|Female_Idle`
- `HumanArmature|Female_Walk`
- `HumanArmature|Female_Run`

These are not drop-in string matches for the current player, but they are still easy to reuse.

What changes if promoted:

- keep the same movement state machine
- add a clip-name map for `idle`, `walk`, and `run`
- continue using `AnimationMixer`

No new animation architecture is required.

## Normalization Rules

All imported review assets go through the same normalization layer in [ImportedFigureUtils.ts](/Users/john/Developer/Bloombound/src/assets/ImportedFigureUtils.ts).

Current normalization behavior:

- remove known helper junk like `NurbsPath*` and `NurbsCurve*`
- compute bounds
- scale to a target height
- center in X/Z
- drop to ground level
- store `userData.baseScale`

This is why review assets can be swapped by data in the catalog without rewriting scene code.

## Promotion Status Meanings

- `review`: visible in the Review Garden only
- `approved`: suitable for promotion into live biome kits
- `live`: currently mounted in the playable valley
- `needs_edit`: promising, but blocked by fidelity, animation, or lighting issues
- `rejected`: not worth carrying forward

Current constrained examples:

- `Plant Big`: still `needs_edit`
- imported RTS windmill: still `needs_edit` because the sails are fused and cannot honestly rotate in code
- deer, stag, and wolf: kept as review/optional fauna tier, not live baseline

## Governance Check

Run this before promoting new imported assets into the playable valley:

```bash
npm run audit:full
```

## Optimization Workflow

Imported `.glb` files are now optimized in-repo before they are treated as stable live assets.

The optimizer uses:

- `Blender` for exceptional manual fixes only
- `@gltf-transform/cli` and the local Node API for repeatable file rewriting
- `meshoptimizer` for `EXT_meshopt_compression`
- catalog-derived animation/texture rules so we only keep runtime-used data

Runtime support for meshopt-compressed files lives in:

- [createImportedGLTFLoader.ts](/Users/john/Developer/Bloombound/src/assets/createImportedGLTFLoader.ts)
- [ImportedPlayerAvatar.ts](/Users/john/Developer/Bloombound/src/assets/ImportedPlayerAvatar.ts)
- [ImportedReviewFigure.ts](/Users/john/Developer/Bloombound/src/assets/ImportedReviewFigure.ts)

Optimization commands:

```bash
npm run optimize:imports
npm run optimize:imports:core
npm run sync:import-sizes
```

Current behavior of [optimize-imported-models.mjs](/Users/john/Developer/Bloombound/scripts/optimize-imported-models.mjs):

- reads [ImportedAssetCatalog.ts](/Users/john/Developer/Bloombound/src/assets/ImportedAssetCatalog.ts)
- groups shared `.glb` files by catalog URL
- unions the clip matchers used by runtime entries sharing the same file
- strips textures for assets already marked `stripTextures: true`
- removes unused animation clips
- applies `resample`, `dedup`, `prune`, and meshopt compression

After an optimization pass:

```bash
npm run sync:import-sizes
npm run audit:models
npm run audit:imports
npm run build
```

Keep the generated audit in [imported-asset-audit.md](/Users/john/Developer/Bloombound/docs/imported-asset-audit.md) and append the run summary to [imported-optimization-log.md](/Users/john/Developer/Bloombound/docs/imported-optimization-log.md).

This covers:

- live valley placements only reference `approved` or `live` catalog entries with `liveAllowed: true`
- generated imported-model payload audit and sizing report refresh
- TypeScript + production build validation

If you only want the lightweight governance check, run:

```bash
npm run audit:imports
```

## Printable Asset Catalogue

The repo now generates a print-friendly imported asset catalogue from [credits.md](/Users/john/Developer/Bloombound/docs/credits.md), enriched with live metadata and preview images from the Poly Pizza source pages.

Generate it with:

```bash
npm run catalogue:assets
```

Output:

- [public/asset-catalogue.html](/Users/john/Developer/Bloombound/public/asset-catalogue.html)

The generator caches fetched Poly Pizza page metadata in:

- [docs/.asset-catalogue-cache.json](/Users/john/Developer/Bloombound/docs/.asset-catalogue-cache.json)

That script verifies two things:

- raw `/models/*` paths do not appear outside the catalog

## Character Theming Rules

Imported characters should not be dropped into the review garden raw unless the source already matches Bloombound perfectly.

Current theming path:

- map source material names to semantic roles in [ImportedCharacterThemes.ts](/Users/john/Developer/Bloombound/src/assets/ImportedCharacterThemes.ts)
- apply a role palette in `applyImportedTheme()` inside [ImportedReviewFigure.ts](/Users/john/Developer/Bloombound/src/assets/ImportedReviewFigure.ts)

Material-role examples:

- `Skin` -> `skin`
- `Hair` -> `hair`
- `Eyes` or `Eye` -> `eyes`
- `Dress` or `Shirt` -> `primary`
- `Pants` -> `secondary`
- `Shoes` -> `boots`

If a new character family has different material names, add a new role map first.

## Scenery Rules

Environment assets use the same loader path, but with different review criteria:

- no animation clips expected
- silhouettes matter more than material variety
- large assets must be treated carefully because file sizes jump fast
- mixed-license imports are acceptable only when the fit is exceptional and the credits trail stays explicit

Current review-garden environment lane includes:

- House
- Pine Trees
- Trees
- Wheelbarrow
- Hut
- Small Watch Tower
- Small Farm
- Market Stalls
- Storage Shed
- Village Market
- Wooden Fortress
- Farm Dirt
- Cobblestone tile
- RTS Rock
- Rocks
- Gold rocks
- Grass
- Flowers
- Fountain
- Autumn Tree
- Oak Tree
- Mushroom
- Plant Big
- Mountain
- Windmill

Important note:

- dense environment packs can spike in size very quickly, even when the individual props look simple
- the review lane should prefer small, style-coherent assets that stay below a few hundred kilobytes unless the visual payoff is exceptional
- cutout foliage needs loader-side alpha handling to avoid white fringe artefacts
- large water surfaces should stay procedural unless an imported water piece clearly beats the current runtime pond/pool treatment
- `Plant Big` and similar leafy assets should be texture-stripped and recolored, otherwise they are too noisy and too glitch-prone under dim review lighting
- `Crops` from the RTS bundle reads correctly as a farm bed, but at roughly 1.9 MB it is currently too heavy for the live path/ground role
- `Market Stalls Compact` is currently rejected for the same reason: the size-to-value ratio is worse than the simpler market and shed pieces

## Wiring Assets Into The Review Garden

### 1. Add metadata to the catalog

Edit [catalog.ts](/Users/john/Developer/Bloombound/src/render/review/catalog.ts).

Character candidates belong in:

- `REVIEW_GARDEN_CHARACTER_DISPLAYS`

Scenery candidates belong in:

- `REVIEW_GARDEN_SCENERY_DISPLAYS`

Each entry should include:

- `id`
- `title`
- `subtitle`
- `notes`
- `position`
- `rotation`
- `accent`
- `reviewModel`

Scenery entries also define:

- `displayLift`
- `colliderRadius`
- optional `plinthScale`

### 2. Let the scene factory mount them

[SceneFactory.ts](/Users/john/Developer/Bloombound/src/render/SceneFactory.ts) reads both arrays and creates:

- floor-level imported asset groups
- imported asset groups
- placards
- colliders
- inspection interactables

### 3. Keep credits current

Every imported candidate must be added to:

- [credits.md](/Users/john/Developer/Bloombound/docs/credits.md)

## Promotion Rules

An imported review asset should only move into the playable valley if it passes all of these:

1. stylistic fit with Bloombound from normal camera distance
2. no broken bounds, helper junk, or orientation issues
3. acceptable size for its role
4. no material glitches under the current lighting
5. no collision/layout problems in the review garden
6. no category confusion, for example an Oak with an integrated base should stay a landmark tree unless we make an edited forest-ready copy

Promotion guidance:

- characters: safe first, because they are smaller and animated
- path stones / medium rocks: next safest
- small plants: possible if density stays controlled
- large trees: only with a conscious load-budget decision

## Current Live Promotion Order

Based on the current playable valley, the best replacement order is:

1. Replace repeated procedural rock clusters with the RTS `Rock`, `Rocks`, and `Gold rocks` families.
2. Keep the procedural winding-path system, but layer imported `Cobblestone tile` pieces over key route sections.
3. Use `Farm Dirt` only as farm plots or hut-side garden patches, not as the main travel surface.
4. Promote `Mountain` to the outer boundary landforms.
5. Promote `House`, `Hut`, `Watch Tower`, `Small Farm`, `Market Stalls`, and `Wheelbarrow` into Heart Grove and one outer region as structure benchmarks where they improve staging.
6. Promote the imported `Fox` first if fauna move from review into the live valley, then consider deer/stag/wolf as selective ambient wildlife.
7. Keep bespoke gameplay props procedural for now: portals, bloom arches, charms, beacons, and the meadow cage.
8. Keep dense flora mostly procedural or instanced, with imported `Flowers`, `Grass`, `Mushroom`, and `Plant Big` used as sparse accent pieces only if they still read cleanly in live lighting.

## Current Curated Candidate Sets

### Character shortlist

- [Farmer](https://poly.pizza/m/7pn3R6hPvE)
- [Adventurer F](https://poly.pizza/m/ZwF0K7WBmu)
- [Hooded Adventurer](https://poly.pizza/m/y9KWOVG21R)
- [Worker](https://poly.pizza/m/Yg2bQZO6Hj)
- [Animated Woman (2022)](https://poly.pizza/m/nIItLV9nxS)
- [Adventurer](https://poly.pizza/m/5EGWBMpuXq)
- [Woman in Dress](https://poly.pizza/m/zMyPlQXBzq)
- [Man in Long Sleeves](https://poly.pizza/m/DLptRuewTn)

### Environment shortlist

- [House](https://poly.pizza/m/oJJIRwv6Bo)
- [Pine Trees](https://poly.pizza/m/oYtDty0fR6)
- [Trees](https://poly.pizza/m/jUzojhHoYR)
- [Wheelbarrow](https://poly.pizza/m/7rvJk5Cc9T0)
- [Hut](https://poly.pizza/m/4MJWbyd6vw)
- [Farm Dirt](https://poly.pizza/m/8BQFbUMOeC)
- [Cobblestone tile](https://poly.pizza/m/UAXFoEBU8S)
- [RTS Rock](https://poly.pizza/m/4MUaQTcDdc)
- [Rocks](https://poly.pizza/m/Gl3pcrdnpW)
- [Gold rocks](https://poly.pizza/m/r93I0pFAE7)
- [Grass](https://poly.pizza/m/iw6l7gqcdQ)
- [Flowers](https://poly.pizza/m/RP8p3h7JHJ)
- [Fountain](https://poly.pizza/m/WHc7dwttlk)
- [Autumn Tree](https://poly.pizza/m/2lRubrT6Na)
- [Oak Tree](https://poly.pizza/m/56cDueZB7TR)
- [Mushroom](https://poly.pizza/m/db1tjMhmiA)
- [Plant Big](https://poly.pizza/m/uwJ1rwrZlB)
- [Mountain](https://poly.pizza/m/7HYR2s9JVi)
- [Windmill](https://poly.pizza/m/WUbU1Nct2W)
- [Small Watch Tower](https://poly.pizza/m/CygapExMf5)
- [Small Farm](https://poly.pizza/m/nELNHkk0Uh)
- [Market Stalls](https://poly.pizza/m/jSqGy8V0MQ)

### Animal shortlist

- [Fox](https://poly.pizza/m/Bc97C66HKi)
- [Hummingbird](https://poly.pizza/m/1HreVSktbPG)
- [Crow](https://poly.pizza/m/1MIvWQ5Q3R9)
- [Stag](https://poly.pizza/m/tQdzbZ1Cmw)
- [Deer](https://poly.pizza/m/T6Cs7tmMHJ)
- [Wolf](https://poly.pizza/m/P1gU3Qkr9r)
- [Shiba Inu](https://poly.pizza/m/y4wdQpg767)

### Bundle notes

- [Animated Animal Pack](https://poly.pizza/bundle/Animated-Animal-Pack-ILAPXeUYiS): strong future source for fauna because it is CC0, animation-rich, and still stylistically close to the Quaternius character family
- [Ultimate Fantasy RTS](https://poly.pizza/bundle/Ultimate-Fantasy-RTS-nSDjmACoSU): strong future source for buildings, gates, market props, mountains, and route landmarks, but it is a large bundle so promotion into the live valley should stay selective
- Important windmill note: the current Quaternius RTS windmill is the better fit and much smaller than the old Google windmill, but its sails are still fused into one static mesh, so true wheel animation is not possible without remodeling the asset outside the game runtime
- Path note: [Cobblestone tile](https://poly.pizza/m/UAXFoEBU8S) is currently the best lightweight path candidate because it is roughly 32 KB and can be repeated along a procedural spline
- Path note: the longer warm path sample in the Review Garden still uses the same [Cobblestone tile](https://poly.pizza/m/UAXFoEBU8S); it is a layout/tint variant, not a heavier second source asset
- Water note: the Review Garden pond is procedural on purpose, because broad water surfaces remain a better fit for runtime shading than imported static water meshes at the current scope
- Oak note: [Oak Tree](https://poly.pizza/m/56cDueZB7TR) reads best as a landmark tree because its integrated base mound makes it awkward as a general forest tile unless we edit the source
- Path note: [Rock Path Square Wide](https://poly.pizza/m/8wDmuvrSya), [Rock Path Round Small](https://poly.pizza/m/yHEdadj5I0), and the user-suggested [Crops](https://poly.pizza/m/Ro6K0Yg7mx) all look potentially useful, but they are too heavy for broad live-path use under the current jam constraints and the crops mesh reads more like raised planting beds than a travel path

### Rejected environment candidates

- [Dead Trees](https://poly.pizza/m/F5I0Q7TwO5): strong silhouette, but too heavy for the current jam baseline at roughly 2.7 MB
- [Trees](https://poly.pizza/m/etFGNvsiFv): visually richer, but too expensive for this stage at roughly 3.4 MB
- [Grass](https://poly.pizza/m/UGTOzcO3P2): usable, but poor size-to-value ratio at roughly 768 KB
- [Grass](https://poly.pizza/m/iw6l7gqcdQ): tiny and valid, but too visually trivial to take a limited review slot
- [Mushroom](https://poly.pizza/m/aOW08oSrd4): strong personality, but too heavy for a single prop at roughly 1.2 MB; replaced in the review lane by the much lighter [Mushroom](https://poly.pizza/m/db1tjMhmiA)
- [Rocks](https://poly.pizza/m/gYhoEOKItJ): useful only as a hero cluster because the pack is roughly 3.1 MB
- [Bush](https://poly.pizza/m/EoTERLq3z2): plausible in size terms, but the cutout foliage treatment produced white fringe artefacts under the current lighting
- [Flowers](https://poly.pizza/m/NBUxHir6FJ): visually attractive, but still dependent on texture cutouts and therefore less robust than simple opaque props
- [Crops](https://poly.pizza/m/Ro6K0Yg7mx): visually interesting, but roughly 1.98 MB and semantically closer to raised planting beds than to a general path surface

## Validation

After adding or changing imported review assets, always run:

```bash
npm run audit:full
```

Then manually review:

1. normal launch
2. `Review Garden`
3. placard copy
4. asset scale
5. lore fit
6. obvious material or orientation issues
