# Codex Master Prompt

Source of truth copied from the Bloombound planning materials for this initial scaffold pass.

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
```
