# AI Usage Log

## 2026-04-03

- Tooling: Codex in the local workspace
- Prompt source:
  - [Original project plan](../knowledge/bloombound_codex_plan.md)
  - [Original master prompt](../knowledge/bloombound_codex_master_prompt.txt)
- External docs checked:
  - 2025 Vibe Coding Game Jam public rules page for the currently indexed badge and portal guidance: [g-prompter jam page](https://www.g-prompter.com/retrogame/index.html)

### Scope Completed

- Bootstrapped the project as a Vite + TypeScript + Three.js app
- Implemented the core render loop, player controller, camera rig, interaction sensor, vitality system, save/load, portal URL handling, and procedural audio fallback
- Expanded the prototype into a human-reviewable valley with four playable outer regions and twelve restorative tasks
- Added Heart Grove finale progression derived from full valley completion rather than a single-region proxy
- Added eight state-driven NPCs, local JSON content across all regions, a review guide, and a dedicated `npm run review` preview script
- Updated README and docs to match the full playable review build

### Files Added Or Updated

- App shell:
  - `index.html`
  - `package.json`
  - `tsconfig.json`
  - `vite.config.ts`
  - `.gitignore`
- Runtime:
  - `src/bootstrap.ts`
  - `src/main.ts`
  - `src/styles.css`
  - `src/core/*`
  - `src/render/*`
  - `src/player/*`
  - `src/world/*`
  - `src/entities/*`
  - `src/audio/*`
  - `src/ui/*`
  - `src/utils/url.ts`
- Content:
  - `src/content/index.ts`
  - `src/content/regions/*.json`
  - `src/content/tasks/*.json`
  - `src/content/dialogue/npcs.json`
- Docs:
  - `README.md`
  - `docs/review-guide.md`
  - `docs/vision.md`
  - `docs/ai-usage.md`
  - `prompts/codex-master.md`
  - `prompts/phase-01-bootstrap.md`

### Manual Judgement / Non-Generated Decisions

- Resolved the mismatch between the local 2026 planning docs and the currently indexed public 2025 portal docs by making the jam portal URL configurable and documenting the discrepancy.
- Chose procedural Web Audio tones instead of checking in placeholder binary audio assets to keep the initial slice instant-loading.
- Added a fatal boot overlay in `bootstrap()` so browser-side failures surface visibly instead of silently rendering a blank screen.
- Changed Heart Grove progression to derive from aggregate outer-region recovery so the finale only unlocks after the whole valley has meaningfully recovered.

### Verification

- `npm run build` completed successfully on April 3, 2026.
- Human review should use a normal desktop browser with WebGL enabled.
- The Phase 0 production-hardening pass added repeatable Chromium smoke tests
- The Phase 1 engagement pass added adaptive first-session guidance, persistent
  restoration objectives, and non-blocking task/world/collectible reward feedback.
  using software WebGL for boot resilience, narration autoplay, and persisted
  accessibility settings. Manual hardware-GPU and cross-browser review remains
  part of release verification.

## 2026-04-05

- Tooling: Codex in the local workspace
- Direction change:
  - retired the imported `.glb` pipeline from the jam baseline
  - replaced it with a fully procedural recipe-driven art system
  - later reintroduced a single bundled CC0 player-avatar GLB as a contained pilot, while keeping procedural fallback and the rest of the art stack procedural-first

### Scope Completed

- Removed runtime model loading and all `/public/models` dependencies
- Added typed procedural recipe families for characters, animals, props, landmarks, scenery, and barriers
- Rewired player, NPC, fox, Bloom Charm, path beacon, lantern, and meadow cage visuals to procedural builders
- Shifted scenery helpers to recipe-backed forms and documented the style/reference rules for future art passes
- Added ElevenLabs-generated UI narration for the intro setup flow and portal farewell handoff
- Added a single locally bundled CC0 Poly Pizza player asset pilot, loaded with Three.js `GLTFLoader` and `AnimationMixer`, while keeping procedural fallback active

### Manual Judgement / Non-Generated Decisions

- Kept AI involvement on the art side as documentation and style guidance only, not runtime assets
- Chose a procedural-only pipeline to preserve instant startup and avoid import/compression complexity during the competition phase
- Preserved existing lore-specific NPC identities while moving them onto one shared chibi-fairy body grammar
- Kept AI-generated audio limited to short UI narration notes, with the rest of the visual pipeline remaining fully procedural
- Chose the GLB download over FBX for the player pilot because it is the better web/runtime format for Three.js and exposes embedded animation clips cleanly

## 2026-04-06

- Tooling: Codex in the local workspace, Poly Pizza web research, Three.js local import path
- Direction change:
  - kept the playable valley procedural-first
  - expanded the imported-model review lane inside the Review Garden
  - standardized on Quaternius as the primary imported-candidate source family for both character and scenery evaluation

### Scope Completed

- Added more imported Quaternius character candidates for Mira and Sable review
- Replaced the glitch-prone foliage review entries with cleaner opaque props and two animated animal candidates
- Added an exceptional Poly by Google windmill candidate to the Review Garden because it stays small enough to test without breaking the jam budget
- Added review-only broken-versus-repaired landmark previews for the imported house and windmill
- Switched the live player pilot from the older character import to the Quaternius Adventurer model
- Reviewed the Quaternius Animated Animal Pack and Ultimate Fantasy RTS bundle pages as future import sources
- Rebuilt the Review Garden into a flatter floor-level showroom with less procedural clutter and a broader imported candidate set
- Shifted the scenery review direction further toward the Quaternius RTS pack by adding path, grass, rock-cluster, mountain, and replacement windmill candidates
- Built a typed review catalog for imported characters and scenery
- Documented the full sourcing and review workflow in `docs/imported-asset-pipeline.md`
- Updated credits and review guidance for the expanded imported-candidate batch
- Fixed the imported player control read by tightening clip matching, stripping root tracks from the live player clips, and limiting camera focus to active NPC dialogue
- Added a lighter mushroom candidate, hummingbird recolor variants, a mixed imported forest pocket, a procedural pond test, and roaming imported animals to the Review Garden
- Wrote a live asset replacement map to identify which procedural valley assets are the best candidates for selective imported promotion
- Added a review-light dimmer, additional RTS structure candidates, and generated review-only animal SFX through ElevenLabs for fauna evaluation

### Manual Judgement / Non-Generated Decisions

- Chose to keep imported assets in the Review Garden first instead of immediately promoting them into live regions
- Preferred Quaternius CC0 assets over mixed-source alternatives because style consistency matters more than maximum variety at this stage
- Allowed one `CC-BY` exception for a small Poly by Google windmill because the silhouette fit is strong and the attribution cost is manageable
- Rejected the bush and flower pilots for promotion because their textured cutout materials were still too fragile compared with simpler opaque props
- Rejected several larger scenery candidates because they added too much weight for too little gain against the current competition constraints
- Identified the Animated Animal Pack as the strongest bundle-level source for future fauna, with the Ultimate Fantasy RTS pack as a selective future source for landmarks and buildings
- Chose to remove the fake windmill rotor overlay and explicitly record that the current windmill source cannot support true sail rotation because the blades are fused into one mesh
- Chose the Quaternius RTS windmill over the older Google windmill because it is smaller, CC0, and visually more consistent even though it still cannot support true sail rotation
- Recognized two reusable Quaternius animation families:
  - adventurer-style `Idle/Walk/Run`
  - animated men/women `Man_*` and `Female_*`
- Chose GLB over FBX again for all review imports because the runtime integration is cleaner and animation handling remains simpler
- Chose the lighter Quaternius mushroom over the heavier earlier candidate because the size-to-value ratio is dramatically better
- Kept broad water procedural and used the imported fountain only as a small landmark benchmark
- Treated the Oak Tree as a landmark-only candidate because its integrated base makes it a poor forest tile unless edited externally

## 2026-04-07

- Tooling: Codex in the local workspace
- Direction change:
  - adopted a curated hybrid asset policy as the official scaling strategy
  - formalized asset governance, region decorator layering, and review-to-live promotion rules

### Scope Completed

- Added a canonical imported asset catalog with promotion status, family, collider, animation, source, and live-allow metadata
- Added formal decorator interfaces for biome kits, region decorators, and repair-state visuals
- Refactored the playable valley imported layer to mount Heart Grove at boot and lazy-mount the other regions on first activation
- Removed raw `/models/*` references from live/runtime and Review Garden data paths so the catalog is now the single runtime source of truth
- Rewired the player avatar and imported fox path to resolve through the catalog
- Brought the docs back into alignment with the runtime strategy and added a dedicated scalable-development strategy document

### Manual Judgement / Non-Generated Decisions

- Chose the curated hybrid direction over both fully procedural and import-everything extremes because it best preserves the jam constraints while still allowing targeted art upgrades
- Kept water, portals, bloom effects, task anchors, and fallback visuals procedural because those systems benefit more from code control than imported meshes
- Constrained `Plant Big` and the imported RTS windmill to non-live status because they still fail the current fidelity/behavior bar for the playable valley
- Kept fox plus Cloudmill birds as the baseline live fauna targets, while leaving deer/stag/wolf as optional ambience tier only


## 2026-12-01

Codex assisted with the Three.js r187 upgrade, restoration activities, procedural landscape and character art, the interface, and browser QA. The illustrated title background was generated with the built-in OpenAI ImageGen tool and encoded locally as `public/ui/heart-grove.webp`.

<details>
<summary>Title artwork prompt</summary>

Use case: stylized-concept. A panoramic, full-bleed title illustration for Bloombound, a peaceful exploration game about restoring pocket gardens. Landscape 16:9. High-end hand-painted game box art with nuanced gouache brushwork, atmospheric perspective and bold readable silhouettes. A tiny solitary young gardener viewed FROM BEHIND, in a weathered ochre cloak, satchel and boots, stands on a grassy promontory in the lower right third, looking at a monumental ancient curved stone arch made of mossy megaliths and an immense singular glowing pale coral flowering tree in the right middle distance. Layered mossy terraces, wind-bent trees, cascade of water through the arch, wild white daisies, fern fronds and pale honey fireflies. Hazy luminous pale apricot sky, bands of muted lilac mountains and mist. Late golden sunlight from upper right. Beautiful graphic composition, striking silhouette of the arch illuminated by the sky. Foreground left third is deep shadowed ink-green wooded ravine and soft atmospheric silhouettes, much quieter for text overlay. Broad organic shapes, intentional lost and found edges, subtle screenprint texture. Sophisticated muted blue-green, dark cypress, lichen, apricot and shell-pink with radiant cream highlights. Full-bleed art only. No lettering, numbers, banners, borders, symbols, graphic design, UI or logo.

</details>

### Heart Grove visual revision

The grove guides, flowering tree, wildflowers, woodland and limestone gates are authored Three.js geometry. OpenAI ImageGen supplied the distant landscape in `public/art/grove-horizon.webp` and the four doorway paintings in `public/art/pocket-gardens.webp`. Both used the title illustration as the visual reference. The original images were converted locally to WebP.

<details>
<summary>Landscape artwork prompt</summary>

Use the reference ONLY for its gorgeous painterly gouache style, valley geology and late-afternoon palette. Create a DIFFERENT panoramic, landscape-format painted backdrop texture for the playable 3D world of Bloombound. This art is only the distant landscape wrapping the horizon in a game; the close-up trees, flowers, ruins, arches and people will be rendered in 3D in front of it. Ultra-wide 3:1 panorama. A broad expansive valley and long distant mountain ridges with beautiful naturalistic painterly edges. Sky fills the top 56% of the image, layers of misty distant mauve, lavender, slate-teal mountains and very distant soft blue-green wooded terraces fill the lower 44%. Horizon breaks at about 56% of the image height. Near lower middle left, a few tiny cliff-top cypress silhouettes for scale. No prominent focal object. A few distant slender waterfalls disappear into opalescent atmospheric mist. Upper sky is a smooth pale warm apricot and dusty peach at the right, transitioning gently to muted lilac-blue to the left; glowing small, delicately brushed clouds; broad warm honey light. Deepest layer at bottom is muted dusky blue-green forested ridges. Calm, spare large horizontal compositions, beautiful sculptural mountains with pools of quiet negative space. Solely far background scenery many miles away, modest vertical relief, no foreground layering or looming side framing. Very wide continuous unframed vista as a softly textured landscape painting. Do not include any people, buildings, isolated hero tree, foreground leaves, foreground objects, flowers, portal, arch, road, text, lettering, borders, watermarks, interface. Both extreme left edge and extreme right edge have similar muted lavender-peach horizon color and ridge height for use as a looped game environment.

</details>

<details>
<summary>Doorway artwork prompt</summary>

Create a square 2-by-2 environment texture atlas for four enchanted doorways in Bloombound. Reference is the game's gouache title painting. Preserve its masterful painterly brushwork, softly scumbled surface, beautiful light, symbolic landscape silhouettes and quiet readable shapes. Four equally sized SQUARE paintings in perfectly edge-to-edge QUADRANTS, zero border or frame. Each picture is a separate alluring, realistic painterly view through a magic doorway. EACH has a clear path of light starting at bottom center and its own ground plane, deep valley and sky. TOP LEFT: Sunken Garden, bright blue-green lotus pond, a few large white water lilies, mossy arch ruins, turquoise willows and luminous warm mist. TOP RIGHT: Cinder Meadow, late summer coral poppies and golden grasses, peach sun and russet foothills, a few thin dark cypress and a winding path. BOTTOM LEFT: Mosslight Hollow, rich jade and dark spruce woodland, ferny ravine with a shaded pond looking out between trunks on a clearing full of cool light and tiny fireflies. BOTTOM RIGHT: Cloudmill Ridge, lavender-blue and dusty mauve mountain slopes under morning clouds, a single old stone windmill prominent near the center, ivory sails and a path to it. Same scale across panels, horizons near 45% of each quadrant. No people. Exquisite illustrated-world postcard landscapes. Four distinctly different colors, strong silhouettes and a focal point in the central 60% of each quadrant. Four panels only; absolutely zero text, blank spacing, labels, graphic design, outlines, divider lines, visible frames or watermarks. Do not repeat the giant pink tree from the reference.

</details>

## 2026-12-02

The four portal worlds have individual distant landscapes painted with OpenAI ImageGen, using the doorway paintings as the reference. The four horizontal strips were cropped and encoded locally as WebP. The game loads the painting for the current world. Its flowers, tree canopies, rocks, water, and restoration landmarks are authored Three.js geometry and materials.

<details>
<summary>Portal world horizon artwork prompt</summary>

A game sky and horizon texture atlas of FOUR PANORAMIC LANDSCAPES. Compose a square sheet of 4 full-width horizontal strips stacked vertically, each strip exactly one-quarter of the sheet height, no border, gutters or lettering. Each strip is a different 4:1 far landscape panorama for the Three.js adventure Bloombound, in the hand-painted gouache style and palettes of the attached doorway paintings. ONLY far distant land and sky, corresponding 3D foreground and hero buildings will be rendered in front. Top 52 percent of each strip is open sky, bottom 48 percent is layers of land disappearing in atmospheric perspective. TOP strip Sunken Garden: warm pale cream sky, lush misty blue-green hanging gardens, long dark jade shelves of eroded limestone, several luminous narrow waterfalls spilling down distant cliffs into turquoise river terraces, archaeological remnants tiny and very distant. SECOND strip Cinder Meadow: apricot and muted rose sunset sky, ember-lit ochre rolling grassland broken by basalt mesas, tiny sparse cypresses, tawny volcanic hills and a meandering dusty path. THIRD strip Mosslight Hollow: a forest ravine at blue hour with patches of light through dark spruce and immense ancient trunks in the DISTANCE, moody indigo jade and luminous mint mist, quiet still water below. FOURTH bottom strip Cloudmill Ridge: luminous powder-blue morning sky with great sweeping cumulus clouds and airy tiers of distant violet, periwinkle and blue slate mountain peaks, a pale cloud sea in the valleys, tender light brushing alpine limestone. Each panorama completely fills its strip. Every strip is spatially continuous, left and right endpoints roughly matched for wrapping. Clear silhouettes and big quiet shapes, layered depth, beautiful textured brush strokes, open vistas. Do not draw close flowers, arches, close trees, people, windmills, hero props, frames or interface. Four edge-to-edge HORIZONTAL strips only.

</details>
