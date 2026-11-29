# CREDITS — SIGNAL 07: THE LUMEN MYSTERY

## Game

**Design, direction, programming, art direction, audio direction, narrative**
Signal 07 project · built iteratively with Cline as the engineering assistant

**Engine**
Phaser 3.90 (MIT License) — https://phaser.io
Vite 7 (MIT License) — https://vite.dev

**Testing**
Playwright (Apache License 2.0) — used only for automated QA

## Pixel art

Every sprite, portrait, icon, tile, room background, title illustration, logo and effect in the game is **original**, drawn procedurally at native pixel resolution by the project's own rasterizer:

- `tools/png.mjs` — dependency-free RGBA raster library and PNG encoder
- `tools/art/chars.mjs` — player spritesheet, PIP drone, dialogue portraits
- `tools/art/props.mjs` — terminals, doors, tanks, core, save nodes, shelves and more
- `tools/art/common.mjs` — palette, themes, 3×5 signage font
- `tools/art/roomart.mjs` — floor/wall/window renderer, lighting, decor, room composition
- `tools/art/screens.mjs` — title/ending key art, logo, effects, icons

No stock illustrations, emoji, ripped sprites or AI-generated images are used.

## Audio

All music and sound effects are **original synthesis**, generated live with the WebAudio API in `src/core/audio.js`:

- Generative ambient score with five moods (title, station, corridor, archive, core) plus puzzle and ending moods
- Synthesised sound design: footsteps, doors, terminals, filter feedback, discoveries, UI, save chimes, signal pulses

No sample packs, commercial tracks or unlicensed audio files are included.

## Typefaces

- **Silkscreen** — © 2001 Jason Kottke; SIL Open Font License 1.1
- **Pixelify Sans** — © 2021 The Pixelify Sans Project Authors; SIL Open Font License 1.1

License texts are included in `public/assets/fonts/`.

## Story & science

Station 07, the Lumen Network, the Lumen field, the Silence and all characters are fictional. The signal-analysis interactions are inspired by genuine techniques (noise filtering, periodicity, windowed comparison, correlation) but the technology depicted is science fiction.

## Special thanks

Everyone who playtests, breaks the puzzles, and listens for the signal.
