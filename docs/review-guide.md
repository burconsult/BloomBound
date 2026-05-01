# Bloombound Review Guide

## Start

```bash
cd /Users/john/Developer/Bloombound
npm install
npm run audit:full
npm run review
```

Open the preview URL in Chrome, Safari, or Firefox on a desktop machine with WebGL enabled.

## What To Review

1. Input feel
   - On a normal launch, confirm the optional intro screen can set a player name and color.
   - Click into the scene.
   - Move with `WASD`, dash with `Shift`, jump with `Space`, and look around with the mouse.
2. Region flow
   - Visit all four outer regions from Heart Grove.
   - Check that the widened routes and path beacons make each destination readable from the hub.
   - Check that the new tree bands frame the valley and make the world feel held instead of empty.
   - Check that the HUD switches to the nearest region and lists its tasks.
3. Restoration feedback
   - Complete at least one full region and confirm the environment, glow, and staged props change immediately.
   - As more regions heal, confirm the valley mood shifts from darker/cloudier toward brighter and sunnier.
   - Use `Q` and confirm it points you toward the next unfinished task through the toast text.
4. Cinder Meadow slice
   - Before completing `guide_foxes_home`, confirm the fox cage is visible and the two foxes are present.
   - After the interaction, confirm the cage opens and the foxes run to the burrow without clipping.
5. Bloom Charms
   - Collect at least one Bloom Charm off the main path and confirm the HUD counter updates.
   - Search the edge of each scene for the optional Echo Keepsake charm and confirm its custom story toast appears.
   - Reload the page and confirm collected charms stay gone.
6. NPC texture
   - Speak with the local NPC in each region before and after progress.
   - Confirm their prompts, silhouettes, and accessories feel distinct rather than like recolors.
   - Return to Heart Grove and check that the hub NPCs react as the valley improves.
7. Finale
   - Finish all twelve tasks.
   - Confirm the final Heart Grove Bloom Charm only appears after all four outer regions thrive.
   - Return to Heart Grove and confirm the Night Bloom Festival state and bloom arch unlock.
8. Persistence
   - Reload the page and confirm the save restores your progress.
   - Use the HUD reset button and confirm the world returns to the initial state.

## Hidden Reference Garden

The live game UI does not expose the Reference Garden. Launch the reference scene directly with `?world=review` when an asset-review pass is needed.

The review world is lazy-loaded now, so its heavier asset catalog should only download when you explicitly choose it.

1. Imported cast candidates
   - Walk the floor-level character ring and confirm each imported character reads cleanly at gameplay distance.
   - Press `E` on the characters themselves and confirm they now deliver a short line and perform a fitting motion instead of staying completely static.
   - Press `E` at each character placard and read the fit notes.
   - Compare the imported figures against the live player and the procedural fallback silhouette.
   - Confirm the player no longer reverses visually while moving and that NPC conversations now zoom in without nearby prompts tugging the camera around.
   - Pay special attention to the two secondary Quaternius pack candidates for Mira and Sable and whether their softer civilian shapes fit the valley better than the heavier adventurer set.
2. Cohesion checks
   - Check whether the imported family feels consistent with Bloombound's pastel/kawaii tone.
   - Check whether recoloring and material treatment are enough, or whether the source model still feels too foreign.
   - Pay attention to hands, heads, clothing volume, and idle motion from a normal gameplay camera rather than from very close up.
3. Imported scenery lane
   - Walk the north and east lanes and inspect the curated house, pine cluster, broadleaf tree cluster, wheelbarrow, hut, small watch tower, small farm, storage shed, village market, market stalls, wall gate, both cobblestone path samples, grass, flowers, fountain, autumn tree, oak tree, mushroom, plant, RTS rocks, gold-rock variation, mountain, windmill, hummingbird variants, crow, fox, stag, deer, wolf, and shiba candidates.
   - Use `E` directly on scenery assets to inspect them. Scenery placards are intentionally removed now so the lane reads more like a real asset yard.
   - Use `E` on the house, fountain, and windmill themselves to toggle the broken-versus-repaired preview.
   - Use `E` on the fox, stag, deer, wolf, crow, and hummingbird variants to trigger their motion/sound review and judge whether imported fauna is worth the added size.
   - Check the hummingbird variants specifically as bird-mission candidates now that they are smaller and fly in soft looping orbits.
   - Check the winding cobblestone path samples specifically and decide whether imported path dressing is good enough to layer over the procedural route system in the live valley.
   - Confirm the recolored scenery pieces still feel coherent without relying on source textures.
   - Pay attention to which imports feel worth their file size and which ones still lose to the procedural kit despite looking good in a clean showroom.
4. Forest and fauna motion
   - Walk to the northwest forest pocket and judge the mixed imported forest sample as a future boundary/biome kit.
   - Check that the Oak reads as a landmark tree only and that the forest patch leans on the other trees instead.
   - Walk to the blended ground patch and judge the grass/flowers/plant/rocks mix as a future route-edge biodiversity kit.
   - Check the pond beside the fountain and decide whether the official Three.js `Water` surface is worth using only for selective water pockets while the wider sea stays procedural.
   - Watch the roaming fox, deer, and shiba copies for a while and judge whether their stop/walk/run loops feel natural enough without pathfinding.
5. Light dimmer
   - Use `E` on the crystal dimmer in the garden to cycle the lighting presets.
   - Check shadows, pale materials, and white-fringe risk under darker and brighter conditions.
   - Pay special attention to whether the stripped/recolored flora now stays readable instead of flashing bright white.
6. Perimeter framing
   - Walk the outer edge of the review garden and inspect the larger RTS mountains now framing the space.
   - Decide whether these are strong enough to replace the current procedural outer barrier mounds in the live valley.
7. Windmill note
   - The current windmill source cannot support true sail rotation because the sails are fused into one static mesh.
   - Judge the silhouette and repair-state readability separately from animation potential, since a different windmill source may still be needed for a live region.

## Portal Pass

Try a manual portal-style launch:

```text
http://127.0.0.1:4174/?portal=true&username=Reviewer&color=%23a1f1c4
```

Portal variables consumed by the current build:

- `portal=true`
- `username`
- `color`
- `speed`
- `ref`

Official optional portal variables preserved and forwarded by the current build:

- `avatar_url`
- `team`
- `hp`
- `speed_x`
- `speed_y`
- `speed_z`
- `rotation_x`
- `rotation_y`
- `rotation_z`

If you want to test the return portal too:

```text
http://127.0.0.1:4174/?portal=true&ref=https%3A%2F%2Fexample.com%2Fplay&username=Reviewer&color=%23a1f1c4&speed=7&team=garden&hp=88&speed_x=1.2&speed_y=0&speed_z=-0.4&rotation_y=1.57
```
