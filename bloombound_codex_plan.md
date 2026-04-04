# BLOOMBOUND — Codex Development Plan

Working title: **Bloombound**
Genre: **instant-play web 3D restoration adventure**
Target: **single-player first, optional lightweight multiplayer/presence**
Jam: **2026 Vibe Coding Game Jam**

---

## 1. One-sentence pitch

A fast-loading web 3D game where the player restores a faded world by planting flowers, freeing animals, repairing ecosystems, and helping lonely characters reconnect, causing the map to become visibly more alive in real time.

---

## 2. Why this concept is strong for the jam

Most jam entries will probably optimize for combat, destruction, or survival. This game stands out by making **care, restoration, and life** feel as satisfying as combat usually does.

The hook is not “be wholesome.” The hook is:

- every action has immediate visual payoff
- the world becomes more colorful, musical, populated, and dynamic
- helping one thing causes chain reactions elsewhere
- NPCs remember what you did and react to it
- the game feels alive within seconds of loading

This is a good fit for the jam because it can be:

- highly visual and streamable
- simple to understand instantly
- playable in the browser with low download size
- AI-friendly for code generation, writing, voice, and sound
- optionally multiplayer without needing PvP or complex combat

---

## 3. Product vision

### Player fantasy
You are not a destroyer. You are a **restorer**.

You enter a world that is beautiful but depleted. Animals are trapped. Rivers are blocked. Gardens are dormant. Villagers have retreated into isolation. Ancient spirits still remember what the world used to be.

By moving through the world and performing restorative actions, you cause:

- dead ground to bloom
- silence to become birdsong and music
- trapped creatures to return to their habitats
- sad or isolated NPCs to reconnect
- abandoned places to become social, warm, and lively again

### Emotional arc
The emotional arc should be:

1. Curiosity
2. Tenderness
3. Surprise at visible change
4. Momentum from chain reactions
5. Joyful transformation
6. Communal celebration

### The signature feeling
The game should feel like:

- a cozy adventure, not a chore list
- instantly readable, not slow or text-heavy
- magical, but grounded in cause and effect
- optimistic, not preachy

---

## 4. Scope recommendation

### Recommended scope
Build **one compact valley** with **4 distinct sub-regions** around a central hub.

Do **not** build an open world.
Do **not** build deep procedural generation.
Do **not** build complex combat or inventory systems.
Do **not** build network-dependent core gameplay.

### Session target
- First meaningful interaction: within 5 seconds of page load
- First “wow” transformation: within 30 seconds
- First completion: 15–25 minutes
- Replay value: free-roam, alternate dialogue variations, optional multiplayer presence, portal traffic from other games

### Core promise
A small world that changes dramatically is better than a big world that stays static.

---

## 5. Core design pillars

### Pillar 1: Instant aliveness
The player should be controllable immediately. No title screen blocking the game. No loading screen. No login. No multi-step onboarding.

Allowed:
- tiny diegetic overlay with controls
- optional username field in a corner after control starts
- ambient animation already happening at spawn

### Pillar 2: Restoration has spectacle
Every act of care needs visible and audible impact.

Examples:
- flowers burst open in a wave
- particle trails spread through grass
- caged animal escapes and changes ambient soundscape
- NPC animation changes from slumped to active
- a drained stream refills and unlocks fish, frogs, reflections, and bridge movement

### Pillar 3: Chain reactions
Helping one thing should affect something else.

Examples:
- free bees -> pollinate flowers -> beekeeper returns -> town lanterns relight
- repair water gate -> pond fills -> frogs return -> child NPC appears to play near pond
- reconnect two NPCs -> music appears in plaza -> dancing creatures spawn at dusk

### Pillar 4: No chores, only meaningful verbs
No giant inventory. No resource grind. No repetitive harvesting.

A few polished verbs are enough:
- **Plant**
- **Free**
- **Repair**
- **Guide**
- **Listen**

### Pillar 5: AI adds texture, not friction
LLMs should generate variation, lore, and dialogue flavor, but should not block the main loop.

The game must remain fun if all external AI endpoints are unavailable.

---

## 6. High-level game structure

## World layout
A central hub called the **Heart Grove** connects to 4 small regions:

1. **Sunken Garden**
   - problem: dry irrigation, trapped pollinators, dormant night flowers
   - mood: soft pink/purple, reflective water, greenhouse ruins

2. **Cinder Meadow**
   - problem: ash-choked soil, frightened animals, broken wind chimes
   - mood: amber/orange before restoration, golden after restoration

3. **Mosslight Hollow**
   - problem: overgrown cages, dim lantern fungi, lonely forest spirits
   - mood: teal/green, bioluminescent accents

4. **Cloudmill Ridge**
   - problem: stalled windmills, broken rope routes, migrating birds blocked
   - mood: blue/white, airy traversal, wind ribbons

The center hub, Heart Grove, starts partially dormant and becomes the main celebration space after all regions are healed.

## Main objective
Restore all 4 regions enough to awaken the Heart Grove and trigger the **Night Bloom Festival** finale.

## Win state
When all 4 regions reach thriving state:
- central tree blossoms
- all major NPCs gather
- music swells
- animals circulate across the entire valley
- the final exit portal activates inside the festival archway

---

## 7. Core gameplay loop

1. Spawn instantly in the world
2. Move toward visible signs of imbalance: cages, dry channels, gray soil, sad NPCs, broken devices
3. Use one of the core verbs to solve the local problem
4. Watch the local environment react immediately
5. Unlock a new movement path, NPC, or ecological chain reaction
6. Repeat until region vitality crosses thresholds
7. Return to Heart Grove to witness global transformation

### Moment-to-moment loop
- explore
- notice something wrong
- interact
- receive immediate bloom response
- hear/see new life
- chase the next chain reaction

### Anti-pattern to avoid
Never make the player think:
- “I am doing chores for a checklist”
- “I need to gather 25 wood”
- “Nothing changed after I helped”

---

## 8. Player verbs and controls

### Recommended controls
- `WASD`: move
- mouse: camera
- `Space`: jump / short glide
- `Shift`: dash
- `E`: context interact
- `Q`: life pulse / reveal needs nearby
- `F`: plant seed / use restoration ability
- `R`: emote / greet / thank in multiplayer
- `M`: mute/unmute audio

### Core verbs

#### Plant
Used at marked soil patches, shrine circles, riverbanks, and festival planters.

Feedback:
- bloom particles
- color spread in terrain decals
- new flowers or mushrooms instantiate
- soft upward chime

#### Free
Used on cages, tangled vines, or blocked nests.

Feedback:
- snap/unlock animation
- creature escape path
- ambient life increase
- nearby NPC dialogue change

#### Repair
Used on irrigation levers, wind chimes, bridges, lantern clusters, and mill gears.

Feedback:
- device animation resumes
- world traversal opens
- music layer changes

#### Guide
Used to lead or shepherd animals or shy NPCs to safe places.

Feedback:
- follow behavior
- breadcrumb particles
- destination transforms when reached

#### Listen
Used at spirits, memory stones, murals, old trees.

Feedback:
- short lore line
- optional voice line
- region history unlocked
- clue toward next chain reaction

---

## 9. Region design details

## Region 1: Sunken Garden
### Problems
- irrigation wheel jammed
- bee cages hidden in side greenhouse
- night-bloom flowers dormant
- beekeeper NPC has given up

### Tasks
1. rotate irrigation wheel to send water through channels
2. free pollinators from 2–3 small cages
3. plant night flowers in moonlit beds
4. speak to beekeeper and return their charm bell

### Transformations
- dry channels refill
- lotus leaves appear
- bees and butterflies spawn
- flowers open over time
- reflective water and soft choir pad layer fade in

### Final moment
A dome of blossoms opens overhead and releases drifting petals.

## Region 2: Cinder Meadow
### Problems
- ash patches suppress growth
- hares are hiding in debris tunnels
- broken wind chimes make area feel dead and still
- old gardener robot/construct is inert

### Tasks
1. clear 3 ash patches with life pulse
2. restore wind chimes on poles
3. guide hares to safe burrows
4. reactivate gardener construct at shrine

### Transformations
- grass regrows in rings
- chimes add melodic accents driven by wind
- hares reappear in groups
- construct begins tending nearby flower rows

### Final moment
A field-wide wave of tall grass and poppies rolls outward.

## Region 3: Mosslight Hollow
### Problems
- cages wrapped in luminous roots
- mushroom lanterns unlit
- spirit siblings refuse to speak to each other
- bridge fungus path is dormant

### Tasks
1. release lantern moths or small birds from root cages
2. relight 5 mushroom lantern nodes
3. mediate reunion between 2 spirit NPCs
4. activate bridge fungus path to connect glade sections

### Transformations
- forest becomes brighter
- glowing spores fill the air
- spirit NPCs start wandering together
- hidden glade opens

### Final moment
A canopy of bioluminescent spores forms a visible river of light overhead.

## Region 4: Cloudmill Ridge
### Problems
- windmills stopped
- migration markers toppled
- rope lifts broken
- flock birds circling but not landing

### Tasks
1. repair 2 windmill rotors
2. reset migration markers on cliffs
3. restore rope lift or air current route
4. guide flock to nesting arch

### Transformations
- wind ribbons and particles intensify
- traversal shortcuts activate
- bird flocks land and take off dynamically
- cloud shadows feel more alive

### Final moment
All windmills turn together and a sky garden unfolds from the ridge.

---

## 10. Progression system

Use a simple **vitality meter** per region.

### Region states
- **Blighted**: gray/desaturated, sparse ambient audio, few NPCs, blocked routes
- **Awakening**: partial color return, mid-level ambient sound, more movement, some routes open
- **Thriving**: lush visuals, layered music, animals abundant, social activity active

### Scoring model
Each completed task grants vitality.
Example:
- small action: +5
- medium action: +10
- capstone action: +20

Threshold example:
- 0–24: blighted
- 25–69: awakening
- 70–100: thriving

### Important rule
Do not show raw numbers prominently in the center of the screen.

Prefer:
- a subtle region blossom icon that fills
- visible world reaction as the real feedback

---

## 11. NPC design

### NPC categories
1. **Caretakers** — villagers or constructs who teach mechanics
2. **Strays** — characters who are lost, lonely, or displaced
3. **Spirits** — lore and emotional texture
4. **Animals** — not just decorations; they respond to restoration

### NPC principles
- dialogue is short
- every NPC has a before/after behavior state
- every NPC should be readable in one glance
- each major NPC has 3 states:
  - distressed
  - hopeful
  - thriving

### Example major NPCs
- **Ferrin** — beekeeper who has stopped tending the garden
- **Nilo** — child who waits for frogs to return to the pond
- **Orin & Sava** — spirit siblings in Mosslight Hollow
- **Tern Mechanist** — windmill tinkerer on Cloudmill Ridge
- **Morrow Construct** — dormant gardening automaton in Cinder Meadow

### Dialogue style
Keep lines short, warm, memorable, and lightly magical.

Examples:
- “The flowers remember faster than people do.”
- “The birds were waiting for us to become brave again.”
- “This place didn’t die. It only forgot the sound of company.”

---

## 12. LLM usage plan

## Principle
Use LLMs to create **variety and lore**, not to decide whether the game is playable.

## Build-time LLM usage (recommended)
Generate offline and save into JSON:
- NPC bios
- dialogue variations by state
- spirit lore lines
- object flavor text
- region rumor lines
- signage text
- short ambient bark lines

This gives richness with zero runtime latency.

## Runtime LLM usage (optional wow feature)
Include **one optional “Whisper Tree” interaction** in Heart Grove.
When the player asks a question, the tree responds in 1–2 poetic lines about the current world state.

Rules:
- must be optional
- must have cooldown
- must have prewritten fallback lines if endpoint fails
- never block core progression

## Fallback-first requirement
If all AI services fail:
- the game still launches instantly
- all core systems still work
- dialogue falls back to local JSON content
- voice falls back to text subtitles only

---

## 13. Audio strategy with ElevenLabs

## Goal
Use ElevenLabs for:
- character voices
- short narrated lore lines
- sound effects
- optional music loops or layers

But do not make runtime audio generation a requirement for basic play.

## Recommended production pipeline
1. Generate assets during development, not at runtime
2. Save prompt + output metadata in `docs/audio-manifest.json`
3. Convert/compress final assets to `.ogg`
4. Load only nearby or currently needed assets
5. Keep voice lines short
6. Use subtitles for every voice line

## Voice plan
Use 4–6 distinct voices total:
- narrator / spirit tree
- beekeeper
- child NPC
- tinkerer NPC
- one warm elder voice
- one soft synthetic voice for construct

Keep animal audio mostly nonverbal.

## Sound effect list
Generate short SFX for:
- seed planting
- bloom burst
- cage unlock
- soft animal release flutter
- irrigation water resume
- mushroom lantern ignite
- wind chime repair
- vitality threshold celebration
- portal entry hum
- portal exit swell

## Music plan
If your ElevenLabs setup supports music generation cleanly, use it for:
- Heart Grove ambient loop
- blighted loop
- awakening loop
- thriving loop
- finale celebration loop

If music generation becomes slow or messy, reduce scope:
- use 3 global loop states instead of region-specific soundtracks
- or use one global ambient track plus local SFX and chimes

## Audio restraint rule
Never let voice or music interrupt player control.
Everything should feel layered and ambient, not cinematic in a blocking way.

---

## 14. Visual style and technical art direction

### Style
- low-poly stylized
- rich gradients and vertex colors
- no photorealism
- readable silhouettes
- gentle bloom/emissive accents
- lots of motion in particles, grass sway, fireflies, ribbons, petals

### Asset strategy
Prefer code-generated or very simple procedural assets for:
- flowers
- grasses
- mushrooms
- rocks
- cages
- lanterns
- trees
- shrine arches

Keep heavy external models to a minimum.

### Transformation techniques
Use cheap, readable effects:
- color lerps
- emissive intensity changes
- mesh visibility toggles
- instanced prop spawning
- particle bursts
- ambient audio layer crossfades
- NPC animation state changes

### Key rule
The player must be able to tell from a screenshot whether an area is dead, waking up, or thriving.

---

## 15. Technical architecture recommendation

## Recommended stack
- **Frontend**: Vite + TypeScript + Three.js
- **Game architecture**: modular TS, no React for the 3D runtime
- **Physics/collision**: simple custom collision + raycasts first; only add heavier physics if needed
- **Networking**: optional PartyKit for presence/shared state after MVP
- **Persistence**: localStorage save data with versioning
- **Hosting**: static hosting on own domain/subdomain

## Why this stack
- fast browser startup
- small dependency surface
- easier for Codex to manage than a full engine
- easier to hit instant-play requirement
- simple deployment to static hosting

## Architecture principle
The playable single-player game must exist before any multiplayer work starts.

---

## 16. Repo structure

```text
bloombound/
  docs/
    vision.md
    ai-usage.md
    audio-manifest.json
    content-guide.md
  prompts/
    codex-master.md
    phase-01-bootstrap.md
    phase-02-core-loop.md
    phase-03-region-content.md
    phase-04-audio-and-portal.md
    phase-05-multiplayer.md
  public/
    audio/
    ui/
    favicon/
  src/
    main.ts
    bootstrap.ts
    core/
      Game.ts
      Time.ts
      Input.ts
      RNG.ts
      SaveStore.ts
      SettingsStore.ts
      EventBus.ts
    render/
      Renderer.ts
      SceneFactory.ts
      Lighting.ts
      PostFX.ts
      Materials.ts
      Instancing.ts
    player/
      PlayerController.ts
      CameraRig.ts
      PlayerAvatar.ts
      InteractionSensor.ts
    world/
      WorldState.ts
      RegionController.ts
      VitalitySystem.ts
      SpawnSystem.ts
      PortalSystem.ts
      PathUnlockSystem.ts
    entities/
      NPC.ts
      Animal.ts
      Cage.ts
      Shrine.ts
      LanternNode.ts
      WaterGate.ts
      Windmill.ts
      MemoryStone.ts
    content/
      regions/
        heart_grove.json
        sunken_garden.json
        cinder_meadow.json
        mosslight_hollow.json
        cloudmill_ridge.json
      npcs/
      dialogue/
      tasks/
      audio/
    ui/
      Hud.ts
      RegionToast.ts
      InteractionPrompt.ts
      DialoguePanel.ts
      SubtitleBar.ts
      MinimapHint.ts
      AccessibilityMenu.ts
    audio/
      AudioManager.ts
      MusicManager.ts
      VoiceManager.ts
      SfxBank.ts
    net/
      PresenceClient.ts
      RoomState.ts
      NetMessages.ts
    utils/
      math.ts
      easing.ts
      url.ts
      perf.ts
  tools/
    validate-content.mjs
    generate-dialogue.mjs
    normalize-audio.mjs
    build-audio-manifest.mjs
  package.json
  vite.config.ts
  README.md
```

---

## 17. Content data model

## Region schema
```json
{
  "id": "sunken_garden",
  "displayName": "Sunken Garden",
  "initialState": "blighted",
  "vitality": {
    "awakeningThreshold": 25,
    "thrivingThreshold": 70,
    "max": 100
  },
  "spawnPoint": [12, 0, -5],
  "tasks": [
    "repair_irrigation",
    "free_pollinators",
    "plant_night_flowers",
    "help_ferrin"
  ],
  "music": {
    "blighted": "music_sunken_blighted",
    "awakening": "music_sunken_awakening",
    "thriving": "music_sunken_thriving"
  },
  "portalExit": {
    "position": [40, 2, 12]
  }
}
```

## Task schema
```json
{
  "id": "free_pollinators",
  "kind": "release",
  "regionId": "sunken_garden",
  "prerequisites": [],
  "targetIds": ["bee_cage_01", "bee_cage_02"],
  "vitalityReward": 15,
  "effects": [
    "spawn_bees",
    "enable_pollination",
    "unlock_dialogue_ferrin_hopeful"
  ]
}
```

## NPC schema
```json
{
  "id": "ferrin",
  "displayName": "Ferrin",
  "regionId": "sunken_garden",
  "states": ["distressed", "hopeful", "thriving"],
  "dialoguePools": {
    "distressed": ["..."],
    "hopeful": ["..."],
    "thriving": ["..."]
  },
  "voice": "voice_ferrin",
  "schedule": {
    "distressed": "greenhouse_corner",
    "hopeful": "canal_path",
    "thriving": "lotus_bridge"
  }
}
```

## Save schema
```json
{
  "version": 1,
  "regions": {
    "sunken_garden": { "vitality": 45, "completedTasks": ["repair_irrigation"] }
  },
  "npcState": {
    "ferrin": "hopeful"
  },
  "settings": {
    "musicVolume": 0.8,
    "sfxVolume": 0.9,
    "voicesEnabled": true
  }
}
```

---

## 18. Gameplay systems to implement

## System A: Vitality system
Tracks region progress and triggers state thresholds.

Responsibilities:
- track vitality per region
- prevent duplicate task rewards
- broadcast threshold events
- drive visual/audio transitions

## System B: Bloom reaction system
Spawns visible changes when actions occur.

Responsibilities:
- plant bursts
- terrain tint pulses
- instanced flower activation
- particles and chimes

## System C: NPC state system
Updates NPC dialogue, location, and animation based on task progress.

Responsibilities:
- choose dialogue pool by world flags
- swap idle animation and route
- unlock celebratory group scenes

## System D: Animal release / guide system
Handles freed animals and guided creatures.

Responsibilities:
- release animations
- path to habitat
- reward when habitat reached
- ambient wildlife population changes

## System E: Region presentation system
Changes ambiance by state.

Responsibilities:
- fog and color tint
- particle density
- ambient SFX sets
- music loop selection
- prop visibility toggles

## System F: Portal system
Handles jam portal entry and exit cleanly.

Responsibilities:
- spawn from portal when `?portal=true`
- create return portal when `?ref=` exists
- preserve query params on return
- support exit portal to jam portal target
- never block instant play

---

## 19. Portal integration plan

## Required behavior
If the URL contains `?portal=true`:
- spawn the player already inside the world
- place them at a start portal spawn point
- if `ref` exists, create a return portal nearby
- preserve existing query params when returning the player
- do not show intro overlays that delay play

## Exit portal design
Use a visible **living bloom arch** instead of a sci-fi gate.

Visuals:
- vine arch
- floating petals
- soft hum
- glowing blossom center

Location:
- one exit portal available late in the game in Heart Grove festival area
- optional second portal hidden in one restored region for discovery

## Continuity ideas using incoming params
- `username`: show in a small greeting line or over player head in multiplayer
- `color`: tint scarf, aura, or arrival petals
- `speed`: drive arrival streak length or dash afterglow
- `ref`: creates the return portal destination
- forward all non-portal params when sending player onward/back

## Important implementation note
Do not depend on any optional param being present.

---

## 20. Jam compliance checklist

The final build must satisfy all of this:

- runs in browser without login/signup
- free to play
- no loading screen blocking first control
- game is new and jam-period compliant
- include entrant widget script in HTML
- one polished game only
- portal integration supported if possible
- keep evidence that the overwhelming majority of code was AI-generated

## AI provenance plan
Create `docs/ai-usage.md` that records:
- date
- prompt used
- files generated or changed
- manual edits summary
- which steps used Codex vs other tools

Also keep:
- prompt history in `/prompts`
- meaningful commit messages
- screenshots or clips of Codex sessions if useful as evidence

---

## 21. Performance and loading budget

## Hard performance goals
- player control within 3 seconds on desktop broadband
- no dedicated loading screen
- 60 FPS target on desktop
- acceptable 30+ FPS on mid-range laptops

## Asset budget principles
- tiny initial asset set
- lazy load noncritical audio after first interaction
- no heavy texture packs
- mostly procedural or low-poly meshes
- compress audio aggressively
- avoid large GLB dependencies at startup

## Rendering techniques
- use instancing for flowers, grasses, repeated lanterns
- keep shadows limited and stylized
- use small textures or no textures where possible
- prefer vertex color + gradient materials
- cull distant decorative props

## Boot strategy
At frame 1, load only:
- terrain
- sky and lighting
- player
- immediate props around spawn
- one nearby NPC
- one ambient loop

Defer after first interactive frame:
- distant region audio
- optional voice banks
- decorative particles far from player
- multiplayer presence

---

## 22. Accessibility and UX

### Required settings
- master volume
- music volume
- SFX volume
- voice toggle
- subtitles toggle
- motion/bloom reduction option
- reset save option

### UX rules
- no dense quest log
- use world-space hints sparingly
- use gentle on-screen prompts only when needed
- all dialogue skippable
- no interaction should trap the player in a cinematic

---

## 23. MVP definition

## MVP must include
- instant spawn into playable world
- one central hub + 4 compact regions
- movement + camera + interaction
- vitality system
- at least 3 restorative verbs working well
- at least 12 meaningful tasks total
- visible region transitions
- 5+ NPCs with state-based dialogue
- wildlife reactions
- adaptive audio states
- save/load
- jam widget script
- portal entry + exit support

## Not required for MVP
- authoritative multiplayer
- runtime LLM chat for all NPCs
- deep economy
- combat
- day/night simulation
- huge map
- crafting

---

## 24. Stretch goals

### Stretch 1: Presence multiplayer
- up to 8 players in same valley room
- see each other as glowing gardeners
- emotes
- shared bloom actions

### Stretch 2: Cooperative tasks
- two-player gates
- synchronized chime restoration
- flock guidance improved with multiple players

### Stretch 3: Whisper Tree runtime AI
- one optional LLM-driven spirit conversation node
- fallback to local lines when offline

### Stretch 4: Daily world seeds
- rotating flower palettes
- changing rumor lines
- tiny daily variant content

---

## 25. Development schedule

## Phase 0 — Apr 3–5
### Goal
Lock design, bootstrap repo, establish content schema.

### Deliverables
- Vite + TS + Three.js project
- movement prototype
- camera rig
- simple terrain and lighting
- basic interaction prompts
- docs structure
- AI usage log format

## Phase 1 — Apr 6–10
### Goal
Playable first region with visible transformation.

### Deliverables
- vitality system
- plant/free/repair verbs
- Sunken Garden complete
- one NPC with state changes
- first audio pass

## Phase 2 — Apr 11–16
### Goal
All four regions functionally playable.

### Deliverables
- 4 region controllers
- 10–12 tasks total
- NPC state system
- animal release system
- Heart Grove progression

## Phase 3 — Apr 17–21
### Goal
Polish feel and sound.

### Deliverables
- bloom reaction VFX
- music layering/crossfades
- voice/subtitle pipeline
- lore/memory stones
- save/load refinement

## Phase 4 — Apr 22–25
### Goal
Portal + jam integration + deployment readiness.

### Deliverables
- widget embedded
- start portal and exit portal working
- return portal with param preservation
- custom domain/subdomain deployment
- analytics or simple error logging

## Phase 5 — Apr 26–29
### Goal
Optional multiplayer/presence and hard polish.

### Deliverables
- lightweight presence room
- emotes
- performance optimization
- bug sweeps
- browser/device testing

## Buffer — Apr 30
### Goal
Submission safety buffer.

### Deliverables
- final deploy
- final smoke test
- final trailer capture
- final submission materials

---

## 26. Risk register and mitigations

## Risk 1: The game feels like chores
Mitigation:
- every action must have immediate spectacle
- reduce task count, increase payoff
- keep verbs magical and fast

## Risk 2: Scope explosion
Mitigation:
- prioritize one dense valley over large world
- single-player first
- no combat, no crafting, no inventory complexity

## Risk 3: Runtime AI adds lag or breaks gameplay
Mitigation:
- build-time generation first
- all runtime AI optional
- local fallback content for everything critical

## Risk 4: Audio pipeline becomes a time sink
Mitigation:
- short voice lines only
- use a small voice cast
- if music gets messy, fall back to fewer loops

## Risk 5: Multiplayer complexity derails polish
Mitigation:
- do not start networking until single-player is delightful
- make presence mode additive, not foundational

## Risk 6: Heavy downloads violate the jam spirit
Mitigation:
- procedural props
- low texture usage
- lazy loading
- compress audio and voice aggressively

---

## 27. Definition of done

The game is done when:

- it loads instantly into a playable world
- the player can restore each of 4 regions
- each region clearly transforms visually and sonically
- the finale in Heart Grove feels celebratory
- at least one portal in and one portal out work correctly
- the jam widget is included
- the game is stable on desktop browsers
- the build is on a public web URL with no login
- AI provenance documentation exists

---

## 28. Codex implementation strategy

## How to use Codex effectively
Do not ask Codex for the entire game in one shot.
Use staged prompts with acceptance criteria.

### Rules for every Codex task
- keep changes scoped
- always update docs when architecture changes
- run build after changes
- prefer typed modules over giant files
- no placeholder TODO comments unless accompanied by an actual implementation plan in docs
- avoid unnecessary dependencies
- preserve instant-load constraint at all times

---

## 29. Master prompt for Codex

Copy/paste this first:

```text
You are building a production-quality jam game called BLOOMBOUND for the 2026 Vibe Coding Game Jam.

Game concept:
A fast-loading browser 3D restoration game where the player makes a faded world alive again by planting flowers, freeing animals, repairing ecosystems, and helping NPCs reconnect. The world must visibly and audibly transform in real time.

Hard constraints:
- web-first, free-to-play, no login/signup
- almost instant entry into gameplay
- no blocking loading screen
- new game created during jam period
- add the jam entrant widget script to HTML
- include portal support so players can enter from ?portal=true and leave via the jam portal URL
- one polished game, not multiple prototypes
- architecture must support the fact that at least 90% of code should be AI-written
- keep an AI usage log in docs/ai-usage.md

Technical constraints:
- use Vite + TypeScript + Three.js
- keep dependency count low
- no React in the real-time game runtime
- prefer procedural/simple assets over heavy downloads
- single-player must work perfectly without networking
- optional multiplayer/presence can be added later without breaking single-player
- organize code into small, typed modules
- maintain good file structure and comments
- keep page interactive immediately

Core gameplay:
- 4 compact regions around a central Heart Grove hub
- verbs: plant, free, repair, guide, listen
- region vitality system with states: blighted, awakening, thriving
- immediate visual/audio feedback for every restorative action
- 15–25 minute first completion target
- no combat
- no resource grind
- no large inventory system

Required systems:
- player movement and camera
- interaction system
- vitality/progression system
- region controller system
- NPC state/dialogue system
- bloom reaction visual system
- save/load using localStorage
- audio manager for ambient/music/voice/SFX
- portal start/exit behavior
- jam widget integration

Portal behavior:
- if URL has ?portal=true, spawn player in-world at a start portal location
- if URL includes ref, create a return portal nearby
- preserve existing non-portal query params when sending the player back
- include an exit portal that redirects to https://jam.pieter.com/portal/2026 with forwarded params
- game must still start instantly when arriving from a portal

Content requirements:
- central Heart Grove hub
- 4 regions: Sunken Garden, Cinder Meadow, Mosslight Hollow, Cloudmill Ridge
- each region has 3–4 restorative tasks
- at least 5 meaningful NPCs with state-based dialogue
- animals and ambience should increase as regions heal

Implementation guidance:
- build single-player core first
- keep all runtime AI optional
- use local JSON content and fallbacks so the game never depends on external AI services to function
- optimize for readability, modularity, and small startup cost
- make the world transformation feel spectacular

Your task right now:
1. bootstrap the project structure
2. implement the core render loop and player controller
3. create a simple but polished Heart Grove scene
4. create the vitality system and interaction framework
5. add one complete example restorative interaction with visible feedback
6. document what you changed in README and docs/ai-usage.md

Before writing code, summarize the architecture you will implement.
Then generate the code.
Then list exactly how to run it.
```

---

## 30. Follow-up prompt sequence for Codex

## Prompt A — bootstrap
```text
Implement the initial project scaffold for Bloombound.

Requirements:
- Vite + TypeScript + Three.js
- file structure matching the design spec
- a working main scene with sky, terrain, lighting, camera, and controllable player avatar
- no loading screen
- minimal HUD overlay with control hints
- create docs/ai-usage.md and populate the first entry
- include the jam widget script in index.html
- use placeholder procedural art only
- provide npm scripts for dev, build, and preview
- ensure the project builds cleanly

Also create README.md with setup instructions and current feature list.
```

## Prompt B — core loop
```text
Extend Bloombound with the core restorative gameplay loop.

Requirements:
- add interaction detection and prompts
- implement verbs: plant, free, repair
- create a vitality system with thresholds for blighted, awakening, thriving
- connect vitality to visible scene changes in one example region
- create one NPC whose dialogue state changes based on world progress
- use clean TypeScript types and modular files
- update docs/ai-usage.md
- keep startup fast and avoid new heavy dependencies
```

## Prompt C — region content
```text
Build the four compact regions around Heart Grove: Sunken Garden, Cinder Meadow, Mosslight Hollow, and Cloudmill Ridge.

Requirements:
- each region must have unique color palette, problems, and restorative tasks
- total of at least 12 tasks across all regions
- each region must visibly transition across blighted, awakening, thriving
- add at least 5 NPCs and state-based dialogue pools from local JSON
- add animal spawning/release behavior tied to region progress
- create final Heart Grove celebration unlock when all regions thrive
- keep all assets lightweight and mostly procedural
- update docs and AI usage log
```

## Prompt D — audio and portal
```text
Add the audio pipeline and portal integration to Bloombound.

Requirements:
- add AudioManager, MusicManager, VoiceManager, and SFX bank structure
- support local OGG files for ambient loops, music, voices, and SFX
- add subtitles for voiced lines
- create graceful fallbacks when files are missing
- implement start portal behavior when ?portal=true is present
- if ref is present, create a return portal that preserves params
- implement an exit portal that redirects to https://jam.pieter.com/portal/2026 and forwards useful params
- ensure no blocking intro or loading screen appears for portal arrivals
- update docs/ai-usage.md and README
```

## Prompt E — multiplayer presence
```text
Add optional lightweight multiplayer presence to Bloombound without making it required for core gameplay.

Requirements:
- keep single-player fully functional when networking is unavailable
- implement simple room presence for up to 8 players
- remote players should appear as low-cost glowing gardener avatars
- sync position, facing, color, username, and emotes only
- do not implement combat or authoritative physics
- allow cooperative triggering of restorative interactions where easy
- isolate all networking code under src/net
- document how to disable networking for local-only mode
- update docs/ai-usage.md
```

## Prompt F — polish and optimization
```text
Polish Bloombound for jam submission.

Requirements:
- improve world feedback for restorative actions
- optimize startup and runtime performance
- reduce draw calls where practical using instancing
- compress or defer noncritical assets
- add accessibility menu options
- refine finale sequence in Heart Grove
- remove dead code and obvious jank
- verify build, preview, and deployment readiness
- produce a short submission checklist in docs/submission-checklist.md
```

---

## 31. ElevenLabs prompt pack

Use these as starting prompts for audio generation.

## A. Narrator / spirit voice tone
```text
Warm, intimate, slightly mystical, calm but emotionally present. Spoken like an ancient tree that is relieved to hear people in the valley again. Short phrases, gentle pacing, no melodrama.
```

## B. Ferrin the beekeeper
```text
Soft-spoken adult with tired warmth turning gradually hopeful. Natural conversational delivery, grounded, a little shy, affectionate toward plants and bees.
```

## C. Child NPC
```text
Curious, bright, sincere, wonder-filled, not cartoonish, short lines with delighted energy.
```

## D. Construct NPC
```text
Gentle synthetic voice, slightly breathy or resonant, careful diction, emotionally awakening rather than robotic monotone.
```

## E. SFX prompt — seed planting
```text
Short magical planting sound for a cozy fantasy game: soft soil touch, tiny sparkle burst, gentle upward chime, natural and warm, 1 second, clean tail.
```

## F. SFX prompt — bloom burst
```text
A satisfying floral bloom effect for a stylized game: petals unfurling, airy whoosh, soft crystalline shimmer, magical but organic, 1.5 seconds.
```

## G. SFX prompt — cage unlock
```text
A nonviolent release sound: vine snap, light metal click, soft rush of air, hopeful tone, no harsh impact, 1 second.
```

## H. SFX prompt — water restored
```text
A dry irrigation channel coming back to life: stone gate movement, water surge, sparkling stream detail, uplifting and clean, 2 seconds.
```

## I. SFX prompt — lantern mushroom ignition
```text
Bioluminescent mushroom lantern igniting with soft spores, glassy twinkle, warm magical pulse, gentle forest ambience, 1.5 seconds.
```

## J. SFX prompt — portal hum
```text
Living portal sound for a nature-themed web game: floral resonance, airy harmonic hum, subtle shimmer, inviting and magical, loopable ambience.
```

## K. Music prompt — blighted world loop
```text
Instrumental only. Gentle melancholic ambient folktronica for a fading magical valley, sparse hand percussion, distant woodwinds, soft textures, loop-friendly, understated, no sudden ending.
```

## L. Music prompt — awakening loop
```text
Instrumental only. Hopeful organic ambient music for a valley starting to heal, light marimba, soft strings, hand percussion, delicate movement, loop-friendly, warm and uplifting.
```

## M. Music prompt — thriving loop
```text
Instrumental only. Joyful but peaceful celebration of a restored fantasy valley, airy woodwinds, light rhythmic pulse, blooming harmonic layers, loop-friendly, natural and luminous.
```

## N. Music prompt — finale
```text
Instrumental only. Emotional festival theme for a restored magical garden, communal, radiant, organic percussion, strings, bells, woodwinds, uplifting climax, gentle ending or loop-safe outro.
```

---

## 32. Suggested first slice to build immediately

The first playable vertical slice should be:

- Heart Grove spawn
- player movement
- one path into Sunken Garden
- one irrigation repair interaction
- one flower planting interaction
- one bee cage release
- Ferrin NPC with 3 dialogue states
- visible transformation from dry gray garden to blooming reflective garden
- one ambient loop + 3 SFX + one voice line

If that slice feels magical, the rest of the game is worth building.
If that slice feels weak, fix it before adding more content.

---

## 33. Final recommendation

Build **Bloombound** as a **small, spectacular, restorative world**.
Do not compete on size.
Compete on **feel**.

What should make this game memorable is that:
- it starts instantly
- it looks different from typical jam games
- helping feels better than fighting
- every action changes the world
- the world becomes socially and ecologically alive
- the portal makes it feel like part of a shared festival of games

