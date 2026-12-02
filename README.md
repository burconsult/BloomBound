# Bloombound

[Play Bloombound](https://bloombound-jam.vercel.app/) · [About & credits](https://bloombound-jam.vercel.app/credits.html)

[Burconsult](https://x.com/burconsult) created Bloombound 1.0 for the Vive Jam 2026 competition. Bloombound 2.0, updated in December 2026 with OpenAI GPT 6.2 Astra in Codex, expands that original garden restoration adventure. Four portals lead from Heart Grove to a flooded garden, a cinder meadow, a mosslit hollow, and a windmill ridge. Each world has three hands-on restorations. Completing them brings wildlife, flowers, water, and music back to the valley. Progress saves locally when browser storage is available.

## Current Build

- Vite, TypeScript, and Three.js r187 with a WebGL 2 renderer
- Third-person movement, dash, jump, mouse-look, and contextual interaction
- Collision-aware traversal around major landmark props and blockers
- Shared procedural recipe libraries, authored region layout specs, and per-region builder modules for future level growth
- Valley-wide forest zones with diverse whimsical tree silhouettes framing the play space
- Illustrated title screen with optional opening narration and a customizable gardener
- Compact objectives during play, with restoration totals, settings, and controls in the field guide
- Hidden Reference Garden scene at `?world=review` for isolated asset and scale inspection outside the live game UI
- Heart Grove hub with a reactive central tree, returning portal support, and finale bloom arch
- Four Heart Grove region lanterns that visually represent the outer biomes and fully ignite when those regions thrive
- Biome-specific painted skylines, wind-stirred meadow beds, and a flowering heart tree that responds to healing
- Wider valley routes, terrain relief, and guide beacons linking Heart Grove to the four outer regions
- Renderer-level postprocessing for bloom, contrast, saturation, and vignette tuning
- Animated, biome-colored portal vistas, seasonal flower beds, water shaders, and portal sparkles
- All models in the playable gardens are generated in Three.js, including the gardener, wildlife, collectibles, and scenery. The separate Reference Garden displays the original GLB collection.
- Canonical imported asset catalog plus region decorator specs for promotion status, collider rules, animation profiles, and live/review boundaries
- Each task releases a local wave of flowering and disperses mist or ash over the restored bed. In Sunken Garden, flowing water opens the flowers along each branch of the irrigation channels.
- Reference Garden intake lane with curated Quaternius / RTS / Poly Pizza candidates for side-by-side evaluation before promotion
- Reference Garden runtime is lazy-loaded as its own chunk, so the default valley boot path no longer pulls review-only content
- Sunken Garden has willow-framed lotus ponds, flowering iris banks, and a working stone aqueduct.
- Cinder Meadow has poppies and cornflowers among golden barley, copper wind chimes, and a sheltered fox den.
- Mosslight Hollow winds through alder roots, mooncaps, ferns, and the ancient Whisper Tree.
- Cloudmill Ridge follows an alpine brook past gentians and edelweiss to a limestone sail mill.
- Twelve activities with channel-routing puzzles, playable call-and-response melodies, and marked trails through the world. Activities support keyboard and touch, can be retried, and have no time limit
- Cinder Meadow’s hazel pen opens onto a scent trail for two foxes to follow home
- Region vitality and stage transitions: `blighted`, `awakening`, `thriving`
- Eight NPCs with local dialogue that updates by region state
- Richer NPC lore metadata, story-themed silhouettes, and distinct prompts by role
- After the twelfth restoration, return to the Night Bloom Festival, dance with the keepers, and receive Sable’s farewell, and save a personalized illustrated keepsake. It can be downloaded again from the field guide
- The first Bloom Charm unlocks a midair Bloom leap. There are 18 charms, including five hidden Echo Keepsakes, and each restored world adds a flower to the gardener’s mantle
- Portal support:
  - spawn from `?portal=true`
  - optional return portal from `?ref=...`
  - exit portal forwarding params to the jam portal target, including an early-leave path before full restoration
  - profile-aware `username`, `color`, `speed`, and `ref` handling with other non-portal params preserved
- Save data in `localStorage` with migration support through version 6
- Versioned save migrations with malformed-save recovery backup
- Non-blocking runtime diagnostics and optional third-party integrations
- In-game accessibility and display settings for subtitles, reduced motion, high
  contrast, larger text, and adaptive graphics quality
- Begin on the lantern trail and follow a luna moth through the mist to Juniper. When you return, choose **Continue journey** or **Start new game**. Starting over asks for confirmation and keeps your gardener and settings.
- Persistent current-objective cards plus task, pocket-world, and Bloom Charm
  reward moments that make the restoration loop and its next step explicit
- Unit tests, real-browser smoke tests, bundle budgets, and GitHub Actions release gates
- Vercel Web Analytics plus optional Upstash Redis public stats for lightweight visit/completion counters
- Regional soundscapes evolve with restoration. Walk up to the repaired aqueduct to hear the water or linger among the released Sunken Garden bees to hear one fly past. Original movement foley distinguishes soil, timber, and stone.
- Locally shipped ElevenLabs character voices, including Juniper’s welcome, Sable’s farewell, and the optional title voice note
- Optional legacy jam widget, enabled with `VITE_JAM_WIDGET_ENABLED=true`

## Repo Layout

```text
docs/
  ai-usage.md
  credits.md
  lore-book.md
  procedural-reference-sheets.md
  procedural-style-bible.md
  vision.md
public/
  audio/
  models/
prompts/
  codex-master.md
  phase-01-bootstrap.md
src/
  assets/
  audio/
  content/
    layout/
  core/
  entities/
  player/
  render/
    regions/
  ui/
  utils/
  world/
```

## Architecture

- `src/core`: boot, loop timing, input, settings, and event wiring
- `src/assets`: procedural builders plus the canonical imported asset catalog and imported-figure theming/normalization path
- `src/content/layout`: authored world layout specs, travel routes, relief mounds, landmarks, and Bloom Charm placement
- `src/render`: WebGL renderer, scene assembly, lighting, bloom reaction VFX, review-garden intake content, and region decorator builders under `src/render/regions`
- `src/player`: avatar, movement controller, follow camera, and interaction sensor
- `src/world`: saved progression, vitality thresholds, portal URL logic, and region controllers
- `src/entities`: NPCs, animals, collectibles, and shared interactable contracts
- `src/content`: local JSON for regions, tasks, and dialogue so gameplay does not depend on external AI
- `src/audio`: Web Audio mixing, character voices, movement foley, and festival cues
- `src/ui`: HUD, prompts, and dialogue overlay

### Reusing characters in another world

The playable cast is built locally in Three.js. Each factory call creates an independently posed actor.

- Give a new guide a unique `id` in `src/content/dialogue/npcs.json`. Its `visualTheme` picks a portrait, outfit, tool, and working gestures. For example, two guides can both use `waterkeeper` and still have their own dialogue, accent, and saved interactions.
- For a standalone gardener, use `buildPlayerAvatar(accent)` from `src/player/PlayerAvatar.ts`. Call `updateMotion(elapsedSeconds, movementRatio, grounded, sprinting)` each frame. The rig also accepts `playGesture('greet' | 'offer' | 'tend' | 'pulse')`, `setReducedMotion`, and `setRestoredWorlds`. Its root sits at the player controller’s waist height. Set `group.position.y = 0` to place its boots at the origin in a standalone scene.
- For wildlife, `createWoodlandAnimal('deer', height, { antlers: true })` builds a stag. The same factory supports does, foxes, and wolves. Give its rig to `AnimalActor` for path following, pauses, and greetings. `createHummingbird`, `createPerchedCrow`, and `createLunaMoth` can be placed and animated independently.

## Controls

- `WASD`: move
- Mouse: click the canvas to look around, or drag when pointer lock is unavailable. The arrow keys also turn the camera
- `Shift`: dash
- `Space`: jump. After finding a Bloom Charm, press jump again in midair to Bloom leap
- `E`: interact. Use the numbered keys or select the tiles and notes directly during restorations. Escape leaves an activity
- `Q`: life pulse toward the next unfinished task
- `M`: mute / unmute
- `Escape`: open or close the field guide

## Run

```bash
npm install
npm run dev
```

Open the local Vite URL printed in the terminal.

For a production build:

```bash
npm run audit:full
npm run test:smoke
npm run preview
```

`npm run audit:full` validates assets, runs unit tests, builds the production
bundle, and enforces the current size budgets. `npm run test:smoke` launches the
production preview in Chromium and verifies boot resilience, narration autoplay
behavior, and accessibility-setting persistence.

## Analytics And Public Stats

Bloombound uses [Vercel Web Analytics](https://vercel.com/docs/analytics) for dashboard-level page views and custom gameplay events. The in-game public counter uses a small `/api/stats` serverless endpoint backed by [Upstash Redis on Vercel](https://vercel.com/marketplace/upstash) so the client does not ship database SDKs or secrets.

Set either of these Vercel environment variable pairs to enable public counters. The Upstash Redis Marketplace may provide the `KV_*` names, while direct Upstash projects commonly provide the `UPSTASH_*` names:

```bash
UPSTASH_REDIS_REST_URL="..."
UPSTASH_REDIS_REST_TOKEN="..."
# or
KV_REST_API_URL="..."
KV_REST_API_TOKEN="..."
BLOOMBOUND_STATS_SALT="optional-stable-secret"
```

Without those variables, the endpoint returns `{ "available": false }` and the HUD hides the public stats line.

## Human Review

For the cleanest review pass:

```bash
npm install
npm run audit:full
npm run review
```

Then open `http://127.0.0.1:4174` or the LAN URL printed by Vite in a normal desktop browser with WebGL enabled.

Suggested review path:

1. Open **About & credits** from the title and return to the same game tab. Choose a gardener name and glow color.
2. Begin on the misty path, light the wick, and follow the lamps to Juniper. A returning player can continue or confirm a new game.
3. Restore one full region and verify it visibly changes from blighted to thriving.
4. In Cinder Meadow, verify the fox cage is visible before completion and that two foxes actually run to the burrow when released.
5. Gather a Bloom Charm and confirm the HUD counter updates and the collectible stays gone after reload.
6. Watch the valley atmosphere brighten as more outer regions recover.
7. Confirm music, voice-over, dialogue, movement, and gameplay FX use the generated audio files.
8. Use `Q` to pulse toward the next unfinished task.
9. Complete all four regions and return to Heart Grove.
10. Dance with Juniper, save the PNG at Sable’s farewell, and reopen the keepsake from the field guide. Check that the Bloom Arch lets you stay or cross to the displayed destination.

There is also a short checklist in [docs/review-guide.md](docs/review-guide.md).

Story canon and future narrative hooks are tracked in [docs/lore-book.md](docs/lore-book.md).

Procedural art rules and reference targets are tracked in [docs/procedural-style-bible.md](docs/procedural-style-bible.md) and [docs/procedural-reference-sheets.md](docs/procedural-reference-sheets.md).

Imported model attribution is tracked in [docs/credits.md](docs/credits.md).
The release checklist is tracked in [docs/release-readiness.md](docs/release-readiness.md).

The full import and review workflow for Poly Pizza / Quaternius candidates is documented in [docs/imported-asset-pipeline.md](docs/imported-asset-pipeline.md).

The version 1.0 import and governance strategy is preserved in [docs/scalable-development-strategy.md](docs/scalable-development-strategy.md).

The generated import payload report is in [docs/imported-asset-audit.md](docs/imported-asset-audit.md). Regenerate it with `npm run audit:models` or as part of `npm run audit:full`.

Imported `.glb` optimization is now a first-class repo workflow:

- `npm run optimize:imports`
- `npm run optimize:imports:core`
- `npm run sync:import-sizes`
- `npm run catalogue:assets`

Batch notes live in [docs/imported-optimization-log.md](docs/imported-optimization-log.md), and the full process is documented in [docs/imported-asset-pipeline.md](docs/imported-asset-pipeline.md).

Browse the printable [model catalogue](https://bloombound-jam.vercel.app/asset-catalogue.html) and [individual artist credits](https://bloombound-jam.vercel.app/artist-credits.html). Both use the sources and licenses recorded in [docs/credits.md](docs/credits.md).

## Portal Notes

- The runtime defaults `VITE_JAM_PORTAL_URL` to `https://vibejam.cc/portal/2026`, matching the organizer-provided 2026 Vibe Jam portal handoff note.
- The standalone build starts without third-party scripts from the jam. A jam-hosted build can opt into the original widget with `VITE_JAM_WIDGET_ENABLED=true`. Portal arrivals, returns, and exits work independently of the widget.
- New journeys begin on the lantern path. A gardener who has lit the wick resumes beside it, and later chapters resume in Heart Grove. A launch with `?portal=true` skips the title screen. A valid `ref` adds a return portal.
- The current implementation explicitly uses the portal variables documented by the jam:
  - `portal=true`: portal-arrival detection; skips the intro overlay
  - `username`: player-facing gardener name
  - `color`: scarf and glow tint
  - `speed`: forwarded exit/return travel speed hint
  - `ref`: return destination used to spawn the in-world return portal
- The official optional continuity fields `avatar_url`, `team`, `hp`, `speed_x`, `speed_y`, `speed_z`, `rotation_x`, `rotation_y`, and `rotation_z` are preserved and forwarded with exit/return URLs, even though Bloombound does not currently render a custom avatar, team, health, or 3D momentum handoff from them.
- Exit URLs intentionally omit `portal=true`; the Vibe Jam redirector adds that flag when it sends the player into the next game. Return-portal URLs include `portal=true` directly because they go straight back to the previous game.
- If the live 2026 jam docs publish a different endpoint, override it with:

```bash
VITE_JAM_PORTAL_URL="https://your-confirmed-portal-url" npm run dev
```

## Verification

- `npm run audit:full` is the non-browser release gate.
- `npm run test:smoke` runs the critical first-player paths in headless Chromium
  with software WebGL.
- Manual Chrome, Safari, Firefox, touch-device, audio, and performance passes
  remain required for a release candidate.
