---
name: Valley Map Polish v2
overview: Revised map polish plan incorporating user feedback on fauna, crow perching, ship depth, and a major coastline/boundary overhaul replacing procedural blobs with larger imported mountains and natural shoreline.
todos:
  - id: fountain-birch-themes
    content: Fix Heart Grove fountain theme and add HEART_TREE_THEME to themeless birch
    status: completed
  - id: healing-tree-offset
    content: Offset restored tree positions to prevent z-fighting with blighted trees
    status: completed
  - id: approve-wolf
    content: Approve wolf asset in ImportedAssetCatalog and replace Mosslight fox with wolf in mountAmbientFauna
    status: completed
  - id: fox-roaming
    content: Add isActive getter to AnimalActor; make released Cinder Meadow foxes roam perimeter in a loop after initial path
    status: completed
  - id: crow-perch
    content: Remove crow from flyerSpecs, place it perched atop watch tower with idle animation
    status: completed
  - id: ship-waterline
    content: Adjust ship base Y from -1.02 to -0.45 for natural waterline
    status: completed
  - id: disable-landform-blobs
    content: Gate createLandformRig behind !USE_IMPORTED_PLAYABLE_ART in SceneFactory
    status: completed
  - id: scale-up-mountains
    content: Double/triple boundary mountain heights, expand radii, push positions outward
    status: completed
  - id: mountain-coastline-blend
    content: Add flanking mountains and larger rocks along south coastline to create bay/headland feel
    status: completed
  - id: infill-mountains
    content: Add 8-12 infill mountains to close gaps around the full perimeter
    status: completed
  - id: coast-colliders-themes
    content: Add colliders to coastline props and split themes (cinder west, cloud east)
    status: completed
  - id: biome-kit-sync
    content: Sync BIOME_KITS approvedAssetIds with mounted assets including wolf
    status: completed
isProject: false
---

# Valley Map Polish v2

## Changes from v1 based on user feedback

Items 1-3 from v1 (fountain theme, birch theme, healing tree offset) are unchanged. Items 4-6 and the coastline are significantly revised per user notes.

---

## 1. Fountain + Birch Theme Fixes (unchanged from v1)

- In [`src/render/regions/importedValley.ts`](src/render/regions/importedValley.ts) ~L739: change `SUNKEN_STRUCTURE_THEME` to `HEART_STRUCTURE_THEME()` for the Heart Grove fountain.
- ~L818: add `theme: HEART_TREE_THEME` to the themeless birch tree at `[-18.8, 0.02, 7.6]`.

## 2. Healing Tree Z-fighting Fix (unchanged from v1)

- Offset each restored tree position by `[+0.3, 0, +0.3]` from the blighted tree to prevent overlap.

## 3. Approve Wolf Asset + Replace Mosslight Fox with Wolf

The wolf (`review-animal-wolf`) is currently `status: 'review'` and `liveAllowed: false` in [`src/assets/ImportedAssetCatalog.ts`](src/assets/ImportedAssetCatalog.ts) L474.

- Change to `status: 'approved'` and `liveAllowed: true` (6th param of `entry()`).
- In [`src/render/regions/importedValley.ts`](src/render/regions/importedValley.ts) `mountAmbientFauna` (~L2125): replace the second `groundedSpecs` entry (center `[-27.8, 0.02, 21.6]`) from `'review-animal-fox'` to `'review-animal-wolf'`, adjusting `bounds` to `[3.2, 2.4]` and speeds to `walkSpeed: 1.2, runSpeed: 2.6` (wolf is larger/faster).

## 4. Fix Cinder Meadow Released Foxes -- Roaming Loop

Currently in [`src/render/regions/cinderMeadow.ts`](src/render/regions/cinderMeadow.ts), released foxes walk `foxPathWorld` (5 waypoints from cage to burrow) then stop via `AnimalActor.startPath` ending at last index.

**Fix**: After the foxes reach the end of the path, start a looping roam around the meadow perimeter. In the ticker (~L328-335):
- Track whether each fox has finished its initial path (`AnimalActor.active === false` after release).
- Once a fox finishes, restart it on a reversed or circular version of the perimeter waypoints, so both foxes roam continuously.
- Define a closed-loop perimeter path (8-10 waypoints around the meadow edge) and alternate which fox starts at which index to prevent overlap.
- Use `startPath()` repeatedly in the ticker when `fox.active` goes false to keep them moving.

Since `AnimalActor` doesn't expose `active` publicly, add a `get isActive(): boolean` getter to [`src/entities/AnimalActor.ts`](src/entities/AnimalActor.ts).

## 5. Crow: Perch on Watch Tower (not fly)

The crow model is a standing/perched bird, not a flying one. Currently it's placed both:
- As a **static placement** in Cloudmill at `[34.6, 0.02, 26.6]` (L1861)
- As a **flyer** in `mountAmbientFauna` `flyerSpecs` at `[-29.8, 0.02, -16.4]` with orbital animation

**Fix**:
- **Remove** the crow from `flyerSpecs` in `mountAmbientFauna` (~L2203-2211).
- **Update** the static Cloudmill placement at L1861: raise Y to `~2.9` (on top of the nearby watch tower at `[34.2, 0.02, 26.8]` with `targetHeight: 2.8`). Set position to `[34.2, 2.9, 26.8]` so it sits atop the tower.
- Add a subtle idle animation via `ambientUpdaters`: gentle Y rotation oscillation (head turning) and slight scale breathing, rather than orbital flight.

## 6. Ship Hull Depth -- Natural Waterline

The ship at Y `-1.02` with the sea plane at `~-0.18` means most of the ship is submerged. The user confirms the hull should be underwater but it should look natural.

- Adjust base Y from `-1.02` to `-0.45` so the hull sits below the waterline while the deck and masts are visible.
- Update the ambient updater's Y oscillation base from `-1.02` to `-0.45` accordingly.

## 7. Coastline + Boundary Overhaul

This is the largest change. The user wants:
- Procedural blob landforms removed (they look weird)
- Much bigger boundary mountains
- A natural mix of coastline water and mountain ranges

### 7a. Disable Procedural Landforms When Imported Art is Active

In [`src/render/SceneFactory.ts`](src/render/SceneFactory.ts) ~L97: gate `createLandformRig` behind `!USE_IMPORTED_PLAYABLE_ART`:

```typescript
const landforms = USE_IMPORTED_PLAYABLE_ART ? null : createLandformRig(scene, colliders);
```

Update the `tick` call at ~L214 to `landforms?.tick(elapsed)`.

### 7b. Scale Up Boundary Mountains

In [`src/render/regions/importedValley.ts`](src/render/regions/importedValley.ts) `mountBoundaryMountains` (~L395-423):

- Increase all `targetHeight` values by roughly 2-3x:
  - Primary ring mountains (`review-scenery-mountain-rts`): from 7.4-9.4 to **16-22**
  - Fill mountains (`review-scenery-mountains-user`, `review-scenery-mountain-group-user`): from 5.4-6.7 to **11-15**
- Increase collider radii proportionally (roughly 1.5-2x)
- Push positions slightly further out (add 4-8 units outward) so bigger mountains don't encroach on playable area
- Overlap mountains more tightly so there are no visible gaps between them

### 7c. Add Mountain-Coastline Blending

Currently the south side only has the `mountSouthCoastline` beach/sea strip. To create a natural transition:

- Add 4-6 additional mountain placements along the south boundary (Z ~ -60 to -68) flanking the coastline, creating headlands/cliffs that frame the water
- Use `review-scenery-mountain-rts` with large heights (14-18) at the east and west ends of the coastline
- Place `review-scenery-rocks-rts` clusters at the water's edge with larger heights (2.5-4.0) instead of the current 1.28-1.58
- Ensure the coastline feels like a bay between mountain ranges rather than a flat strip

### 7d. Add Infill Mountains to Close Gaps

Add 8-12 additional medium-sized mountain placements between existing ones around the full perimeter, targeting any gaps where the player could see past the boundary. Focus on:
- Corner positions (NW, NE, SW, SE) where current coverage is thinnest
- Vary rotation more aggressively (-0.4 to 0.4) for natural look

## 8. Remaining Items from v1 (updated)

- **Coast colliders**: Add circle colliders to the south coastline rock/tree placements (currently passed as empty array `[]`)
- **Tower colliders**: Both watch tower placements already have colliders in the data -- verify they are being passed (they are, via `mountPlacements` with `collider` field)
- **Coast theme split**: Apply cinder-palette themes to western coastline props and cloud-palette themes to eastern ones
- **Fox path Y values**: Adjust cinder fox perimeter path waypoint Y values to match terrain (~0.02 for flat meadow ground)
- **BIOME_KITS sync**: Add `review-animal-wolf` to Mosslight Hollow's `approvedAssetIds` and verify all other mounted assets appear in their respective biome kit lists
