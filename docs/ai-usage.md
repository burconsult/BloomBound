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
- Browser automation on this machine still could not complete a true WebGL smoke test because headless Chrome failed during `WebGLRenderer` creation inside the sandbox.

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
