---
name: Valley Map Polish Pass
overview: A focused polish pass on the playable valley map, fixing 11 concrete placement, theming, collision, and fauna issues identified through a full audit of the scene construction code and asset catalog.
todos:
  - id: fountain-theme
    content: Fix Heart Grove fountain from SUNKEN_STRUCTURE_THEME to HEART_STRUCTURE_THEME in importedValley.ts L739
    status: pending
  - id: birch-theme
    content: Add HEART_TREE_THEME to the themeless birch tree at [-18.8, 0.02, 7.6] in importedValley.ts L818
    status: pending
  - id: fox-relocation
    content: Move second ambient fox from Mosslight coords [-27.8, 0.02, 21.6] to Cinder Meadow perimeter
    status: pending
  - id: crow-elevation
    content: Raise crow center Y from 0.02 to ~2.8 so it circles overhead not at head height
    status: pending
  - id: ship-depth
    content: Raise sail ship Y from -1.02 to ~-0.3 so it rides above the waterline
    status: pending
  - id: coast-colliders
    content: Add circle colliders to south coastline rock/tree placements and pass real collider array
    status: pending
  - id: tower-colliders
    content: Add circle colliders to both Cloudmill watch tower placements
    status: pending
  - id: healing-tree-offset
    content: Offset restored tree position slightly from blighted tree to prevent z-fighting
    status: pending
  - id: coast-theme-split
    content: "Split coastline prop themes: cinder themes for western half, cloud themes for eastern half"
    status: pending
  - id: fox-path-y
    content: Adjust cinder fox path waypoint Y values to match local terrain elevation
    status: pending
  - id: biome-kit-sync
    content: Sync BIOME_KITS approvedAssetIds with actually mounted assets per region
    status: pending
isProject: false
---

# Valley Map Polish Pass

## Issue Map

```mermaid
graph LR
    subgraph theme [Theme / Color]
        T1["Fountain in Heart Grove uses SUNKEN theme"]
        T2["Birch tree at -18.8 missing theme"]
    end
    subgraph collision [Missing Colliders]
        C1["South coastline rocks/trees walkthrough"]
        C2["Ambient fauna walkthrough"]
        C3["Cloudmill watch towers no colliders"]
    end
    subgraph placement [Placement / Position]
        P1["Fox roamer near Mosslight instead of Cinder"]
        P2["Crow orbits at y=0.02 instead of elevated"]
        P3["South sea ship below water at y=-1.02"]
    end
    subgraph data [Data Drift]
        D1["BiomeKit vs actual mounts drift"]
        D2["Healing tree pair z-fighting"]
        D3["Cinder fox path flat y vs terrain slopes"]
    end
```

---

## 1. Heart Grove fountain uses wrong theme

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) ~L733-739

The fountain placed in Heart Grove at `[0.2, 0.02, -9.3]` uses `SUNKEN_STRUCTURE_THEME` (aqua/teal tones) instead of `HEART_STRUCTURE_THEME` (warm gold tones). This makes the fountain look like it belongs to Sunken Garden, not Heart Grove.

**Fix:** Change `theme: SUNKEN_STRUCTURE_THEME` to `theme: HEART_STRUCTURE_THEME` on line 739.

---

## 2. Birch tree missing Heart Grove theme

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) ~L814-818

The birch tree at `[-18.8, 0.02, 7.6]` has `modelOverride: { targetHeight: 3.16 }` with no `theme`, while its sibling at `[-18.4, 0.02, 2.9]` correctly uses `HEART_TREE_THEME`. Without a theme, the tree renders with raw catalog defaults, making it visually inconsistent with the grove.

**Fix:** Add `theme: HEART_TREE_THEME` to the modelOverride on line 818.

---

## 3. South coastline imported props have no colliders

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) ~L1870-2108

The `mountSouthCoastline` function places ~15 imported rock, tree, and pine assets along the southern coast. The `mountPlacements` call at the end passes an empty `colliders: []` array, meaning **none of these objects block player movement**. Players can walk straight through large boulders and tree trunks on the beach.

**Fix:** Pass the real `colliders` array from `createImportedValleyRig` instead of a local empty array, and add circle colliders (radius ~0.8-1.2) to the larger rock and tree placements in the coastline spec list.

---

## 4. Ambient fauna fox roamer misplaced near Mosslight Hollow

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) ~L2126-2132

The second fox roamer is centered at `[-27.8, 0.02, 21.6]`, which is squarely inside the **Mosslight Hollow** region (center `[-24, 0, 26]`). Foxes are thematically tied to Cinder Meadow (center `[-29, 0, -16]`); a fox wandering through the luminescent mushroom hollow feels out of place.

**Fix:** Relocate this fox to the Cinder Meadow perimeter, e.g. `[-24.4, 0.02, -10.8]` with bounds adjusted to roam the meadow approach corridor.

---

## 5. Crow orbits at ground level

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) ~L2203-2211

The crow is centered at `[-29.8, 0.02, -16.4]` with `height: 1.18`. While the orbit code does add `height` as a Y offset, the base Y of 0.02 combined with the orbit code means the crow flies at roughly 1.2m -- barely above the player's head. The catalog already sets `rootOffset: [0, 0.82, 0]` which stacks on top, but the visual result is still a large bird circling at head height.

**Fix:** Raise the crow's base center Y to `2.8` or higher so it circles convincingly overhead: `center: [-29.8, 2.8, -16.4]`.

---

## 6. South sea ship sits below water surface

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) (in `mountSouthSeaShip`)

The ship is placed at `y = -1.02`. The open sea water surface is at approximately `y = -1.58` with wave motion, and the coastline sea plane is around `y = -0.18`. At `y = -1.02`, the ship hull is **almost entirely submerged** with only the mast tips visible. For a sail ship meant to be a scenic landmark, it should ride above the waterline.

**Fix:** Raise the ship Y from `-1.02` to approximately `-0.3` so the hull sits on the water surface with the sails fully visible.

---

## 7. Healing tree pairs z-fight at shared coordinates

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) ~L2509-2576

`mountHealingTreePair` places the blighted (dead) tree and restored (autumn) tree at **identical world positions**. Before the swap threshold, both exist in the scene -- the restored tree at `visible: false`. When the threshold is crossed and both become partially visible during the crossfade, their trunks share the exact same position, causing **z-fighting flicker**.

**Fix:** Offset the restored tree by a small amount (e.g. `+0.15` on X and `+0.1` on Z) from the blighted tree position so the crossfade reads as growth-from-beside rather than flicker-in-place.

---

## 8. Cloudmill watch towers missing colliders

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) (in `mountCloudmillImports`)

The two `review-scenery-watch-tower-rts` placements in Cloudmill Ridge have `regionId` and sparkle effects but based on the audit, neither has a `collider` field. These are tall (targetHeight ~2.8) structures that players can walk through.

**Fix:** Add `collider: { kind: 'circle', radius: 1.1 }` to both watch tower placements.

---

## 9. Cinder fox path uses flat Y on sloped terrain

**File:** [src/render/regions/cinderMeadow.ts](src/render/regions/cinderMeadow.ts)

The fox path waypoints from `worldLayout.ts` are lifted to a fixed `y: 0.28`. But the cinder meadow base cylinder sits at `y = -0.58` with mounds and rises creating uneven terrain. `AnimalActor` only lerps toward waypoint Y; it does not sample actual ground height. This means foxes **float above dips and clip into mounds** along their path.

**Fix:** Adjust the foxPath Y values to better match the local terrain elevation at each waypoint. Specifically, waypoints near the center (where the base is lower) should use `y: 0.18-0.22`, and waypoints on mound edges should use `y: 0.32-0.36`.

---

## 10. BiomeKit approved list drift from actual mounts

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts)

The `BIOME_KITS` metadata objects list `approvedAssetIds` for each region, but the actual `mount*Imports` functions place assets not in those lists (e.g. `review-scenery-wood-log-user` is placed in Mosslight Hollow but not in its kit). This is a data consistency issue -- if any validation or audit tool checks kits, it will report false negatives.

**Fix:** Sync each `BIOME_KITS[region].approvedAssetIds` array with the actual sourceIds used in the corresponding mount function. This is a non-visual fix but prevents future confusion.

---

## 11. Several coastline props use wrong region theme

**File:** [src/render/regions/importedValley.ts](src/render/regions/importedValley.ts) (in `mountSouthCoastline`)

The south coastline props use `CLOUD_ROCK_THEME` and `CLOUD_TREE_THEME` uniformly. Since the coastline spans from x=-20 to x=+30, props on the western half (negative X) are closer to Cinder Meadow but still carry Cloudmill Ridge's cool blue-gray palette. The left-side rocks/trees would look more natural with `CINDER_ROCK_THEME` / `CINDER_TREE_THEME`.

**Fix:** Split the coastline placements at approximately x=6 (the coastline group's own center X). Props with local X < 0 get cinder themes; props with local X >= 0 keep cloud themes.

---

## Priority order

For competition-visible impact, fix these first:

1. **Issue 1** (fountain theme) -- single-line fix, immediately visible color correction
2. **Issue 2** (birch tree theme) -- single-line fix
3. **Issue 4** (fox in wrong region) -- coordinate change, thematic coherence
4. **Issue 5** (crow at ground level) -- coordinate change, visual polish
5. **Issue 6** (ship below water) -- coordinate change, landmark visibility
6. **Issue 3** (coast colliders) -- prevents walkthrough on beach
7. **Issue 8** (tower colliders) -- prevents walkthrough in cloudmill
8. **Issue 7** (healing tree z-fight) -- reduces visual flicker
9. **Issue 11** (coast theme split) -- color consistency
10. **Issue 9** (fox path Y) -- animal float/clip reduction
11. **Issue 10** (biome kit sync) -- data hygiene only
