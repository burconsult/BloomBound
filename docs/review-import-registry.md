# Review Import Registry

This registry tracks imported Poly Pizza review candidates beyond the core cast pilots. It is intentionally practical: source URL, bundled local file, rough payload size, proposed Bloombound use, and the exact adaptation/tweak direction used in the Review Garden.

## 2026-04-07 Wave

| Asset | Poly Pizza | Local file | License | Rough size | Proposed use | Review tweak summary |
| --- | --- | --- | --- | ---: | --- | --- |
| Mountains | https://poly.pizza/m/w9VBrh7Nz0 | `public/models/review-mountains-quaternius.glb` | CC0 1.0 | 154 KB | Outer boundary mountains | Stone/snow/dirt remapped into softer Bloombound stone tones. Used as a world-edge barrier candidate, not an in-zone landmark. |
| Mountain Group | https://poly.pizza/m/a52gSEEq8X | `public/models/review-mountain-group-quaternius.glb` | CC0 1.0 | 58 KB | Modular boundary mountain cluster | Same mountain palette treatment as above, but scaled as a more practical low-cost boundary module. |
| Rock | https://poly.pizza/m/RtLRqYjfMs | `public/models/review-rock-user.glb` | CC0 1.0 | 30 KB | Relief and path-edge filler | Mapped to the shared stone palette so it can be compared directly against current procedural rocks. |
| Bonfire | https://poly.pizza/m/Azj9hJwwwG | `public/models/review-bonfire-quaternius.glb` | CC0 1.0 | 30 KB | Festival/camp interaction prop | Wood-and-stone palette remap plus a procedural flame/ember/smoke rig. Review Garden lets the player toggle it lit/unlit. |
| Cart | https://poly.pizza/m/l7bDe7ak6j | `public/models/review-cart-quaternius.glb` | CC0 1.0 | 106 KB | Market/festival route dressing | Wood, cloth, and trim remapped into the warm timber palette so the cloth reads Bloombound instead of stock red. |
| Hedge | https://poly.pizza/m/df8uCl1YpK | `public/models/review-hedge-quaternius.glb` | CC0 1.0 | 156 KB | Soft boundary and garden framing | Texture stripped, foliage remapped to solid low-poly greens, used as a soft barrier candidate. |
| Path Straight | https://poly.pizza/m/ZuRHRsKWoz | `public/models/review-path-straight-quaternius.glb` | CC0 1.0 | 37 KB | Modular path overlay | Displayed as repeated sample tiles with light root scaling to judge seams and route readability. |
| Well | https://poly.pizza/m/QlqncKYxXb | `public/models/review-well-quaternius.glb` | CC0 1.0 | 108 KB | Water landmark / service-space prop | Wood, stone, roof, and bucket split into a calm water-side palette for Heart Grove and Sunken Garden evaluation. |
| Small Bridge | https://poly.pizza/m/j4KsIuJYnq | `public/models/review-small-bridge-quaternius.glb` | CC0 1.0 | 71 KB | Channel crossing / route detail | Downscaled into a more practical footbridge proportion and kept in the shared timber palette. |
| Arch | https://poly.pizza/m/QwWdOcNIMh | `public/models/review-arch-quaternius.glb` | CC0 1.0 | 234 KB | Portal-threshold candidate | Warm shrine-stone treatment. Evaluated specifically as a possible stronger threshold replacement for some portal framing. |
| Birch Tree | https://poly.pizza/m/k6cozoNfLH | `public/models/review-birch-tree-quaternius.glb` | CC0 1.0 | 96 KB | Forest variety tree | White bark, dark bark, and two green tiers remapped to a cleaner woodland palette for canopy-variation testing. |
| Flag | https://poly.pizza/m/FuOkF3WBrx | `public/models/review-flag-quaternius.glb` | CC0 1.0 | 14 KB | Route marker / festival wayfinding | Tiny prop candidate with timber post and soft-gold cloth recolor. Useful if visibility holds at gameplay distance. |
| Heart | https://poly.pizza/m/1yCRUwFnwX | `public/models/review-heart-icon-quaternius.glb` | CC0 1.0 | 14 KB | Collectible / charm / UI-adjacent world token | Promoted as a hovering magical token instead of a scenery prop. Uses hover/orbit motion in the review pass. |
| Sail Ship | https://poly.pizza/m/cIzO4MBPqI | `public/models/review-sail-ship-quaternius.glb` | CC0 1.0 | 209 KB | Distant sea set dressing | Recolored into calm sail-and-timber tones. Also mounted as a moving ship on the Review Garden water sample. |
| Fence | https://poly.pizza/m/e02PFKKhbr | `public/models/review-fence-quaternius.glb` | CC0 1.0 | 10 KB | Meadow edge / unlock perimeter / soft route barrier | Displayed as chained segments with root-scale compression so its modular value can be judged instead of just the single mesh. |

## Notes

- `docs/credits.md` is the attribution source of record for bundled third-party assets.
- `src/render/review/catalog.ts` is the runtime source of record for placement, notes, review behavior, and theming.
- `src/assets/ImportedCharacterThemes.ts` is the source of record for material-role maps and palette bindings.
