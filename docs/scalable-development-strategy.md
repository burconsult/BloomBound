# Bloombound 1.0 development strategy

This archive describes the original game’s imported-model policy. In Bloombound 2.0, the playable gardens use procedural models. The separate Reference Garden preserves the imported collection for inspection.

## Original art direction

- Imported assets are allowed in the shipped game, but only through the canonical catalog in [ImportedAssetCatalog.ts](../src/assets/ImportedAssetCatalog.ts).
- Procedural art remains the default for water, VFX, portals, task anchors, glow overlays, fallback visuals, and simple filler.
- The Review Garden is the intake lane for experiments.
- Only `approved` or `live` catalog entries with `liveAllowed: true` may be mounted in the playable valley.

## Runtime Layers

- Boot layer:
  - player
  - NPC cast
  - minimum Heart Grove imported decorator set
  - immediate control, no blocking loader
- Region decorator layer:
  - imported scenery and fauna mounted by active region through [importedValley.ts](../src/render/regions/importedValley.ts)
  - non-Heart regions are mounted on first activation, not all at boot
- Procedural support layer:
  - water
  - particles
  - portals
  - bloom effects
  - repair overlays
  - fallback flora and task props

## Governance Rules

- Region/runtime code must reference catalog ids, not raw model URLs.
- Raw `/models/*` paths belong only in the catalog.
- Review-only assets must stay out of the live valley.
- Fragile assets such as `Plant Big` remain constrained until they are stable under dim lighting.
- The current imported windmill remains `needs_edit`; it is not a finalized live landmark because true sail rotation still requires Blender-side editing or a different source mesh.

## Public Interfaces

The asset/decorator governance layer is formalized through:

- [ImportedAssetCatalog.ts](../src/assets/ImportedAssetCatalog.ts)
  - `AssetEntry`
  - `PromotionStatus`
  - `ColliderProfile`
  - `AnimationProfile`
- [decoratorSpecs.ts](../src/render/regions/decoratorSpecs.ts)
  - `BiomeKit`
  - `RegionDecoratorSpec`
  - `RepairStateVisualSpec`

## Promotion Workflow

1. Source candidate assets.
2. Add them to the Review Garden only.
3. Normalize and theme them through the shared imported-figure path.
4. Classify them in the catalog as `review`, `approved`, `needs_edit`, or `rejected`.
5. Promote only approved/live assets into a biome kit.
6. Run `npm run audit:full`, then do manual browser review.
7. Push only if startup still feels instant and the region remains readable.

## Verification Baseline

Use this command as the default consolidation sweep before pushing:

```bash
npm run audit:full
```

That covers:

- live imported-asset governance
- generated imported-model payload audit
- TypeScript + production build validation
