# Bloombound Review Guide

## Start

```bash
cd /Users/john/Developer/Bloombound
npm install
npm run build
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

## Portal Pass

Try a manual portal-style launch:

```text
http://127.0.0.1:4174/?portal=true&username=Reviewer&color=%23a1f1c4
```

Optional portal variables used by the current build:

- `username`
- `color`
- `speed`
- `ref`

If you want to test the return portal too:

```text
http://127.0.0.1:4174/?portal=true&ref=https%3A%2F%2Fexample.com%2Fplay&username=Reviewer&color=%23a1f1c4&speed=7
```
