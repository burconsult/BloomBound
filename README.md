# Bloombound

Bloombound is an instant-play browser 3D restoration game prototype for the Vibe Coding Game Jam. The current build is a human-reviewable portal-world prototype with Heart Grove as the hub, four compact restoration worlds, twelve restorative interactions, persistent Bloom Charms and Echo Keepsakes, state-based NPC dialogue, a finale bloom arch, save/load, and portal-aware start and exit behavior.

## Current Build

- Vite + TypeScript + Three.js runtime with no React in the game loop
- Third-person movement, dash, jump, mouse-look, and contextual interaction
- Collision-aware traversal around major landmark props and blockers
- Shared procedural recipe libraries, authored region layout specs, and per-region builder modules for future level growth
- Valley-wide forest zones with diverse whimsical tree silhouettes framing the play space
- Color-rich HUD and intro presentation pass with stronger portal/profile theming
- Optional intro screen for player name and accent color on normal launches, now with skippable narration
- Hidden Reference Garden scene at `?world=review` for isolated asset and scale inspection outside the live game UI
- Heart Grove hub with a reactive central tree, returning portal support, and finale bloom arch
- Four Heart Grove region lanterns that visually represent the outer biomes and fully ignite when those regions thrive
- Healing-driven atmosphere pass that shifts the valley from dim and cloudy toward brighter sky and sun
- Wider valley routes, terrain relief, and guide beacons linking Heart Grove to the four outer regions
- Renderer-level postprocessing for bloom, contrast, saturation, and vignette tuning
- `@pmndrs/vanilla` atmosphere helpers for volumetric cloud layers, portal sparkles, and portal-surface vistas
- Curated hybrid art pipeline: imported assets are catalog-governed, while water, VFX, portals, task props, and fallback visuals remain procedural
- Canonical imported asset catalog plus region decorator specs for promotion status, collider rules, animation profiles, and live/review boundaries
- Boot-layer + region-decorator layering so Heart Grove mounts immediately and non-critical imported scenery is mounted by active region
- Reference Garden intake lane with curated Quaternius / RTS / Poly Pizza candidates for side-by-side evaluation before promotion
- Reference Garden runtime is lazy-loaded as its own chunk, so the default valley boot path no longer pulls review-only content
- Four compact playable regions:
  - Sunken Garden
  - Cinder Meadow
  - Mosslight Hollow
  - Cloudmill Ridge
- Twelve restorative tasks total, three in each outer region
- Cinder Meadow vertical slice with a visible fox cage and a staged two-fox release sequence for `guide_foxes_home`
- Region vitality and stage transitions: `blighted`, `awakening`, `thriving`
- Eight NPCs with local dialogue that updates by region state
- Richer NPC lore metadata, story-themed silhouettes, and distinct prompts by role
- Valley-wide finale unlock when all four outer regions thrive
- Persistent Bloom Charms: 18 total, including 5 hidden Echo Keepsakes around scene edges, saved across reloads, reserved for future unlock gates
- Portal support:
  - spawn from `?portal=true`
  - optional return portal from `?ref=...`
  - exit portal forwarding params to the jam portal target, including an early-leave path before full restoration
  - profile-aware `username`, `color`, `speed`, and `ref` handling with other non-portal params preserved
- Save data in `localStorage` with migration support through version 4
- Versioned save migrations with malformed-save recovery backup
- Non-blocking runtime diagnostics and optional third-party integrations
- In-game accessibility and display settings for subtitles, reduced motion, high
  contrast, larger text, and adaptive graphics quality
- Unit tests, real-browser smoke tests, bundle budgets, and GitHub Actions release gates
- Vercel Web Analytics plus optional Upstash Redis public stats for lightweight visit/completion counters
- AI-generated audio files for music, ambience, voice notes, NPC dialogue, movement, and gameplay FX
- ElevenLabs intro narration and short portal farewell note for the handoff flow
- Jam badge integrated in the HTML shell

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
- `src/audio`: lightweight Web Audio ambience and SFX fallback
- `src/ui`: HUD, prompts, and dialogue overlay

## Controls

- `WASD`: move
- Mouse: camera look after clicking into the canvas
- `Shift`: dash
- `Space`: jump
- `E`: interact
- `Q`: life pulse toward the next unfinished task
- `M`: mute / unmute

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

1. Start in Heart Grove and confirm movement, mouse-look, and HUD updates.
2. On a normal launch, confirm the optional intro can set the player name and color.
3. Restore one full region and verify it visibly changes from blighted to thriving.
4. In Cinder Meadow, verify the fox cage is visible before completion and that two foxes actually run to the burrow when released.
5. Gather a Bloom Charm and confirm the HUD counter updates and the collectible stays gone after reload.
6. Watch the valley atmosphere brighten as more outer regions recover.
7. Confirm music, voice-over, dialogue, movement, and gameplay FX use the generated audio files.
8. Use `Q` to pulse toward the next unfinished task.
9. Complete all four regions and return to Heart Grove.
10. Confirm the bloom arch can leave early before completion, then shows the full celebration and souvenir flow after the whole valley is thriving.

There is also a short checklist in [docs/review-guide.md](/Users/john/Developer/Bloombound/docs/review-guide.md).

Story canon and future narrative hooks are tracked in [docs/lore-book.md](/Users/john/Developer/Bloombound/docs/lore-book.md).

Procedural art rules and reference targets are tracked in [docs/procedural-style-bible.md](/Users/john/Developer/Bloombound/docs/procedural-style-bible.md) and [docs/procedural-reference-sheets.md](/Users/john/Developer/Bloombound/docs/procedural-reference-sheets.md).

Imported model attribution is tracked in [docs/credits.md](/Users/john/Developer/Bloombound/docs/credits.md).
The release checklist is tracked in [docs/release-readiness.md](/Users/john/Developer/Bloombound/docs/release-readiness.md).

The full import and review workflow for Poly Pizza / Quaternius candidates is documented in [docs/imported-asset-pipeline.md](/Users/john/Developer/Bloombound/docs/imported-asset-pipeline.md).

The active scaling and governance policy is documented in [docs/scalable-development-strategy.md](/Users/john/Developer/Bloombound/docs/scalable-development-strategy.md).

The generated import payload report is in [docs/imported-asset-audit.md](/Users/john/Developer/Bloombound/docs/imported-asset-audit.md). Regenerate it with `npm run audit:models` or as part of `npm run audit:full`.

Imported `.glb` optimization is now a first-class repo workflow:

- `npm run optimize:imports`
- `npm run optimize:imports:core`
- `npm run sync:import-sizes`
- `npm run catalogue:assets`

Batch notes live in [docs/imported-optimization-log.md](/Users/john/Developer/Bloombound/docs/imported-optimization-log.md), and the full process is documented in [docs/imported-asset-pipeline.md](/Users/john/Developer/Bloombound/docs/imported-asset-pipeline.md).

The printable imported asset reference is generated at [public/asset-catalogue.html](/Users/john/Developer/Bloombound/public/asset-catalogue.html).

## Portal Notes

- The runtime defaults `VITE_JAM_PORTAL_URL` to `https://vibejam.cc/portal/2026`, matching the organizer-provided 2026 Vibe Jam portal handoff note.
- The required Vibe Jam widget is loaded from `https://vibej.am/2026/widget.js` in `index.html`, matching the current public widget requirement.
- The game spawns both direct starts and `?portal=true` arrivals from the Heart Grove arrival portal; `?ref=` additionally enables the walk-back return portal.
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
