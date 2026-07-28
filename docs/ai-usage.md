# AI Usage Log

## 2026-04-03

- Tooling: Codex in the local workspace
- Prompt source:
  - `/Users/john/Developer/Bloombound/bloombound_codex_plan.md`
  - `/Users/john/Developer/Bloombound/bloombound_codex_master_prompt.txt`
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
