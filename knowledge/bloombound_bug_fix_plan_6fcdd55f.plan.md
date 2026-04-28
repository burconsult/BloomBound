---
name: BloomBound Bug Fix Plan
overview: Comprehensive audit of the BloomBound Three.js browser game identifying 22 issues across security, stability, memory management, gameplay, and polish -- organized into prioritized fix tiers for competition readiness.
todos:
  - id: url-throws
    content: Fix uncaught URL constructor throws in Game.ts, PortalSystem.ts, url.ts
    status: completed
  - id: xss-hud
    content: Fix innerHTML XSS in Hud.ts -- use textContent + DOM nodes, validate color
    status: completed
  - id: webgl-context-loss
    content: Add webglcontextlost/restored handlers to Renderer.ts
    status: completed
  - id: portal-vista-dispose
    content: Fix PortalVistaRig.dispose() to clean up all geometries/materials
    status: completed
  - id: input-stuck-keys
    content: Add blur/visibility handler to clear stuck keys, handle pointer lock errors
    status: completed
  - id: game-destroy
    content: Complete Game.destroy() -- unsubscribe EventBus, dispose UI, clear timers
    status: completed
  - id: material-clone-leak
    content: Dispose old materials before cloning new ones in ImportedMaterialStyling
    status: completed
  - id: asset-load-retry
    content: Delete failed load promises from cache to allow retry
    status: completed
  - id: airborne-animation
    content: Fix player using ground locomotion clips while airborne
    status: completed
  - id: frame-allocs
    content: Replace per-frame clone() calls with pre-allocated vectors in CameraRig and TraversalCollisionSystem
    status: completed
  - id: mobile-message
    content: Detect mobile and show desktop-only message or add basic touch controls
    status: completed
  - id: error-overlay-stack
    content: Prevent stacking error overlays in bootstrap.ts
    status: completed
isProject: false
---

# BloomBound: Bug Scan, Fixes, and Improvements

## Architecture Overview

```mermaid
graph TD
    Bootstrap["bootstrap.ts"] --> Game["Game.ts (orchestrator)"]
    Game --> Renderer["Renderer.ts"]
    Game --> Input["Input.ts"]
    Game --> PlayerController["PlayerController.ts"]
    Game --> CameraRig["CameraRig.ts"]
    Game --> AudioManager["AudioManager.ts"]
    Game --> WorldState["WorldState.ts"]
    Game --> SceneRuntime["SceneRuntime (SceneFactory / ReviewGarden)"]
    Game --> HUD["Hud.ts / Overlays"]
    Renderer --> PostProcessing["PostProcessingPipeline.ts"]
    Renderer --> PortalVista["PortalVistaRig.ts"]
    PlayerController --> TraversalCollision["TraversalCollisionSystem.ts"]
    PlayerController --> ElevationSurface["ElevationSurface.ts"]
    WorldState --> SaveStore["SaveStore.ts"]
    SceneRuntime --> ImportedAssets["ImportedAssetCatalog / GLTFLoader"]
    SceneRuntime --> MaterialStyling["ImportedMaterialStyling.ts"]
```

---

## Tier 1 -- Critical (crash/security risks, fix first)

### 1. Uncaught `URL` constructor throws crash the game

**Files:** [Game.ts](src/core/Game.ts) ~L603, [PortalSystem.ts](src/world/PortalSystem.ts) ~L57, [url.ts](src/utils/url.ts) ~L46

`new URL(target)` is called on portal URLs that may be malformed (bad `VITE_JAM_PORTAL_URL`, corrupt `ref` query param). An invalid URL **crashes the game** with an unrecoverable exception.

**Fix:** Wrap all `new URL()` calls in try/catch with graceful fallbacks. In `PortalSystem.getGreeting`, catch and omit the `from` clause. In `Game.beginPortalTransition`, catch and show a toast instead of crashing.

### 2. XSS via `innerHTML` in HUD

**File:** [Hud.ts](src/ui/Hud.ts) ~L195-197

`username` and `color` flow from URL query params through `parsePortalContext` directly into `innerHTML`. A crafted portal link could inject arbitrary HTML/JS.

**Fix:** Replace `innerHTML` interpolation with `textContent` + programmatic DOM element creation for the player swatch. Validate `color` is a hex string before use.

### 3. No WebGL context loss handling

**File:** [Renderer.ts](src/render/Renderer.ts)

GPU resets (common on mobile, during tab switches, or under memory pressure) cause a permanent black screen with no recovery or user feedback.

**Fix:** Add `webglcontextlost` (prevent default, show overlay) and `webglcontextrestored` (reinitialize renderer state) event listeners on the canvas.

---

## Tier 2 -- High (memory leaks, gameplay bugs)

### 4. `PortalVistaRig.dispose()` leaks GPU resources

**File:** [PortalVistaRig.ts](src/render/PortalVistaRig.ts) ~L155-168

Constructor creates many `TorusGeometry`, `IcosahedronGeometry`, `SphereGeometry`, and `MeshStandardMaterial` instances for rings/petals/core. `dispose()` only cleans up the render target and sparkles -- all other geometries and materials leak.

**Fix:** Track all created geometries and materials in arrays; dispose them all in `dispose()`. Also store and restore original portal surface materials.

### 5. Input: stuck keys and pointer lock failures

**File:** [Input.ts](src/core/Input.ts)

- No `blur`/`visibilitychange` handler to clear the `pressed` set -- keys get stuck if user alt-tabs while holding a key.
- `requestPointerLock()` can reject with no error handling -- click appears to do nothing.

**Fix:** Add `window.addEventListener('blur', () => this.pressed.clear())` and wrap `requestPointerLock()` in a try/catch or add `pointerlockerror` listener.

### 6. `Game.destroy()` is incomplete

**File:** [Game.ts](src/core/Game.ts) ~L676-684

`destroy()` does not unsubscribe `EventBus` listeners (registered at ~L179-213), does not remove HUD/overlay DOM or clear their timers, and does not dispose `AudioManager`. This leaves dangling callbacks and DOM nodes.

**Fix:** Store `EventBus.on()` return values (unsubscribe functions) and call them in `destroy()`. Add `dispose()` methods to HUD, DialoguePanel, and overlay classes that clear timers and remove DOM.

### 7. Material clone leaks on re-styling

**Files:** [ImportedMaterialStyling.ts](src/assets/ImportedMaterialStyling.ts) ~L36-41, [ImportedPlayerAvatar.ts](src/assets/ImportedPlayerAvatar.ts) ~L151-156

`styleImportedMaterials` clones materials and assigns them without disposing the previous ones. When the player changes accent color, old materials (and their GPU textures) leak.

**Fix:** Before assigning a new cloned material, call `dispose()` on the previous `child.material` and any maps it holds.

### 8. Failed asset loads permanently break

**Files:** [ImportedPlayerAvatar.ts](src/assets/ImportedPlayerAvatar.ts) ~L226-230, [ImportedReviewFigure.ts](src/assets/ImportedReviewFigure.ts)

`loadAsync` rejections are cached forever in the promise map. A transient network error makes that asset permanently unavailable until full page reload.

**Fix:** On rejection, delete the entry from the promise cache so a retry can occur on next request. Add a retry count limit to prevent infinite loops.

### 9. Airborne player uses ground locomotion clips

**File:** [ImportedPlayerAvatar.ts](src/assets/ImportedPlayerAvatar.ts) ~L122-124

While airborne (`!grounded`), the movement clip resolves to walk/run based on sprint state, never idle. The player plays full ground locomotion while in the air, which looks wrong.

**Fix:** When `!grounded`, use an idle or dedicated airborne clip instead of walk/run.

---

## Tier 3 -- Medium (performance, robustness)

### 10. Per-frame heap allocations

**Files:** [CameraRig.ts](src/player/CameraRig.ts) ~L57-60, [TraversalCollisionSystem.ts](src/player/TraversalCollisionSystem.ts) ~L34, ~L127

- `CameraRig.update` calls `targetPosition.clone().add(CAMERA_OFFSET)` every frame.
- `TraversalCollisionSystem.move` clones `current` each call, and `resolveBox` clones correction vectors.

**Fix:** Use pre-allocated module-level `Vector3` instances and copy into them instead of cloning.

### 11. Dead `npcState` in save data

**File:** [WorldState.ts](src/world/WorldState.ts) ~L283-340

`persist()` writes `npcState` into the save, but `hydrate()` never reads it back -- NPC stages are always recomputed from region stages. This is dead data that could cause confusion in future development.

**Fix:** Either remove `npcState` from `persist()` and `SaveData`, or read it back in `hydrate()`.

### 12. Shadow map size for mobile

**File:** [Lighting.ts](src/render/Lighting.ts) ~L31

3072x3072 shadow map is expensive for mobile/low-end GPUs. No quality tier system exists.

**Fix:** Detect device capability (e.g., check `renderer.capabilities` or pixel ratio) and scale shadow map size accordingly (e.g., 1024 on mobile, 2048 default, 3072 high-end).

### 13. `backdrop-filter` with no reduced-motion support

**File:** [styles.css](src/styles.css)

Heavy `backdrop-filter: blur()` on HUD cards, intro overlay, and farewell overlay -- expensive on low-end GPUs. `SettingsData.reducedMotion` exists in types but is never wired to CSS or animations.

**Fix:** Add a `prefers-reduced-motion` media query that disables `backdrop-filter` and heavy transitions. Wire `reducedMotion` setting to a CSS class that does the same.

### 14. No mobile/touch input support

**File:** [Input.ts](src/core/Input.ts)

The game requires pointer lock (no mobile support) and physical keyboard (WASD/Space/Shift). There are no touch controls, virtual joystick, or gamepad bindings. The game is **unplayable on mobile**.

**Fix:** (Scope decision) Either add a virtual joystick overlay for mobile, or detect mobile and show a "desktop only" message. For competition, the message approach is faster.

---

## Tier 4 -- Low (polish, consistency)

### 15. HUD progress bar uses `width` transition (layout thrashing)

**File:** [styles.css](src/styles.css) ~L272-273

`.hud-progress > span` transitions `width`, which triggers layout. Using `transform: scaleX()` is cheaper.

### 16. Placard text overflow and DPI

**File:** [createReviewPlacard.ts](src/render/review/createReviewPlacard.ts) ~L64-75

Fixed 512x256 canvas ignores `devicePixelRatio` (blurry on HiDPI). Long text overflows with no clipping or ellipsis.

### 17. Review catalog accent color drift

**File:** [catalog.ts](src/render/review/catalog.ts)

Some NPC accent colors differ between `catalog.ts` and `npcs.json` (e.g., Juniper: `#ffbdd2` vs `#ffb5c6`). Minor cosmetic inconsistency.

### 18. Multiple error overlays can stack

**File:** [bootstrap.ts](src/bootstrap.ts) ~L29-34

Each `error`/`unhandledrejection` appends a new `<pre>` overlay. Multiple failures create a stack of overlays.

**Fix:** Check if an overlay already exists before creating a new one, or reuse a single overlay element.

### 19. Dialogue panel text persists when hidden

**File:** [DialoguePanel.ts](src/ui/DialoguePanel.ts) ~L35-38

When auto-hidden, the speaker/line text remains in the DOM. Assistive technology may still announce it.

### 20. Region JSON `tasks` field is decorative

**File:** [content/index.ts](src/content/index.ts), region JSON files

`RegionDefinition.tasks` in JSON is never consumed by `WorldState` -- actual tasks come from separate task JSON files. The field could drift silently.

### 21. Probe WebGL context not released

**File:** [Renderer.ts](src/render/Renderer.ts) ~L23-26

A probe canvas/context is created to detect WebGL2 vs WebGL1 but is never explicitly released. Minor one-time GPU resource waste.

### 22. `SaveStore.load` silently drops corrupt data

**File:** [SaveStore.ts](src/core/SaveStore.ts) ~L12-15

Corrupt JSON in localStorage silently returns `null`, losing player progress without any feedback.

**Fix:** Show a toast or warning when save data is corrupt.

---

## Recommended Fix Order for Competition

For a game jam, focus on **what players will hit**:

1. **Tier 1 items 1-3** -- prevent crashes and black screens
2. **Tier 2 items 4-5** -- prevent GPU memory growth and stuck input
3. **Tier 2 item 9** -- visible animation glitch (airborne locomotion)
4. **Tier 3 item 14** -- mobile users see a helpful message instead of a broken game
5. **Tier 3 item 10** -- reduce GC pauses for smoother framerate
6. **Tier 4 item 18** -- prevent stacking error overlays

Items 6-8 (destroy cleanup, material leaks, asset retry) are important for production quality but less likely to be hit in a short game jam session.
