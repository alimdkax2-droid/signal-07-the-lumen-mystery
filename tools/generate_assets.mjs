// Builds every PNG the game uses. Run with: npm run assets
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Raster } from './png.mjs';
import { ROOMS } from '../src/data/rooms.js';
import { renderRoom } from './art/roomart.mjs';
import {
  makeTerminal,
  makeConsole,
  makeWidescreen,
  makeDesk,
  makeBench,
  makeChair,
  makeRack,
  makeTank,
  makeShelf,
  makePlant,
  makeCrate,
  makeSave,
  makeGate,
  makeCore,
  makeLog,
  makeEmblem,
  makeWallpanel,
  makeLabTable,
  makeDoorV,
  makeDoorH,
} from './art/props.mjs';
import { makePlayerSheet, makePipSheet, makePortraits } from './art/chars.mjs';
import {
  makeTitleBackground,
  makeEndingBackground,
  makeGlow,
  makeVignette,
  makeScanlines,
  makeDust,
  makeSpark,
  makeStatic,
  makeShaft,
  makeIcons,
  makeFavicon,
  makeLogo,
} from './art/screens.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'public/assets');
const SPRITES = join(OUT, 'sprites');
const ROOMS_DIR = join(OUT, 'rooms');
const UI = join(OUT, 'ui');

mkdirSync(SPRITES, { recursive: true });
mkdirSync(ROOMS_DIR, { recursive: true });
mkdirSync(UI, { recursive: true });

const manifest = {
  version: 1,
  player: { file: 'sprites/player.png', frameW: 16, frameH: 24, cols: 8, rows: 4 },
  pip: { file: 'sprites/pip.png', frameW: 16, frameH: 16, frames: 8 },
  props: {},
  portraits: {},
  effects: {},
  rooms: {},
};

function writeSheet(name, frames, w, h) {
  const sheet = Raster.sheet(frames);
  sheet.write(join(SPRITES, `${name}.png`));
  manifest.props[name] = { file: `sprites/${name}.png`, w, h, frames: frames.length };
}

function single(name, raster) {
  raster.write(join(SPRITES, `${name}.png`));
  return raster;
}

const propSheets = {
  terminal: { frames: makeTerminal(), w: 32, h: 48 },
  console: { frames: makeConsole(), w: 48, h: 32 },
  widescreen: { frames: makeWidescreen(), w: 128, h: 48 },
  desk: { frames: makeDesk(), w: 64, h: 28 },
  bench: { frames: makeBench(), w: 48, h: 18 },
  chair: { frames: makeChair(), w: 16, h: 24 },
  rack: { frames: makeRack(), w: 32, h: 48 },
  tank: { frames: makeTank(), w: 32, h: 64 },
  shelf: { frames: makeShelf(), w: 48, h: 48 },
  plant: { frames: makePlant(), w: 16, h: 24 },
  crate: { frames: makeCrate(), w: 16, h: 16 },
  save: { frames: makeSave(), w: 16, h: 48 },
  gate: { frames: makeGate(), w: 64, h: 48 },
  core: { frames: makeCore(), w: 64, h: 96 },
  log: { frames: makeLog(), w: 12, h: 12 },
  emblem: { frames: makeEmblem(), w: 48, h: 32 },
  wallpanel: { frames: makeWallpanel(), w: 16, h: 32 },
  labTable: { frames: makeLabTable(), w: 64, h: 30 },
  door_v: { frames: makeDoorV(), w: 32, h: 48 },
  door_h: { frames: makeDoorH(), w: 48, h: 32 },
};

for (const [name, def] of Object.entries(propSheets)) writeSheet(name, def.frames, def.w, def.h);

// characters
const playerSheet = makePlayerSheet();
playerSheet.write(join(SPRITES, 'player.png'));
const pipSheet = makePipSheet();
pipSheet.write(join(SPRITES, 'pip.png'));

// portraits
const portraits = makePortraits();
for (const [key, portrait] of Object.entries(portraits)) {
  portrait.write(join(UI, `portrait_${key}.png`));
  manifest.portraits[key] = { file: `ui/portrait_${key}.png`, w: 48, h: 48 };
}

// room backgrounds
for (const room of Object.values(ROOMS)) {
  const bg = renderRoom(room);
  bg.write(join(ROOMS_DIR, `${room.id}.png`));
  manifest.rooms[room.id] = {
    file: `rooms/${room.id}.png`,
    w: bg.w,
    h: bg.h,
  };
}

// screens / effects / icons
makeTitleBackground().write(join(UI, 'title_bg.png'));
makeEndingBackground().write(join(UI, 'ending_bg.png'));
makeLogo().write(join(UI, 'logo.png'));
makeGlow(128).write(join(UI, 'glow.png'));
makeGlow(48).write(join(UI, 'glow_small.png'));
makeVignette().write(join(UI, 'vignette.png'));
makeScanlines().write(join(UI, 'scanlines.png'));
makeDust().write(join(UI, 'dust.png'));
makeSpark().write(join(UI, 'spark.png'));
makeStatic().write(join(UI, 'static.png'));
makeShaft().write(join(UI, 'shaft.png'));
makeFavicon().write(join(UI, 'favicon.png'));

manifest.effects = {
  glow: { file: 'ui/glow.png', w: 128, h: 128 },
  glowSmall: { file: 'ui/glow_small.png', w: 48, h: 48 },
  vignette: { file: 'ui/vignette.png', w: 512, h: 288 },
  scanlines: { file: 'ui/scanlines.png', w: 4, h: 4 },
  dust: { file: 'ui/dust.png', w: 5, h: 5 },
  spark: { file: 'ui/spark.png', w: 5, h: 5 },
  static: { file: 'ui/static.png', w: 64, h: 64 },
  shaft: { file: 'ui/shaft.png', w: 28, h: 104 },
  logo: { file: 'ui/logo.png', w: 384, h: 106 },
  titleBg: { file: 'ui/title_bg.png', w: 512, h: 288 },
  endingBg: { file: 'ui/ending_bg.png', w: 512, h: 288 },
};

const icons = makeIcons();
manifest.icons = {};
for (const [name, icon] of Object.entries(icons)) {
  icon.write(join(UI, `${name}.png`));
  manifest.icons[name] = { file: `ui/${name}.png`, w: 16, h: 16 };
}

writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
writeFileSync(
  join(ROOT, 'src/data/assetManifest.js'),
  `// Generated by tools/generate_assets.mjs — do not edit by hand.\nexport const MANIFEST = ${JSON.stringify(manifest, null, 2)};\n`,
);

const propCount = Object.keys(manifest.props).length;
console.log(`SIGNAL 07 assets generated`);
console.log(`  props: ${propCount} sheets`);
console.log(`  rooms: ${Object.keys(manifest.rooms).length} backgrounds`);
console.log(`  characters + portraits + UI written to public/assets`);
