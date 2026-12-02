# Bloombound voice cast

The original April recording sessions used ElevenLabs Multilingual v2 for the eight valley guides. The cast below incorporates the subsequent direction to give Ferrin the Chris performance and Ember the Bella performance. The new story recordings use the same model and presets.

| Character | Voice | ElevenLabs voice ID |
| --- | --- | --- |
| Juniper, festival gardener | Arabella | `Z3R5wn05IrDiVCyEkUrK` |
| Rowan, wayfinder | Bill | `pqHfZKP75CvOlQylNhV4` |
| Mira, ribbon archivist | Bella | `hpp4J3VqNfWAUOO0d1Us` |
| Sable, portal warden | Brian | `nPczCjzI2devNBz1zQrb` |
| Ferrin, keeper of channels | Chris | `iP95p4xoKVk53GoZ742B` |
| Ember, songtender | Bella | `hpp4J3VqNfWAUOO0d1Us` |
| Lumen, glowkeeper | Alice | `Xb7hH8MSUJpSbSDYk0k2` |
| Tavi, skyroute mender | Charlie | `IKne3meq5aSn9XLyUdCD` |

Arabella also reads the optional title-screen note and the competition portal handoff. Juniper speaks on the path, explains the first garden, and welcomes the gardener home. Sable gives the in-world farewell.

## Recording and playback

The spoken scripts live in `src/content/dialogue/npcs.json` and `src/content/dialogue/journey.ts`. Each character has two lines at each regional stage. A stage recording uses the character ID, stage, and zero-based index in its filename. Story recordings use the character ID and story beat. The game serves the MP3 files locally.

The voice pass compared transcripts from all 48 NPC takes and both UI recordings to the game. Twelve regional lines had been playing the other guide’s script. Ferrin and Ember have fresh takes of their own dialogue in the intended voices. Sable’s last festival remark now describes the arriving guests. The four new story cues and edited stage lines were decoded, transcribed, and checked again after cutting.

New dialogue is mastered around −24 LUFS integrated in 44.1 kHz mono. Per-take playback trims in `src/content/audioSamples.ts` bring the earlier recordings into the same mix while preserving their performance dynamics.
