# Bloombound 1.0 live asset replacement map

This archive records the imported-model trials for Bloombound 1.0. Its line references open the source revision used for each trial. The playable gardens in 2.0 use procedural models. The Reference Garden preserves the imported collection.

The point is not to replace everything. The point is to identify the highest-value swaps that improve readability and charm without breaking the jam constraints.

Current live state after the latest sweep:

- main routes already use governed imported cobblestone overlays
- Heart Grove, Sunken Garden, Cinder Meadow, Mosslight Hollow, and Cloudmill Ridge all use approved imported rock/tree/structure sets through the region decorator layer
- Heart Grove now also uses imported inner footpaths, longer cobblestone spines, a second cottage pocket, more flower beds, and more tree framing around the festival pocket instead of relying only on procedural breakup
- Sunken Garden now uses a procedural water moat plus an imported bridge, imported Iris gate arch, and imported flower clusters for the lotus task
- Sunken Garden also uses imported inner path segments, longer cobblestone connectors, a storage shed, fence edges, extra flowers, and bank-rock accents around the central island and farm pocket
- Cloudmill Ridge now uses imported hummingbird/crow figures for the bird-guiding payoff
- Cloudmill Ridge now also uses imported path pieces, longer cobblestone connectors, a secondary lookout, flower clusters, and timber accents around the hut, lookout, and working pocket
- Cinder Meadow now uses dead-tree to live-tree healing swaps instead of only static live trees
- Cinder Meadow now also uses extra healing tree pairs, imported camp timber, fence lines, wall pieces, longer cobblestone sections, and warm flower accents around the cage and burrow approach
- Mosslight Hollow now uses imported mushroom pockets, flower accents, longer path segments, extra trees, and log dressing around the shrine loop

Current governance rule:

- only assets marked `approved` or `live` with `liveAllowed: true` in [ImportedAssetCatalog.ts](../src/assets/ImportedAssetCatalog.ts) may be promoted into the playable valley
- live placements should be mounted through [importedValley.ts](../src/render/regions/importedValley.ts) and region decorator specs, not ad hoc scene edits

## Replacement Priorities

1. Paths and rocks
2. Selective landmark trees and boundary mountains
3. Fox and bird fauna
4. Small structures and fountains
5. Accent flora only after the heavier landmarks prove worth it
6. Timber, walls, and camp dressing once the route/rock/tree baseline is stable

## Mapping

### Paths

- Current live implementation:
  - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L6485) builds the shared winding travel-route kit
  - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L1038) lays out the route ribbons and markers in Heart Grove
  - Region route dressing is extended in:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L1833)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2520)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2886)
- Best imported match:
  - [Cobblestone tile](https://poly.pizza/m/UAXFoEBU8S)
  - Review entries:
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L444)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L482)
- Promotion rule:
  - Keep the spline/path logic procedural.
  - Layer the imported cobblestone tiles on top of key route stretches only.
  - Use the smaller `path-straight` kit inside regions for readable footpaths between live landmarks.
  - Use the longer cobblestone variant on the most visible procession lines and repeated straight connectors.

### Rocks

- Current live implementation:
  - Shared rock builder: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L4855)
  - Used broadly in:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L1141)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2045)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2618)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L3002)
    - [landforms.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/regions/landforms.ts#L47)
- Best imported matches:
  - [Rock](https://poly.pizza/m/4MUaQTcDdc)
  - [Rocks](https://poly.pizza/m/Gl3pcrdnpW)
  - [Gold rocks](https://poly.pizza/m/r93I0pFAE7)
  - Review entries:
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L519)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L557)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L819)
- Promotion rule:
  - Replace repeated rock clusters first.
  - Keep a mix of neutral and warm rock families for biome variation.
  - Use the small Quaternius `rock-user` piece as a local accent, not as the main rock family.

### Trees

- Current live implementation:
  - Shared tree forms: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L4688)
  - Forest belts: [forest.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/regions/forest.ts#L32)
  - Strongest region placements:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L1098)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2606)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2990)
- Best imported matches:
  - [Pine Trees](https://poly.pizza/m/oYtDty0fR6)
  - [Trees](https://poly.pizza/m/jUzojhHoYR)
  - [Autumn Tree](https://poly.pizza/m/2lRubrT6Na)
  - [Oak Tree](https://poly.pizza/m/56cDueZB7TR)
  - Review entries:
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L302)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L522)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L704)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L738)
- Promotion rule:
  - Use the Oak as a landmark-scale hero tree only.
  - Do not use the current Oak source in forests unless we make a base-less edited copy.
  - Use Pine/Trees for boundary forests and route framing.
  - Keep dense belts partly procedural or instanced.

### Water

- Current live implementation:
  - Procedural pools/channels:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L1777)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2004)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L4037)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L4281)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L6277)
- Best imported match:
  - [Fountain](https://poly.pizza/m/WHc7dwttlk)
  - Review entry: [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L675)
- Best runtime surface path:
  - [Water addon](https://threejs.org/docs/pages/Water.html) from the official Three.js docs
- Promotion rule:
  - Keep broad water surfaces procedural.
  - Use imported fountains only as side landmarks or shrine props.
  - Use the official Three `Water` surface only for selective ponds, pools, or shrine basins where the reflection/distortion payoff is worth it.
  - Sunken Garden is now the reference implementation for this hybrid approach: procedural moat surface + imported bridge + imported structures on the island.

### Windmill

- Current live implementation:
  - Landmark builder: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L3529)
  - Cloudmill Ridge placement: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L3066)
- Current status:
  - review-only / `needs_edit`
- Limitation:
  - The current imported windmill has fused sails. True sail rotation is not possible without Blender-side remodeling.
- Promotion rule:
  - do not promote this asset as the final Cloudmill gameplay landmark until the sails are editable or the source is replaced

### Structures

- Current live implementation:
  - No general house/hut kit yet; structure-like landmarks are still bespoke scene props.
  - Closest example: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L3916)
- Best imported matches:
  - [House](https://poly.pizza/m/oJJIRwv6Bo)
  - [Hut](https://poly.pizza/m/4MJWbyd6vw)
  - [Small Watch Tower](https://poly.pizza/m/CygapExMf5)
  - [Small Farm](https://poly.pizza/m/nELNHkk0Uh)
  - [Market Stalls](https://poly.pizza/m/jSqGy8V0MQ)
  - [Storage Shed](https://poly.pizza/m/JrFL3mLOKg)
  - [Village Market](https://poly.pizza/m/0TsHLxX6CB)
  - [Wooden Fortress](https://poly.pizza/m/cwWP6GkoJc)
  - [Wheelbarrow](https://poly.pizza/m/7rvJk5Cc9T0)
  - Review entries:
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L280)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L374)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L337)
- Promotion rule:
  - Add these only where the level actually benefits from a readable lived-in structure.
  - `Wooden Fortress` should be treated as a wall/gate piece, not a normal building.
  - The Iris Gate replacement path is now the imported `Arch` family, not another bespoke procedural shrine shell.
  - Heart Grove, Sunken Garden, and Cloudmill Ridge are now the reference regions for incremental structure-pocket replacement instead of one-off landmark swaps.

### Animals

- Current live implementation:
  - Procedural foxes: [AnimalFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/assets/AnimalFactory.ts#L13)
  - Meadow fox sequence:
    - [cinderMeadow.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/regions/cinderMeadow.ts#L264)
    - [cinderMeadow.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/regions/cinderMeadow.ts#L269)
  - Simple bird critters in Cloudmill Ridge:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L3189)
- Best imported matches:
  - [Fox](https://poly.pizza/m/Bc97C66HKi)
  - [Hummingbird](https://poly.pizza/m/1HreVSktbPG)
  - [Crow](https://poly.pizza/m/1MIvWQ5Q3R9)
  - [Deer](https://poly.pizza/m/T6Cs7tmMHJ)
  - [Stag](https://poly.pizza/m/tQdzbZ1Cmw)
  - [Wolf](https://poly.pizza/m/P1gU3Qkr9r)
  - Review entries:
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L953)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L877)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L920)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L1024)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L988)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L1060)
- Promotion rule:
  - Promote the fox first.
  - Birds come next for the Cloudmill mission.
  - Deer/stag/wolf are optional ambience tiers, not baseline requirements.
  - Cloudmill Ridge now uses the imported bird family for the mission payoff rather than only the old procedural critters.

### Flowers, Grass, Mushrooms

- Current live implementation:
  - Flowers: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L5765)
  - Grass/reeds: [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L4968)
  - Mushroom-heavy Hollow dressing:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2551)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2592)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L2675)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/SceneFactory.ts#L5057)
- Best imported matches:
  - [Flowers](https://poly.pizza/m/RP8p3h7JHJ)
  - [Grass](https://poly.pizza/m/iw6l7gqcdQ)
  - [Mushroom](https://poly.pizza/m/db1tjMhmiA)
  - [Plant Big](https://poly.pizza/m/uwJ1rwrZlB)
  - Review entries:
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L628)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L592)
    - [catalog.ts](https://github.com/burconsult/BloomBound/blob/ce826a586da47f14af18f74a08a167a771003044/src/render/review/catalog.ts#L774)
- Promotion rule:
  - Keep these as sparse accents unless they remain stable under live lighting.
  - Texture-strip and recolor them before judging them.
  - `Plant Big` is for selective pockets only, not broad filler.
  - Imported flowers are now approved for live use and should be preferred over bespoke flower bursts when a simple blossom cluster is enough.
  - Imported mushrooms are now approved for live use and should be concentrated in Mosslight Hollow rather than spread valley-wide.

### Timber And Camp Dressing

- Current live implementation:
  - Camp and boundary timber is still mostly bespoke in:
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/c4cbbf8a92788d8548e2ad6ea3d1a6c9915a08fc/src/render/SceneFactory.ts#L1208)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/c4cbbf8a92788d8548e2ad6ea3d1a6c9915a08fc/src/render/SceneFactory.ts#L2288)
    - [SceneFactory.ts](https://github.com/burconsult/BloomBound/blob/c4cbbf8a92788d8548e2ad6ea3d1a6c9915a08fc/src/render/SceneFactory.ts#L3168)
- Best imported matches:
  - [Wood Log](https://poly.pizza/m/5tGpwXwn4D)
  - [Wooden Wall](https://poly.pizza/m/y7lQe3p6xk)
- Promotion rule:
  - Use timber pieces to dress camps, burrows, rope-route stations, and shrine edges.
  - Do not use them as the main route blocker system unless the collider fit is intentional.
  - Cinder Meadow is now the reference region for healing-aware timber and fence dressing.

### Healing Swaps

- Current live implementation:
  - Cinder Meadow now mounts approved imported `Dead Trees` and `Autumn Tree` pairs through the region decorator layer and swaps them by completion ratio.
- Promotion rule:
  - Use dead-to-live swaps only where the silhouette change reads clearly from gameplay distance.
  - Keep the swap system for region mood landmarks, not every small shrub or tree.

## Default Promotion Sequence

1. Tune the approved live kit already in the valley before promoting any new families.
2. Replace the remaining gameplay-facing procedural props only where the imported substitute is clearly better and still stable under dim lighting.
3. Keep broad water, VFX, portals, and fallback flora procedural.
4. Promote only one new family at a time after Review Garden approval and build/perf checks.
